# 在线手册导入实测与问题归因（2026-12-21）

> **范围与口径**：本文记录 2026-12-21 对 `pdf_rag_provider_import` 完整链路（归档选项、商品附件查询、归档预览、下载写库、增量索引、检索回读）及路径穿越边界的首次端到端真机实测结果，并给出源码级归因与修复建议。
> 文中出现的文档数、块数、目录体积、版本号和耗时均为本次测试环境快照，不构成永久生产指标。接口与运维契约分别见 [MCP/Agent 协议](MCP-PROTOCOL.md)、[HTTP API 参考](HTTP-API.md) 与 [运维手册](OPERATIONS.md)。

## 1. 测试环境与样本

- **部署形态**：容器化运行 `pdf-rag`；主手册库以只读方式挂载于 `/manuals`，外部归档与运行元数据持久挂载于 `/app/data`，LanceDB 索引目录持久挂载于 `/app/index.lance`，解析缓存与日志持久挂载于 `/app/parsed` 和 `/app/logs`。
- **端到端入库样本**：3 份立创商城电源与功率器件规格书（`C3014426`、`C507635`、`C49208270`），均完成下载、哈希校验、落盘、单文件索引及 `pdf_rag_search` / `pdf_rag_read_page` 回读核验。
- **专项测试样本**：6 类路径穿越与非法参数负例、11 路并发 `pdf_rag_provider_import` 压测、含 `/` 型号预览（`C5152690` / `SGM2205-3.3XKC3G/TR`）及连续多料号预览触发上游限流观察。

## 2. 结论总览

- **已验证通过**：
  1. **持久化边界清晰**：MCP 导入文件写入 `/app/data/external/...`（宿主机持久卷），不会落入容器非持久可写层，也无法修改只读 `/manuals` 主库；`source_bindings.json`、索引目录与入库历史均持久保留，仅 `ingest.lock` 与 `run_state.json` 为进程级容器内文件。
  2. **路径穿越防护有效**：`location`、`category`、`product_id`、含斜杠分类名与符号链接逃逸均被多层校验拦截，未发现向预期外目录写入的漏洞。
  3. **单文件闭环可用**：串行导入 3 份 PDF 均达到 `indexed=true`，且能被本地全文/混合检索和整页回读命中。
- **待修复问题汇总**：

| 编号 | 优先级 | 问题 | 核心源码定位 |
|---|---|---|---|
| #1 | **P0** | 器件型号含 `/` 时，归档文件名被截断丢失主体型号 | `backend/providers/lcsc.py:719`、`backend/archive_layout.py:24`、`backend/document_import.py:244` |
| #2 | **P0** | 单文件 `--only` 入库导致 LanceDB 严重体积膨胀、碎片激增与长耗时 | `backend/ingest.py:841,863-878,1135-1149,1218,1303-1305` |
| #3 | **P1** | `INGEST_BUSY` 在下载前硬拒绝，并发/连续批量导入无法利用 `pending_indexing` | `backend/manual_service.py:39-44`、`backend/document_import.py:370-371`、`server.py:242-247` |
| #4 | **P1** | `list_attachments` 无缓存且无速率限制，突发请求触发立创 `HTTP 203` 并被掩盖为 502 | `backend/providers/lcsc.py:680-682,710-743`、`backend/providers/lcsc_client.py:29,99-100`、`backend/document_import.py:218-222` |
| #5 | **P2** | 立创自动分类高频回退且默认预设与既有主库目录体系脱节 | `backend/providers/lcsc.py:425-434`、`backend/archive_layout.py:74-84`、`backend/archive_rules.py:106-111` |

## 3. 路径穿越与落盘边界测试记录

| 编号 | 测试输入 / 场景 | 实测结果 | 生效防线 |
|---|---|---|---|
| T1 | `location="../escape"`, `category="../../etc"` | 拦截：`INVALID_ARGUMENT`（`归档位置和分类只能使用已登记的 ID`） | `backend/manual_service.py:22-25` 正则 `^[a-zA-Z0-9_-]{1,48}$`；`server.py:59-60` schema 约束 |
| T2 | 合法字符但未登记 ID（`location="unknown_loc_test"`, `category="unknown_cat_test"`） | 拦截：`DOCUMENT_IMPORT_FAILED` | `backend/archive_rules.py:147-158` 白名单查表校验 |
| T3 | `product_id="../C3014426"` | 拦截：`PROVIDER_REQUEST_INVALID` | `provider_service` 商品编号格式校验 |
| T4 | 商城分类名含 `/`（如 `快恢复/高效率二极管`） | 安全转义为单段目录名，未生成多级目录 | `backend/archive_layout.py:14-19` `component()` 替换 `UNSAFE` 字符与 `..`，并拦截保留名与 `@roots` |
| T5 | 逻辑路径落盘与符号链接逃逸检查 | 源码核验通过 | `backend/archive_layout.py:44-56` `target()` 强制 `external/` 前缀、禁止 `\\`/`:`/`\x00`/`.`/`..`，并断言 `full == root / relative` |
| T6 | 附件下载地址来源控制 | 不接受客户端 URL，始终按 `document_id` 从上游附件表重解析 | `backend/document_import.py:156-170` + `LCSCClient.validate_url(..., expected_host="atta.szlcsc.com")` |

