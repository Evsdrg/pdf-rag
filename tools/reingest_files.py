# -*- coding: utf-8 -*-
"""按清单定向重提取指定文件(走 ingest 正常入口,不改并发/配置)。

    uv run python tools/reingest_files.py --list affected_files.txt

清单是一行一个**相对路径**(相对 `config.PDF_ROOT`),空行忽略。

为什么需要它:shell 的 `$(cat list.txt)` 会按空白拆词,含空格的路径
(如 `Tastek LTE-EC71X ...`)被拆成多个参数,`--force` 收不到有效路径
就退化成**全量重建**(实测踩过,跑半小时才发现)。这里用 Python 读清单,
路径保持完整。

`--only` 只处理明确列出的文件,不会扫描或清理其他来源。
"""
import argparse
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend import ingest                              # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser(description="按清单定向重提取")
    ap.add_argument("--list", required=True, help="相对路径清单,一行一个")
    args = ap.parse_args()

    path = pathlib.Path(args.list)
    files = [line.strip() for line in path.read_text(encoding="utf-8").splitlines()
             if line.strip()]
    if not files:
        # 空清单没有目标文件,拒绝启动空任务。
        raise SystemExit("清单为空:拒绝执行")

    print(f"待重提取 {len(files)} 个文件", flush=True)
    ingest.acquire_lock()
    try:
        ingest._run(argparse.Namespace(rebuild=False, force=None, only=files,
                                       rebuild_vectors=None, rebuild_fts=False,
                                       drop_old_vectors=False))
    finally:
        ingest.release_lock()
    print("定向重提取结束", flush=True)


if __name__ == "__main__":
    main()
