# HTTP API 参考

REST 手册查询和读取统一使用 `/api/v2/*`，元器件数据源使用 `/api/providers`。只读接口与 MCP 共用领域逻辑。本文列出端点和参数；返回字段、游标、页码与引用见 [MCP/Agent 协议](MCP-PROTOCOL.md)。

旧 `/api/search`、`/api/page`、`/api/pages`、`/api/grep`、`/api/outline`、`/api/files`、`/api/categories` 查询/读取别名已删除。索引、配置、数据包和统计管理接口仍使用各自的 `/api/*` 路径。

## 1. 查询与文档读取

| 方法与路径 | 主要参数 | 用途 |
|---|---|---|
| `GET /api/v2/resolve-part` | `query`、`provider`、`limit`（默认 20，最多 30） | 默认本地解析型号或商品号；有精确候选时只保留精确项，先判歧义再截取 |
| `GET /api/v2/evidence` | `query`、`model_no`、`manufacturer`、`category`、重复 `files`、`top_k`（默认 3，最多 5）、`include_context`、`mode`、`rerank`、`structured` | 核验原件后返回索引证据。默认 `fts`、不重排、不取上下文；可选命中页与相邻页摘录 |
| `GET /api/v2/search` | `query`、`manufacturer`、`category`、`file`、重复 `files`、`top_k`、`max_per_doc`、`mode`、`rerank`、`detail`、`structured` | 默认 `mixed`、重排、`standard`；可选 `fts` / `vector` / `auto`、`compact` / `debug` |
| `GET /api/v2/grep` | `pattern`、`match_mode`、`manufacturer`、`category`、`file`、重复 `files`、`max_hits`、`context`、`flex_separator`、`cursor` | `regex`（默认）、`literal` 或 `symbol`，按页聚合上下文 |
| `GET /api/v2/page` | `file`、`page`、`expected_md5`、`max_chars`、`cursor` | 读取单页，支持续读 |
| `GET /api/v2/pages` | `file`、`pages`、`expected_md5`、`max_chars`、`cursor` | 一次最多 50 页，共享预算；部分越界按项报错，全部越界返回 400 |
| `GET /api/v2/outline` | `file`、`max_level`、`limit`、`cursor`、`expected_md5` | 分页目录与 `section_id` |
| `GET /api/v2/section` | `file`、`section_id`、`expected_md5`、`max_chars`、`cursor` | 读取 Markdown 标题范围或 PDF 书签页范围 |
| `GET /api/v2/files` | `category`、`file`、`model_no`、`manufacturer`、`kind`、`keyword`、`quality`、`suspect_only`、`limit`、`cursor` | 已索引文件元数据服务端筛选、分页及可选提取体检 |
| `GET /api/v2/categories` | 无 | 已索引类别 |
| `GET /api/v2/status` | 无 | 源文件/索引覆盖与 OCR 最近真实调用 |
| `GET /api/v2/render` | `file`、`page`、`clip`、`max_size`、`expected_md5` | 本地 PDF 页图 JPEG，不调用模型 |

普通手册路径相对 `PDF_ROOT`，`external/<相对路径>` 相对 `EXTERNAL_ROOT`，`external/@roots/<根名>/<相对路径>` 指向服务端登记的命名根。读取时拒绝绝对路径、`..` 穿越和符号链接越界。搜索和 grep 的 `file` 是字面子串，`%` 和 `_` 不是通配符。`files` 用重复参数列出至多 50 个精确逻辑路径，与其余条件取交集。省略不限，单独 `files=` 是空集合，空值与具体路径混传无效。

`files/search/grep/evidence` 的 `manufacturer` 精确匹配本地原厂、别名或现厂家，不是子串或商城品牌 ID。别名双向等价；A 被 B 收购后查 B 可含 A 的手册，查 A 不含 B 自有产品。筛选与其他条件取交集，不自动联查商城。`files` 可返回 `manufacturer/current_manufacturer/manufacturer_aliases`。归档规则或绑定损坏时，无厂家条件的文件列表、型号查询保留结果并返回 `MANUFACTURER_UNAVAILABLE` 警告；显式按厂家筛选则报错，不会扩大为全库查询。

