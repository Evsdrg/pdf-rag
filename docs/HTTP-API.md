# HTTP API 参考

REST 手册查询和读取统一使用 `/api/v2/*`，元器件数据源使用 `/api/providers`。只读接口与 MCP 共用领域逻辑。本文列出端点和参数；返回字段、游标、页码与引用见 [MCP/Agent 协议](MCP-PROTOCOL.md)。

旧 `/api/search`、`/api/page`、`/api/pages`、`/api/grep`、`/api/outline`、`/api/files`、`/api/categories` 查询/读取别名已删除。索引、配置、数据包和统计管理接口仍使用各自的 `/api/*` 路径。

## 1. 查询与文档读取

| 方法与路径 | 主要参数 | 用途 |
|---|---|---|
| `GET /api/v2/resolve-part` | `query`、`provider`、`limit`（默认 20，最多 30） | 默认本地解析型号或商品号；有精确候选时只保留精确项，先判歧义再截取 |
| `GET /api/v2/evidence` | `query`、`model_no`、`category`、重复 `files`、`top_k`（默认 3，最多 5）、`include_context`、`mode`、`rerank`、`structured` | 核验原件后返回索引证据。默认 `fts`、不重排、不取上下文；可选命中页与相邻页摘录 |
| `GET /api/v2/search` | `query`、`category`、`file`、重复 `files`、`top_k`、`max_per_doc`、`mode`、`rerank`、`detail`、`structured` | 默认 `mixed`、重排、`standard`；可选 `fts` / `vector`、`compact` / `debug` |
| `GET /api/v2/grep` | `pattern`、`match_mode`、`category`、`file`、重复 `files`、`max_hits`、`context`、`flex_separator`、`cursor` | `regex`（默认）、`literal` 或 `symbol`，按页聚合上下文 |
| `GET /api/v2/page` | `file`、`page`、`expected_md5`、`max_chars`、`cursor` | 读取单页，支持续读 |
| `GET /api/v2/pages` | `file`、`pages`、`expected_md5`、`max_chars`、`cursor` | 一次最多 50 页，共享预算；部分越界按项报错，全部越界返回 400 |
| `GET /api/v2/outline` | `file`、`max_level`、`limit`、`cursor` | 分页目录与 `section_id` |
| `GET /api/v2/section` | `file`、`section_id`、`expected_md5`、`max_chars`、`cursor` | 读取 Markdown 标题范围或 PDF 书签页范围 |
| `GET /api/v2/files` | `category`、`file`、`model_no`、`kind`、`limit`、`cursor` | 已索引文件元数据分页 |
| `GET /api/v2/categories` | 无 | 已索引类别 |
| `GET /api/v2/status` | 无 | 源文件/索引覆盖与 OCR 最近真实调用 |
| `GET /api/v2/render` | `file`、`page`、`clip`、`max_size`、`expected_md5` | 本地 PDF 页图 JPEG，不调用模型 |

普通手册的逻辑路径相对 `PDF_ROOT`，`external/<相对路径>` 相对 `EXTERNAL_ROOT`。读取时拒绝绝对路径、`..` 穿越和 symlink 越界。搜索和 grep 的 `file` 是字面子串，`%` 和 `_` 不是通配符。`files` 用重复参数列出至多 50 个精确路径，与其余条件取交集。省略不限，单独 `files=` 是空集合，空值与具体路径混传无效。

`resolve-part` 的 `resolution=exact` 只确认型号或商品号。另看顶层及候选的 `manual_resolution`（`not_found`、`unique`、`ambiguous`）和截断前不同路径数 `manual_count`；`candidates[].files` 仍是路径数组，`file_versions` 同序列出版本提示，空字符串表示未知。