此外，容器部署层将 `/manuals` 设为只读挂载，与可写外部目录 `/app/data/external` 物理隔离，进一步消除了误覆盖人工整理主库的风险。

## 4. 问题详细分析与修复建议

### 问题 1（P0）：型号含 `/` 导致归档文件名截断

#### 现象

预览 `C5152690`（型号 `SGM2205-3.3XKC3G/TR`）时，归档目标文件名为：

- 预期：`C5152690_SGM2205-3.3XKC3G_TR_规格书.pdf`
- 实际：`C5152690_TR_规格书.pdf`

芯片型号主体被完整截掉，仅剩卷带包装后缀 `TR`。凡是型号中含 `/TR`、`/T1`、`/NOPB`、`/R` 等常见斜杠后缀的器件均会中招，既影响人工可读性，也会削弱基于文件名的型号提取与检索匹配。

#### 源码归因

1. `backend/providers/lcsc.py:719` 用未清洗的原始型号拼装附件名：
   `name=f"{candidate.code}_{candidate.manufacturer_part_number}_规格书.pdf"`
2. `backend/archive_layout.py:24` 在 `pdf_name()` 第一步调用 `title = ntpath.basename(name).strip()`。`ntpath.basename()` 将型号中的 `/` 视为目录分隔符，直接剥离 `C5152690_SGM2205-3.3XKC3G/`，只保留 `TR_规格书.pdf`。
3. `backend/document_import.py:244` 的直接下载文件名清洗也存在完全相同的切分逻辑：`source.name.replace("\\", "/").rsplit("/", 1)[-1]`。

#### 修复建议

