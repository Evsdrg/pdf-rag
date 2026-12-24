# 在线手册导入实测与边界记录（2026-12-21）

> **范围与口径**：本文记录 2026-12-21 对 `pdf_rag_provider_import` 完整链路（归档选项、商品附件查询、归档预览、下载写库、增量索引、检索回读）及路径穿越边界的端到端真机实测结果，以及当前仍保留的并发设计取舍。
> 文中出现的文档数、块数、目录体积、版本号和耗时均为当时测试环境快照，不构成永久生产指标。接口与运维契约分别见 [MCP/Agent 协议](MCP-PROTOCOL.md)、[HTTP API 参考](HTTP-API.md) 与 [运维手册](OPERATIONS.md)。
>
> *说明：本次实测最初发现的文件名截断、单文件 `--only` 索引膨胀、附件列表缓存与 `HTTP 203` 限流映射、立创 3 级分类映射与告警混淆等问题均已修复并移除（见提交 `71911dc` 与 `443e45a`）。*

## 1. 测试环境与样本

- **部署形态**：容器化运行 `pdf-rag`；主手册库以只读方式挂载于 `/manuals`，外部归档与运行元数据持久挂载于 `/app/data`，LanceDB 索引目录持久挂载于 `/app/index.lance`，解析缓存与日志持久挂载于 `/app/parsed` 和 `/app/logs`。
- **端到端入库样本**：3 份立创商城电源与功率器件规格书（`C3014426`、`C507635`、`C49208270`），均完成下载、哈希校验、落盘、单文件索引及 `pdf_rag_search` / `pdf_rag_read_page` 回读核验。
- **专项测试样本**：6 类路径穿越与非法参数负例、11 路并发 `pdf_rag_provider_import` 压测及含 `/` 型号预览（`C5152690` / `SGM2205-3.3XKC3G/TR`）。

## 2. 结论总览

- **已验证通过**：
  1. **持久化边界清晰**：MCP 导入文件写入 `/app/data/external/...`（宿主机持久卷），不会落入容器非持久可写层，也无法修改只读 `/manuals` 主库；`source_bindings.json`、索引目录与入库历史均持久保留，仅 `ingest.lock` 与 `run_state.json` 为进程级容器内文件。
  2. **路径穿越防护有效**：`location`、`category`、`product_id`、含斜杠分类名与符号链接逃逸均被多层校验拦截，未发现向预期外目录写入的漏洞。
  3. **单文件闭环可用**：串行导入 3 份 PDF 均达到 `indexed=true`，且能被本地全文/混合检索和整页回读命中。
- **当前保留的待决策项**：

| 编号 | 状态 | 事项 | 核心源码定位 |
|---|---|---|---|
| #3 | **暂缓** | `INGEST_BUSY` 在下载前硬拒绝，并发/连续批量导入无法直接合并入队 | `backend/manual_service.py:37-45`、`backend/document_import.py:367-373` |

## 3. 路径穿越与落盘边界测试记录

| 编号 | 测试输入 / 场景 | 实测结果 | 生效防线 |
|---|---|---|---|
| T1 | `location="../escape"`, `category="../../etc"` | 拦截：`INVALID_ARGUMENT`（`归档位置和分类只能使用已登记的 ID`） | `backend/manual_service.py` 正则 `^[a-zA-Z0-9_-]{1,48}$`；`server.py` schema 约束 |
| T2 | 合法字符但未登记 ID（`location="unknown_loc_test"`, `category="unknown_cat_test"`） | 拦截：`DOCUMENT_IMPORT_FAILED` | `backend/archive_rules.py` 白名单查表校验 |
| T3 | `product_id="../C3014426"` | 拦截：`PROVIDER_REQUEST_INVALID` | `provider_service` 商品编号格式校验 |
| T4 | 商城分类名含 `/`（如 `快恢复/高效率二极管`） | 安全转义为单段目录名，未生成多级目录 | `backend/archive_layout.py` `component()` 替换 `UNSAFE` 字符与 `..`，并拦截保留名与 `@roots` |
| T5 | 逻辑路径落盘与符号链接逃逸检查 | 源码核验通过 | `backend/archive_layout.py` `target()` 强制 `external/` 前缀、禁止 `\\`/`:`/`\x00`/`.`/`..`，并断言 `full == root / relative` |
| T6 | 附件下载地址来源控制 | 不接受客户端 URL，始终按 `document_id` 从上游附件表重解析 | `backend/document_import.py` + `LCSCClient.validate_url(..., expected_host="atta.szlcsc.com")` |

此外，容器部署层将 `/manuals` 设为只读挂载，与可写外部目录 `/app/data/external` 物理隔离，进一步消除了误覆盖人工整理主库的风险。

## 4. 暂缓事项与上游观察

### #3（暂缓）：`INGEST_BUSY` 前置拒绝与批量导入

- **现象**：并发调用 11 个 `pdf_rag_provider_import` 时，仅第 1 个请求进入下载并拉起索引，其余 10 个立即返回 `INGEST_BUSY`（HTTP 409）。
- **源码现状**：`backend/document_import.py` 已在下载落盘后预留了抢锁失败返回 `pending_indexing=true` 的兜底，但 `backend/manual_service.py` 在下载前主动检查了 `ingest_lock.busy()` 并抛 `409 INGEST_BUSY`（该契约已被 `tests/providers/test_archive.py` 锁定）。
- **暂缓理由**：
  1. 写 LanceDB 阶段仍必须保持串行，以避免 MVCC 冲突和重复 `optimize()`；
  2. 在高频的“单文件查缺补漏 → 立即检索”场景下，修复单文件 `--only` 跳过全表 `optimize()` 后，串行等待已明显缩短；
  3. 仅放开前置锁而缺少去抖批量入库调度，会导致并发下载的文件长期停留在 `indexed=false`，同时更容易触发立创上游限流。
- **后续演进方向**：若确有 BOM 级批量导入诉求，建议新增可选 `index_mode="auto" | "defer"`（保持默认 `INGEST_BUSY` 契约不变），先低并发落盘入队，再由单次 `ingest --only f1 f2 ...` 或 `external_ingest` 批量入库。

### 次要观察（上游数据质量）

- 实测中 `C507635`（`OB2365AMP`）在立创商城提供的直连规格书仅有 2 页（简要资料页），`pdf_rag_provider_import` 已如实返回 `pages: 2`。这属于上游附件本身内容限制而非系统缺陷；建议在 Agent 侧关注返回页数，对 1～2 页简版规格书提示用户核对是否需要从原厂补充完整版手册。
