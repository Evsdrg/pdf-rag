# -*- coding: utf-8 -*-
"""索引维护:合并碎片 + 清理历史版本。

增量索引每跑一次都会留下若干新版本(LanceDB 的 MVCC)。长期累积后磁盘占用
会远超真实数据 —— 本仓库实测:8561 块真实数据约 26 MB,而目录 248 MB /
517 个版本 / 1457 个文件,即约 9 倍的开销,同时查询要扫更多碎片。

**不改变任何一行数据**,只是合并小文件、丢掉不再被引用的旧版本。

    uv run python tools/compact_index.py              # 清理 1 小时前的旧版本
    uv run python tools/compact_index.py --dry-run    # 只看现状,不动
    uv run python tools/compact_index.py --keep-hours 24

**主表与当前向量分区都要整理。** 实测膨胀几乎全在向量分区:某次主表
106 MB、向量分区 1.6 GB(真实向量约 106 MB)。只优化 `chunks` 会看起来
"整理过了"却几乎不释放空间,所以这里同时处理当前模型的分区表。

注意:清理会有极短窗口内旧版本不可读,但服务侧按版本号校验句柄
(见 backend/main.py 与 server.py 的 _TABLE_VERSION),会自动重开最新版本;
清理完仍建议重启后端,让它在最新版本上重新持有句柄。

实现用 `Table.optimize()` —— 等价的 `compact_files()` / `cleanup_old_versions()`
会走 `to_lance()`,在没装 `pylance` 的纯 lancedb 环境里直接 ImportError。
"""
import argparse
import pathlib
import sys
import time
from datetime import timedelta

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import lancedb                                          # noqa: E402
from backend import config, vecstore                    # noqa: E402

TABLE = "chunks"


def target_tables(db) -> list[str]:
    """要整理的物理表:主表 + 当前模型分区 + 分区元数据表(存在才处理)。"""
    names = [TABLE, vecstore.partition_table_name(vecstore.current_slug()), vecstore.META_TABLE]
    existing = set(vecstore.table_names(db))
    return [n for n in names if n in existing]


def stats(path: pathlib.Path) -> tuple[int, int, float]:
    """返回 (文件数, 目录 MB, 主表版本号)。目录体积是整库共享的,不是单表。"""
    files = [p for p in path.rglob("*") if p.is_file()]
    mb = sum(p.stat().st_size for p in files) / 1048576
    t = lancedb.connect(str(path)).open_table(TABLE)
    return len(files), mb, t.version


def snapshot(db) -> dict:
    """每个目标表的行数/版本/索引,用于整理后校验数据未被改动。"""
    out = {}
    for name in target_tables(db):
        table = db.open_table(name)
        out[name] = {
            "rows": table.count_rows(),
            "version": table.version,
            "indices": [i.name for i in table.list_indices()],
        }
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description="合并索引碎片并清理历史版本")
    ap.add_argument("--dry-run", action="store_true", help="只报告现状,不做修改")
    ap.add_argument("--keep-hours", type=float, default=1.0,
                    help="保留最近多少小时内的版本(默认 1;0 = 彻底清理)")
    args = ap.parse_args()

    path = pathlib.Path(config.DB_PATH)
    db = lancedb.connect(str(path))
    before = snapshot(db)
    f0, mb0, v0 = stats(path)
    print(f"  现状: {f0} 个文件, {mb0:.0f} MB, 主表版本 {v0}")
    for name, info in before.items():
        print(f"    {name}: {info['rows']} 行, 版本 {info['version']}, "
              f"索引 {info['indices']}")
    if args.dry_run:
        print("  (--dry-run,未做修改)")
        return

    t0 = time.time()
    print(f"  合并碎片并清理 {args.keep_hours}h 前的旧版本 ...", flush=True)
    for name in before:
        table = db.open_table(name)
        print(f"    优化 {name} ...", end=" ", flush=True)
        started = time.time()
        table.optimize(cleanup_older_than=timedelta(hours=args.keep_hours))
        print(f"{time.time() - started:.0f}s", flush=True)

    after = snapshot(lancedb.connect(str(path)))
    f1, mb1, v1 = stats(path)
    print(f"\n  结果: {f1} 个文件, {mb1:.0f} MB ({mb1 - mb0:+.0f} MB), "
          f"主表版本 {v1}")
    problems = []
    for name, info in after.items():
        print(f"    {name}: {info['rows']} 行, 版本 {info['version']}, "
              f"索引 {info['indices']}")
        old = before.get(name)
        if old and info["rows"] != old["rows"]:
            problems.append(f"{name} 行数变了({old['rows']} -> {info['rows']})")
        if name != vecstore.META_TABLE and not info["indices"]:
            problems.append(f"{name} 索引丢失")
    if problems:
        for item in problems:
            print(f"!! {item}")
        raise SystemExit("!! 数据被动过,请从备份恢复")
    print("  行数与索引均完好 ✓(清理完建议重启后端)")


if __name__ == "__main__":
    main()
