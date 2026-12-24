"""向量索引与手册的打包导出 / 导入。

包格式(单文件 `.tar.zst`,流式读写):

    manifest.json        版本、时间、计数、嵌入模型与维度、配置、文件清单(路径+md5)
    index/               现役 LanceDB 索引及各分区 .ingest-pending-*.json 待补清单
    docs/<相对路径>       索引引用到的 PDF,保持相对路径
    settings.json        可调参数的运行时覆盖
    source_bindings.json  可选,仅随明确选择的原件携带的商品关联

设计要点:

* **向量与嵌入模型绑定**。向量只有在同一模型、同一维度下才可比,换模型后旧向量
  与新查询向量不在同一空间,检索会静默变差。因此清单记录模型与维度,导入时校验,
  不一致则拒绝,避免"导入成功但检索全错"。
* **配置导出不含密钥**。EMBED_API_KEY 等只从环境读取,绝不写入包与配置文件。
* **导入不盲覆盖**。先备份现有索引再替换;已存在且 md5 相同的 PDF 跳过不重复写。
* **tar 成员路径做穿越校验**,防止 `../` 写到目标目录之外。
"""
import errno
import hashlib
import json
import os
import ntpath
import re
import shutil
import stat
import tarfile
import tempfile
import time
from contextlib import ExitStack
from datetime import datetime
from pathlib import Path

import zstandard as zstd

from . import fs_compat, config, doc_utils, index_profile, library, provider_bindings

BUNDLE_FORMAT = "pdf-rag-bundle"
BUNDLE_VERSION = 1
MANIFEST_NAME = "manifest.json"
INDEX_ARCNAME = "index"
DOCS_ARCNAME = "docs"
SETTINGS_NAME = "settings.json"
SOURCE_BINDINGS_NAME = "source_bindings.json"
DEFAULT_LEVEL = 10
_INDEX_PRIVATE = library.INDEX_PRIVATE_PREFIX


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


# ==================== 配置导出 ====================

def config_payload() -> dict:
    """可导出的配置:可调参数的生效值 + 元数据 + 非敏感环境项。**不含任何密钥**。"""
    return {
        "format": "pdf-rag-config",
        "version": BUNDLE_VERSION,
        "exported_at": _now(),
        "tunables": config.snapshot(),
        # environment 只留真正 env-only 的部署项(路径)。索引吞吐/OCR 后端等
        # 已从常量迁入 tunables(config.snapshot 全量携带),不再重复。
        "environment": {
            "PDF_ROOT": config.PDF_ROOT,
            "DB_PATH": config.DB_PATH,
            "EMBED_BASE_URL": config.get("embed_base_url"),
            "EMBED_MODEL": config.get("embed_model"),
            "RERANKER_MODEL": config.get("reranker_model"),
            "ADMIN_TOKEN_CONFIGURED": bool(config.ADMIN_TOKEN),
        },
    }


def export_config(dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(config_payload(), ensure_ascii=False, indent=1), encoding="utf-8")
    return dest


# ==================== 索引侧信息 ====================

def _indexed_files() -> list[dict]:
    """索引里引用到的文件清单(路径 + md5 + 页数)。"""
    from . import vecstore
    import lancedb
    db = lancedb.connect(config.DB_PATH)
    if "chunks" not in vecstore.table_names(db):
        return []
    rows = library.scan_columns(db.open_table("chunks"), ["file", "page", "md5"])
    agg: dict[str, dict] = {}
    for r in rows:
        rel = r["file"].replace("\\", "/")
        if rel not in agg:
            agg[rel] = {"file": rel, "md5": r["md5"], "pages": 0,
                        "origin": _origin(rel)}
        item = agg[rel]
        if item["md5"] != r["md5"]:
            raise ValueError(f"索引中同一路径存在不同 md5,请重新索引后导出: {rel}")
        item["pages"] = max(item["pages"], int(r["page"]) + 1)
    return sorted(agg.values(), key=lambda x: x["file"])


def _origin(rel: str) -> str:
    return "external" if rel.startswith(doc_utils.EXTERNAL_FILE_PREFIX) else "pdf_root"


def _embedding_dim() -> int | None:
    """当前分区的向量维度。

    主表已无 vector 列(向量在 vec_<slug> 分区),维度从分区表读;分区不存在时
    退回配置值 —— 数据包仍要带上维度,导入方凭它校验。
    """
    from . import vecstore
    import lancedb
    db = lancedb.connect(config.DB_PATH)
    part = vecstore.open_partition(db, vecstore.current_slug())
    if part is not None:
        try:
            return part.schema.field("vector").type.list_size
        except Exception:
            pass
    return config.get("embed_dimensions") or None


