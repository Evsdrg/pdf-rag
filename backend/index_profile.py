"""部署级索引契约；FTS-only 新库持久标记，防意外混写模型分区。"""
import json
import os
import tempfile
from pathlib import Path

from . import fs_compat, config

MARKER = ".index-profile.json"
LEXICAL_PENDING_SLUG = "fts-only"
_PROFILE = {"schema_version": 1, "index_profile": "fts_only"}


def _configured() -> str:
    raw = os.getenv("INDEX_PROFILE", "").strip().lower()
    if raw not in {"", "full", "fts_only"}:
        raise ValueError("INDEX_PROFILE 需为 full 或 fts_only")
    return raw


def _marked(path) -> bool:
    marker = Path(path) / MARKER
    try:
        raw = marker.read_text(encoding="utf-8")
    except FileNotFoundError:
        return False
    except (OSError, UnicodeError) as exc:
        raise ValueError("索引 profile 标记不可读或损坏；停止以防误用模型") from exc
    try:
        value = json.loads(raw)
    except ValueError as exc:
        raise ValueError("索引 profile 标记不支持或损坏；停止以防误用模型") from exc
    if value != _PROFILE:
        raise ValueError("索引 profile 标记不支持或损坏；停止以防误用模型")
    return True


def is_fts_only(path=None) -> bool:
    """显式环境或路径标记都能强制离线；持久标记不可用配置取消。"""
    return _configured() == "fts_only" or _marked(config.DB_PATH if path is None else path)


def profile(path=None) -> str:
    """当前索引契约：`fts_only`、`full`，或标记损坏时 `unknown`；供状态接口与客户端识别。"""
    try:
        return "fts_only" if is_fts_only(path) else "full"
    except ValueError:
        return "unknown"


def profile_warning() -> dict[str, str]:
    return {"code": "INDEX_PROFILE_UNKNOWN",
            "message": "无法确认索引模式，请检查 INDEX_PROFILE 和 .index-profile.json"}


def require_models(operation: str) -> None:
    if is_fts_only():
        from . import library
        raise library.LibraryError(f"FTS-only 索引禁止{operation}，请改用独立完整模型库",
                                   code="MODEL_DISABLED")


def prepare_write(db) -> bool:
    """持入库锁。未标记非空库不能切为 FTS-only；不创建/删除任何向量表。"""
    from . import library, vecstore
    root = fs_compat.local_path(db.uri)
    marked = _marked(root)
    requested = _configured()
    if marked and requested == "full":
        raise ValueError("该库已经是 FTS-only，不能切换为 full；请使用独立 DB_PATH")
    if not marked and requested != "fts_only":
        return False

    names = set(vecstore.table_names(db))
    # 旧版混合主表也可能携带 vector 字段；任何现役或恢复中的模型表都拒绝。
    if any(name.startswith("vec_") for name in names):
        raise ValueError("FTS-only 不允许现有向量/契约表，请使用全新 DB_PATH")
    if "chunks" in names and "vector" in db.open_table("chunks").schema.names:
        raise ValueError("FTS-only 不允许旧版带向量的 chunks 表")
    pending = list(root.glob(library.INGEST_PENDING_PREFIX + "*.json"))
    if any(p.name != f"{library.INGEST_PENDING_PREFIX}{LEXICAL_PENDING_SLUG}.json" for p in pending):
        raise ValueError("存在模型入库待补清单，拒绝 FTS-only 切换")
    recovery = root / library.INGEST_REBUILD_DIR
    if recovery.exists() and any(p.name.startswith("vec_") for p in recovery.rglob("*.lance")):
        raise ValueError("存在模型重建恢复现场，拒绝 FTS-only 切换")
    if not marked:
        # 连主表无向量也不自动认定为 lexical：可能是旧版/故障留下的未完成库。
        if names or any(root.iterdir()):
            raise ValueError("FTS-only 只能初始化空索引目录；已有索引请使用独立 DB_PATH")
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=root,
                                         prefix=library.INDEX_PRIVATE_PREFIX,
                                         delete_on_close=False) as f:
            try:
                json.dump(_PROFILE, f, ensure_ascii=False)
                f.flush()
                os.fsync(f.fileno())
                f.close()
                fs_compat.replace(f.name, root / MARKER)
            finally:
                Path(f.name).unlink(missing_ok=True)
    return True