`resolve-part` 不接收该筛选；候选缺厂家且关联手册能确定唯一原厂时回填 `candidates[].manufacturer`。`resolution=exact` 只确认型号或商品号。另看顶层及候选的 `manual_resolution`（`not_found`、`unique`、`ambiguous`）和截断前不同路径数 `manual_count`；`candidates[].files` 仍是路径数组，`file_versions` 同序列出版本提示，空字符串表示未知。

`evidence` 按不区分大小写的完整 `model_no` 与 `manufacturer`、`category`、`files` 取交集。同型号多份手册时 HTTP 200 返回 `manual_resolution=ambiguous`、`warnings[].code=MANUAL_AMBIGUOUS`、`manuals[]` 和空 `evidence`，不是“参数不存在”。核对厂商和版本后只传选定的一条 `files` 重查；不要通过 `top_k=1`、取首项或混合不同手册的条件和值来消歧。比较版本应分开请求。详见[手册选择与证据契约](MCP-PROTOCOL.md#1-从型号查到原文)。

示例（路径和型号按实际结果替换）：

```text
GET /api/v2/resolve-part?query=QMC6309
GET /api/v2/evidence?query=VDD&model_no=QMC6309&files=01_传感器/QMC6309.pdf
GET /api/v2/search?query=VDD&manufacturer=TI&mode=fts&rerank=false&detail=compact
GET /api/v2/grep?pattern=AT%2BMODE&match_mode=literal&files=A.md&files=B.pdf
```

- `evidence` 的 `source_verified` 仅核验文件版本和页号；`snippet_match` 默认 `not_checked`。传 `include_context=true` 后区分整段匹配（`exact`）、仅定位到相同整行（`anchor_only`）、未匹配（`not_matched`）和无可读文字（`no_text`）。后两者请检查 `warnings` 并复核原件，PDF 可用 `/api/v2/render`。
- `search`、`resolve-part`、`evidence` 截断时按 `continuation.type=refine_query` 缩小范围重查，不传 `cursor`。其余支持分页的接口在 `type=cursor` 时把 `next_cursor` 原样传回。
- 单页、多页、章节、目录和页图可传 `expected_md5`（搜索或证据的 `snippet_ref.index_md5`，grep 的 `index_md5`）。核验通过返回 `source_md5`。`render.clip` 是 JSON 字符串，如 `[0,0,0.5,0.5]`；成功返回 `image/jpeg`，引用 JSON 在 `X-PDF-RAG-Metadata` 响应头。
- 手册与 Provider 只读路由在 OpenAPI 中声明成功响应及 400/404/409/500 错误。JSON 带 `schema_version=2`；领域错误为 `{error:{code,message,details}}`。409 `SOURCE_CHANGED` 需核对原件与索引，409 `SEARCH_INVALIDATED` 需重新检索。FastAPI 参数类型、枚举校验保留标准 422。
- FTS-only 索引（`INDEX_PROFILE=fts_only` 或库内 `.index-profile.json` 标记）上，`search` 显式请求 `mode=vector`、`rerank=true` 或 `structured=true` 返回 400 `MODEL_DISABLED`，应改用 `mode=fts, rerank=false, structured=false`；默认 `mixed`/`auto` 会被限制为纯 FTS 并在 `warnings` 给出 `FTS_ONLY_PROFILE`。`GET /api/health`、`GET /api/stats` 与 `GET /api/v2/status` 返回 `index_profile`（`full` / `fts_only` / `unknown`，旧服务可能省略）。模式为 `unknown` 时，`stats.warnings` 与 `status.health.warnings` 提供 `INDEX_PROFILE_UNKNOWN` 告警，跳过向量诊断。此时 stats 的空分区列表不表示分区不存在。FTS-only 库的健康度不报 `VECTOR_MISSING` 等向量告警。

**文件清单浏览方式**：`/api/v2/files?keyword=QMC&kind=pdf&limit=30` 的 keyword（至多 256 字符）为不区分大小写的字面子串，在文件名、型号、C 编号、原厂、现厂家、别名之间取并集；与其他条件取交集。返回 `total` 是同一版本、同一筛选范围的完整计数，`count` 仅为当前批次大小。按 `next_cursor` 续读，并保持筛选参数不变；版本、条件或相关归档元数据变化的无效游标必须从头读取。默认不计算提取质量；主动传 `quality=true` 或 `suspect_only=true` 才请求缓存的体检（冷缓存可能扫描索引文本），此时 `quality_checked` 为 true，逐文件返回可用的 `chars_per_page` / `suspect`，`suspect_count` 是筛选范围的异常数量，若体检不完整则为 null。suspect_only 仅返回确定异常的文件，不把无数据当正常。页数使用 `pages_basis=indexed_max_page`，不等同于原件真实页数。

### Provider 数据源

| 方法与路径 | 主要参数 | 用途 |
|---|---|---|
| `GET /api/providers` | 无 | 对应 `pdf_rag_list_providers`，列出 `name/enabled/capabilities` 与顶层 `manual_access`，不访问上游 |
| `GET /api/providers/plugins` | 无 | 已注册网站插件的公开信息、启用状态、能力与数字预算；不访问上游、不探测可达性、不包含密钥 |
| `GET /api/providers/archive-options` | 手册权限；`limit` 1–100（默认 50）、`cursor` | 对应 `pdf_rag_archive_options`，每页返回 `default_location`、位置 ID 数组 `locations`，仅 `categories[{id,primary,secondary}]` 分页；不返回根、前缀、厂家、补录或规则映射 |
| `GET /api/providers/{provider}/search` | `query`、`limit`（1–30，默认 30）、`page`、`sort`、`stock` | 按需查商品候选，不自动选第一项。兼容旧请求，默认不限现货 |
| `GET /api/providers/{provider}/catalogs` | `match`、`leaf`、`limit`（默认 30，最大 100）、`cursor` | 商城分类、完整路径与 `catalog_id`；与本地手册类别不同 |
| `GET /api/providers/{provider}/filter` | `catalog_id` 和/或 `query`、`page`、`limit`、`sort`、`preorder`、`brands`、`packages`、`arrange`、`params`、`min_price`、`max_price`、`facets` | 商城条件查询，默认只取现货；数组参数重复传值，封装内的逗号不拆分 |
| `GET /api/providers/{provider}/products/{product_id}` | 商品 ID、`include_price`（默认 `true`） | 查询已选商品参数、库存与阶梯价；传 `false` 不额外查实时价格库存 |
| `GET /api/providers/{provider}/products/{product_id}/documents` | 商品 ID、`local_only`（默认 `false`）、`kind=all/spec/cert` | 只列出商城附件与本地绑定，不访问原厂、不下载文件；`local_only=true` 时只按确切商品号查本地，即使在线来源已关闭 |
| `GET /api/providers/{provider}/products/{product_id}/archive/{document_id}` | 手册权限，可选归档头 | 立创附件路径预览，返回 `file/warnings/reused`，不下载 PDF、不写文件或绑定 |
| `POST /api/providers/{provider}/products/{product_id}/download/{document_id}` | 手册权限 | 仅返回已核验 PDF 二进制附件，不在服务器保存或启动入库 |
| `POST /api/providers/{provider}/products/{product_id}/import/{document_id}` | 手册权限，可选归档头 | 复用或下载指定附件、验证 PDF、持久化商品绑定并按需定向入库 |
| `POST /api/providers/{provider}/sync` | 管理令牌 | 须启用来源并支持 `sync`。同步默认和所有命名外部根的新增、修改和删除，不刷新商城 |

`resolve-part` 只有指定 `provider` 才额外查商城。立创需设 `LCSC_ENABLED=1` 后重启；调在线接口前检查 `enabled` 与相应 `capabilities`。归档选项、预览、仅下载及导入遵循[手册权限](CONFIGURATION.md#单份手册的访问权限)。`GET /api/providers` 的顶层 `manual_access` 如 `{"mode":"trusted","header":null,"available":true}`；`mode=token` 时在请求头 `header` 指定的名称下发送凭据，默认 `X-Manual-Token`。`available` 不校验当前调用者。不要把令牌放到 URL 或请求体。跨站浏览器请求、错误或重复凭据返回 403，配置无效为 503；预览和导入响应为 `schema_version=2` 的 JSON，附件操作错误保留 `detail`。全量同步另需管理头。入库锁已占用时，导入和同步返回 409，不影响预览和「仅下载」。

- `catalogs` 依据商城分类返回 `catalogs[].catalog_id/name/path/leaf`，`next_cursor` 非空时保持条件续读。`filter` 优先传明确的 `catalog_id`；仅给 `query` 时根据搜索首页推断分类，不代表覆盖全商城。`limit` 1–30（默认 10），`page` 1–150；`sort` 为综合 0、价格升/降 1/2、销量 6、库存降/升 8/9，默认仅现货，`preorder=true` 含预订。
- `brands` 是品牌编号，`packages` 是封装（如 `SMD,4x4mm`），`arrange` 是包装；`params` 如 `CPU内核=RISC-V4C,STM8`、`温度精度<=±0.5℃`。同项多值 OR，不同项 AND。三类列表各最多 30 项，HTTP 中 `+`、`%` 等必须按参数值编码。`facets=true` 可取选项；留意 `facets_truncated`、`capped` 与 `warnings`，不得把分片后的首片总量当全局总量。商城属性可能未标注，终选仍应查原件。
- 立创 `search` 和 `filter` 返回 `page/limit/total/capped/has_more`。`total=null` 表示未知；商城显示 500 时按下限处理。到约 1500 条、150 页或受限的合并请求预算时，按 `warnings` 缩小条件。`filter.candidates[]` 附列表已有的 `stock_quantity`、`first_tier_price`（十进制字符串）、`first_tier_minimum_quantity` 和 `currency`，缺项为 `null`，不额外请求每个商品。首档按数量门槛从低到高取，不是整张表的最低价格，也不是实际起购量。
- 商品详情与价格库存分开返回。价格库存请求失败时保留 `detail`，返回 `price_stock=null` 和告警；来源不提供该能力也可为 `null`。
- 确切商品号的在线附件请求遇到传输或响应故障，仍可返回本地绑定并告警；绑定文件不可读则保留在线附件并报 `BINDINGS_UNAVAILABLE`。商品歧义或不存在仍报错，不伪装成空附件。
- 附件由路径中的 `product_id` 和该商品列出的 `document_id` 指定，不接受客户端 URL 或目标路径。`archive`、`download` 与 `import` 均拒绝查询参数和请求体（包括 `{}`），否则返回 400。
- 立创 `archive` 预览和 `import` 导入使用相同的可选请求头：`X-Archive-Location` 传位置 ID（省略用 `default_location`），`X-Archive-Category` 传预设分类 ID（省略自动分类）。用 `GET /api/providers/archive-options` 读取 ID，不传根名、目录或立创 `catalog_id`。「仅下载」不使用归档选项。
- `archive-options` 每页的位置列表、默认位置和分类总数应一致，分类 ID 不重复；翻页期间规则变化需从头读取。归档规则不可读返回 503 `ARCHIVE_RULES_UNAVAILABLE`。预览、下载、导入共用附件错误码 `DOCUMENT_IMPORT_FAILED`，例如附件失效为 404，数据源超时为 503。
- 联网数据源路由和指定 `provider` 的 `resolve-part` 遇到限流时返回 503 `PROVIDER_RATE_LIMITED`，预览、下载、导入也一样；`details.retry_after` 是建议等待的秒数，到时按原参数重试，不要改写条件。商品详情的价格库存和附件列表遇到限流时仍返回 200，并在 `warnings` 中说明。
- `archive` 返回库内 PDF 相对路径 `file`、`reused` 与 `warnings`。`import` 返回 `ok=true`、来源 `provider`、商品号 `product_id`、附件 `document_id`、`file`、`sha256`、正整数 `bytes` 和索引状态；复用原件时可省略 `pages` 和 `warnings`。入口已忙返回 409 `INGEST_BUSY`，尚未取件。
- 本地绑定查询中的 `BINDINGS_UNAVAILABLE` 或 `PENDING_UNAVAILABLE` 表示绑定或待索引状态暂不可读。保留已有信息，刷新确认后再操作，不能把本次结果当作无绑定或待索引。
- 预览已关联附件可直接返回 `reused=true`；新附件可能查询商城附件、商品和分类元数据。预览不预留路径；确认导入时重传相同选择，最终以响应 `file` 为准。
- `external=true` 只标明链接来自原厂，不表示禁止下载，也不保证能下载。服务匿名请求公开的 HTTP(S) 文件，支持正常重定向，不设品牌白名单。若原厂返回网页等非 PDF 内容，服务不保存，也不解析网页寻找下载地址；Web 仍可选「打开原厂链接」。
- 新 PDF 在所选位置下按[归档规则](CONFIGURATION.md#立创手册归档)写入，如 `external/传感器/温湿度传感器/厂商A/C123_ABC123_规格书.pdf`。相同内容可复用旧路径、普通手册或绑定多个 SKU；同名不同内容追加 SHA-256 前 12 位，仍冲突则返回 409，不覆盖或迁移原件。
- 附件 ID 按来源、商品、类型、主机和路径生成，不受名称变化影响。商城附件忽略签名参数，原厂链接还计入查询串。导入先核验已有绑定，来源关闭后仍可对已核验的本地附件重试入库。`stored` 是新写入 PDF；`indexed=true` 表示内容已在库，新增关联改变身份信息时仍可能同时 `ingest_started=true` 或 `pending_indexing=true`。前者仅表示已启动，后者需要重试，并非排队；完成后刷新本地绑定、`status` 或 `/api/state`，再按 `files` 查证。

## 2. 原文件、统计与提取质量

| 方法与路径 | 用途 |
|---|---|
| `GET /api/pdf?file=` | 原文件内联/下载；PDF 可用 `#page=N`，Markdown 按下载处理 |
| `GET /api/health` | 轻量存活探针，不扫描索引或访问上游，供容器健康检查；附 `index_profile` |
| `GET /api/stats` | 索引文档/块数、类别、历史与向量分区覆盖率；附 `index_profile` |
| `GET /api/overview` | 有界、60 秒缓存的本地综合概况，源/索引/容量/任务与注册来源列表；无上游探测，详见 [总览接口](OVERVIEW-API.md) |
| `GET /api/runtime/metrics` | 本地 MCP 小时聚合及有界历史检索日志样本，`window=24h/7d/30d`；无上游调用，详见 [运行统计](RUNTIME-METRICS-API.md) |
| `GET /api/state` | 当前或最近一次索引任务进度及实际任务锁状态、当前索引模式 |
| `GET /api/history` | 索引历史 |
| `GET /api/extract/report?limit=` | 逐文档提取质量与低文本告警 |
| `GET /api/ocr/health` | OCR 配置与最近一次真实调用，不主动探测 |

`/api/stats` 与 `/api/v2/status` 用途不同：前者偏索引和向量分区，后者增加源目录覆盖对比。`run_state.json` 的进度不能替代索引数量。

## 3. 配置

| 方法与路径 | 用途 |
|---|---|
| `GET /api/config` | 读取可调参数、默认值、范围、实际来源、生效时机、风险/停用/依赖元数据，以及不含路径与密钥的只读 `deployment` 概况 |
| `PUT /api/config` | 整批校验 `{"values":{...}}`，落盘成功再更新内存；失败不保留部分改动 |
| `POST /api/config/reset` | `{"names":["rrf_k"]}` 清除指定覆盖；无请求体或 `{}` 重置全部。`names` 为空数组、`null`、含非法名称或请求有未知字段均返回 400 |

配置类别、优先级和生效时机见[配置说明](CONFIGURATION.md)。

### 独立 Books Collection（只读，默认禁用）

需在部署环境中登记可信 registry；见 [独立书籍库](BOOKS-COLLECTION.md)。各 endpoint 只接受逻辑 collection ID、源 ID、检索条件和版本绑定的游标/证据 ID，不接收本机路径。不会自动构建索引或调用模型。

| 方法与路径 | 用途 |
|---|---|
| `GET /api/collections` | 已登记库和来源/能力的有界目录 |
| `GET /api/collections/{cid}/status` | 该库的索引契约、版本、索引文档/块/大小、来源与格式统计 |
| `GET /api/collections/{cid}/documents` | 条件过滤与版本绑定的游标分页 |
| `GET /api/collections/{cid}/search` | 仅本地 FTS，显式启用且已登记时可选择精确/数值/图 fill-only |
| `GET /api/collections/{cid}/read` | 按文档版本和 block ID 校验原件；失败不得引用旧文本 |

## 4. 索引任务

| 方法与路径 | 用途 |
|---|---|
| `POST /api/ingest?rebuild=` | 启动增量或主表重建任务 |
| `POST /api/ingest/files` | 对 `{"files":[相对路径,...]}` 仅重新处理指定文件，不扫描/删除其他文件 |

这些接口只负责启动任务，忙时检查响应的 `ok/error`。成功启动不表示已入库；用 `/api/state` 的 `phase` 和 `/api/history` 的 `status` 区分 `done/partial/failed`。`rebuild=true` 会重提取普通根和全部外部根的手册，同盘重建主表与当前分区。

## 5. 配置与数据包导入导出

| 方法与路径 | 用途 |
|---|---|
| `GET /api/export/config` | 导出可调配置，不含密钥 |
| `POST /api/import/config/inspect` | 同配置导入请求体，只读校验，返回规范化差异 `changes`、警告和 `revision`；不写盘、不调用上游，服务地址仅显示主机 |
| `POST /api/import/config` | 导入可调配置；新版客户端确认预检后传 `expected_revision`，配置变化时 409 要求重新预检（旧客户端兼容缺省） |
| `POST /api/export/bundle` | `include_docs=true`、`include_external=false` 分别选择普通、外部手册原件；`level` 为 1–19（默认 6） |
| `GET /api/export/bundles` | 列出数据包及清单摘要 |
| `GET /api/export/download` | 用 `name` 下载数据包 |
| `DELETE /api/export/bundle` | 用 `name` 删除指定数据包 |
| `POST /api/import/inspect` | 传 `{"name":"包文件名"}` 只读清单，对比契约与 `blocking_if_apply/blocking_if_keep` |
| `POST /api/import/bundle` | 传 `name` 与 `restore_docs/replace_index/apply_provider`，三个开关均默认 `true`，必须用 JSON 布尔值，字符串或额外字段返回 422 |

构建和导入与入库互斥，忙时返回 409。构建成功也要检查 `missing_documents/warnings`，索引引用数不等于随包原件数。只恢复手册时设 `replace_index=false`，不应用服务配置。`index_backup`、挂载点内切换和回滚边界见[运维手册](OPERATIONS.md#3-数据包迁移)。

## 6. 管理接口

默认 `ADMIN_AUTH_MODE=token`，以下操作及 Provider 外部全量同步要求请求头 `X-Admin-Token` 匹配服务端 `ADMIN_TOKEN`。服务端未配置、请求缺少令牌、错误或重复令牌均返回 403。明确部署为 `trusted_local` 后，管理员操作免令牌（不是本机 IP 白名单），跨站浏览器写请求与管理请求仍被拒绝。未知模式拒绝管理操作。手册令牌不能替代管理令牌；这不是全站鉴权，仍必须限制站点访问。

| 方法与路径 | 用途 |
|---|---|
| `GET /api/admin/access` | 无需鉴权，只返回管理模式 `token` / `trusted_local` / `unavailable` 与布尔 `available`，不泄露令牌 |
| `GET /api/admin/archive` | 返回 `{"roots":["default","nas"],"rules":{…}}`；`roots` 只列已登记的根名，不公开磁盘路径 |
| `PUT /api/admin/archive` | 请求体为完整 `rules` 对象本身，不包 `roots/rules`，不是局部更新。保存后返回与 GET 同形的结果 |
| `POST /api/admin/archive/directories` | 例：`{"location":"default","category_ids":["sensor"],"preview":true}`。返回逻辑目录 `directories` 和新建数 `created` |
| `POST /api/admin/restart` | 重启后端；索引任务占用时返回 409 |
| `POST /api/admin/shutdown` | 关闭后端；索引任务占用时返回 409，容器自动重启策略可能拉起服务 |

- 先 GET 再修改并 PUT [归档规则](CONFIGURATION.md#立创手册归档)。位置和预设分类 ID 各自唯一，限 1–48 位英文字母、数字、`_`、`-`；存储位置只引用已登记根名和相对前缀。规则校验失败返回 422，配置不可读或保存失败返回 503。
- 预建使用已保存的规则。`location` 省略用默认位置；`category_ids` 为本地预设 ID 字符串数组，`catalog_ids` 为立创分类编号整数数组，合计选 1–2000 项。仅显式传非空 `catalog_ids` 才读取商城分类树，按首、末级生成目录；找不到唯一匹配时整批拒绝。`preview` 默认 `true`（只预览，`created=0`），确认后传 `false` 才创建去重后的所选分类目录，跳过已有目录，不建厂家目录或下载附件。