# 随包导出、导入可一并应用的嵌入服务项。密钥不在其中 —— 包可能被传给他人,
# 而服务地址与模型名不是秘密;导入方用自己的密钥访问同一个服务即可。
# input_type 与向量维度也在其中:它们是嵌入契约的一部分(建库与查询必须配对),
# 漏了它们,导入方算出的查询向量会和包内向量对不上。
PROVIDER_KEYS = ("embed_base_url", "embed_model", "reranker_model",
                 "embed_input_type_doc", "embed_input_type_query", "embed_dimensions")


def provider_block() -> dict:
    """当前嵌入服务配置(与向量强绑定,需随数据一起走)。**不含密钥**。"""
    return {k: config.get(k) for k in PROVIDER_KEYS}


def provider_diff(manifest: dict) -> dict:
    """比较包内与当前的嵌入服务配置。

    数据与模型强绑定的意义:向量只在同一模型、同一空间下才可比。把服务配置随
    数据一起带走,导入方就不必猜"这份向量是哪个模型生成的",也不必靠人记住。
    """
    bundled = manifest.get("provider") or manifest.get("embedding") or {}
    current = provider_block()
    changed = {
        k: {"bundle": bundled.get(k), "current": v}
        for k, v in current.items()
        if bundled.get(k) is not None and bundled[k] != v
    }
    return {"bundle": bundled, "current": current, "changed": changed}


def _manifest() -> dict:
    docs = _indexed_files()
    provider = provider_block()
    return {
        "format": BUNDLE_FORMAT,
        "version": BUNDLE_VERSION,
        "created_at": _now(),
        "source": {"pdf_root": config.PDF_ROOT, "db_path": config.DB_PATH},
        "counts": {"documents": len(docs), "chunks": _chunk_count()},
        # 数据自带解释自己所需的模型:导入方据此对齐,而不是靠人记住
        "provider": provider,
        "embedding": {"base_url": provider["embed_base_url"],
                      "model": provider["embed_model"],
                      "dim": _embedding_dim()},
        # 包内可能带多个模型的分区(用户换着用过)。列出契约,导入方才能知道
        # 自己能用哪些、缺哪些;单分区时这就是现役模型那一条。
        "vector_partitions": _partition_block(),
        "documents": docs,
    }


def _partition_block() -> list[dict]:
    """包内各向量分区的契约与覆盖量(不含向量本身)。"""
    from . import vecstore
    import lancedb
    db = lancedb.connect(config.DB_PATH)
    metas = vecstore.list_partitions(db)
    main = db.open_table("chunks") if "chunks" in vecstore.table_names(db) else None
    out = []
    for m in metas:
        item = {k: m.get(k) for k in ("slug", "model", "dim", "input_type_doc",
                                      "input_type_query", "blocks", "files",
                                      "created_at", "updated_at")}
        if main is not None:
            cov = vecstore.coverage(db, main, m["slug"])
            item["blocks_covered"] = cov["blocks_covered"]
            item["ratio"] = round(cov["ratio"], 4)
        out.append(item)
    return out


def _chunk_count() -> int:
    from . import vecstore
    import lancedb
    db = lancedb.connect(config.DB_PATH)
    if "chunks" not in vecstore.table_names(db):
        return 0
    return db.open_table("chunks").count_rows()


def _selected_documents(docs: list[dict], *, include_internal: bool,
                        include_external: bool) -> dict[str, str]:
    """始终以逻辑路径划分来源,不让清单里的 origin 把文件指向另一处。"""
    doc_utils.source_roots()
    if not isinstance(docs, list):
        raise ValueError("包内文档清单格式无效")
    selected = {}
    for doc in docs:
        if not isinstance(doc, dict) or not isinstance(doc.get("file"), str):
            raise ValueError("包内文档清单格式无效")
        rel = doc["file"].replace("\\", "/")
        if ("\x00" in rel or re.match(r"^[A-Za-z]:", rel)
                or any(part in ("", ".", "..") for part in rel.split("/"))):
            raise ValueError(f"包内文档路径无效: {rel}")
        origin = _origin(rel)
        if doc.get("origin", origin) != origin:
            raise ValueError(f"包内文档来源与路径不符: {rel}")
        if not (include_external if origin == "external" else include_internal):
            continue
        if origin == "external":
            # 仅逻辑位置随包迁移，解析始终服从本地映射；绝不接受包给出的物理根。
            doc_utils.external_parts(rel)
        if rel in selected:
            raise ValueError(f"包内文档路径重复: {rel}")
        selected[rel] = doc.get("md5")
    return selected


