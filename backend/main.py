import hmac
import json
import os
import subprocess
import sys
import threading
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime
from pathlib import Path
from typing import Annotated
from urllib.parse import quote

from fastapi import FastAPI, Header, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, StrictBool

from . import (agent_api, agent_routes, api_models, archive_layout, archive_rules, bundle, collection_routes, config, doc_utils, document_import,
               index_profile, ingest_lock, library, log_filters, manual_access, manual_service, provider_routes,
               provider_service, retrieval, vecstore)
from . import admin_access
from .file_guard import data_guard
from .overview import active_ingest, router as overview_router
from .runtime_routes import router as runtime_router
from .providers.legacy import LEGACY_C_ID_PROVIDER

ROOT = Path(__file__).resolve().parent

STATE_FILE = ROOT.parent / "run_state.json"

# MCP 可选内嵌:与 HTTP API 同进程同端口(见 config.MCP_INPROC),省一个 Python
# 进程的内存(lancedb/pyarrow/fitz 各加载一份是大头)。设 MCP_INPROC=0 则退回
# 双进程形态(独立 server.py 监听 8101)。
_mcp_subapp = None
if config.MCP_INPROC:
    try:
        sys.path.insert(0, str(ROOT.parent))
        from server import mcp as _mcp          # noqa: E402
        # stateless_http:手册授权逐次读取当前请求，不使用 sampling/elicit/进度/订阅,
        # 分页游标本身也是 HMAC 自包含的(见 agent_paging)。有状态会话不承载任何
        # 业务语义,只会让进程重启后客户端拿着旧 Mcp-Session-Id 收到 "Session not found"。
        # 关掉后每个 POST 自包含,重启/重连/多副本都不需要重新 initialize。
        _mcp_subapp = _mcp.http_app(path="/", stateless_http=True)
    except Exception as _e:                     # 内嵌失败不应拖垮后端
        print(f"[warn] MCP 内嵌失败,将以纯 API 模式运行: {_e}", file=sys.stderr)


@asynccontextmanager
async def _lifespan(app: FastAPI):
    try:
        if _mcp_subapp is not None:
            async with _mcp_subapp.lifespan(app):
                yield
        else:
            yield
    finally:
        provider_service.reset()


app = FastAPI(title="PDF-RAG API", lifespan=_lifespan)
# 飞牛 fnOS 的端口探活先发 TLS ClientHello 再发明文 HEAD;明文端口必然拒绝前者,
# uvicorn 因此每 2 秒左右打一条固定 WARNING。只过滤这一条,见 log_filters。
log_filters.install_probe_filter()
log_filters.install_health_access_filter()
app.include_router(agent_routes.router)
app.include_router(provider_routes.router)
app.include_router(overview_router)
app.include_router(runtime_router)
app.include_router(collection_routes.router)


class SelectiveGZip:
    """JSON 响应压缩(纯 ASGI,包在 GZipMiddleware 外面按路径放行)。

    实测无压缩时:JS bundle 708KB 裸传(gzip 后 222KB,-69%)、/api/files 59KB。
    跳过两类端点:
    * /mcp —— fastmcp 走 SSE 流式,text/event-stream 与缓冲压缩语义相冲;
    * /api/pdf 与 /api/v2/render —— PDF/JPEG 已是压缩格式,服务端 CPU 白花。
    """

    def __init__(self, app, minimum_size: int = 1024):
        self.plain = app
        self.gzip = GZipMiddleware(app, minimum_size=minimum_size)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.plain(scope, receive, send)
        path = scope.get("path", "")
        if (path == config.MCP_PATH or path.startswith(config.MCP_PATH + "/")
                or path in ("/api/pdf", "/api/v2/render")):
            return await self.plain(scope, receive, send)
        return await self.gzip(scope, receive, send)


app.add_middleware(SelectiveGZip)


