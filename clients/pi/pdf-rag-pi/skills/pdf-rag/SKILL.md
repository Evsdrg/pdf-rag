---
name: pdf-rag
description: 查阅已索引的元器件 PDF/Markdown 手册，核对引脚、参数、寄存器、封装和订购型号；按需查商城商品、库存、价格或按参数选型，预览归档目标并在明确授权后导入手册。
---

# 元器件手册库检索

21 个 `pdf_rag_*` 工具中，20 个只读，只有 `pdf_rag_provider_import` 会下载并索引手册。**只读不等于离线**。以下“本地”指 PDF-RAG 服务不再访问外部模型或商城。查工作区代码或文档请用宿主自带的 `grep`/`read`。

## 先选工具

| 需要 | 使用方式 |
|---|---|
| 查引脚名、寄存器或原文 | 本地用 `pdf_rag_grep(pattern="VDD_APC", match_mode="symbol")`，查 `AT+MODE` 用 `literal`。命中后回读原页。 |
| 确认型号、商品号或手册 | `pdf_rag_resolve_part(query="W25Q32JW")` 默认只查本地；指定 `provider="lcsc"` 才联网。 |
| 已知型号或文件，找少量证据 | `pdf_rag_find_evidence(query="供电电压", model_no="W25Q32JW", top_k=3)`。默认本地 `fts`，不重排。`include_context=true` 才回读并比对上下文，可能联网 OCR。 |
| 探索问题、扩大召回 | `pdf_rag_search(query="W25Q32JW 供电电压", mode="auto", detail="compact")`。省略 `mode` 仍是混合召回并重排。 |
| 已知原件和页码 | 直接 `pdf_rag_read_page`，无需再检索；PDF 曲线和图纸用本地 `pdf_rag_render_page`。 |

**型号精确不代表手册唯一。** `resolve_part` 的 `resolution=exact` 仍可能伴随 `manual_resolution=ambiguous`。核对 `files` 与同序的 `file_versions`；`find_evidence` 提示 `MANUAL_AMBIGUOUS` 时查看 `manuals`，向用户确认厂商或版本，再传 `files=[确认的完整路径]`。不选首项、不用 `top_k=1` 代替消歧。比较版本时分开查询，分别引用单位、条件和参数，不能跨手册拼接。

## 控制检索成本和联网

- 只查本地索引：`mode="fts", rerank=false`，不要回读上下文。仅指定 `fts` 不会关闭 `search` 的重排。`mixed`、`vector` 和 `auto` 可能请求查询向量；重排和读页、读节的 OCR 也可能联网。
- `search` 的 `auto` 按意图选择召回，省略 `rerank` 时动态决定是否重排，显式 `true`/`false` 优先；`find_evidence` 的 `auto` 仍默认 `rerank=false`。查看 `strategy.intent`、`strategy.mode`、`strategy.rerank`，不要把 `auto` 当作离线保证。
- 只需候选位置时用 `search(detail="compact")`；默认 `standard` 还含计时和分数，排查降级或路由时用 `debug`。`find_evidence` 不接收 `detail`。两个工具的 `structured` 默认均关闭。

## 需要商品信息时

1. `pdf_rag_list_providers()` 本地查看启用状态、能力及顶层 `manual_access`。已知商品号且只找本地手册时，用 `pdf_rag_provider_documents(provider="lcsc", product_id="C123", local_only=true)`。搜索、筛选和在线列附件需要联网。
2. 按型号找商品用 `pdf_rag_provider_search`，`stock=true` 限现货。按参数选型先用 `pdf_rag_provider_catalogs(provider="lcsc", match="电阻", leaf=true)` 获取商城分类，不要把本地手册类别当 `catalog_id`。
3. 调 `pdf_rag_provider_filter`，至少给 `catalog_id` 或 `query` 之一，先传 `facets=true` 找选项。用返回的品牌 ID `brands`、封装 `packages`、包装 `arrange` 和 `params` 表达式筛选，如 `params=["阻值=10kΩ", "功率>=100mW"]`，以实际分面名称、单位和值为准。数组各最多 30 项，不拆开封装名内的逗号。`facets_truncated=true` 时先缩小范围。筛选默认仅现货；`preorder=true` 包含预订。价格用字符串，如 `max_price="0.10"`。
4. 搜索和筛选用 `page`（1–150）翻页；`sort` 为 0 综合、1/2 价格升/降、6 销量、8/9 库存降/升。确认商品号后用 `pdf_rag_provider_part` 查详情，不需要价格和库存就传 `include_price=false`。`pdf_rag_provider_documents` 的 `kind` 可选 `all`、`spec`、`cert`。商品页不能替代规格书；只对确认过的已索引路径继续查证据。