def _selected_bindings(payload: dict, manifest: dict, docs_dir: Path | None = None) -> dict:
    """只认所选 PDF 的原路径和索引 MD5,不借同内容副本改绑。"""
    selected = _selected_documents(manifest.get("documents", []),
                                   include_internal=manifest.get("includes_documents", False),
                                   include_external=manifest.get("includes_external_documents", False))
    matches = {}
    rows = []
    for row in payload["bindings"]:
        rel = row.get("file") if isinstance(row, dict) else None
        if (not isinstance(rel, str) or not rel.lower().endswith(".pdf") or rel not in selected
                or not isinstance(row.get("md5"), str) or selected[rel] != row["md5"]
                or not isinstance(row.get("sha256"), str)):
            continue
        if docs_dir is not None:
            # 导入:清单列出整个索引,只接收有随包原件的关联。目标双哈希由 merge_payload 校验。
            if not (docs_dir / rel).is_file():
                continue
        else:
            # 导出:多个商品可共用同一原件,同一内容只校验一次。
            key = (rel, row["md5"], row["sha256"])
            if key not in matches:
                matches[key] = provider_bindings.matches(rel, row)
            if not matches[key]:
                continue
        rows.append(row)
    return {"version": payload.get("version"), "bindings": rows}


def _require_stable_index() -> None:
    """迁移不能代替持锁入库恢复:切换中根目录可能只剩一半表。"""
    work = Path(config.DB_PATH) / library.INGEST_REBUILD_DIR
    try:
        work.lstat()  # 即使是残缺的目录项,也不能视为已恢复。
    except FileNotFoundError:
        return
    raise ValueError(f"本地索引仍有重建恢复现场 {work.name},请先重新运行入库再迁移")


# ==================== 导出 ====================

def export_bundle(dest: Path, include_docs: bool = True, level: int = DEFAULT_LEVEL,
                  progress=None, include_external: bool = False) -> dict:
    """打包索引与可选手册;外部来源文档需单独明确选择。"""
    def say(msg: str):
        if progress:
            progress(msg)

    if index_profile.is_fts_only():
        raise ValueError("FTS-only 数据包迁移暂不支持；请保留原件和索引目录标记")
    _require_stable_index()  # 先于清单扫描,不能把暂时移走的主表当作空库。
    manifest = _manifest()
    manifest["includes_documents"] = bool(include_docs)
    manifest["includes_external_documents"] = bool(include_external)
    # 清单位于流开头。先列出缺失路径,其余原件稍后若消失则整包失败,不发布失真的清单。
    sources, missing = _document_sources(manifest["documents"], include_docs, include_external)
    warnings = []
    if missing:
        warnings.append(f"警告:{len(missing)} 份手册缺少原件,已跳过: {', '.join(missing[:3])}")
    if any(Path(config.DB_PATH).glob(f"{library.INGEST_PENDING_PREFIX}*.json")):
        warnings.append("警告:分区待补清单随索引迁移,请在目标库备齐原件并用对应模型重新运行入库")
    for warning in warnings:
        say(warning)
    manifest.update(missing_documents=missing, warnings=warnings)
    # 关闭外部来源时连商品关联文件也不读,普通 PDF 的关联同样需要明确选择。
    bindings = (_selected_bindings(provider_bindings.export_payload(), manifest)
                if include_external else None)
    manifest["includes_provider_bindings"] = bool(bindings and bindings["bindings"])
    dest.parent.mkdir(parents=True, exist_ok=True)
    t0 = time.time()

    cctx = zstd.ZstdCompressor(level=level, threads=-1)
    with tempfile.TemporaryDirectory(prefix=library.BUNDLE_TEMP_PREFIX, dir=dest.parent) as staging:
        tmp = Path(staging) / "export.tmp"
        with tmp.open("wb") as fh, cctx.stream_writer(fh) as zw:
            # 流式写(不可 seek),避免在磁盘上落一个中间 tar
            with tarfile.open(fileobj=zw, mode="w|") as tar:
                say("写入清单")
                _tar_add_bytes(tar, MANIFEST_NAME,
                               json.dumps(manifest, ensure_ascii=False, indent=1).encode())
                say("写入索引")
                tar.add(config.DB_PATH, arcname=INDEX_ARCNAME, filter=_index_member)
                packed = _add_documents(tar, manifest["documents"], say,
                                        include_internal=include_docs,
                                        include_external=include_external, sources=sources)
                if manifest["includes_provider_bindings"]:
                    if any(row["file"] not in packed for row in bindings["bindings"]):
                        raise FileNotFoundError("商品关联的手册在打包过程中丢失,请重新导出")
                    _tar_add_bytes(tar, SOURCE_BINDINGS_NAME,
                                   json.dumps(bindings, ensure_ascii=False, indent=1).encode())
                if config.SETTINGS_FILE.is_file():
                    say("写入配置")
                    _tar_add_bytes(tar, SETTINGS_NAME, config.SETTINGS_FILE.read_bytes())
        _require_stable_index()
        size = tmp.stat().st_size
        fs_compat.replace(tmp, dest)

    return {
        "path": str(dest), "bytes": size, "missing_documents": missing, "warnings": warnings,
        "documents": len(manifest["documents"]), "includes_documents": bool(include_docs),
        "external_documents": sum(1 for d in manifest["documents"]
                                   if d.get("origin") == "external" or
                                   d["file"].startswith(doc_utils.EXTERNAL_FILE_PREFIX)),
        "includes_external_documents": bool(include_external),
        "elapsed": round(time.time() - t0, 1), "manifest": manifest,
    }


