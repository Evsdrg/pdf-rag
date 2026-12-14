"""检索评测:保留历史字面值指标,另报文件身份约束的片段与整页命中。

    recall@k             期望文件是否出现在 top-k
    snippet@k            任意片段是否含答案字面值(历史口径,不验证文件身份)
    grounded_snippet@k   期望文件的片段是否含答案字面值
    grounded_page@k      期望文件命中整页的索引文本是否含答案字面值

用法:
    python eval_retrieval.py                          # mixed + rerank, k=5
    python eval_retrieval.py --mode fts --no-rerank    # 无模型对照
    python eval_retrieval.py --mode fts --no-rerank --structured
    python eval_retrieval.py --json before.json
"""
import argparse
import json
import re
from pathlib import Path
from unittest.mock import patch

import lancedb

from backend import config, retrieval
from tools import timing_report

ROOT = Path(__file__).resolve().parent


def load_queries(dataset: Path | None = None) -> list[dict]:
    p = dataset or ROOT / "eval_queries.json"
    rows = json.loads(p.read_text(encoding="utf-8"))
    if not isinstance(rows, list) or not rows:
        raise ValueError("题集必须是非空数组")
    for row in rows:
        if (not isinstance(row, dict) or not isinstance(row.get('query'), str) or not row['query'].strip()
                or not isinstance(row.get('expect'), list) or not row['expect']
                or not isinstance(row.get('must_contain', []), list)
                or not all(isinstance(s, str) and s.strip() for s in row['expect'] + row.get('must_contain', []))):
            raise ValueError("每题需要 query、非空 expect 文件列表和可选的 must_contain 词表")
    return rows


def _basename(path: str) -> str:
    """取文件名,同时认 / 和 \\ 两种分隔符。

    历史数据里 expect 存的是 Windows 反斜杠路径(早期索引在 Windows 上构建),
    而 os.path.basename 在 Linux 上不把 \\ 当分隔符 —— 取出来的仍是整串
    "06_天线\\xxx.PDF",永远匹配不上,43/55 条查询被误判为失败(实测 recall
    被低估成 22%,真实值 100%)。
    """
    return re.split(r"[\\/]", path)[-1].lower()


def _hit(files: list[str], expect: str) -> bool:
    """按文件名匹配,而不是完整相对路径。

    类别目录会被重组(实测 TPS55289 手册从 04_电源管理 移到 17_升降压DC-DC),
    用完整路径断言会把"检索其实找对了"误判成失败。文档身份是文件名。
    """
    exp = _basename(expect)
    return any(exp in _basename(f) for f in files)


def _norm_sep(s: str) -> str:
    """归一化分隔符:PDF 提取时下标常丢失,同一写法在库里有歧义
    ("500 Ω" / "500Ω" / "500\\nΩ",以及 "VDD_APC" / "VDD APC")。"""
    return re.sub(r"[\s_]+", "", s)


def _snippet_ok(snippet: str, must: list[str]) -> list[str]:
    """返回片段中**缺失**的答案字面值;空列表表示全部命中。分隔符宽容。"""
    return [m for m in must if m not in snippet and _norm_sep(m) not in _norm_sep(snippet)]


def _search_for_scoring(table, query, *, legacy_snippet, **kwargs):
    """旧片段取自每页得分最高的块，不一定是首个命中块或 snippet_ref 所在块。"""
    if not legacy_snippet:
        return retrieval.search(table, query, **kwargs)

    # 只在独立评测进程的这次查询中旁观最终渲染。原检索结果、证据引用和重排输入不变。
    render = retrieval._build_results
    prefixes = {}

    def capture(picked, cands, *args, **options):
        hits = render(picked, cands, *args, **options)
        for hit in hits:
            key = (hit["file"], hit["page"] - 1)
            prefixes[key] = cands.rows[key]["text"][:400]
        return hits

    with patch.object(retrieval, "_build_results", capture):
        hits = retrieval.search(table, query, **kwargs)
    return [{"file": h["file"], "page": h["page"], "model_no": h["model_no"],
             "snippet": prefixes[h["file"], h["page"] - 1]} for h in hits]