- 在 `backend/providers/lcsc.py:719` 构造人工显示名时，先对 `candidate.manufacturer_part_number` 中的 `/`、`\` 等非法文件名字符做统一替换（如替换为 `_` 或 `-`），避免把型号字符混作路径分隔符。
- 在 `backend/archive_layout.py:24` 与 `backend/document_import.py:244` 区分“URL 路径取文件名”与“附件展示名净化”：对于展示名（含型号拼接名与立创 `annexRealName`），直接执行 `UNSAFE.sub('_', name)` 而非 `basename()` / `rsplit("/", 1)[-1]`；仅当输入确为路径/URL 时才取末段。
- 补充针对含 `/TR`、`/NOPB`、`\` 型号的 `pdf_name()` 和 `download_document()` 单元测试。

---

### 问题 2（P0）：单文件 `--only` 入库导致 LanceDB 严重体积膨胀与长耗时

#### 实测观测

在测试库基线（540 份文档、40,817 块）上连续串行导入 3 份单文件 PDF，通过 `pdf_rag_status` 记录的索引状态变化如下：

| 观察点 | 文档数 | 块数 | `table_version` | `disk_bytes` | `disk_files` | `fragmentation_ratio` | 单次索引耗时 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 导入前基线 | 540 | 40,817 | 820 | 446.9 MB | 76 | 2.06 | — |
| 第 2 份入库后（累计 +2 份 / +23 块） | 542 | 40,840 | 830（+10） | 550.5 MB（+103.6 MB） | 117（+41） | 2.53 | 28.8 s |
| 第 3 份入库后（单次 +1 份 / +4 块） | 543 | 40,844 | 835（+5） | 655.8 MB（+105.3 MB） | 151（+34） | 3.02 | 58.6 s |

仅新增 4 个文本块（`C49208270`），索引目录就净增约 **105.3 MB**、新增 34 个物理文件、耗时 **58.6 s**，`fragmentation_ratio` 从 2.06 升至 3.02（接近 `backend/library.py:617` 触发 `INDEX_FRAGMENTED` 告警的 4.0 阈值）。按此倍率推算，连续导入一套 15～20 颗器件的 BOM 规格书会带来约 1.5～2.0 GB 的无效磁盘膨胀与 10～15 分钟等待。

#### 源码归因

三处机制叠加放大了单文件入库成本：

1. **新文件仍无条件执行 `delete`**：`backend/ingest.py:1303-1305` 的 `_sync_inventory()` 在 `--only` 模式下直接返回 `existing = set(files)`，不检查表内是否实际存在这些路径。结果 `_BatchWriter.flush()`（`backend/ingest.py:1135, 1143-1149`）对**全新文件**也会先在 `chunks` 与 `vec_<slug>` 上各执行一次空 `delete()`，平白制造额外的 MVCC 版本。
2. **每次单文件入库都执行全表 `optimize()` 且 10 分钟内不清理旧版本**：`_finish_tables()`（`backend/ingest.py:1218`）在每次 `--only` 结束时都会调用 `_auto_optimize()`（`backend/ingest.py:863-878`），对 `chunks`、`vec_<slug>`、`vec_meta` 执行 `tbl.optimize(cleanup_older_than=timedelta(minutes=10))`。在 4 万块规模上，单次 `optimize()` 会重写/增量更新全文索引与向量分区索引（产生约 100 MB 新文件并推动 `table_version` +5）；同时因为 `AUTO_OPTIMIZE_KEEP_MINUTES = 10`（`backend/ingest.py:841`）保留近 10 分钟的全部版本，短时间内连续导入产生的多套历史片段和索引副本会全部滞留在磁盘上无法回收。
3. **无批量合并窗口**：每导入 1 份 PDF 就独立拉起一个 `ingest --only <single_file>` 子进程，重复承担进程启动、全表 `optimize()` 与实体快照刷新（`backend/ingest.py:1374`）开销。

#### 修复建议

- **避免无效删除**：在 `--only` 路径下，仅查询指定 `files` 是否已存在于 `chunks` / `vec_<slug>`（窄条件查询），只有真正覆盖旧文件时才调用 `_delete_files_batch()`。
- **按阈值延迟 `optimize()`**：单次 `--only` 增量写入的块数很少时（例如新增块数远小于阈值且碎片比未超标），不每次强制重写/整理大表，或将 `optimize()` 改为后台低频任务（按新增版本数、距上次整理时间或 `fragmentation_ratio` 阈值触发）。
- **合并批量入库**：结合问题 3，将多个连续导入文件聚合为一次 `ingest --only f1 f2 ...` 或一次 `backend.external_ingest` 批量同步，只做一次 `optimize()` 与实体快照刷新。
- **当前运维缓解**：在密集导入完成后手动运行 `uv run python tools/compact_index.py` 回收历史版本（详见 [运维手册](OPERATIONS.md)）。

---

### 问题 3（P1）：`INGEST_BUSY` 在下载前硬拒绝，阻碍 BOM 级批量导入

#### 现象

在多器件选型完成后，并发调用 11 个 `pdf_rag_provider_import` 时，仅第 1 个请求进入下载并拉起索引，其余 10 个全部立即返回 `INGEST_BUSY: ingest 已在运行，请稍后重试`，文件既未下载也未登记待补队列。由于单个文件索引耗时长达 29～59 s，即使改为串行调用，调用方也必须逐个轮询等待上一轮索引彻底结束才能导入下一份手册。

#### 源码归因

- `backend/document_import.py:370-371` 已预留了并发兜底：当文件下载落盘并写完绑定后，若 `spawn(["--only", rel])` 捕获 `ingest_lock.IngestBusy`，会置 `pending_indexing = True` 并成功返回，文件留待后续入库。
- 但 `backend/manual_service.py:39-43` 在进入 `document_import.import_document()` **之前** 先检查了 `ingest_lock.busy(ingest_lock.LOCK_FILE)` 并直接抛出 HTTP 409 `INGEST_BUSY`：
  - 这导致只要索引锁被占用，请求甚至不会下载 PDF 或登记 `pending_ingest.json`，前述 `pending_indexing` 兜底路径几乎只在极窄的竞态窗口内触发。
- 同时 MCP 接口 `pdf_rag_provider_import`（`server.py:242-247`）每次只接收单个 `(product_id, document_id)`，没有“仅入队暂不索引”选项，也没有在批量下载完成后显式触发一次 `external_ingest` 的工具入口（尽管 HTTP 管理侧已有 `POST /api/ingest/only` 和 `backend/external_ingest.py`）。

#### 修复建议

- **方案 A（推荐，向后兼容）**：取消 `backend/manual_service.py:40-42` 的前置硬拒绝，或改为“索引运行中仍允许下载归档并记入 `pending_ingest`，返回 `stored=true, indexed=false, pending_indexing=true`”；同时在当前索引进程结束（或由轻量去抖调度器在最后一次导入后等待数秒）时，自动合并所有 `pending_ingest` 外部文件执行一次批量入库。这样既不阻塞并发下载，又能大幅减少 LanceDB 整理次数。
- **方案 B（协议补充）**：若仍需保留 `INGEST_BUSY` 语义，建议为 `pdf_rag_provider_import` 增加可选参数（如 `index_mode="auto" | "defer"`）或新增批量导入接口，允许 Agent 先批量落盘再一次性索引。

---

### 问题 4（P1）：`list_attachments` 无缓存且缺速率限制，触发立创 `HTTP 203` 并错误掩盖为 502

#### 现象

在短时间内连续查询与预览约十余个器件附件后，立创上游搜索接口开始返回 `HTTP 203`（WAF / 反爬质询），且持续超过 25 s 未恢复。在限流期间调用 `pdf_rag_provider_import`，返回：

`DOCUMENT_IMPORT_FAILED: 数据源未返回可用的附件，请刷新后重试`（HTTP 502）

错误提示未反映上游限流，反而引导调用方“刷新后重试”，容易造成 Agent 持续重试并延长风控冷却时间。

#### 源码归因

1. **`list_attachments()` 无 TTL 缓存且请求被放大 3 倍**：
   - `backend/providers/lcsc.py:710-743` 未对 `list_attachments()` 做任何缓存（对比同类的 `identities`、`details`、`price_stock`、`_catalogs`、`_facets` 均配置了 `TTLCache`）。
   - 每次调用都会额外抓取 `https://item.szlcsc.com/{id}.html`（上限 4 MB HTML）提取 `pdfDESProductId`，再请求 `showProductPDFAndPCB`。
   - 按照推荐工作流 `pdf_rag_provider_documents` → `pdf_rag_provider_preview` → `pdf_rag_provider_import`，因为 `backend/document_import.py:158` 在每次预览和导入时都调用 `provider_service.attachment_by_id()`，同一个料号会重复抓取整页 HTML 和附件接口 **3 次**。