列附件只查商城列表和本地绑定，不访问原厂、不下载。`external=true` 只标明链接来源，不能据此判断能否下载。不要承诺能从网页中提取 PDF。

## 用户要求预览或导入手册时

1. 先看 `manual_access` 的 `mode`、`header`、`available`。`trusted` 无需令牌；`token` 模式由部署者在 pi 客户端环境配置 `PDF_RAG_MANUAL_TOKEN` 和可选的 `PDF_RAG_MANUAL_TOKEN_HEADER`（默认 `X-Manual-Token`，旧服务可用 `X-Admin-Token`）。仅归档选项、预览、导入使用此配置。不可用或鉴权失败就停止，提示检查部署，**不要索取、读取、打印或在参数里传令牌**。
2. 从 `provider_documents` 确认商品及附件，使用原样的 `provider`、`product_id`、`document_id`（64 位小写十六进制）。不要猜 ID、传链接或使用文件路径。若已绑定可用手册，优先核对现有索引。
3. 本地只读的 `pdf_rag_archive_options(limit=50, cursor="")` 列出目标。`limit` 范围 1–100；每页重复 `default_location` 和 `locations`，只有 `categories` 分页。按 `primary`、`secondary` 确认后取 `id`，需要续页就传非空 `next_cursor`。可选 `location` 取 `locations` 中的位置，`category` 取分类 ID，均可留空；非空限 1–48 个 ASCII 字母数字、`_` 或 `-`。不要混用商城分类或索引路径。
4. 需要确认存放路径时用 `pdf_rag_provider_preview`，只读但可能联网。用户只要求查询或预览时不要导入。附件或位置有歧义时先核对。
5. **仅用户明确要求入库时**调用 `pdf_rag_provider_import`，走默认归档可跳过选项和预览。这是唯一写操作，可能联网下载并启动索引，不支持仅下载或管理操作。`ingest_started` 不代表 `indexed`；`pending_indexing` 表示附件已关联但索引待重试，两者不能同时为真，但 `indexed` 可与 `pending_indexing` 同时为真。适配器会核对 `schema_version: 2`、字段类型及返回的 `provider`、`product_id`、`document_id` 与本次请求一致（立创商品号不区分大小写）；校验失败就停止。超时或结果不明先用 `provider_documents(local_only=true)` 核对，不自动重试。
6. 归档失败时按 HTTP 状态和已知错误码判断。`INGEST_BUSY` 表示入口已忙，`ARCHIVE_RULES_UNAVAILABLE` 需要检查服务端归档配置，503 `PROVIDER_RATE_LIMITED` 表示数据源限流，商城查询会在 `details.retry_after` 给出建议等待秒数，到时原样重试，不要改写参数。查本地绑定时出现 `BINDINGS_UNAVAILABLE` 或 `PENDING_UNAVAILABLE`，先等状态可读再决定是否需要重试。

## 从候选页到可引用的原文

1. **定位**：`snippet` 是候选片段，不保证含答案，也可能缺表头、单位、条件或脚注。核实具体型号后，原样使用命中的逻辑路径 `file` 和页码 `page`，保留 `external/` 或 `external/@roots/<根名>/` 前缀，不拼接磁盘路径。
2. **校验版本**：取同一文件的 `snippet_ref.index_md5`，或 `grep` 命中页的 `index_md5`。若有值，后续 `read_page`、`read_pages`、`read_section`、`render_page` 都传入该值作为 `expected_md5`，续读也保留。若收到 **HTTP 409 `SOURCE_CHANGED`**，停止引用，请用户重索引后重新检索；不能去掉校验重试，也不能混引旧片段和新原件。
3. **核对上下文**：用 `pdf_rag_read_page` 读单页；表格跨页时用 `pdf_rag_read_pages`（如 `pages="58-60"`）。大手册可先用 `pdf_rag_get_outline` 找目录，再把返回的 `section_id` 传给 `pdf_rag_read_section`，不凭标题猜标识。
4. **处理截断**：`truncated=true` 只说明内容不完整。仅在有非空 `next_cursor` 时，将其作为 `cursor` 传回，其余参数不变。游标失效时从首批重新读。`search` 如返回 `continuation.type="refine_query"`，应细化查询、缩小文件范围或降低 `top_k` 后重查，不要构造游标。
5. **看图**：曲线、封装尺寸、原理图用 `pdf_rag_render_page`，可传归一化裁剪坐标。此工具只本地渲染，不调用 OCR；若宿主或模型不支持图片，不要用坐标轴文字推算曲线读值。

