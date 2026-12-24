"""入库锁内使用的持久恢复点和同盘重建区。"""
import json
import os
import re
import shutil
import tempfile
from contextlib import contextmanager
from pathlib import Path

import lancedb
import pyarrow as pa

from . import fs_compat, library, vecstore


class Pending:
    """每个模型只记录已开始跨表写入、尚未确认的文件,不把部分覆盖当故障。"""

    def __init__(self, db, slug: str):
        self.path = fs_compat.local_path(db.uri) / f"{library.INGEST_PENDING_PREFIX}{slug}.json"
        try:
            items = json.loads(self.path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            items = []
        if not isinstance(items, list) or not all(isinstance(item, str) for item in items):
            raise ValueError(f"入库待补清单损坏: {self.path.name}")
        self.files = set(items)
        self.written: set[str] = set()

    def save(self, files: set[str]) -> None:
        if files == self.files:
            return
        if not files:
            self.path.unlink(missing_ok=True)
        else:
            # 硬中断遗留的临时文件不能当作已发布的待补清单迁移。
            with tempfile.NamedTemporaryFile(dir=self.path.parent, mode="w", encoding="utf-8",
                                             prefix=library.INDEX_PRIVATE_PREFIX, delete_on_close=False) as tmp:
                json.dump(sorted(files), tmp, ensure_ascii=False)
                tmp.flush()
                os.fsync(tmp.fileno())
                tmp.close()
                fs_compat.replace(tmp.name, self.path)
        self.files = files


def chunk_uids(rel, pages):
    """按页内出现顺序编号,同页逐字相同的块也要分开。"""
    seq_by_page = {}
    for page in pages:
        seq = seq_by_page.get(page, 0)
        seq_by_page[page] = seq + 1
        yield vecstore.make_uid(rel, page, seq)


def copy_reusable(db, stage_part, extracted, slug: str, pending: set[str]) -> set[str]:
    """仅复用整份匹配的向量。即使 md5 和 uid 不变,OCR/分块配置也可能改变正文。"""
    part = vecstore.open_partition(db, slug)
    if part is None or "chunks" not in vecstore.table_names(db):
        return set()
    expected = {}
    for rel, _, md5, meta, chunks in extracted:
        if rel not in pending:
            uids = chunk_uids(rel, (page for _, page in chunks))
            expected[rel] = {uid: (md5, meta["category"], text) for uid, (text, _) in zip(uids, chunks)}
    for table, text in ((db.open_table("chunks"), True), (part, False)):
        if not expected or not table.count_rows():
            return set()
        remaining = {rel: set(rows) for rel, rows in expected.items()}
        columns = ["file", "uid", "md5", "category"] + (["text"] if text else [])
        query = table.search().select(columns).limit(table.count_rows())
        for batch in query.to_batches(batch_size=1024):
            for row in batch.to_pylist():
                rel, uid = row["file"], row["uid"]
                if rel not in expected:
                    continue
                if uid not in remaining[rel]:
                    del expected[rel]
                    continue
                remaining[rel].remove(uid)
                value = expected[rel][uid]
                if (row["md5"], row["category"]) != value[:2] or text and row["text"] != value[2]:
                    del expected[rel]
        expected = {rel: rows for rel, rows in expected.items() if not remaining[rel]}
    # 只在最后一步读向量列,以 Arrow 流搬运,不将高维向量全表转成 Python 对象。
    if expected:
        quoted = ",".join("'" + rel.replace("'", "''") + "'" for rel in expected)
        query = part.search().where(f"file IN ({quoted})").limit(part.count_rows())
        stage_part.add(query.to_batches(batch_size=1024))
    return set(expected)


# DB_PATH 本身可能是挂载点。只切换受影响的表目录,不复制或移动其他模型/索引。
_WORK = library.INGEST_REBUILD_DIR


def recover(db) -> None:
    """上次进程若在切换途中退出,下次持锁启动时恢复原表。回滚本身可重入。"""
    root = fs_compat.local_path(db.uri)
    work = root / _WORK
    if not work.exists():
        return
    old = work / "switching"
    if old.is_dir():
        for backup in old.iterdir():
            if not re.fullmatch(r"(?:chunks|vec_[a-z0-9_]+)\.lance", backup.name):
                raise ValueError(f"未知重建恢复项: {backup.name}")
            live = root / backup.name
            if live.exists():
                fs_compat.replace(live, work / "new" / backup.name)
            if backup.is_dir():
                fs_compat.replace(backup, live)
            else:  # 新建的表原本不存在,切换前仅留下一个空文件。
                backup.unlink()
    shutil.rmtree(work)


def copy_orphans(previous, target, main_uids: set[str]) -> int:
    """默认保留旧分区中未被本轮重算的 uid。只展开标识列，向量按 Arrow 批次搬运。"""
    if previous is None or not previous.count_rows():
        return 0
    copied = 0
    batches = previous.search().limit(previous.count_rows()).to_batches(batch_size=2048)
    for batch in batches:
        mask = pa.array([uid not in main_uids for uid in batch.column("uid").to_pylist()])
        extra = batch.filter(mask)
        if extra.num_rows:
            target.add(pa.Table.from_batches([extra]))
            copied += extra.num_rows
    return copied


@contextmanager
def rebuild_stage(db, estimated_bytes: int, *, include_meta: bool):
    """只替换在暂存区构建的表，供文档重建和单分区重算共用。"""
    root = fs_compat.local_path(db.uri)
    # 为压缩、索引预留另一份空间。实际 ENOSPC 也只影响暂存区。
    if shutil.disk_usage(root).free < 2 * estimated_bytes + 8 * 1024 * 1024:
        raise OSError("可用磁盘空间不足以同盘重建索引")
    work = root / _WORK
    work.mkdir()
    try:
        stage = lancedb.connect(str(work / "new"))
        if include_meta and (meta := vecstore._meta_table(db)) is not None:
            # 连同其他模型的契约、时间戳一起保留,其大分区和已有索引留在原位。
            stage.create_table(vecstore.META_TABLE, data=meta.to_arrow())
        yield stage
        old = work / "switching"
        old.mkdir()
        names = sorted(vecstore.table_names(stage), key=lambda n: n == "chunks")
        for name in names:
            live = root / f"{name}.lance"
            backup = old / live.name
            if live.exists():
                fs_compat.replace(live, backup)
            else:
                backup.touch()
            fs_compat.replace(work / "new" / live.name, live)
        # 目录改名是提交点。此后即便进程退出,下次也只清理备份,不再回滚。
        fs_compat.replace(old, work / "retired")
    finally:
        recover(db)
