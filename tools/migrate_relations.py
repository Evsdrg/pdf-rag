"""离线迁移关系评测 v2 锚点。只读显式指定的本地 chunks 快照，不读部署配置。"""
import argparse
from collections import defaultdict
from copy import deepcopy
from functools import lru_cache
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import eval_relations as er  # noqa: E402


def _errors(dataset, table):
    errors = defaultdict(list)
    for message, qid in er.validate(dataset, table):
        errors[qid].append(message)
    return errors


def _sources(table):
    """仅扫描元数据；候选块正文按文件读取，不把整库正文载入内存。"""
    rows = table.search().select(["file", "md5", "model_no"]).limit(table.count_rows()).to_list()
    sources = defaultdict(set)
    metadata = {}
    for row in rows:
        key = row["md5"], row["model_no"]
        if metadata.setdefault(row["file"], key) != key:
            raise ValueError(f"同一索引路径存在不同原件摘要或型号: {row['file']}")
        sources[key].add(row["file"])
    return sources, sorted(metadata)


def _old_anchor(target, forbidden, old_files, old_chunks):
    """仅对已经通过旧索引正式校验的题调用。反例旧格式只标到页，不能取首块。"""
    file, _ = er.resolve_file(old_files, target["file"])
    rows = old_chunks(file)
    if forbidden and "evidence" not in target:
        matches = [r for r in rows if r["page"] + 1 == target["page"]
                   and er.has_all(r["text"], target["literals"])]
        if len(matches) != 1:
            return False
        row = matches[0]
        if target.get("model_no", row["model_no"]) != row["model_no"]:
            return False
        target.update(model_no=row["model_no"], evidence={"chunk_id": row["uid"], "index_md5": row["md5"]})
    else:
        row = er.bound_chunk(target, rows, forbidden=forbidden)
        if row is None:
            return False
    target["evidence"]["chunk_sha256"] = er.chunk_sha256(row["text"])
    return True


def _relocate(target, forbidden, sources, chunks, old_files, old_chunks):
    ref = target.get("evidence", {})
    report = {"file": target["file"], "page": target["page"], "old_chunk_id": ref.get("chunk_id"),
              "anchor_source": "dataset" if "chunk_sha256" in ref else "missing", "candidates": []}
    if old_files is not None:
        if not _old_anchor(target, forbidden, old_files, old_chunks):
            return {**report, "reason": "old_chunk_not_unique"}
        report["old_chunk_id"] = target["evidence"]["chunk_id"]
        if report["anchor_source"] == "missing":
            report["anchor_source"] = "trusted_old_index"
        ref = target["evidence"]

    key = ref.get("index_md5"), target.get("model_no")
    if not all(isinstance(value, str) and value.strip() for value in (*key, ref.get("chunk_id"), target["file"])):
        return {**report, "reason": "missing_source_identity"}
    # 无旧摘要时也可展示同原件、型号、物理页的新块，但新块绝不能自证旧正文。
    for file in sorted(sources.get(key, ())):
        for row in chunks(file):
            if row["page"] + 1 != target["page"]:
                continue
            digest = er.chunk_sha256(row["text"])
            if "chunk_sha256" in ref and ref["chunk_sha256"] != digest:
                continue
            report["candidates"].append({"file": file, "model_no": row["model_no"], "index_md5": row["md5"],
                                         "chunk_id": row["uid"], "chunk_sha256": digest})
    if "chunk_sha256" not in ref:
        return {**report, "reason": "missing_old_chunk_sha256"}
    if not report["candidates"]:
        return {**report, "reason": "no_match"}
    if len(report["candidates"]) != 1:
        return {**report, "reason": "ambiguous"}
    match = report["candidates"][0]
    # 不更改原件摘要、页号、偏移、条件、隔离状态或来源策略。
    target["file"] = match["file"]
    ref["chunk_id"] = match["chunk_id"]
    return report