def main(argv=None):
    ap = argparse.ArgumentParser(allow_abbrev=False)
    ap.add_argument("--k", type=int, default=5)
    ap.add_argument("--mode", default="mixed", choices=["mixed", "fts", "vector", "auto"])
    ap.add_argument("--dataset", type=Path, help="自定义 JSON 题集。线上模式仅使用获准外发的题集与索引")
    ap.add_argument("--structured", action="store_true",
                    help="启用无模型的实验性实体桥(默认关闭)")
    ap.add_argument("--rerank", action=argparse.BooleanOptionalAction, default=None,
                    help="强制启用/关闭重排；省略时 auto 按意图，其他模式开启")
    ap.add_argument("--page-peak-per-channel", action=argparse.BooleanOptionalAction, default=None,
                    help="本次评测按通道取同页最高分；--no-page-peak-per-channel 强制旧累加方式")
    ap.add_argument("--substring-bonus-rank", type=int, help="型号子串首条对应的名次，0–60，越小权重越高")
    ap.add_argument("--display-top-width", type=int, help="本次前两条展示宽度，0 禁用扩窗")
    ap.add_argument("--rerank-pool-floor", type=int, help="本次重排池下限")
    ap.add_argument("--rerank-pool-mult", type=int, help="本次重排池倍数")
    ap.add_argument("--legacy-snippet", action="store_true",
                    help="消融对照:片段退回旧行为(代表块的前 400 字符)")
    ap.add_argument("--json", default="", help="把结果写入该 JSON 文件")
    args = ap.parse_args(argv)
    if args.k < 1:
        ap.error("--k 必须为正整数")

    # 评测禁用结果缓存。只在当前进程临时覆盖，异常退出也不把实验参数带入下一次评测。
    tuning = ("page_peak_per_channel", "substring_bonus_rank", "display_top_width",
              "rerank_pool_floor", "rerank_pool_mult")
    overrides = {k: getattr(args, k) for k in tuning if getattr(args, k) is not None}
    with config.local_scope():
        try:
            config.override_local({"query_cache_ttl": 0, **overrides})
        except (TypeError, ValueError) as exc:
            ap.error(str(exc))
        effective = {k: config.get(k) for k in (*tuning, "snippet_width")}
        _evaluate(args, effective)