def _index_member(info: tarfile.TarInfo) -> tarfile.TarInfo | None:
    if info.name.startswith(f"{INDEX_ARCNAME}/"):
        name = info.name.split("/", 2)[1]
        if name == library.INGEST_REBUILD_DIR:
            raise ValueError(f"打包期间出现重建恢复现场 {name},请先重新运行入库再导出")
        if library.is_index_workspace(name):
            return None
    if info.issym():
        raise ValueError(f"索引中含有不能还原的符号链接: {info.name}")
    return info


def _document_sources(docs: list[dict], internal: bool, external: bool):
    sources, missing = {}, []
    if internal or external:
        selected = _selected_documents(docs, include_internal=internal, include_external=external)
        for rel, md5 in selected.items():
            # 位置未配置或未挂载必须中止；只有挂载正常、单份原件缺失才允许跳过。
            full = Path(doc_utils.resolve_source(rel))
            try:
                if not stat.S_ISREG(full.stat().st_mode):
                    raise ValueError(f"手册原件不是普通文件: {rel}")
            except FileNotFoundError:
                missing.append(rel)
                continue
            sources[rel] = (full, md5)
    return sources, missing


class _DigestReader:
    """仅散列 tar.addfile 实际读取的字节,不先读一遍再按路径重新打开。"""

    def __init__(self, stream):
        self.stream = stream
        self.md5 = hashlib.md5()

    def read(self, size=-1):
        data = self.stream.read(size)
        self.md5.update(data)
        return data


def _add_documents(tar: tarfile.TarFile, docs: list[dict], say,
                   *, include_internal: bool, include_external: bool, sources=None) -> set[str]:
    if sources is None:
        sources, missing = _document_sources(docs, include_internal, include_external)
        if missing:
            say(f"警告:{len(missing)} 份手册缺少原件,已跳过")
    for i, (rel, (full, want)) in enumerate(sources.items(), 1):
        if i % 20 == 1:
            say(f"写入手册 {i}/{len(sources)}")
        with full.open("rb") as source:
            # 每个路径独立存为普通文件,即使两份原件是硬链接也要分别验证。
            info = tarfile.TarInfo(f"{DOCS_ARCNAME}/{rel}")
            metadata = os.fstat(source.fileno())
            info.size, info.mtime = metadata.st_size, int(metadata.st_mtime)
            reader = _DigestReader(source)
            tar.addfile(info, reader)
            if reader.md5.hexdigest() != want or source.read(1):
                raise ValueError(f"手册原件与索引 md5 不符,请重新索引后导出: {rel}")
    return set(sources)


def _tar_add_bytes(tar: tarfile.TarFile, name: str, data: bytes):
    import io
    info = tarfile.TarInfo(name)
    info.size = len(data)
    info.mtime = int(time.time())
    tar.addfile(info, io.BytesIO(data))


# ==================== 导入 ====================

def _safe_members(tar: tarfile.TarFile):
    """非法成员不能静默丢弃,否则会把不完整的恢复当成成功。"""
    for m in tar:
        if (m.name.startswith("/") or ntpath.splitdrive(m.name)[0] or "\\" in m.name
                or ".." in Path(m.name).parts or (os.name == "nt" and fs_compat.is_windows_reserved(m.name))
                or m.issym()):
            raise ValueError(f"包内成员路径无效: {m.name}")
        yield m


def _safe_extract(tar: tarfile.TarFile, dest: Path):
    names = set()
    for m in _safe_members(tar):
        name = Path(m.name)
        if name in names:
            raise ValueError(f"包内成员重复: {m.name}")
        names.add(name)
        tar.extract(m, path=dest, filter="data")


def inspect_bundle(src: Path) -> dict:
    """只读清单,不解包(供前端预览后再决定是否导入)。"""
    dctx = zstd.ZstdDecompressor()
    with open(src, "rb") as fh:
        with dctx.stream_reader(fh) as zr:
            with tarfile.open(fileobj=zr, mode="r|") as tar:
                for m in _safe_members(tar):
                    if m.name == MANIFEST_NAME:
                        data = tar.extractfile(m).read()
                        return json.loads(data)
    raise ValueError("包内缺少 manifest.json")