2. **含签名的 `pdfUrl` 使详情缓存失效**：`backend/providers/lcsc.py:680-682` 设置 `cache_if=lambda item: "?" not in (item.datasheet_url or "")`，导致带有查询参数签名的商品每次都穿透缓存请求详情接口。
3. **传输层无节流且不识别 `HTTP 203`**：`backend/providers/lcsc_client.py:29, 99-100` 没有并发数上限、请求最小间隔或熔断冷却；且 `_RETRYABLE_STATUS` 仅包含 `{429, 500, 502, 503, 504}`，未将立创 WAF 返回的 `HTTP 203` 归类为限流状态。
4. **错误映射掩盖根因**：`backend/document_import.py:218-222` 仅在 `status in (429, 503, 504)` 时返回 `503 数据源繁忙或暂不可用，请稍后重试`；`HTTP 203` 落入 `PROVIDER_HTTP_ERROR` 分支并被统一改写为 `502 数据源未返回可用的附件，请刷新后重试`。

#### 修复建议

- **补充附件短 TTL 缓存**：在 `ProviderCache` 中为 `list_attachments` 增加短周期缓存（例如 60～180 s），使同一轮 `documents → preview → import` 复用同一次抓取结果；仅在真正下载附件遇到 401/403/404/410（签名过期）时自动失效并重拉一次。若已通过 `detail.pdfUrl` 命中且目标仅为 `kind="spec"`，可按需延迟或跳过 HTML 抓取。
- **增加客户端限速与熔断**：在 `LCSCClient` 中加入并发信号量（如默认上限 2～3）与请求速率控制；识别 `HTTP 203`（或内容类型为 HTML 质询页的异常响应）为上游风控限流，触发短时冷却窗口（如 15～30 s）并直接快速返回限流错误，避免继续向立创发包加剧封禁。
- **修正错误码语义**：在 `backend/document_import.py:218-222` 中将 `status == 203` 映射到 `503`（建议单独标注限流提示，如“上游数据源触发限流，请等待冷却后再试”），不要提示“请刷新后重试”。

---

### 问题 5（P2）：立创自动分类高频回退，预设分类与本地主库目录脱节

#### 现象

