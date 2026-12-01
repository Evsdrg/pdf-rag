# -*- coding: utf-8 -*-
"""把外部 OCR 结果写进索引(主表 + 当前向量分区),用于纯图像 PDF。

常规提取对没有文本层的扫描件会判定「无文本」跳过,索引里没有它的行。这类文件
只能先由外部 OCR 服务识别,再单独写入。

    # 1) 拿到逐页文本,存成 {"页码": "文本"} 的 JSON(页码从 1 开始)
    #    以及该 PDF 的 md5
    uv run python tools/ingest_ocr_text.py \
        --file "07_接口与逻辑/FS8025B_xxx.pdf" \
        --pages ocr_pages.json --md5-file ocr_md5.txt

    # 2) 只演练:报告将写入多少页、多少字符,不动索引
    ... --dry-run

只写这一个文件的行(按 `file` 先删后插),不影响其它文件。
"""
import argparse
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend import config, ingest, vecstore           # noqa: E402

MIN_PAGE_CHARS = 20


def main() -> None:
    ap = argparse.ArgumentParser(description="把外部 OCR 文本写入索引")
    ap.add_argument("--file", required=True, help="相对 config.PDF_ROOT 的路径")
    ap.add_argument("--pages", required=True, help='{"1": "文本", ...} 的 JSON')
    ap.add_argument("--md5-file", required=True, help="该 PDF 的 md5 文本")
    ap.add_argument("--md5", default=None, help="直接给 md5,免去 --md5-file")
    ap.add_argument("--min-chars", type=int, default=MIN_PAGE_CHARS,
                    help=f"低于此字数的页跳过(默认 {MIN_PAGE_CHARS})")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    rel = args.file.replace("\\", "/")
    if pathlib.Path(rel).is_absolute():
        raise SystemExit("--file 要用相对路径(索引里的 file 字段是相对路径)")

    pages = json.loads(pathlib.Path(args.pages).read_text(encoding="utf-8"))
    md5 = args.md5 or pathlib.Path(args.md5_file).read_text(encoding="utf-8").strip()
    if not md5:
        raise SystemExit("md5 为空")

    pairs, dropped = [], []
    for key in sorted(pages, key=int):
        text = (pages[key] or "").strip()
        if len(text) < args.min_chars:
            dropped.append((key, len(text)))
            continue
        pairs.append((text, int(key)))
    if not pairs:
        raise SystemExit("没有可用的 OCR 文本")

    print(f"{rel}")
    print(f"  待写入 {len(pairs)} 页,共 {sum(len(t) for t, _ in pairs)} 字符")
    if dropped:
        print(f"  跳过 {len(dropped)} 页(文本过短): "
              f"{', '.join(f'p{k}({n}字)' for k, n in dropped[:8])}")

    meta = ingest.parse_meta(rel, str(pathlib.PurePosixPath(rel).parent))
    print(f"  元数据: model={meta.get('model_no') or '(空)'} "
          f"title={meta.get('title') or '(空)'}")

    if args.dry_run:
        print("  (--dry-run,未写索引)")
        return

    n_batches = [0]
    emb = ingest.embed_file(rel, pairs, n_batches)
    print(f"  嵌入完成 {len(emb)} 条,{n_batches[0]} 批")

    main_rows, vec_rows = ingest._rows_from_embedding(emb, rel, md5, meta)

    import lancedb                                      # 延迟导入,演练不必加载
    db = lancedb.connect(config.DB_PATH)
    table = db.open_table("chunks")
    before = table.count_rows()
    esc = ingest.esc_file(rel)
    if rel in ingest._table_files(table):
        table.delete(f"file = '{esc}'")
    table.add(main_rows)
    table.create_fts_index("text", replace=True)
    print(f"  主表: {before} -> {table.count_rows()} 行(写入 {len(main_rows)})")

    slug = vecstore.current_slug()
    part = db.open_table(vecstore.partition_table_name(slug))
    pbefore = part.count_rows()
    if rel in ingest._table_files(part):
        part.delete(f"file = '{esc}'")
    part.add(vec_rows)
    vecstore.upsert_partition_meta(db, slug, blocks=part.count_rows())
    vecstore.ensure_vector_index(part, replace=True)
    print(f"  向量分区: {pbefore} -> {part.count_rows()} 行(写入 {len(vec_rows)})")
    ingest._auto_optimize([("chunks", table), (slug, part)])
    ingest._refresh_entity_snapshot(table)
    print("  完成。索引健康里的 FILES_SKIPPED 应随之消失")


if __name__ == "__main__":
    main()
