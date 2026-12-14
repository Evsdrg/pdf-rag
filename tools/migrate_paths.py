# -*- coding: utf-8 -*-
"""按重命名方案批量迁移索引内的 `file` / `category` 与对应 `uid`,无需重新嵌入。

仅在手册库目录重组或批量改名(文件内容未变)时使用:
  1. 校验主表与向量分区内所有待迁移行的 uid 都可确定性映射到新路径的 uid;
  2. 原地重写主表 chunks 与各向量分区表的 file / category / uid;
  3. 重建 FTS 与向量索引并清理旧版本,同时刷新实体快照(若存在)。

    uv run python tools/migrate_paths.py --plan /path/to/rename_plan.tsv --dry-run
    uv run python tools/migrate_paths.py --plan /path/to/rename_plan.tsv --execute
"""
from __future__ import annotations

import argparse
import pathlib
import sys
from collections import defaultdict
from datetime import timedelta

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import lancedb  # noqa: E402
import pyarrow as pa  # noqa: E402

from backend import config, ingest, vecstore  # noqa: E402


def load_plan(plan_path: pathlib.Path) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for line in plan_path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        old, new = line.split("\t")
        old_n = old.replace("\\", "/")
        new_n = new.replace("\\", "/")
        if old_n in mapping:
            raise ValueError(f"方案中存在重复源路径: {old_n}")
        mapping[old_n] = new_n
    return mapping


def _category_of(rel: str) -> str:
    return rel.split("/", 1)[0] if "/" in rel else ""


def build_uid_map(rows: list[dict], mapping: dict[str, str]) -> dict[str, str]:
    """按 (file, page) 内块序反推 seq 并生成新路径对应的 uid。"""
    by_page: dict[tuple[str, int], list[str]] = defaultdict(list)
    for row in rows:
        file_val = row["file"]
        if file_val in mapping:
            by_page[(file_val, int(row["page"]))].append(row["uid"])

    uid_map: dict[str, str] = {}
    for (old_file, page), uids in by_page.items():
        new_file = mapping[old_file]
        old_to_seq = {vecstore.make_uid(old_file, page, seq): seq for seq in range(len(uids))}
        for old_uid in uids:
            seq = old_to_seq.get(old_uid)
            if seq is None:
                raise ValueError(f"uid 无法匹配确定性块序: {old_file} p{page} ({old_uid})")
            uid_map[old_uid] = vecstore.make_uid(new_file, page, seq)
    return uid_map


def _rewrite_table(arrow_tbl: pa.Table, mapping: dict[str, str], uid_map: dict[str, str]) -> tuple[pa.Table, int]:
    """生成更新后的 Arrow 表,保持原 schema 与列顺序不变。"""
    files = arrow_tbl["file"].to_pylist()
    cats = arrow_tbl["category"].to_pylist()
    uids = arrow_tbl["uid"].to_pylist()
    changed = 0
    for i, old_file in enumerate(files):
        new_file = mapping.get(old_file)
        if new_file is None:
            continue
        new_uid = uid_map.get(uids[i])
        if new_uid is None:
            raise ValueError(f"向量分区存在主表未知 uid: {uids[i]} ({old_file})")
        files[i] = new_file
        cats[i] = _category_of(new_file)
        uids[i] = new_uid
        changed += 1

    replacements = {
        "file": pa.array(files, type=arrow_tbl.schema.field("file").type),
        "category": pa.array(cats, type=arrow_tbl.schema.field("category").type),
        "uid": pa.array(uids, type=arrow_tbl.schema.field("uid").type),
    }
    out = arrow_tbl
    for name, arr in replacements.items():
        idx = out.schema.get_field_index(name)
        out = out.set_column(idx, out.schema.field(name), arr)
    return out, changed


def migrate(db_path: pathlib.Path, mapping: dict[str, str], *, execute: bool = False) -> dict:
    db = lancedb.connect(str(db_path))
    names = vecstore.table_names(db)
    if "chunks" not in names:
        raise SystemExit("主表 chunks 不存在")

    chunks_tbl = db.open_table("chunks")
    chunks_arrow = chunks_tbl.to_arrow()
    rows = chunks_tbl.search().select(["uid", "file", "page"]).limit(chunks_tbl.count_rows()).to_arrow().to_pylist()
    uid_map = build_uid_map(rows, mapping)
    new_chunks, main_changed = _rewrite_table(chunks_arrow, mapping, uid_map)

    part_names = [n for n in names if n.startswith("vec_") and n != vecstore.META_TABLE]
    part_updates: list[tuple[str, pa.Table, int, bool]] = []
    for pname in part_names:
        part = db.open_table(pname)
        has_idx = vecstore.has_vector_index(part)
        new_part, pchanged = _rewrite_table(part.to_arrow(), mapping, uid_map)
        part_updates.append((pname, new_part, pchanged, has_idx))

    summary = {
        "main_rows": chunks_arrow.num_rows,
        "main_changed": main_changed,
        "partitions": {p: {"rows": tbl.num_rows, "changed": ch} for p, tbl, ch, _ in part_updates},
    }
    if not execute:
        return summary

    new_chunks_tbl = db.create_table("chunks", data=new_chunks, mode="overwrite")
    ingest.ensure_fts_index(new_chunks_tbl, replace=True)
    new_chunks_tbl.optimize(cleanup_older_than=timedelta(minutes=ingest.AUTO_OPTIMIZE_KEEP_MINUTES))

    for pname, new_part, _, has_idx in part_updates:
        part_tbl = db.create_table(pname, data=new_part, mode="overwrite")
        if has_idx:
            vecstore.ensure_vector_index(part_tbl, replace=True)
        part_tbl.optimize(cleanup_older_than=timedelta(minutes=ingest.AUTO_OPTIMIZE_KEEP_MINUTES))

    ingest._refresh_entity_snapshot(new_chunks_tbl)
    return summary


def main() -> int:
    ap = argparse.ArgumentParser(description="按重命名方案迁移索引路径与 uid(免重算向量)")
    ap.add_argument("--plan", required=True, help="旧相对路径<TAB>新相对路径 的 TSV 文件")
    ap.add_argument("--db", default=config.DB_PATH, help="LanceDB 目录路径(默认 config.DB_PATH)")
    ap.add_argument("--execute", action="store_true", help="真正写入(默认只演练校验)")
    args = ap.parse_args()

    mapping = load_plan(pathlib.Path(args.plan))
    summary = migrate(pathlib.Path(args.db), mapping, execute=args.execute)
    mode = "已执行" if args.execute else "演练校验"
    print(f"[{mode}] 主表: {summary['main_changed']}/{summary['main_rows']} 行将/已更新")
    for pname, info in summary["partitions"].items():
        print(f"  分区 {pname}: {info['changed']}/{info['rows']} 行将/已更新")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