def _evaluate(args, effective):
    print("本次检索参数:", effective)
    if args.legacy_snippet:
        print("[消融] 仅用代表块 text[:400] 评分，不改变重排输入\n")

    queries = load_queries(args.dataset)
    db = lancedb.connect(config.DB_PATH)
    table = db.open_table("chunks")

    tot_recall = 0.0
    tot_s1 = 0
    tot_sk = 0
    tot_grounded_1 = 0
    tot_grounded_k = 0
    tot_page_k = 0
    n_degraded = 0
    degraded_paths: dict[str, int] = {}
    records = []
    timings = []
    row_count = table.count_rows()
    rerank = args.rerank if args.mode == "auto" or args.rerank is not None else True

    for q in queries:
        diag: dict = {}
        hits = _search_for_scoring(table, q["query"], legacy_snippet=args.legacy_snippet,
                                   top_k=args.k, mode=args.mode, rerank=rerank,
                                   structured=args.structured, diagnostics=diag)
        timings.append(retrieval._timing_record(diag, args.mode, rerank, args.structured))
        # 降级(嵌入/重排接口不可用)会显著影响排序质量,必须计入并上报 ——
        # 否则一次限流就能让分数无声下滑,把环境问题误读成代码退化。
        deg = diag.get("degraded") or []
        if deg:
            n_degraded += 1
            for d in deg:
                degraded_paths[d] = degraded_paths.get(d, 0) + 1
        got = [h["file"] for h in hits]
        # expect 列的是**等价文档**(同一颗料的多份手册都算对),彼此是"或"关系:
        # 命中任意一份即为满分。按"找到几份"计分会让 2 份手册的查询永远到不了 100%,
        # 从而把"命中了正确答案"误报成 50% 失败。
        recall = 1.0 if any(_hit(got, e) for e in q["expect"]) else 0.0
        tot_recall += recall

        must = q.get("must_contain", [])
        if must and hits:
            miss1 = _snippet_ok(hits[0]["snippet"], must)
            missk = min((_snippet_ok(h["snippet"], must) for h in hits), key=len)
        else:
            miss1, missk = list(must), list(must)
        s1 = bool(must) and not miss1
        sk = bool(must) and not missk
        tot_s1 += s1
        tot_sk += sk
        expected_hits = [hit for hit in hits if any(_hit([hit["file"]], e) for e in q["expect"])]
        grounded_1 = bool(must and hits and hits[0] in expected_hits and not miss1)
        grounded_k = bool(must) and any(not _snippet_ok(hit["snippet"], must) for hit in expected_hits)
        page_ok = False
        for hit in expected_hits:
            indexed_rows = table.search().where(
                "file = '" + hit["file"].replace("'", "''") + f"' AND page = {hit['page'] - 1}"
            ).select(["text"]).limit(row_count).to_list()
            if must and not _snippet_ok("\n".join(item["text"] for item in indexed_rows), must):
                page_ok = True
                break
        tot_grounded_1 += grounded_1
        tot_grounded_k += grounded_k
        tot_page_k += page_ok

        records.append({
            "query": q["query"], "source": q.get("source", "?"), "recall": recall,
            "snippet_at_1": s1, "snippet_at_k": sk, "degraded": deg,
            "grounded_snippet_at_1": grounded_1, "grounded_snippet_at_k": grounded_k,
            "grounded_page_at_k": page_ok,
            "search_ms": timings[-1]["total_ms"], "candidates": diag["counts"]["candidates"],
            "strategy": diag.get("strategy", {"mode": args.mode, "rerank": rerank}),
            "effective_tuning": diag.get("tuning", effective),
            "result_bytes": len(json.dumps(hits, ensure_ascii=False).encode()),
            "structured": diag.get("structured", {"enabled": args.structured, "status": "disabled"}),
            "missing_in_top1": miss1, "top1_file": hits[0]["file"] if hits else None,
            "top1_page": hits[0]["page"] if hits else None,
        })

        flag = "✓" if s1 else ("~" if sk else "✗")
        print(f"[recall {recall:.0%}] [{flag} 片段] {q['query']!r}")
        for h in hits[:args.k]:
            snippet_miss = _snippet_ok(h["snippet"], must) if must else []
            mark = "✓" if not snippet_miss else " "
            fname = re.split(r"[\\/]", h["file"])[-1]
            print(f"   {mark} {fname[:52]} (p{h['page']}, {h['model_no'] or '-'})")
        if must and miss1:
            print(f"      ↑ top-1 片段缺失: {miss1}")

    n = len(queries)
    by_src: dict[str, list] = {}
    for r in records:
        by_src.setdefault(r["source"], []).append(r)
    print(f"\n{'='*66}")
    structured_label = " + structured" if args.structured else ""
    print(f"文档级 recall@{args.k} ({args.mode}{structured_label})      : {tot_recall / n:.0%}")
    print(f"答案级 snippet@{args.k} (任一命中)        : {tot_sk / n:.0%}  ({tot_sk}/{n})")
    print(f"答案级 snippet@1  (top-1 即含答案)        : {tot_s1 / n:.0%}  ({tot_s1}/{n})")
    print(f"身份+答案 grounded_snippet@1/@{args.k}      : {tot_grounded_1}/{n} / {tot_grounded_k}/{n}")
    print(f"身份+整页 grounded_page@{args.k}           : {tot_page_k}/{n}")
    if len(by_src) > 1:
        print(f"{'-'*66}")
        print(f"{'来源':<8} {'条数':>4} {'recall':>8} {'snippet@k':>10} {'snippet@1':>10}")
        for src, rs in sorted(by_src.items()):
            m = len(rs)
            print(f"{src:<8} {m:>4} {sum(x['recall'] for x in rs)/m:>8.0%} "
                  f"{sum(x['snippet_at_k'] for x in rs)/m:>10.0%} "
                  f"{sum(x['snippet_at_1'] for x in rs)/m:>10.0%}")
    timing = timing_report.summarize(timings)
    print(f"检索耗时 (ms，含首查，不含整页核对): {timing['total_ms']}")
    if n_degraded:
        print(f"{'-'*66}")
        print(f"⚠ 降级 {n_degraded}/{n} 条查询({degraded_paths})")
        print("  接口不可用会拉低排序质量,该次结果不代表代码真实水平")
    print(f"{'='*66}")

    if args.json:
        Path(args.json).write_text(json.dumps({
            "k": args.k, "mode": args.mode, "structured": args.structured,
            "rerank": rerank,
            "legacy_snippet": args.legacy_snippet,
            "tuning": effective, "timing": timing,
            "recall": tot_recall / n, "snippet_at_k": tot_sk / n, "snippet_at_1": tot_s1 / n,
            "grounded_snippet_at_1": tot_grounded_1 / n, "grounded_snippet_at_k": tot_grounded_k / n,
            "grounded_page_at_k": tot_page_k / n,
            "degraded_queries": n_degraded, "degraded_paths": degraded_paths,
            "records": records,
        }, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"结果已写入 {args.json}")


if __name__ == "__main__":
    main()