def _local_usable_partitions(manifest: dict, *, model: str | None = None) -> list[str]:
    """包内分区里,本地**无需切换配置就能直接用**的那些。

    判据:模型名与本地 `embed_model` 相同(维度/input_type 保持包内契约,查询侧
    会按分区记录成对生成向量,所以不必要求与本地配置完全一致)。
    老包(v1)没有 vector_partitions,退回看 embedding 块。
    """
    from . import vecstore
    if model is None:
        model = config.get("embed_model")
    parts = manifest.get("vector_partitions")
    if not parts:
        emb = manifest.get("embedding") or {}
        return [vecstore.model_slug(model, emb.get("dim"))] if emb.get("model") == model else []
    return [p["slug"] for p in parts if p.get("model") == model]


def _check_compatible(manifest: dict, apply_provider: bool = True, *, replace_index: bool = True) -> str:
    """返回空串表示可导入,否则返回拒绝原因。只还原文档时仅检查包格式与版本。

    向量与嵌入模型强绑定,所以"是否应用包内的服务配置"决定了本次导入是否可行:

    * **apply_provider=True**:按包内配置切换嵌入服务,数据与模型重新配对,可用。
    * **apply_provider=False**:保留本地配置。此时**只要包内有本地模型能用的分区**
      就允许导入——包里可能带多个模型的分区,本地与其一匹配即可;一个都匹配不上
      才拒绝,否则导入的是一堆当前用不了的向量。
    """
    if manifest.get("format") != BUNDLE_FORMAT:
        return "不是本系统的数据包"
    if int(manifest.get("version", 0)) > BUNDLE_VERSION:
        return f"包版本 {manifest.get('version')} 高于当前支持的 {BUNDLE_VERSION}"
    if not replace_index or apply_provider:
        return ""
    usable = _local_usable_partitions(manifest)
    if usable:
        return ""
    parts = manifest.get("vector_partitions") or []
    have = ", ".join(sorted({str(p.get("model")) for p in parts})) or "（包内无分区清单）"
    return (f"包内没有本地模型({config.get('embed_model')})可用的向量分区:"
            f"包内为 {have}。可勾选「应用包内服务配置」后导入,或先用本地模型重建向量")


def apply_provider_config(manifest: dict) -> dict:
    """把包内的嵌入服务配置落为本地覆盖值(密钥仍取自本地环境)。

    这样"数据 + 解释它的模型"作为整体迁移:导入后不需要人工回忆/询问
    这份向量是用哪个服务、哪个模型生成的。
    """
    values = {k: diff["bundle"] for k, diff in provider_diff(manifest)["changed"].items()}
    if values:
        config.set_many(values)
    return values


def _settings_plan(path: Path, manifest: dict, previous: dict, apply_provider: bool):
    """只计算一次最终覆盖值,不让包内配置在预检或分区选择期间短暂生效。"""
    included = path.exists()
    values = json.loads(path.read_text(encoding="utf-8")) if included else previous.copy()
    if not isinstance(values, dict):
        raise ValueError("包内 settings.json 必须是配置对象")
    applied = {}
    if apply_provider:
        # 清单记录的是导出时的生效值,优先于 settings。0 和空串也属于嵌入契约。
        block = manifest.get("provider") or {}
        for k in PROVIDER_KEYS:
            if block.get(k) is None:
                continue
            if k in values or k in previous or block[k] != config.get(k):
                values[k] = block[k]
            if block[k] != config.get(k):
                applied[k] = block[k]
    else:
        # 不固化本来从环境/默认值读取的项,也不允许包内优先级或排除列表绕过本地选择。
        for k in (*PROVIDER_KEYS, "vector_models_priority", "vector_models_exclude"):
            if k in previous:
                values[k] = config.get(k)
            else:
                values.pop(k, None)

    values = config.validate_overrides(values)

    def effective(k):
        return values[k] if k in values else config.SPECS[k].initial()

    picked = _partition_priority(manifest, effective("embed_model"), effective("vector_models_priority"))
    if picked:
        values["vector_models_priority"] = ", ".join(picked)
    return values if included or values != previous else None, applied, picked


def _binding_plan(workdir: Path, manifest: dict) -> dict | None:
    if not (manifest.get("includes_external_documents") is True
            and manifest.get("includes_provider_bindings") is True):
        return None
    payload = json.loads((workdir / SOURCE_BINDINGS_NAME).read_text(encoding="utf-8"))
    if not isinstance(payload, dict) or not isinstance(payload.get("bindings"), list):
        raise ValueError("数据包中的商品关联格式无效")
    selected = _selected_bindings(payload, manifest, workdir / DOCS_ARCNAME)
    if not selected["bindings"]:
        return None
    # 提前核验本地文件可读且版本一致。目标原件双哈希仍由 merge_payload 在发布后校验。
    if selected["version"] != provider_bindings.export_payload()["version"]:
        raise ValueError("数据包中的商品关联版本不受支持")
    return selected