## 容易踩的点

- **选择 `grep` 的 `match_mode`**：默认 `regex` 使用正则，保留 `flex_separator`（默认开启），查小数点需转义。`literal` 精确匹配字面串，如 `2.4MHz` 不用转义；`symbol` 同样按字面查，但允许下划线和空白互换，如 `VDD_APC` 也能找到 `VDD APC`。
- **同族手册正文高度相似**:EC800M 与 ML307R 这类同族型号,正文几乎一样。命中结果
  里的 `model_no` / `product` 是区分依据,回答时要说清是哪份手册的哪个型号,不要
  张冠李戴。
- **`degraded` 字段**：表示某个检索通道发生降级，具体原因看 `notice/warnings`；
  不一定是上游限流，也可能是本地分区或配置问题。结果可能不完整，必要时用不依赖向量的
  `pdf_rag_grep` 交叉核对。
- **别猜型号**：`identity=unconfirmed` 只表示返回文档未确认型号，不代表全库不存在。
  重排分不是正确率概率。可用 `pdf_rag_list_files(model_no=...)` 筛选确认。
- **计数与页号**：grep 的 `indexed_matches` 包含索引重复，不是印刷页次数；PDF `page`
  是物理页，Markdown 是一级标题伪页；文件列表的 `pages` 是索引最大页号。
- **结构化实验**：`structured=true` 时，`retrieval_trace` 说明候选如何通过共享实体连接，
  不是兼容或因果证明；多窗片段用 `evidence_refs[]` 逐块核对，`snippet_ref` 只指第一窗。
  `structured_facts[]` 只投影明确表头的数值/单位/条件原文，同参数不同条件不得混用；
  条件为空表示原行未注明，不能当作任意条件适用。没有结构化事实时仍读原文，不猜测补齐。
- **内容副本不是料号确认**：`source_aliases` 只列本次折叠的同字节副本（最多四个），
  不表示料号等同或兼容；仍按结果自身的 file/page 引用，并核对具体订购行。
- **证据核对**：`source_verified` 仅核对版本和页号。`snippet_match=not_checked` 表示未回读；`include_context=true` 后，`exact` 表示整段匹配回读文本，`anchor_only` 仅定位到相同整行。`not_matched` 或 `no_text` 时不要直接引用索引片段，PDF 请按同一摘要渲染页图核对。
- **提取告警**：检查 `warnings`，OCR 失败保留原生文本；乱码单位、公式和曲线不能靠猜测修复。

## 类别与文件范围

用 `pdf_rag_list_categories` 取实时类别，用 `pdf_rag_list_files` 按类别、文件、型号或厂家筛选。文件列表只含**已索引**文件，源目录和索引的差异见 `pdf_rag_status` 的 `source_files`、`unindexed_files`。

确认厂家时，给 `list_files`、`search`、`grep` 或 `find_evidence` 传 `manufacturer="TI"`，与其他条件取交集。按本地原厂、别名或现厂家全名精确匹配，不查商城，不传品牌编号。若 A 被 B 收购，查 B 可含 A 的手册，反向不成立。`resolve_part` 只在候选缺厂家且原厂唯一时回填 `manufacturer`，不接收该筛选；未知时不要根据目录猜原厂。

`find_evidence`、`search`、`grep` 都可用 `category` 和 `files` 缩小范围。`files` 最多接收 50 个精确的库内相对路径。省略表示不限定文件；显式传 `files: []`（REST `files=`）表示**零命中**，不要把空集合改成全库查询。`search` 和 `grep` 还支持 `file` 按路径字面子串筛选。

## 引用规范

回答时给出**具体出处**:`文件路径` + 页码。例:"W25Q32JW 工作电压 1.7–1.95V
(`02_存储/C2456252_NOR+FLASH_W25Q32JWSSIQ+TR_规格书_WJ210118.PDF` 第 5 页)"。
手册数据可能有版本差异,给出处便于用户复核。