`evidence` 按不区分大小写的完整 `model_no` 与 `category`、`files` 取交集。同型号多份手册时 HTTP 200 返回 `manual_resolution=ambiguous`、`warnings[].code=MANUAL_AMBIGUOUS`、`manuals[]` 和空 `evidence`，不是“参数不存在”。核对厂商和版本后只传选定的一条 `files` 重查；不要通过 `top_k=1`、取首项或混合不同手册的条件和值来消歧。比较版本应分开请求。详见[手册选择与证据契约](MCP-PROTOCOL.md#1-从型号查到原文)。

示例（路径和型号按实际结果替换）：

```text
GET /api/v2/resolve-part?query=QMC6309
GET /api/v2/evidence?query=VDD&model_no=QMC6309&files=01_传感器/QMC6309.pdf
GET /api/v2/search?query=VDD&mode=fts&rerank=false&detail=compact
GET /api/v2/grep?pattern=AT%2BMODE&match_mode=literal&files=A.md&files=B.pdf
```

- `evidence` 的 `source_verified` 仅核验文件版本和页号；`snippet_match` 默认 `not_checked`。传 `include_context=true` 后区分整段匹配（`exact`）、仅定位到相同整行（`anchor_only`）、未匹配（`not_matched`）和无可读文字（`no_text`）。后两者请检查 `warnings` 并复核原件，PDF 可用 `/api/v2/render`。
- `search`、`resolve-part`、`evidence` 截断时按 `continuation.type=refine_query` 缩小范围重查，不传 `cursor`。其余支持分页的接口在 `type=cursor` 时把 `next_cursor` 原样传回。
- 单页、多页、章节和页图可传 `expected_md5`（搜索或证据的 `snippet_ref.index_md5`，grep 的 `index_md5`）。核验通过返回 `source_md5`。`render.clip` 是 JSON 字符串，如 `[0,0,0.5,0.5]`；成功返回 `image/jpeg`，引用 JSON 在 `X-PDF-RAG-Metadata` 响应头。
- 手册与 Provider 只读路由在 OpenAPI 中声明成功响应及 400/404/409/500 错误。JSON 带 `schema_version=2`；领域错误为 `{error:{code,message,details}}`。409 `SOURCE_CHANGED` 需核对原件与索引，409 `SEARCH_INVALIDATED` 需重新检索。FastAPI 参数类型、枚举校验保留标准 422。

### Provider 数据源

| 方法与路径 | 主要参数 | 用途 |
|---|---|---|
| `GET /api/providers` | 无 | 对应 `pdf_rag_list_providers`，列出 `name/enabled/capabilities`，不访问上游 |
| `GET /api/providers/{provider}/search` | `query`、`limit`（1–30，默认 30） | 按需查商品候选，不自动选第一项 |
| `GET /api/providers/{provider}/products/{product_id}` | 商品 ID | 查询已选商品参数、库存与阶梯价 |
| `GET /api/providers/{provider}/products/{product_id}/documents` | 商品 ID、`local_only`（默认 `false`） | 查附件及本地绑定；传 `true` 时只按确切商品号查本地，即使在线来源已关闭 |
| `POST /api/providers/{provider}/sync` | `X-Admin-Token` | 须启用来源并支持 `sync`。同步本地 `EXTERNAL_ROOT` 的新增、修改和删除，不向商城刷新附件 |
| `POST /api/providers/{provider}/products/{product_id}/import/{document_id}` | `X-Admin-Token` | 下载已列出的特定附件、验证 PDF、持久化商品绑定并定向入库 |

`resolve-part` 只有指定 `provider` 才额外查商城。立创需设 `LCSC_ENABLED=1` 后重启；调在线接口前检查 `enabled` 与相应 `capabilities`。导入和同步必须携带管理令牌。新下载的手册写入独立可写的 `EXTERNAL_ROOT`；只接受来源列出的附件 ID，不接受任意 URL，原厂外链仅展示。任务已占用入库锁时返回 409。

- 商品详情与价格库存分开返回。价格库存请求失败时保留 `detail`，返回 `price_stock=null` 和告警；来源不提供该能力也可为 `null`。
- 确切商品号的在线附件请求遇到传输或响应故障，仍可返回本地绑定并告警；绑定文件不可读则保留在线附件并报 `BINDINGS_UNAVAILABLE`。商品歧义或不存在仍报错，不伪装成空附件。
- 附件 ID 按来源、商品、类型、主机和路径生成，名称或签名变化不影响 ID。导入先核验已有绑定，来源关闭后仍可对已核验的本地附件重试入库。`stored` 表示新写入 PDF；`indexed=true` 表示已复用索引。`ingest_started=true` 只表示任务已启动；落盘后若任务忙或启动失败，`pending_indexing=true` 表示需再次导入或定向重跑，不会自动排队。

## 2. 原文件、统计与提取质量

| 方法与路径 | 用途 |
|---|---|
| `GET /api/pdf?file=` | 原文件内联/下载；PDF 可用 `#page=N`，Markdown 按下载处理 |
| `GET /api/health` | 轻量存活探针，不扫描索引或访问上游，供容器健康检查 |
| `GET /api/stats` | 索引文档/块数、类别、历史与向量分区覆盖率 |
| `GET /api/state` | 当前或最近一次索引任务进度 |
| `GET /api/history` | 索引历史 |
| `GET /api/extract/report?limit=` | 逐文档提取质量与低文本告警 |
| `GET /api/ocr/health` | OCR 配置与最近一次真实调用，不主动探测 |

`/api/stats` 与 `/api/v2/status` 用途不同：前者偏索引和向量分区，后者增加源目录覆盖对比。`run_state.json` 的进度不能替代索引数量。

## 3. 配置

| 方法与路径 | 用途 |
|---|---|
| `GET /api/config` | 读取可调参数、默认值、范围和覆盖状态，不含环境密钥 |
| `PUT /api/config` | 整批校验 `{"values":{...}}`，落盘成功再更新内存；失败不保留部分改动 |
| `POST /api/config/reset` | `{"names":["rrf_k"]}` 清除指定覆盖；无请求体或 `{}` 重置全部。`names` 为空数组、`null`、含非法名称或请求有未知字段均返回 400 |

配置类别、优先级和生效时机见[配置说明](CONFIGURATION.md)。

## 4. 索引任务

| 方法与路径 | 用途 |
|---|---|
| `POST /api/ingest?rebuild=` | 启动增量或主表重建任务 |
| `POST /api/ingest/files` | 对 `{"files":[相对路径,...]}` 仅重新处理指定文件，不扫描/删除其他文件 |

这些接口只负责启动任务，忙时检查响应的 `ok/error`。成功启动不表示已入库；用 `/api/state` 的 `phase` 和 `/api/history` 的 `status` 区分 `done/partial/failed`。`rebuild=true` 会重提取两处来源，同盘重建主表与当前分区。

## 5. 配置与数据包导入导出

| 方法与路径 | 用途 |
|---|---|
| `GET /api/export/config` | 导出可调配置，不含密钥 |
| `POST /api/import/config` | 导入可调配置 |
| `POST /api/export/bundle` | `include_docs=true`、`include_external=false` 分别选择普通、外部手册原件；`level` 为 1–19（默认 6） |
| `GET /api/export/bundles` | 列出数据包及清单摘要 |
| `GET /api/export/download` | 用 `name` 下载数据包 |
| `DELETE /api/export/bundle` | 用 `name` 删除指定数据包 |
| `POST /api/import/inspect` | 传 `{"name":"包文件名"}` 只读清单，对比契约与 `blocking_if_apply/blocking_if_keep` |
| `POST /api/import/bundle` | 传 `name` 与 `restore_docs/replace_index/apply_provider`，三个开关均默认 `true`，必须用 JSON 布尔值，字符串或额外字段返回 422 |

构建和导入与入库互斥，忙时返回 409。构建成功也要检查 `missing_documents/warnings`，索引引用数不等于随包原件数。只恢复手册时设 `replace_index=false`，不应用服务配置。`index_backup`、挂载点内切换和回滚边界见[运维手册](OPERATIONS.md#3-数据包迁移)。

## 6. 管理接口

| 方法与路径 | 用途 |
|---|---|
| `POST /api/admin/restart` | 重启后端，需 `X-Admin-Token` |
| `POST /api/admin/shutdown` | 关闭后端，需 `X-Admin-Token` |

`ADMIN_TOKEN` 留空时，重启、关闭及 Provider 导入、同步均返回 403。该令牌不是其他写接口的统一鉴权；部署时应限制对服务的访问。