def _restore_config(previous: dict) -> None:
    config.reload()
    # override_local 等仅驻留内存的值不能因为恢复磁盘快照而消失。
    if config.current_overrides() != previous:
        config.override_local(previous)


def import_bundle(src: Path, restore_docs: bool = True, replace_index: bool = True,
                  apply_provider: bool = True, progress=None) -> dict:
    """整包预检后提交;仅补手册时不读取包内配置,也不动索引和服务。"""
    def say(msg: str):
        if progress:
            progress(msg)

    t0 = time.time()
    tx = _Restore()
    try:
        if index_profile.is_fts_only():
            raise ValueError("FTS-only 数据包迁移暂不支持；禁止覆盖仅全文索引")
        manifest = inspect_bundle(src)
        if manifest.get("index_profile") == "fts_only":
            raise ValueError("该包为 FTS-only，当前数据包格式不支持迁移")
        reason = _check_compatible(manifest, apply_provider=apply_provider, replace_index=replace_index)
        if reason:
            return {"ok": False, "error": reason}
        if not replace_index and not restore_docs:
            return {"ok": False, "error": "未指定要恢复的内容"}

        with tempfile.TemporaryDirectory(prefix="pdfrag_bundle_", ignore_cleanup_errors=True) as tmp, tx:
            say("解包")
            workdir = Path(tmp)
            with src.open("rb") as fh, zstd.ZstdDecompressor().stream_reader(fh) as zr, \
                    tarfile.open(fileobj=zr, mode="r|") as tar:
                _safe_extract(tar, workdir)
            if json.loads((workdir / MANIFEST_NAME).read_bytes()) != manifest:
                raise ValueError("解包期间清单已变化,请重新导入")

            if (workdir / INDEX_ARCNAME / index_profile.MARKER).exists():
                raise ValueError("包内存在 FTS-only 标记；当前数据包格式不支持迁移")
            pending, skipped, bindings = [], 0, None
            if restore_docs:
                pending, skipped = _preflight_documents(workdir / DOCS_ARCNAME, manifest,
                                                        overwrite_internal=replace_index)
                bindings = _binding_plan(workdir, manifest)
            settings, applied, picked = None, {}, []
            if replace_index:
                previous = config.current_overrides()
                settings, applied, picked = _settings_plan(workdir / SETTINGS_NAME, manifest,
                                                           previous, apply_provider)
                new_index = _stage_index(tx, workdir / INDEX_ARCNAME)
            if settings is not None:
                old_settings = tx.backup_file(config.SETTINGS_FILE)
            if bindings:
                sidecar = config.SETTINGS_FILE.parent / SOURCE_BINDINGS_NAME
                old_bindings = tx.backup_file(sidecar)

            # 所有手册先在目标文件系统暂存,然后逐一发布。后续任一步失败均逆序撤销。
            _publish_documents(tx, pending, say)
            if settings is not None:
                tx.undo.callback(_restore_config, previous)
                tx.track_file(config.SETTINGS_FILE, old_settings)
                config.replace_overrides(settings)
                say("已恢复配置覆盖值")
                if applied:
                    say("已应用包内嵌入服务配置")
                if picked:
                    say(f"已把包内可用分区写入优先级: {', '.join(picked)}")
            if replace_index:
                say("替换索引")
                tx.undo.callback(library.reset_table)
                _switch_index(tx, new_index)
                library.reset_table()
            bindings_merged = 0
            if bindings:
                tx.track_file(sidecar, old_bindings)
                bindings_merged = provider_bindings.merge_payload(bindings)

        return {
            "ok": True, "documents_written": len(pending), "documents_skipped": skipped,
            "provider_bindings_merged": bindings_merged,
            "index_replaced": replace_index, "index_backup": str(tx.backup) if tx.backup else None,
            "provider_applied": applied, "partition_priority": picked,
            "elapsed": round(time.time() - t0, 1), "manifest": manifest,
        }
    except Exception as exc:
        result = {"ok": False, "error": str(exc)}
        if tx.backup and tx.backup.exists():
            result["index_backup"] = str(tx.backup)
        return result


def _partition_priority(manifest: dict, model: str, priority: str) -> list[str]:
    if priority.strip():
        return []
    return _local_usable_partitions(manifest, model=model)


def _apply_partition_priority(manifest: dict) -> list[str]:
    """仅在没有显式选择时加入可用的分区。"""
    usable = _partition_priority(manifest, config.get("embed_model"), config.get("vector_models_priority"))
    if usable:
        config.set_many({"vector_models_priority": ", ".join(usable)})
    return usable


