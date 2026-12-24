"""Adaptive extraction defaults; no models, OCR or real sources."""
import os
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch
from backend import config, cpu_capacity
from tests.fixtures import integration


class CapacityTest(unittest.TestCase):
    def count(self, cpus, affinity=None, quotas=()):
        with patch.object(cpu_capacity.os, "process_cpu_count", return_value=cpus, create=True), \
             patch.object(cpu_capacity.os, "sched_getaffinity", return_value=set(range(affinity or cpus or 0)), create=True), \
             patch.object(cpu_capacity.os, "cpu_count", return_value=cpus), \
             patch.object(cpu_capacity, "_quota_limits", return_value=quotas), \
             patch.object(cpu_capacity.sys,"platform","linux"):
            return cpu_capacity.default_extract_workers()

    def test_snapshot_default_once_with_and_without_environment(self):
        spec = config.SPECS["extract_workers"]
        for raw, expected in (("auto", 4), ("7", 7), (None, 4)):
            with self.subTest(raw=raw), patch.dict(os.environ), \
                 patch.object(config, "_overrides", {}), patch.object(config, "_loaded", True), \
                 patch.object(spec, "_default", side_effect=[4, 8]) as default:
                if raw is None:
                    os.environ.pop(spec.env_key, None)
                else:
                    os.environ[spec.env_key] = raw
                item = config.snapshot()[spec.name]
                self.assertEqual((item["value"], item["default"], item["overridden"]), (expected, 4, False))
                default.assert_called_once_with()

    def test_counts_and_cap(self):
        for n in (1,2,4,8,16,32,64,128):
            with self.subTest(n=n):
                self.assertEqual(self.count(n),min(n,32))
        self.assertEqual(self.count(8,affinity=3),3)
        self.assertEqual(self.count(8,quotas=[2]),2)
        self.assertEqual(self.count(None),1)

    def test_quota_v2_ancestors_and_namespace(self):
        files = {
            "/proc/self/cgroup":"0::/books/jobs",
            "/proc/self/mountinfo":"1 2 0:32 / /sys/fs/cgroup rw - cgroup2 cgroup rw",
            "/sys/fs/cgroup/books/jobs/cpu.max":"max 100000",
            "/sys/fs/cgroup/books/cpu.max":"250000 100000",
            "/sys/fs/cgroup/cpu.max":"150000 100000",
        }
        with patch.object(cpu_capacity,"_read",side_effect=lambda p:files.get(str(p),"")):
            self.assertEqual(list(cpu_capacity._quota_limits()),[2,1])
        files["/proc/self/cgroup"]="0::/"
        files["/proc/self/mountinfo"]="1 2 0:32 /docker/abcdef /sys/fs/cgroup rw - cgroup2 cgroup rw"
        files["/sys/fs/cgroup/cpu.max"]="50000 100000"
        with patch.object(cpu_capacity,"_read",side_effect=lambda p:files.get(str(p),"")):
            self.assertEqual(list(cpu_capacity._quota_limits()),[1])

    def test_quota_v1_and_malformed_absent(self):
        files={
            "/proc/self/cgroup":"7:cpu,cpuacct:/jobs/index",
            "/proc/self/mountinfo":"1 2 0:22 /jobs /sys/fs/cgroup/cpu rw - cgroup cgroup rw,cpu,cpuacct",
            "/sys/fs/cgroup/cpu/index/cpu.cfs_quota_us":"-1",
            "/sys/fs/cgroup/cpu/index/cpu.cfs_period_us":"100000",
            "/sys/fs/cgroup/cpu/cpu.cfs_quota_us":"300000",
            "/sys/fs/cgroup/cpu/cpu.cfs_period_us":"100000",
        }
        with patch.object(cpu_capacity,"_read",side_effect=lambda p:files.get(str(p),"")):
            self.assertEqual(list(cpu_capacity._quota_limits()),[3])
        files["/sys/fs/cgroup/cpu/cpu.cfs_period_us"]="0"
        with patch.object(cpu_capacity,"_read",side_effect=lambda p:files.get(str(p),"")):
            self.assertEqual(list(cpu_capacity._quota_limits()),[])