# Trusted mode's existing config/index/package writes also need CSRF protection.
# This is not full-site authentication; the network remains the boundary.
app.add_middleware(admin_access.BrowserGuard)
if _mcp_subapp is not None:
    # 挂在 / 静态资源之前注册:Starlette 按注册顺序匹配,否则被 StaticFiles 吞掉
    app.mount(config.MCP_PATH, _mcp_subapp)

    @app.api_route(config.MCP_PATH, methods=["GET", "POST", "DELETE", "OPTIONS"],
                   include_in_schema=False)
    async def _mcp_redirect():
        # 无尾斜杠直连时,挂在 "/" 的 StaticFiles 会先以 405 拦下
        # (Mount 的路径正则要求尾斜杠)。显式 307 到带斜杠形式,307 保留方法与请求体。
        from starlette.responses import RedirectResponse
        return RedirectResponse(config.MCP_PATH + "/", status_code=307)
app.add_middleware(
    CORSMiddleware,
    allow_origins=manual_access.DEV_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 表句柄单例委托 library:按 manifest 版本自动重开,MCP 与 HTTP 共享。
def _table():
    """表句柄单例(实现见 library.get_table):按 manifest 版本自动重开。"""
    return library.get_table()


def _load_state() -> dict:
    try:
        with open(STATE_FILE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


@app.get("/api/health")
def get_health() -> dict:
    """轻量存活探针:不扫描全表、不访问上游,专供容器健康检查。
    同时给出索引契约，客户端据此在 FTS-only 库上关闭模型选项。"""
    return {"ok": True, "index_profile": index_profile.profile()}


@app.get("/api/state")
def get_state() -> dict:
    # Keep the legacy recorded fields, but expose current process/profile
    # separately so an interrupted state file cannot masquerade as a live job.
    recorded = _load_state()
    return {**(recorded if isinstance(recorded, dict) else {}),
            "task_active": active_ingest(), "current_index_profile": index_profile.profile()}


@app.get("/api/stats")
def get_stats() -> dict:
    profile = index_profile.profile()
    status = {"index_profile": profile}
    if profile == "unknown":
        status["warnings"] = [index_profile.profile_warning()]
    table = _table()
    if table is None:
        return {"indexed": False, "files": 0, "chunks": 0, "categories": [],
                "last_index": None, "history": [], "skipped": [],
                **status}
    records = library.scan_columns(table, ["file", "category"])
    files = sorted({r["file"] for r in records})
    cat_counts: dict[str, int] = {}
    for r in records:
        cat = r["category"] or "(未分类)"
        cat_counts[cat] = cat_counts.get(cat, 0) + 1
    categories = [{"name": k, "chunks": v} for k, v in sorted(cat_counts.items())]
    hist = library.read_ingest_history()
    state = _load_state()
    return {
        "indexed": True,
        "files": len(files),
        "chunks": len(records),
        "categories": categories,
        "last_index": state.get("finished_at"),
        "history": hist,
        "skipped": state.get("skipped", []),
        "vectors": _vector_status(table, profile),
        **status,
    }


def _vector_status(table, profile: str) -> dict:
    """各向量分区的覆盖率与当前选用情况。

    覆盖率**按块**(向量化的输入单位就是块);同时报文件数与"部分覆盖的文件数"
    —— 后者是"某份文档只有一部分块有向量"的信号,最容易被人忽略。
    计算含全表扫描,按 (主表版本, 分区版本) 缓存,避免每次刷 stats 都算。
    """
    db = library.get_db() if profile == "full" else None
    if db is None:
        return {"partitions": [], "selected": [], "current": None}
    metas = vecstore.list_partitions(db)

    def produce():
        out = []
        for m in metas:
            cov = vecstore.coverage(db, table, m["slug"])
            out.append({
                "slug": m["slug"], "model": m.get("model"), "dim": m.get("dim"),
                "input_type_doc": m.get("input_type_doc") or "",
                "blocks_covered": cov["blocks_covered"], "blocks_total": cov["blocks_total"],
                "files_covered": cov["files_covered"], "files_total": cov["files_total"],
                "files_partial": cov["files_partial"], "ratio": round(cov["ratio"], 4),
                "updated_at": m.get("updated_at"),
            })
        return out

    # library.cached 只按主表 version 失效,而补建/重建分区时主表并不变 ——
    # 必须把分区版本也进 key,否则覆盖率会一直显示旧值。
    ver_parts = []
    for m in metas:
        p = vecstore.open_partition(db, m["slug"])
        identity = (library.table_identity(p) or p.version) if p is not None else None
        ver_parts.append((m["slug"], identity, m.get("updated_at")))
    parts = library.cached("vecstatus", table, produce, revision=tuple(ver_parts))
    selected = [m["slug"] for m in vecstore.select_partitions(db)]
    return {"partitions": parts, "selected": selected,
            "current": vecstore.current_slug()}


@app.get("/api/history")
def get_history() -> list[dict]:
    return library.read_ingest_history()


@app.post("/api/ingest")
def trigger_ingest(
    rebuild: Annotated[bool, Query(description="全量重建")] = False,
) -> dict:
    try:
        ingest_lock.spawn(["--rebuild"] if rebuild else [])
    except ingest_lock.IngestBusy as exc:
        return {"ok": False, "error": str(exc)}
    return {"ok": True, "rebuild": rebuild}


@app.post("/api/ingest/files")
def reingest_files(payload: dict) -> dict:
    """重新提取指定文档(含低文本页的 OCR 兜底)。

    用途:某些文档提取质量差(扫描页、矢量正文)或元数据不对时,在前端勾选后重跑。
    逐个文件走同一条 ingest 流水线,顺带刷新 FTS 索引。
    """
    files = [f for f in (payload or {}).get("files", []) if isinstance(f, str)]
    if not files:
        return {"ok": False, "error": "未选择文件"}
    busy = ingest_lock.busy(ingest_lock.LOCK_FILE)
    if busy:
        return {"ok": False, "error": f"ingest 已在运行 (PID {busy})"}
    # 指定重索引的文件清单同样来自客户端:既要防穿越,也不能收绝对路径。
    missing = []
    for f in files:
        try:
            full = doc_utils.resolve_source(f)
        except FileNotFoundError:
            missing.append(f)
            continue
        if not os.path.isfile(full):
            missing.append(f)
    if missing:
        return {"ok": False, "error": f"文件不存在或路径越界: {missing[0]}"}
    try:
        ingest_lock.spawn(["--only", *files])
    except ingest_lock.IngestBusy as exc:
        return {"ok": False, "error": str(exc)}
    return {"ok": True, "count": len(files), "files": files}


@app.get("/api/extract/report")
def extract_report(limit: Annotated[int, Query(ge=1, le=500)] = 60) -> list[dict]:
    """逐文档的提取质量体检:每页字符数、低文本页占比、分块数。

    文本量异常偏低的文档在库里基本不可检索(整份只有页眉),需要在前端标出来
    以便重跑 OCR —— 这类问题此前完全不可见。

    结论按 (table.version, min_chars_per_page) 缓存:版本管 ingest,
    阈值管"改了告警线后 suspect 标记要跟着变"。limit 只截断、缓存全量。
    """
    table = _table()
    if table is None:
        return []
    threshold = config.get("min_chars_per_page")
    full = library.extract_report(table, threshold)
    return full[:limit]


# ---------- 配置:可调参数的读写 ----------
# 仅暴露 config.SPECS 里的可调项;密钥、根目录等环境类配置不在此列。

@app.get("/api/config")
def get_config() -> dict:
    # Deploy-time settings are read-only here. Never return native paths or
    # credential values; root labels match the archive/overview contracts.
    try:
        roots = list(doc_utils.external_roots().keys())
    except (OSError, ValueError):
        roots = None
    deployment = {
        "index_profile": index_profile.profile(),
        "external_roots": roots,
        "external_max_bytes": config.EXTERNAL_MAX_BYTES,
        "model_max_concurrency": config.MODEL_MAX_CONCURRENCY,
        "model_queue_timeout": config.MODEL_QUEUE_TIMEOUT,
        "mcp_inproc": config.MCP_INPROC,
        "admin_access": admin_access.public_policy(),
        "providers": provider_service.deployment_summary(),
        "credentials": {
            "embed": bool(config.EMBED_API_KEY), "ocr": bool(config.OCR_API_KEY),
            "admin": bool(config.ADMIN_TOKEN), "manual": bool(config.MANUAL_TOKEN),
        },
    }
    return {"specs": config.snapshot(), "groups": config.GROUPS, "deployment": deployment}


@app.put("/api/config")
def put_config(payload: dict) -> dict:
    values = payload.get("values") if isinstance(payload, dict) else None
    if not isinstance(values, dict) or not values:
        raise HTTPException(400, "请求体需为 {\"values\": {名称: 值}}")
    try:
        with data_guard():
            config.set_many(values)
    except (KeyError, ValueError, TypeError) as e:
        raise HTTPException(400, str(e))
    retrieval.reset_client()          # 超时/连接数等可能已变,重建连接池
    retrieval.reset_cache()           # 检索参数已变,旧结果不可再用
    return {"ok": True, "specs": config.snapshot()}


@app.post("/api/config/reset")
def reset_config(payload: dict | None = None) -> dict:
    payload = payload or {}
    if payload and (set(payload) != {"names"} or payload.get("names") is None):
        raise HTTPException(400, "重置全部请传空对象，否则请指定 names 数组")
    try:
        with data_guard():
            config.reset(payload.get("names"))
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    retrieval.reset_client()
    retrieval.reset_cache()
    return {"ok": True, "specs": config.snapshot()}


@app.get("/api/ocr/health")
def ocr_health() -> dict:
    """当前 OCR 配置 + 最近一次真实调用的结果。

    路径名沿用 health 以兼容既有前端/客户端,但**不做任何网络探测** ——
    状态来自真实调用记录,OCR 后端是否可用会在实际使用时暴露。
    """
    from . import ocr as ocr_mod
    return ocr_mod.status()


# ---------- 导出 / 导入 ----------
# 数据包较大(含索引与手册),采用"先构建到磁盘、再下载"的两步流程:
# 同步返回一个几百 MB 的响应体容易超时,而且重复下载会重复构建。

EXPORT_DIR = ROOT.parent / "data" / "exports"
_BUNDLE_SUFFIX = ".tar.zst"


@app.get("/api/export/config")
def export_config_file() -> FileResponse:
    """导出可调参数配置(不含任何密钥)。"""
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    dest = EXPORT_DIR / f"pdf-rag-config-{stamp}.json"
    bundle.export_config(dest)
    return FileResponse(dest, media_type="application/json",
                        filename=dest.name)


def _import_config_values(payload: dict) -> dict:
    tunables = (payload or {}).get("tunables")
    if not isinstance(tunables, dict):
        raise HTTPException(400, "配置内容缺少 tunables 字段")
    if any(not isinstance(value, dict) or "value" not in value for value in tunables.values()):
        raise HTTPException(400, "配置项需要 value 字段")
    return {k: v["value"] for k, v in tunables.items()}


@app.post("/api/import/config/inspect")
def inspect_config_file(payload: dict) -> dict:
    """只读预检：后端校验、规范化并比较覆盖值，不写盘或连接上游。"""
    try:
        return config.preview_overrides(_import_config_values(payload))
    except (KeyError, ValueError, TypeError) as e:
        raise HTTPException(400, str(e))


@app.post("/api/import/config")
def import_config_file(payload: dict) -> dict:
    """导入配置:只应用包内的可调项覆盖值。新版 Web 提交预检 revision。"""
    values = _import_config_values(payload)
    expected = payload.get("expected_revision")
    if expected is not None and not isinstance(expected, str):
        raise HTTPException(400, "expected_revision 需要字符串")
    try:
        with data_guard():
            if expected is not None and not hmac.compare_digest(
                    expected, config.preview_overrides(values)["revision"]):
                raise HTTPException(409, "配置已变化，请重新预检后确认导入")
            config.set_many(values)
    except (KeyError, ValueError, TypeError) as e:
        raise HTTPException(400, str(e))
    retrieval.reset_client()
    retrieval.reset_cache()
    return {"ok": True, "specs": config.snapshot()}


def _bundle_path(name: str) -> Path:
    """把前端传来的文件名限制在导出目录内,避免路径穿越。"""
    if not name.endswith(_BUNDLE_SUFFIX) or os.sep in name or "/" in name:
        raise HTTPException(400, "非法的包名")
    return EXPORT_DIR / name


@app.get("/api/export/bundles")
def list_bundles() -> list[dict]:
    """已构建的数据包(含大小与清单摘要)。"""
    if not EXPORT_DIR.is_dir():
        return []
    out = []
    for p in sorted(EXPORT_DIR.glob(f"*{_BUNDLE_SUFFIX}"), reverse=True):
        item = {"name": p.name, "bytes": p.stat().st_size,
                "mtime": datetime.fromtimestamp(p.stat().st_mtime).isoformat(timespec="seconds"),
                "manifest": None}
        try:
            item["manifest"] = bundle.inspect_bundle(p)
        except Exception as e:
            item["error"] = str(e)
        out.append(item)
    return out


@app.post("/api/export/bundle")
def build_bundle(
    include_docs: Annotated[bool, Query(description="是否把 PDF 一并打包")] = True,
    include_external: Annotated[bool, Query(description="是否包含立创等外部来源手册")] = False,
    level: Annotated[int, Query(ge=1, le=19, description="zstd 压缩级别")] = 6,
) -> dict:
    """构建数据包;外部来源手册单独选择,避免意外分发。"""
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    dest = EXPORT_DIR / f"pdf-rag-bundle-{stamp}{_BUNDLE_SUFFIX}"
    with _bundle_write_guard():
        try:
            return bundle.export_bundle(dest, include_docs=include_docs, level=level,
                                        include_external=include_external)
        except ValueError as exc:
            raise HTTPException(409, str(exc)) from exc
        except OSError as exc:
            raise HTTPException(500, "构建数据包失败，请检查磁盘空间和权限") from exc


@app.get("/api/export/download")
def download_bundle(name: Annotated[str, Query(description="包文件名")]) -> FileResponse:
    p = _bundle_path(name)
    if not p.is_file():
        raise HTTPException(404, f"包不存在: {name}")
    return FileResponse(p, media_type="application/zstd", filename=p.name)


@app.delete("/api/export/bundle")
def delete_bundle(name: Annotated[str, Query(description="包文件名")]) -> dict:
    p = _bundle_path(name)
    if not p.is_file():
        raise HTTPException(404, f"包不存在: {name}")
    p.unlink()
    return {"ok": True}


@app.post("/api/import/inspect")
def inspect_import(payload: dict) -> dict:
    """导入前预检:读清单并校验与当前环境是否兼容,不解包、不改动任何数据。"""
    src = _bundle_path(str((payload or {}).get("name", "")))
    if not src.is_file():
        raise HTTPException(404, f"包不存在: {src.name}")
    try:
        manifest = bundle.inspect_bundle(src)
    except Exception as e:
        raise HTTPException(400, f"无法读取包: {type(e).__name__}: {e}")
    return {
        "name": src.name,
        "manifest": manifest,
        "provider": bundle.provider_diff(manifest),
        # 应用包内服务配置后即可用;保留本地配置则可能因模型不一致而不可用
        "blocking_if_apply": bundle._check_compatible(manifest, apply_provider=True),
        "blocking_if_keep": bundle._check_compatible(manifest, apply_provider=False),
    }


class BundleImportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str
    restore_docs: StrictBool = True
    replace_index: StrictBool = True
    apply_provider: StrictBool = True


@contextmanager
def _bundle_write_guard():
    """导入导出共用索引任务锁;同时防止配置与文档绑定在批次中途改变。"""
    try:
        # 此处是新任务,不能把同 API 进程的另一请求误认成继承预约的子进程。
        ingest_lock.claim(ingest_lock.LOCK_FILE, os.getpid)
    except ingest_lock.IngestBusy as exc:
        raise HTTPException(409, str(exc)) from exc
    try:
        with data_guard():
            yield
    finally:
        ingest_lock.release(ingest_lock.LOCK_FILE)


@app.post("/api/import/bundle")
def apply_import(payload: BundleImportRequest) -> dict:
    """执行导入。replace_index 时会先备份现有索引。"""
    src = _bundle_path(payload.name)
    with _bundle_write_guard():
        if not src.is_file():
            raise HTTPException(404, f"包不存在: {src.name}")
        result = bundle.import_bundle(src, restore_docs=payload.restore_docs,
                                      replace_index=payload.replace_index,
                                      apply_provider=payload.apply_provider)
        if payload.replace_index:
            # 即使恢复中途回滚,并发查询也可能持有短暂打开的句柄。
            retrieval.reset_client()
            retrieval.reset_cache()
        if not result.get("ok"):
            raise HTTPException(400, result.get("error", "导入失败"))
        return result


@app.get("/api/pdf")
def get_pdf(
    file: Annotated[str, Query(description="文件路径")],
) -> FileResponse:
    try:
        full = doc_utils.resolve_source(file)
    except FileNotFoundError:
        raise HTTPException(404, f"文件不存在或路径越界: {file}")
    if not os.path.isfile(full):
        raise HTTPException(404, f"文件不存在: {file}")
    if doc_utils.is_markdown(full):
        # MD 没有浏览器内联呈现,保持下载(filename → attachment)
        return FileResponse(full, media_type="text/markdown; charset=utf-8",
                            filename=os.path.basename(full))
    # PDF 不带 filename → Content-Disposition 缺席,浏览器原生 PDF 查看器内联打开;
    # 配合前端 `#page=N` 深链可直接定位到命中页。
    return FileResponse(full, media_type="application/pdf")


# ---------- 管理接口:自行重启 / 关闭 ----------
# 用途:进程被其他会话/终端占用(无法从外部 kill)时,通过 HTTP 让后端自己退出。
# 默认令牌鉴权；部署者可显式选择可信自用模式。

def _supervised() -> bool:
    """本进程是否由 run_backend.py 守护拉起(守护会给子进程注入 BACKEND_DAEMON_PID)。

    不读 run_backend.lock:该文件里的 PID 可能被系统复用或残留半死进程,
    导致"守护仍在"的永久误判。
    """
    pid = os.getenv("BACKEND_DAEMON_PID", "")
    return pid.isdigit() and ingest_lock.pid_alive(int(pid))


@app.get("/api/admin/access")
def get_admin_access(response: Response) -> dict:
    """公开非敏感管理模式，使 UI 不要求不必要的令牌。"""
    response.headers["Cache-Control"] = "no-store"
    return admin_access.public_policy()


def _require_admin(token: str, request: Request | None = None) -> None:
    admin_access.require(token, request)


@app.post("/api/providers/{provider}/sync")
def sync_provider_documents(provider: str,
                            x_admin_token: Annotated[str, Header()] = "", request: Request = None) -> dict:
    """同步外部手册目录（不触碰普通手册），并非在线刷新商品。"""
    _require_admin(x_admin_token, request)
    try:
        document_import.require_capability(provider, "sync")
        ingest_lock.spawn([], module="backend.external_ingest")
    except library.LibraryError as exc:
        raise HTTPException(exc.status, str(exc)) from exc
    except ingest_lock.IngestBusy as exc:
        raise HTTPException(409, str(exc)) from exc
    return {"ok": True, "provider": provider, "started": True}


class ManualHTTPError(HTTPException):
    def __init__(self, error: library.LibraryError):
        super().__init__(error.status, str(error))
        self.payload = agent_api.error_payload(error)


@app.exception_handler(ManualHTTPError)
async def _manual_error(request: Request, exc: ManualHTTPError):
    # 老 Web 仍读取 detail，MCP 委托和新客户端可按领域错误码处理。
    return JSONResponse({**exc.payload, "detail": exc.detail}, status_code=exc.status_code,
                        headers={"Cache-Control": "no-store"})


@contextmanager
def _attachment_request(token: str, request: Request | None):
    try:
        manual_access.authorize(request, legacy_token=token)
        if request is not None:
            manual_access.check_request(request)
        yield
    except library.LibraryError as exc:
        raise ManualHTTPError(exc) from None


# FastAPI 用于公布部署时的头名。实际校验从 Request 取所有同名值，不采用合并后的单值。
ManualHeader = Annotated[str, Header(alias=manual_access.policy().header or 'X-Manual-Token')]


@app.get('/api/admin/archive')
def get_archive_rules(x_admin_token: Annotated[str, Header()] = '', request: Request = None) -> dict:
    """只返回已登记存储根的名称，不公开主机绝对路径。"""
    _require_admin(x_admin_token, request)
    try:
        return {'roots': list(doc_utils.external_roots()), 'rules': archive_rules.load().model_dump()}
    except (ValueError, OSError):
        raise HTTPException(503, '归档规则或存储根配置不可读') from None


@app.put('/api/admin/archive')
def put_archive_rules(payload: archive_rules.Rules, x_admin_token: Annotated[str, Header()] = '', request: Request = None) -> dict:
    """更新新文件的归档策略和厂家检索关系，不改动存量文件。"""
    _require_admin(x_admin_token, request)
    try:
        archive_rules.save(payload)
        return {'roots': list(doc_utils.external_roots()), 'rules': payload.model_dump()}
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None
    except OSError:
        raise HTTPException(503, '归档配置保存失败，请检查数据目录权限') from None


class ArchiveDirectories(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    location: str = ''
    category_ids: list[archive_rules.Identifier] = Field(default_factory=list, max_length=2000)
    catalog_ids: list[Annotated[int, Field(gt=0, lt=2**31)]] = Field(default_factory=list, max_length=2000)
    preview: bool = True
    provider: archive_rules.Identifier = LEGACY_C_ID_PROVIDER


@app.post('/api/admin/archive/directories')
def archive_directories(payload: ArchiveDirectories, x_admin_token: Annotated[str, Header()] = '', request: Request = None) -> dict:
    """预建选定分类，仅显式传 catalog_ids 时读取商城分类，不创建厂家目录。"""
    _require_admin(x_admin_token, request)
    if not 1 <= len(payload.category_ids) + len(payload.catalog_ids) <= 2000:
        raise HTTPException(422, '请选择 1–2000 个预设或来源分类')
    try:
        return archive_layout.directories(payload.location, payload.category_ids, payload.preview,
                                          catalog_ids=payload.catalog_ids, provider=payload.provider)
    except library.LibraryError as exc:
        raise HTTPException(503, '来源分类不可用，请检查来源开关或稍后重试') from exc
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None
    except OSError:
        raise HTTPException(409, '目标目录不可用，请检查存储位置和权限') from None


@app.get('/api/providers/{provider}/products/{product_id}/archive/{document_id}',
         response_model=api_models.ArchivePreview, responses=api_models.MANUAL_ERRORS)
def preview_provider_archive(provider: str, product_id: str, document_id: str,
                             x_admin_token: ManualHeader = '',
                             x_archive_location: Annotated[str, Header()] = '',
                             x_archive_category: Annotated[str, Header()] = '',
                             request: Request = None, response: Response = None) -> dict:
    """预览已选附件的归档位置，不下载 PDF，不更新绑定。"""
    with _attachment_request(x_admin_token, request):
        if response is not None:
            response.headers['Cache-Control'] = 'no-store'
        return manual_service.preview(provider, product_id, document_id,
                                      location=x_archive_location, category=x_archive_category)


@app.post("/api/providers/{provider}/products/{product_id}/import/{document_id}",
          response_model=api_models.DocumentImport, response_model_exclude_unset=True, responses=api_models.MANUAL_ERRORS)
def import_provider_document(provider: str, product_id: str, document_id: str,
                             x_admin_token: ManualHeader = "", request: Request = None,
                             x_archive_location: Annotated[str, Header()] = '',
                             x_archive_category: Annotated[str, Header()] = '') -> dict:
    """导入已列出的商品附件，仅对目标文档发起索引任务。"""
    with _attachment_request(x_admin_token, request):
        return manual_service.import_one(provider, product_id, document_id,
                                         location=x_archive_location, category=x_archive_category)


@app.post("/api/providers/{provider}/products/{product_id}/download/{document_id}",
          response_class=Response, responses={
              200: {"content": {"application/pdf": {"schema": {"type": "string", "format": "binary"}}},
                    "headers": {"Content-Disposition": {"schema": {"type": "string"}}}},
              403: {"description": "手册操作未获授权"}, 404: {"description": "数据源不可用或附件已失效"},
              413: {"description": "附件超过大小上限"}, 422: {"description": "链接不可用或未返回有效 PDF"},
              503: {"description": "下载繁忙，请稍后重试"},
          })
def download_provider_document(provider: str, product_id: str, document_id: str,
                               x_admin_token: ManualHeader = "", request: Request = None) -> Response:
    """仅下载已核验的商品 PDF，既不落盘也不入库；不受索引任务占用影响。"""
    with _attachment_request(x_admin_token, request):
        data, filename = document_import.download_document(provider, product_id, document_id)
    fallback = filename if filename.isascii() else f"document-{document_id[:12]}.pdf"
    return Response(data, media_type="application/pdf", headers={
        "Content-Disposition": f"attachment; filename=\"{fallback}\"; filename*=UTF-8''{quote(filename, safe='')}",
        "Access-Control-Expose-Headers": "Content-Disposition",
        "Content-Encoding": "identity", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
    })


def _spawn_daemon() -> None:
    """分离式拉起 run_backend.py(它自带单例锁与端口等待,会接替本进程)。"""
    flags = 0
    if os.name == "nt":
        DETACHED_PROCESS, CREATE_NEW_PROCESS_GROUP = 0x00000008, 0x00000200
        flags = DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
    subprocess.Popen(
        [sys.executable, str(ROOT.parent / "run_backend.py")],
        cwd=str(ROOT.parent),
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=flags, close_fds=True,
    )


def _exit_soon(code: int) -> None:
    """先让响应返回,再退出进程;code=0 表示守护不再重启,非 0 表示要求重启。"""
    def _bye() -> None:
        try:
            sys.stdout.flush()
            sys.stderr.flush()
        finally:
            os._exit(code)
    threading.Timer(0.3, _bye).start()


@app.post("/api/admin/restart")
def admin_restart(x_admin_token: Annotated[str, Header()] = "", request: Request = None) -> dict:
    """重启后端:有守护监管时退出后由守护拉起,否则自行派生守护再退出。"""
    _require_admin(x_admin_token, request)
    if ingest_lock.busy(ingest_lock.LOCK_FILE):
        raise HTTPException(409, "索引任务进行中，暂不能重启")
    supervised = _supervised()
    if not supervised:
        _spawn_daemon()
    _exit_soon(1)
    return {"ok": True, "action": "restart", "supervised": supervised}


@app.post("/api/admin/shutdown")
def admin_shutdown(x_admin_token: Annotated[str, Header()] = "", request: Request = None) -> dict:
    """关闭后端并以 rc=0 退出,守护进程收到后不再重启。"""
    _require_admin(x_admin_token, request)
    if ingest_lock.busy(ingest_lock.LOCK_FILE):
        raise HTTPException(409, "索引任务进行中，暂不能关闭")
    _exit_soon(0)
    return {"ok": True, "action": "shutdown"}


DIST = ROOT.parent / "web" / "dist"
if DIST.is_dir():
    @app.middleware("http")
    async def no_cache_index(request, call_next):
        response = await call_next(request)
        if request.url.path in ("/", "/index.html"):
            response.headers["Cache-Control"] = "no-store"
        return response

    app.mount("/", StaticFiles(directory=str(DIST), html=True), name="web")