def _md5(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "md5").hexdigest()


def _preflight_documents(docs_dir: Path, manifest: dict, *,
                         overwrite_internal: bool) -> tuple[list[tuple[Path, Path]], int]:
    """只读预检全部候选;清单也列有未打包的索引项,不能要求每项都有原件。"""
    selected = _selected_documents(manifest.get("documents", []),
                                   include_internal=manifest.get("includes_documents", True),
                                   include_external=manifest.get("includes_external_documents", True))
    if docs_dir.is_symlink() or (docs_dir.exists() and not docs_dir.is_dir()):
        raise ValueError("包内文档目录无效")
    pending = []
    targets = set()
    index = Path(config.DB_PATH).resolve()
    settings = config.SETTINGS_FILE.resolve()
    roots = doc_utils.external_roots()
    bindings = settings.parent / SOURCE_BINDINGS_NAME
    reserved = {settings, settings.with_suffix(".json.tmp"), bindings, bindings.with_suffix(".lock")}
    skipped = 0
    for path in sorted(docs_dir.rglob("*")):
        rel = path.relative_to(docs_dir).as_posix()
        if path.is_symlink():
            raise ValueError(f"包内文档不能是符号链接: {rel}")
        if path.is_dir():
            continue
        if not path.is_file() or rel not in selected:
            raise ValueError(f"包内文档不在所选清单中: {rel}")
        want = selected[rel]
        if not isinstance(want, str) or not re.fullmatch(r"[a-f0-9]{32}", want):
            raise ValueError(f"包内文档缺少有效 md5: {rel}")
        # 即使本地已有相同版本,也必须校验包内原件。
        if _md5(path) != want:
            raise ValueError(f"包内文档内容与清单 md5 不符: {rel}")
        target = Path(doc_utils.resolve_source(rel))
        if _origin(rel) == "external":
            root_id, physical = doc_utils.external_parts(rel)
            if target != Path(roots[root_id]) / physical:
                raise ValueError(f"外部手册恢复路径不能经过符号链接: {rel}")
        if target in reserved or target.is_relative_to(index):
            raise FileExistsError(f"手册目标与索引或配置路径冲突: {rel}")
        if target in targets:
            raise FileExistsError(f"多个文档指向同一目标: {rel}")
        targets.add(target)
        if target.exists():
            if not target.is_file():
                raise FileExistsError(f"手册目标不是普通文件: {rel}")
            if _md5(target) == want:
                skipped += 1
                continue
            external = _origin(rel) == "external"
            if external or not overwrite_internal:
                kind = "外部手册" if external else "手册"
                raise FileExistsError(f"{kind}目标已存在且内容不同,拒绝覆盖: {rel}")
        for parent in target.parents:
            if parent.exists():
                if not parent.is_dir():
                    raise FileExistsError(f"手册目标的父路径不是目录: {rel}")
                if not os.access(parent, os.W_OK | os.X_OK):
                    raise PermissionError(f"手册目标目录不可写: {rel}")
                break
        pending.append((path, target))
    if any(parent in targets for target in targets for parent in target.parents):
        raise FileExistsError("手册目标之间存在文件与目录冲突")
    return pending, skipped


class _Restore:
    """仅在本次导入中记录撤销步骤。暂存与旧文件都在目标同盘,回滚不需要再复制。"""

    def __init__(self):
        self.undo = ExitStack()
        self.backup: Path | None = None
        self._work: dict[Path, Path] = {}
        self._created: list[Path] = []

    def __enter__(self):
        return self

    def __exit__(self, kind, error, tb):
        if kind is not None:
            try:
                self.undo.close()  # 某一步回滚报错也继续尝试其余步骤
            except Exception as exc:
                # 回滚本身失败时不能清理可能保存着唯一副本的目录。
                paths = list(self._work.values())
                if self.backup:
                    paths.append(self.backup)
                raise RuntimeError(f"{error}; 回滚未完成: {exc}; 已保留恢复路径: "
                                   + ", ".join(map(str, paths))) from exc
        for folder in self._work.values():
            shutil.rmtree(folder, ignore_errors=True)
        if kind is not None:
            for path in reversed(self._created):
                try:
                    path.rmdir()  # 仅撤销本次创建且仍为空的目录
                except OSError:
                    pass

    def workspace(self, parent: Path, prefix: str = library.BUNDLE_TEMP_PREFIX) -> Path:
        if parent not in self._work:
            for path in reversed((parent, *parent.parents)):
                if not path.exists():
                    path.mkdir()
                    self._created.append(path)
            self._work[parent] = Path(tempfile.mkdtemp(prefix=prefix, dir=parent))
        return self._work[parent]

    def backup_file(self, target: Path, *, link: bool = False) -> Path | None:
        folder = self.workspace(target.parent) / "old"
        if target.is_symlink():
            raise ValueError(f"恢复目标不能是符号链接: {target}")
        if not target.exists():
            return None
        if not target.is_file():
            raise ValueError(f"恢复目标不是普通文件: {target}")
        folder.mkdir(exist_ok=True)
        old = folder / target.name
        if link:  # 大手册只会用 replace 换 inode,优先硬链接保留原件。
            try:
                os.link(target, old)
                return old
            except OSError:
                pass
        shutil.copy2(target, old)
        return old

    def track_file(self, target: Path, old: Path | None):
        if old is None:
            self.undo.callback(target.unlink, missing_ok=True)
        else:
            self.undo.callback(fs_compat.replace, old, target)

    def move(self, src: Path, dst: Path):
        fs_compat.replace(src, dst)
        self.undo.callback(fs_compat.replace, dst, src)