@integration
class AdaptiveConfigTest(unittest.TestCase):
    def setUp(self):
        self.temp=self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.multiple(config,SETTINGS_FILE=Path(self.temp)/"settings.json",
                                         _loaded=False,_overrides={}))
        self.enterContext(patch.dict(os.environ,{"EXTRACT_WORKERS":"auto"}))
        self.default=self.enterContext(patch.object(config.SPECS["extract_workers"],"_default",return_value=4))

    def test_priority_dynamic_and_reset(self):
        self.assertEqual(config.get("extract_workers"),4)
        self.assertEqual(config.snapshot()["extract_workers"]["default"],4)
        self.default.return_value=8
        self.assertEqual(config.get("extract_workers"),8)
        os.environ["EXTRACT_WORKERS"]="2"
        self.assertEqual(config.get("extract_workers"),2)
        config.set_many({"extract_workers":16})
        config.reload()
        self.assertEqual(config.get("extract_workers"),16)
        self.assertTrue(config.snapshot()["extract_workers"]["overridden"])
        config.reset(["extract_workers"])
        self.assertEqual(config.get("extract_workers"),2)
        os.environ["EXTRACT_WORKERS"]=""
        self.assertEqual(config.get("extract_workers"),8)
        os.environ.pop("EXTRACT_WORKERS")
        self.assertEqual(config.get("extract_workers"),8)
        for value in (0,33,"auto",True):
            with self.assertRaises((ValueError,TypeError)):
                config.validate_overrides({"extract_workers":value})

    def test_actual_native_extract_pool_uses_adaptive_cap(self):
        from backend import ingest
        import pymupdf
        root=Path(self.temp)
        paths=[root/"manual.md",root/"manual.pdf"]
        paths[0].write_text("# Heading\n\nNative markdown fixture")
        with pymupdf.open() as doc:
            page=doc.new_page()
            page.insert_textbox(pymupdf.Rect(30,30,550,800),
                                "Native PDF text fixture. "*30,fontsize=10)
            doc.save(paths[1])
        plan=[(p.name,str(p),ingest.file_md5(str(p))) for p in paths]
        self.default.return_value=8
        state={"errors":[],"skipped":[]}
        with patch.dict(os.environ,{"INDEX_PROFILE":"fts_only"}), patch.object(ingest,"write_state"):
            results=ingest._extract_phase(plan,str(root),state,time.time())
        self.assertEqual(len(results),2,state)
        self.assertEqual(state["concurrency"],{"extract_workers":2,"ocr_workers":0})
        self.assertEqual(state["errors"],[])
        self.assertEqual(state["ocr"]["calls"],0)
        self.assertEqual({row[0] for row in results},{"manual.md","manual.pdf"})

    def test_api_read_write_reset(self):
        from fastapi.testclient import TestClient
        from backend import main, ingest_lock
        with patch.object(ingest_lock,"LOCK_FILE",Path(self.temp)/"ingest.lock"), TestClient(main.app) as client:
            specs=client.get("/api/config").json()["specs"]
            self.assertEqual((specs["extract_workers"]["default"],specs["extract_workers"]["value"]),(4,4))
            embed=specs["embed_workers"]["value"]
            ocr=specs["ocr_workers"]["value"]
            response=client.put("/api/config",json={"values":{"extract_workers":12}})
            self.assertEqual(response.status_code,200,response.text)
            self.assertEqual(response.json()["specs"]["extract_workers"]["value"],12)
            os.environ["EXTRACT_WORKERS"]="3"
            response=client.post("/api/config/reset",json={"names":["extract_workers"]})
            self.assertEqual(response.status_code,200,response.text)
            specs=response.json()["specs"]
            self.assertEqual(specs["extract_workers"]["value"],3)
            self.assertEqual(specs["embed_workers"]["value"],embed)
            self.assertEqual(specs["ocr_workers"]["value"],ocr)


if __name__ == "__main__":
    unittest.main()