1. 在实测中，多个常见立创末级分类（如 `catalog_id=483` AC-DC 控制器和稳压器、`catalog_id=381` 场效应管(MOSFET)、`catalog_id=501` 线性稳压器(LDO)）在自动预览时**全部**出现告警：
   `"未取得唯一的立创分类路径，已回退到商品分类"`
   回退后丢失了一级大类，导入文件直接落在 `external/<商品末级分类>/<厂家>/...`，在 `pdf_rag_list_categories` 中表现为若干零散顶层分类，与人工主库中已有的分层编号目录体系割裂。
2. `pdf_rag_archive_options` 的默认预设仅包含 6 项（`backend/archive_rules.py:106-111`），其中 `power` 写死为 `primary='电源管理', secondary='DC-DC电源芯片', catalog_ids=[484]`。若导入 AC-DC 控制器（`483`）或 LDO（`501`）时显式传入 `category="power"`，文件会被错放进 `电源管理/DC-DC电源芯片`。

#### 源码归因

- `backend/providers/lcsc.py:425-434` 的 `catalog_paths()` 遍历 `flatten_catalogs()`：只要同一 `catalog_id` 在立创分类树中出现于多条路径（例如同时挂在主分类与推荐/跨类分支下），即将其路径置为空元组 `()`。
- `backend/archive_layout.py:74-81` 对 `catalog_levels()` 捕获 `LibraryError` 后同样置 `levels = ()`，因此“上游分类树不可用”、“分类树无该 ID”和“多路径歧义”三种不同情况都合并输出了同一句告警，难以区分是数据树多路径还是拉取失败。
- 默认 `archive_rules.py` 预设面向示例场景，尚未覆盖电源管理子类（AC-DC / LDO / 基准源 / 电源开关）与功率分立器件（MOSFET / 二极管 / 光耦）。

#### 修复建议

- **拆分告警并去重多路径**：在 `archive_layout.py:74-81` 区分上游分类树异常、未命中与多路径歧义三类告警；对立创分类树中因虚拟/热门栏目造成的多路径节点，过滤非主树节点或按确定性主路径规则选择，避免大量主流器件一律退化为单级目录。
- **完善预设分类模板**：调整默认 `power` 预设语义（或按子类拆分为 `ac_dc`、`dc_dc`、`ldo`、`mosfet`、`diode`、`optocoupler` 等），并在文档中给出将 `archive_rules.json` 对齐主库目录结构的配置示例。

---

### 次要观察（上游数据质量）

- 实测中 `C507635`（`OB2365AMP`）在立创商城提供的直连规格书仅有 2 页（简要资料页），`pdf_rag_provider_import` 已如实返回 `pages: 2`。这属于上游附件本身内容限制而非系统缺陷；建议在 Agent 侧或调用规范中关注返回页数，对 1～2 页简版规格书提示用户核对是否需要从原厂补充完整版手册。

## 5. 建议修复顺序与回归验证清单

1. **第一批（P0，修复正确性与磁盘膨胀风险）**：
   - 修复含 `/` 型号文件名截断（问题 #1），新增 `pdf_name()` / `download_document()` 含斜杠型号单测。
   - 优化 `--only` 入库：仅对已存在文件执行 `delete()`，并调整单文件增量触发 `optimize()` 的条件（问题 #2）；回归验证连续导入 5 份 PDF 后 `table_version` 增量、`disk_bytes` 增量与 `fragmentation_ratio` 保持收敛。
2. **第二批（P1，修复批量导入与上游稳定性）**：
   - 打通并发下载与 `pending_indexing` 合并批量入库（问题 #3），验证并发导入 10 份 PDF 不再大面积报 `INGEST_BUSY` 且最终全部 `indexed=true`。
   - 为 `list_attachments()` 增加短 TTL 缓存，为 `LCSCClient` 增加限流与 `HTTP 203` 识别，并在 `document_import.py` 将 `203` 映射为 `503`（问题 #4）；验证 `documents → preview → import` 对同一料号不重复抓取 `item.szlcsc.com` HTML。
3. **第三批（P2，改善分类体验）**：
   - 优化 `catalog_paths()` 多路径处理、细分回退告警并完善默认分类预设（问题 #5）。
4. **文档与契约回归**：
   - 若涉及接口参数或错误码调整，同步更新 [MCP/Agent 协议](MCP-PROTOCOL.md)、[HTTP API 参考](HTTP-API.md) 并运行 `python -B -m unittest tests.test_docs` 与 `python -B tools/check_docs.py`。