def _publish_documents(tx: _Restore, pending: list[tuple[Path, Path]], say) -> None:
    staged = []
    for path, target in pending:
        old = tx.backup_file(target, link=True)
        with tempfile.NamedTemporaryFile(dir=tx.workspace(target.parent), delete=False) as output, \
                path.open("rb") as source:
            shutil.copyfileobj(source, output)
            output.flush()
            os.fsync(output.fileno())
        staged.append((output.name, target, old))
    for i, (name, target, old) in enumerate(staged, 1):
        fs_compat.replace(name, target)
        tx.track_file(target, old)
        if i % 20 == 1:
            say(f"还原文档 {i}/{len(staged)}")


def _restore_documents(docs_dir: Path, manifest: dict, say, *,
                       overwrite_internal: bool = True) -> tuple[int, int]:
    pending, skipped = _preflight_documents(docs_dir, manifest, overwrite_internal=overwrite_internal)
    with _Restore() as tx:
        _publish_documents(tx, pending, say)
    return len(pending), skipped


def _stage_index(tx: _Restore, incoming: Path, *, mounted: bool = False) -> Path:
    if not incoming.is_dir():
        raise ValueError("包内没有索引目录")
    for entry in incoming.iterdir():
        if entry.name == library.INGEST_REBUILD_DIR:
            raise ValueError(f"包内索引包含重建恢复现场 {entry.name},请在来源库重新运行入库后再导出")
        if library.is_index_workspace(entry.name):
            raise ValueError(f"包内索引包含保留的备份或暂存目录: {entry.name}")
    root = Path(config.DB_PATH).absolute()
    if root.is_symlink() or (root.exists() and not root.is_dir()):
        raise ValueError("本地索引路径不是普通目录")
    _require_stable_index()
    if any(Path(p).resolve().is_relative_to(root.resolve())
           for p in (config.SETTINGS_FILE, config.PDF_ROOT, *doc_utils.external_roots().values())):
        raise ValueError("索引目录不能包含配置或手册目录")
    if mounted or root.is_mount() or (root.is_dir() and not os.access(root.parent, os.W_OK)):
        folder = tx.workspace(root, _INDEX_PRIVATE + "stage-")
    else:
        folder = tx.workspace(root.parent)
    staged = folder / INDEX_ARCNAME
    # 只有包内临时副本可跨盘复制;下面所有涉及旧库的操作都必须是同盘改名。
    shutil.move(incoming, staged)
    return staged


def _switch_index(tx: _Restore, staged: Path) -> None:
    _require_stable_index()
    root = Path(config.DB_PATH).absolute()
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    if not staged.is_relative_to(root):
        if root.exists():
            old = root.with_name(f"{root.name}.bak-{stamp}")
            if old.exists() or old.is_symlink():
                raise FileExistsError(f"索引备份路径已存在: {old}")
            try:
                tx.move(root, old)
                tx.backup = old
            except OSError as exc:
                # 同设备 bind mount 可能无法由 is_mount 识别,只能在改名时发现。
                if exc.errno not in (errno.EBUSY, errno.EXDEV):
                    raise
                staged = _stage_index(tx, staged, mounted=True)
        if not staged.is_relative_to(root):
            tx.move(staged, root)
            return

    # 挂载点本身不可改名。保留根目录和历次备份,在其内部按表/顶层条目逐项切换。
    old = Path(tempfile.mkdtemp(dir=root, prefix=f"{_INDEX_PRIVATE}bak-{stamp}-"))
    tx.backup = old
    tx.undo.callback(old.rmdir)
    for path in sorted(root.iterdir()):
        if not library.is_index_workspace(path.name):
            tx.move(path, old / path.name)
    for path in sorted(staged.iterdir()):
        tx.move(path, root / path.name)
