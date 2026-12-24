# -*- coding: utf-8 -*-
"""执行 `tools/rename_manuals.py` 生成的改名方案(默认只演练)。

    # 1) 演练:核对源文件齐全、目标不冲突,并生成清单与回滚脚本
    uv run python tools/apply_rename.py --root /path/to/芯片手册 \
        --plan /path/to/rename_plan.tsv --backup /path/to/_backup/rename-YYYYMMDD

    # 2) 确认无误后真正执行
    uv run python tools/apply_rename.py ... --execute

安全约束:

* 改名前记录每个文件的 sha256,改名后逐个校验内容未变
* 生成逆序 `rollback.py`（跨平台）和原有 `rollback.sh`（POSIX 下校验语法）
* 目标已存在时跳过该条并报告,**不覆盖**
* 只改文件名,不动目录结构与文件内容

改名后索引里仍是旧路径:先跑 `backend.ingest` 的增量,它会删除已消失的文件行
并按新路径重新入库。别在改名和增量之间做检索,那段时间新路径查不到。
"""
import argparse
import hashlib
import json
import os
import pathlib
import subprocess
import sys


_PORTABLE_ROLLBACK = """# Portable rollback: run with Python, from any working directory.
import hashlib
import json
import os
from pathlib import Path

manifest = json.loads(Path(__file__).with_name("rename-manifest.json").read_text(encoding="utf-8"))
root = Path(manifest["root"]).resolve()
skipped = 0
for item in reversed(manifest["entries"]):
    source = root / item["new"]
    target = root / item["old"]
    if (source.resolve() != source or target.resolve() != target
            or not source.is_relative_to(root) or not target.is_relative_to(root)):
        raise SystemExit("Rollback path escapes the manual root or uses an alias")
    if not source.is_file() or target.exists():
        skipped += 1
        continue
    with source.open("rb") as handle:
        if hashlib.file_digest(handle, "sha256").hexdigest() != item["sha256"]:
            raise SystemExit("Rollback source content changed: " + str(source))
    # Windows rename refuses to overwrite. Unix hardlink then unlink also
    # cannot overwrite; both paths are on the same manual filesystem.
    if os.name == "nt":
        os.rename(source, target)
    else:
        os.link(source, target)
        source.unlink()
print("ROLLBACK_DONE; skipped:", skipped)
"""


def sha256(path: pathlib.Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_plan(plan: pathlib.Path) -> list[tuple[str, str]]:
    rows = []
    for line in plan.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        old, new = line.split("\t")
        rows.append((old, new))
    return rows


def main() -> int:
    ap = argparse.ArgumentParser(description="执行手册改名方案(默认演练)")
    ap.add_argument("--root", required=True, help="手册库根目录")
    ap.add_argument("--plan", required=True, help="rename_manuals.py 生成的 TSV")
    ap.add_argument("--backup", required=True, help="清单与回滚脚本的存放目录")
    ap.add_argument("--execute", action="store_true", help="真正改名(默认只演练)")
    args = ap.parse_args()

    root = pathlib.Path(args.root).resolve()
    plan_path = pathlib.Path(args.plan).resolve()
    backup = pathlib.Path(args.backup).resolve()
    rows = load_plan(plan_path)
    if not rows:
        print("方案为空,无需处理")
        return 0

    # 前置校验:源文件都在、目标都不存在
    missing = [old for old, _ in rows if not (root / old).is_file()]
    conflicts = [new for _, new in rows if (root / new).exists()]
    if missing or conflicts:
        print("!! 前置校验失败")
        for item in missing[:10]:
            print("  缺失源文件:", item)
        for item in conflicts[:10]:
            print("  目标已存在:", item)
        return 1
    print(f"前置校验通过:{len(rows)} 条,源文件齐全,目标均不存在")

    backup.mkdir(parents=True, exist_ok=True)
    manifest = {
        "root": str(root),
        "entries": [
            {"old": old, "new": new,
             "sha256": sha256(root / old), "size": (root / old).stat().st_size}
            for old, new in rows
        ],
    }
    (backup / "rename-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    rollback = ["#!/bin/bash", "set -euo pipefail", f'cd "{root}"',
                "# 逆序改回;仅在目标存在且源不存在时执行"]
    for old, new in reversed(rows):
        rollback.append(
            f'[ -f "{new}" ] && [ ! -e "{old}" ] && mv -n "{new}" "{old}" || true')
    rollback.append("echo ROLLBACK_DONE")
    script = backup / "rollback.sh"
    script.write_text("\n".join(rollback) + "\n", encoding="utf-8")
    os.chmod(script, 0o755)
    if os.name != "nt":
        subprocess.run(["bash", "-n", str(script)], check=True)
    portable = backup / "rollback.py"
    portable.write_text(_PORTABLE_ROLLBACK, encoding="utf-8")
    compile(_PORTABLE_ROLLBACK, str(portable), "exec")
    print(f"已生成清单与回滚脚本:{backup}")

    if not args.execute:
        print("(--演练,未执行改名;确认后加 --execute)")
        return 0

    done, skipped = 0, []
    for old, new in rows:
        src, dst = root / old, root / new
        if dst.exists():
            skipped.append((old, new, "目标已存在"))
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        os.rename(src, dst)
        if sha256(dst) != manifest["entries"][done]["sha256"]:
            raise SystemExit(f"!! 内容变化: {new}")
        done += 1

    print(f"完成改名 {done} 个;跳过 {len(skipped)} 个")
    for old, new, reason in skipped:
        print(f"  跳过({reason}): {old} -> {new}")
    print("下一步:跑一次增量索引,让旧路径行被删除、新路径重新入库")
    return 0


if __name__ == "__main__":
    sys.exit(main())
