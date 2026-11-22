"""汇总后端日志里的被动检索计时。

数据来源是 `retrieval.search` 每次真实检索写入的 `retrieval_timing {json}` 行。
本工具只读日志,不连接服务、不调用模型、不写任何数据。

    python tools/timing_report.py                       # 默认读 logs/backend.log
    python tools/timing_report.py --log /path/to.log
    python tools/timing_report.py --include-cached      # 连结果缓存命中一起统计

口径:
* 默认排除 `cached=true`(结果缓存命中,约 0.3ms),否则会拉低真实检索耗时。
* 分阶段统计只在该阶段实际出现时计入分母,不会把未执行当作 0ms。
* 输出不含查询文本、文件名或正文;日志本身也不含这些内容。
"""
import argparse
import json
import statistics
from pathlib import Path

MARKER = "retrieval_timing "
STAGES = ("result_cache_lookup", "fts", "substring", "vector", "structured",
          "candidate_finalize", "rerank", "result_render")


def parse_records(lines, include_cached: bool) -> list[dict]:
    records = []
    for line in lines:
        index = line.find(MARKER)
        if index < 0:
            continue
        try:
            record = json.loads(line[index + len(MARKER):].strip())
        except ValueError:
            continue
        if not include_cached and record.get("cached"):
            continue
        records.append(record)
    return records


def percentile(values: list[float], fraction: float) -> float:
    ordered = sorted(values)
    if not ordered:
        return 0.0
    position = min(len(ordered) - 1, int(round(fraction * (len(ordered) - 1))))
    return ordered[position]


def summarize(records: list[dict]) -> dict:
    totals = [r["total_ms"] for r in records if isinstance(r.get("total_ms"), (int, float))]
    summary = {
        "requests": len(records),
        "total_ms": {
            "p50": round(statistics.median(totals), 1) if totals else None,
            "p95": round(percentile(totals, 0.95), 1) if totals else None,
            "max": round(max(totals), 1) if totals else None,
        },
        "stages": {},
        "by_mode": {},
        "degraded": sum(1 for r in records if r.get("degraded")),
        "upstream": {},
    }
    for stage in STAGES:
        values = [r["stages_ms"][stage] for r in records
                  if isinstance((r.get("stages_ms") or {}).get(stage), (int, float))]
        if values:
            summary["stages"][stage] = {
                "n": len(values),
                "p50": round(statistics.median(values), 1),
                "p95": round(percentile(values, 0.95), 1),
            }
    groups: dict[str, list[float]] = {}
    for record in records:
        key = f"{record.get('mode')}/rerank={bool(record.get('rerank'))}/structured={bool(record.get('structured'))}"
        if isinstance(record.get("total_ms"), (int, float)):
            groups.setdefault(key, []).append(record["total_ms"])
    for key, values in sorted(groups.items()):
        summary["by_mode"][key] = {
            "n": len(values),
            "p50": round(statistics.median(values), 1),
            "p95": round(percentile(values, 0.95), 1),
        }
    for operation in ("embeddings", "rerank"):
        items = [r["upstream"][operation] for r in records
                 if isinstance((r.get("upstream") or {}).get(operation), dict)]
        if items:
            summary["upstream"][operation] = {
                "calls": sum(i.get("calls") or 0 for i in items),
                "attempts": sum(i.get("attempts") or 0 for i in items),
                "retries": sum(i.get("retries") or 0 for i in items),
                "elapsed_p50": round(statistics.median(
                    [i.get("elapsed_ms") or 0 for i in items]), 1),
            }
    return summary


def main():
    parser = argparse.ArgumentParser(description="汇总被动检索计时日志")
    parser.add_argument("--log", default=str(Path(__file__).resolve().parent.parent / "logs" / "backend.log"))
    parser.add_argument("--include-cached", action="store_true",
                        help="把结果缓存命中也计入(默认排除)")
    parser.add_argument("--json", default="", help="把汇总写入该 JSON 文件")
    args = parser.parse_args()

    path = Path(args.log)
    if not path.is_file():
        raise SystemExit(f"日志不存在: {path}")
    with path.open("r", encoding="utf-8", errors="ignore") as handle:
        records = parse_records(handle, args.include_cached)
    if not records:
        print("未找到 retrieval_timing 记录。确认运行的是含计时日志的版本,且已有真实检索。")
        return
    summary = summarize(records)
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    if args.json:
        Path(args.json).write_text(json.dumps(summary, ensure_ascii=False, indent=1) + "\n",
                                   encoding="utf-8")
        print(f"结果已写入 {args.json}")


if __name__ == "__main__":
    main()
