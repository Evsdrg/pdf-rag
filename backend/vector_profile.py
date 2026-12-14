"""在当前索引旁预建新的模型分区。仅 --build 会发送索引正文，不写运行配置。"""
import argparse
import json
import os
import re
import sys
from contextlib import redirect_stdout
from pathlib import Path

import httpx
import lancedb
import pyarrow as pa

from . import config, ingest, library, vecstore


# 仅供这个显式运行的 CLI 进程使用。不要从 vec_meta 或外来数据包读取请求地址。
_PROFILES = {
    'xfyun': {
        'embed_base_url': 'https://maas-api.cn-huabei-1.xf-yun.com/v2',
        'embed_model': 'xop3qwen8bembedding', 'embed_dimensions': 768,
        'embed_input_type_doc': '', 'embed_input_type_query': '',
        'embed_batch': 16, 'embed_workers': 1,
        'reranker_model': 'xop3qwen8breranker', 'rerank_pool_mult': 4, 'rerank_pool_floor': 24,
    },
}


def _valid_source_keys(table) -> bool:
    """旧库读查询允许两侧都没有 MD5，切换模型时不能据此证明版本相同。"""
    if not {'uid', 'md5'}.issubset(table.schema.names):
        return False
    seen = set()
    for row in library.scan_columns(table, ['uid', 'md5']):
        uid = row['uid']
        if not uid or uid in seen or not re.fullmatch(r'[0-9a-fA-F]{32}', row['md5'] or ''):
            return False
        seen.add(uid)
    return True


def inspect(db, profile: dict) -> dict:
    """不访问上游。不能仅凭分区同名、行数相同就认定新服务可用。"""
    if 'chunks' not in vecstore.table_names(db):
        raise ValueError('缺少 chunks 主表，请先建立索引')
    table = db.open_table('chunks')
    count = table.count_rows()
    keys_valid = count > 0 and _valid_source_keys(table)
    dim = profile['embed_dimensions']
    slug = vecstore.model_slug(profile['embed_model'], dim, profile['embed_input_type_doc'])
    metas = [m for m in vecstore.list_partitions(db) if m['slug'] == slug]
    part = vecstore.open_partition(db, slug)
    contract = {'model': profile['embed_model'], 'dim': dim, 'base_url': profile['embed_base_url'],
                'input_type_doc': profile['embed_input_type_doc'], 'input_type_query': profile['embed_input_type_query']}
    matches = len(metas) == 1 and all(metas[0].get(k) == val for k, val in contract.items())
    covered = 0
    if keys_valid and part is not None:
        covered = vecstore.coverage(db, table, slug, part=part)['blocks_covered']
    complete = (matches and keys_valid and part is not None and 'vector' in part.schema.names and
                part.schema.field('vector').type == pa.list_(pa.float32(), dim) and
                covered == count == part.count_rows() == metas[0]['blocks'])
    # 尚未建表时 selected 为空也不能排除优先级已指向目标。即使暂时被排除，也保守拒绝。
    priority = {s.strip() for s in config.get('vector_models_priority').split(',') if s.strip()}
    configured = (bool(priority.intersection({slug, profile['embed_model']})) if priority
                  else vecstore.current_slug() == slug)
    return {'slug': slug, 'rows': count, 'contract_matches': matches, 'covered': covered,
            'source_keys_valid': keys_valid, 'target_configured': configured,
            'exists': part is not None or bool(metas), 'ready': complete,
            'selected': [m['slug'] for m in vecstore.select_partitions(db)],
            'recommended_settings': {**profile, 'vector_models_priority': slug, 'vector_models_exclude': ''}}


def run(name: str, *, build: bool = False) -> dict:
    """预检始终只读；构建在入库锁内检查，不能与其他索引操作交错。"""
    if build:
        ingest.acquire_lock()
    try:
        return _run_locked(name, build=build)
    finally:
        if build:
            ingest.release_lock()


def _run_locked(name: str, *, build: bool) -> dict:
    root = Path(config.DB_PATH)
    if not (root / 'chunks.lance').is_dir() or (root / library.INGEST_REBUILD_DIR).exists():
        raise ValueError('缺少主表或存在未完成的索引切换，请先恢复索引')
    db = lancedb.connect(str(root))
    profile = _PROFILES[name]
    current = inspect(db, profile)
    if not build:
        return current
    if current['exists'] or (root / (vecstore.partition_table_name(current['slug']) + '.lance')).exists():
        raise ValueError('目标分区或契约已存在，拒绝覆盖；请先检查覆盖率与契约')
    if not current['rows']:
        raise ValueError('主表为空，未创建分区')
    if not current['source_keys_valid']:
        raise ValueError('主表 UID 重复、缺失或原件 MD5 无效，未发送索引正文')
    if current['target_configured']:
        raise ValueError('当前检索已指向目标模型，预建前请先固定原分区，或改用 --rebuild-vectors')
    key = os.getenv('XFYUN_API_KEY', '').strip()
    if not key:
        raise ValueError('请单独提供 XFYUN_API_KEY；不会使用当前服务的 EMBED_API_KEY')
    # 上游地址、配套密钥和分区契约只传给这次重建，不修改服务的当前选项。
    with httpx.Client(headers={'Authorization': f'Bearer {key}'}, timeout=config.get('http_timeout'),
                      follow_redirects=False, trust_env=False) as client:
        ingest.rebuild_vectors(db, profile['embed_model'], client=client, profile=profile)
    result = inspect(db, profile)
    if not result['ready']:
        raise ValueError('分区未通过核验，请勿切换服务')
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('profile', choices=_PROFILES)
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--build', action='store_true',
                        help='使用 XFYUN_API_KEY 向讯飞发送全部索引正文（含外部来源手册），只创建新分区')
    action.add_argument('--verify', action='store_true', help='只读检查，分区没准备好时退出码非零')
    args = parser.parse_args(argv)
    try:
        # 仅在独立 CLI 内重定向入库进度，标准输出始终留给可解析的报告。
        with redirect_stdout(sys.stderr):
            report = run(args.profile, build=args.build)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        if args.verify and not report['ready']:
            raise SystemExit(1)
    except (OSError, ValueError, RuntimeError) as exc:
        parser.exit(1, f'{exc}\n')


if __name__ == '__main__':
    main()