def migrate(dataset: dict, table, trusted_old_table=None) -> tuple[dict, dict]:
    """按题原子迁移；不完整的题保留原标注，整个草稿禁止正式评分。"""
    if dataset.get("version") != 2 or "migration_pending_review" in dataset:
        raise ValueError("只接受非待复核的 v2 原标注；v1 不能自动补造 v2 证据")
    sources, _ = _sources(table)
    chunks = lru_cache(maxsize=16)(lambda file: er.file_chunks(table, file))
    old_files, old_chunks, old_errors = None, None, {}
    if trusted_old_table is not None:
        _, old_files = _sources(trusted_old_table)
        old_chunks = lru_cache(maxsize=16)(lambda file: er.file_chunks(trusted_old_table, file))
        old_errors = _errors(dataset, trusted_old_table)

    draft = deepcopy(dataset)
    records = []
    for question in draft["questions"]:
        qid = question["id"]
        record = {"id": qid, "old_errors": old_errors.get(qid, []), "targets": [], "forbidden_variants": []}
        records.append(record)
        if not record["old_errors"]:
            for field in ("targets", "forbidden_variants"):
                for target in question.get(field, []):
                    record[field].append(_relocate(target, field == "forbidden_variants", sources, chunks,
                                                   old_files, old_chunks))

    errors = _errors(draft, table)
    pending = []
    for i, record in enumerate(records):
        record["validation_errors"] = errors.get(record["id"], [])
        unresolved = any("reason" in item for item in record["targets"] + record["forbidden_variants"])
        if record["old_errors"] or record["validation_errors"] or unresolved:
            draft["questions"][i] = deepcopy(dataset["questions"][i])
            pending.append(record["id"])
            record["status"] = "review"
        else:
            record["status"] = "validated"
    if pending:
        draft["migration_pending_review"] = pending
    return draft, {"pending_review": pending, "quarantined_questions": er.quarantined_questions(dataset),
                   "questions": records}


def _open_index(path: Path):
    # 只允许现存的本地目录。先检查再连接，不能因参数拼错而新建空数据库。
    path = path.resolve(strict=True)
    if not (path / "chunks.lance").is_dir():
        raise ValueError(f"不是含 chunks 的本地 LanceDB 目录: {path}")
    import lancedb
    table = lancedb.connect(str(path)).open_table("chunks")
    table.checkout(table.version)
    return table


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=er.DATASET)
    parser.add_argument("--index", type=Path, required=True, help="目标本地 LanceDB 快照目录")
    parser.add_argument("--trusted-old-index", type=Path, help="由操作者确认与旧标注一致的可信本地快照")
    parser.add_argument("--output", type=Path, required=True, help="新的 v2 题集或待复核草稿")
    parser.add_argument("--review", type=Path, required=True, help="新的逐题 JSON 复核清单")
    args = parser.parse_args(argv)
    er.block_network()
    try:
        outputs = (args.output, args.review)
        if args.output.resolve() == args.review.resolve() or any(os.path.lexists(p) for p in outputs):
            raise ValueError("输出和清单须为不同的新文件，不允许覆盖")
        if any(p.resolve().is_relative_to(index.resolve()) for p in outputs
               for index in (args.index, args.trusted_old_index) if index):
            raise ValueError("输出和清单不能放在索引目录内")
        dataset = er.load_dataset(args.dataset)
        old = _open_index(args.trusted_old_index) if args.trusted_old_index else None
        draft, report = migrate(dataset, _open_index(args.index), old)
        for path, value in ((args.review, report), (args.output, draft)):
            with path.open("x", encoding="utf-8") as out:
                json.dump(value, out, ensure_ascii=False, indent=2)
                out.write("\n")
    except (OSError, ValueError, KeyError, TypeError, RuntimeError) as exc:
        print(f"迁移失败: {exc}", file=sys.stderr)
        return 2
    print(f"共 {len(report['questions'])} 题，待复核 {len(report['pending_review'])} 题，清单: {args.review}")
    return 1 if report["pending_review"] else 0


if __name__ == "__main__":
    sys.exit(main())
