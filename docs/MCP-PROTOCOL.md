# MCP / Agent 返回协议

MCP 提供 **21 个工具，20 个只读，只有 `pdf_rag_provider_import` 写库**。与 REST 共用手册查询、原件读取和单附件导入逻辑。只读指不改手册、索引或配置，不等于每次都离线。文本工具返回单份 JSON 文本（`schema_version: 2`），不在 `structuredContent` 里重复；页图另带图片块。路径和请求参数见 [HTTP API 参考](HTTP-API.md)。

## 1. 从型号查到原文

### 先确认是哪一颗器件

`pdf_rag_resolve_part(query, provider="", limit=20)` 默认只查本地。按完整商品号可通过绑定找回已索引的普通 PDF，即使文件名不含商品号。只有明确传 `provider` 才另查商城。`query` 为 1–200 个字符，`limit` 为 1–30。

按型号或商品号比对，不区分大小写。**有精确匹配就只留精确候选，再判歧义，最后按上限截取**。例如查 `ABC123` 不会把 `ABC123B` 混入精确结果；若两个商品号都对应 `ABC123`，即使 `limit=1` 也不是唯一命中。

- `resolution=exact`：唯一精确的型号或商品候选；`partial`：只有一个近似候选；`not_found`：没有候选。`ambiguous` 表示多个候选、商城截断或型号冲突等，按品牌、封装、商品号核实。`candidates[].exact` 只判断查询是否精确命中型号或编号。
- `resolve_part` 不接收 `manufacturer` 筛选。候选缺少厂家时，从关联手册回填唯一可确认的**原厂**到 `candidates[].manufacturer`，不以现厂家替代；未知或冲突时留空，不覆盖商城已有值。
- **手册另判**：顶层与每个候选都有 `manual_resolution=not_found|unique|ambiguous` 和 `manual_count`，分别按全部匹配候选、单个候选关联的不同索引路径计，均在截断前判断。存在多条路径时提示 `MANUAL_AMBIGUOUS`，不改变型号的 `resolution`。即使版本标签相同或可能是内容副本，也不能据此认定同一厂商、同一订购行。`unique` 也不保证原件仍可读。
- `total` 仍是筛选后的候选数。`candidates[].files` 仍为路径字符串数组（每项至多 50 份，省略数见 `files_omitted`），`file_versions` 是同序索引版本提示，`""` 表示未知。不要按顺序、版本大小或截断后的可见数量替用户选择。空列表不是全库搜索的理由。

### 再查证据

`pdf_rag_find_evidence` 默认 `mode="fts"`、`rerank=false`、`include_context=false`，返回 `evidence[]`，不生成答案。`top_k` 默认 3、最多 5。`model_no` 按完整型号匹配，不区分大小写，与 `manufacturer`、`category`、`files` 取交集。

指定 `model_no` 时，`manual_resolution/manual_count` 按上述交集计算，而不是按前 `top_k` 条计算。零路径不放宽；同型号还有多份手册时返回成功响应，但 `count=0`、`evidence=[]`，`warnings` 含 `MANUAL_AMBIGUOUS`。`manuals[]` 列出待选的 `file/model_no/version/c_id`，受 50 条及总字节预算限制。即使 `truncated=false`，也要按 `continuation={type:"refine_query",reason:"manual_ambiguous"}` 确认范围，不能将无证据当作参数不存在。

例如 `ABC123` 的 `resolution=exact`、`manual_count=2`，先确认用户要的是哪家厂商、哪一修订，再传 `model_no="ABC123", files=["chips/vendor-A/ABC123_rev1.pdf"]` 重查。版本文字不是精确选择器，`top_k=1` 也不消歧。若要比较版本，每次只传一份文件，分别引用参数、单位和适用条件。无 `model_no` 时也检查指定文件集、查询中识别的型号或实际命中型号是否存在同型号歧义；不把自由文本当作精确筛选器。探索跨文档候选仍用 `search`/`grep`。

每条证据的 `version` 和 `c_id` 是索引提示，未知时为空字符串，不代替原件摘要。

每条的 `text` 是**索引片段**。即使不取上下文，也会核对原件 MD5、能否打开和页号范围；通过才返回 `source_verified=true`、`file/page/page_basis` 与 `snippet_ref`。缺摘要（`SOURCE_UNVERIFIED`）、缺原件、原件变化或页码越界的命中会被跳过，原因见 `warnings`，因此 `count` 可能为零。核验版本不等于确认参数值或适用条件。

`include_context=true` 才回读 `context[]`，可能触发 OCR。按页号返回前页末尾（`basis=end`）、命中页、后页开头（`basis=start`）的摘录，各最多 500 字，只取存在的页。逐页看 `truncated/ocr/warnings`，不要把摘录当完整页。

`snippet_match` 单独说明索引片段和**命中页回读文本**的对应关系，不是 OCR 正确率：

- `not_checked`：默认未回读，不能用 `source_verified` 代替文字核对。
- `exact`：完整片段出现在回读文本中，按片段中心摘录（`basis=snippet`）。
- `anchor_only`：只找到含查询词、在该页唯一的相同整行，围绕这行摘录（`basis=anchor`）。未核对整段，仍需看表头、单位和条件。
- `not_matched` 或 `no_text`：分别报 `SNIPPET_NOT_MATCHED`、`PAGE_TEXT_EMPTY`，返回页首或空摘录。可能是格式变化、扫描页或提取错误，不能据此断定换版。PDF 请用同一 `file/page` 和 `expected_md5=snippet_ref.index_md5` 调用 `pdf_rag_render_page` 核对。

### 需要在线资料时

`pdf_rag_list_providers` 只读本地注册表。`enabled` 是在线开关，`capabilities` 是适配器实现的能力（含 `catalogs/filter`），不代表上游健康或授权。立创 `lcsc` 默认关闭。

- 已知商品号：`pdf_rag_provider_part(provider="lcsc", product_id="C8734", include_price=false)` 取 `detail.attributes.param`，无需额外请求实时库存。需报价则保留默认值，读取 `price_stock` 的币种与阶梯量；空值或告警不等于零库存。
- 只知道关键词：`pdf_rag_provider_search` 用 `page/limit/sort/stock` 查候选。区分同型号的商品号、品牌、封装；`resolve_part` 只有显式指定 `provider` 才会联查商城。
- 参数选型：`pdf_rag_provider_catalogs(provider="lcsc", match="温湿度", leaf=true)` 找商城分类编号；再用 `pdf_rag_provider_filter(provider="lcsc", catalog_id=922, facets=true, limit=3)` 确认可选项，最后加 `params=["温度精度<=±0.5℃", "湿度精度<=±3%RH"]` 重查。实际编号与参数以当次分面为准。默认仅现货，`preorder=true` 含预订；`capped`、`has_more`、`facets_truncated` 与 `warnings` 分别提示总数封顶、可能有下一页、选项不完整与其他限制。
- 比较候选：立创 `provider_search` 和 `provider_filter` 都返回 `page/limit/total/has_more/capped`。下一页依据 `has_more`，不要用本页条数推断；`total=null` 表示未知。关键词接口的零值不可信，因此不把它当成库存。条件筛选直接返回 `stock_quantity` 和首档的 `first_tier_price/first_tier_minimum_quantity/currency`，未知为 `null`；首档不是最低单价，完整阶梯价和采购条件以 `provider_part` 为准。
- `pdf_rag_provider_documents` 默认只读商城附件列表和本地绑定，不访问原厂、不下载附件。已知确切商品号（如 `C123`）时传 `local_only=true`，即使在线开关关闭也只读 `local_documents`，`attachments` 为空。分别看 `exists` 和 `indexed`，不能拿型号代替商品号。
- `attachments` 中的 `external=true` 只表示原厂链接，不保证能下载。仅下载 PDF 留给 Web / REST，MCP 不返回大文件，也不提供归档规则编辑、批量建目录、外部同步或进程管理。
- Agent 根据用户需求拆解任务、选择候选并判断需要核对哪些原文。商品信息不替代手册证据。

### 单份手册归档与入库

`pdf_rag_list_providers` 顶层的 `manual_access` 只声明服务策略，不代表本次请求已认证。`trusted` 无需头；`token` 由客户端在传输层发送 `header` 指定的请求头。`available=false` 表示服务配置无效。不要向模型提供密钥，也不要把密钥写进调用参数。接入方式见[部署指南](../DEPLOY.md#4-接入-mcp)。

- `pdf_rag_archive_options(limit=50, cursor="")`：本地只读。每页都有 `default_location` 和位置 ID 数组 `locations`。仅 `categories` 按 `next_cursor` 续读，`limit` 1–100，每项含 `id/primary/secondary`。
- `pdf_rag_provider_preview(provider, product_id, document_id, location="", category="")`：只读，可能查商城元数据。返回逻辑路径 `file`、`reused` 和 `warnings`；不下载 PDF、不预留路径。可选 `location` 是位置 ID，`category` 是预设分类 ID，不是搜索路径或商城编号。
- `pdf_rag_provider_import`：参数与预览相同。**仅在明确要求入库时**传确切商品编号与该商品 `provider_documents` 返回的 64 位小写十六进制 `document_id`。不接收 URL、任意目录或文件。默认归档可直接导入，不强制先查选项或预览。可能下载、写入手册及绑定并启动定向索引，索引可能使用所配置的模型服务。

`stored` 指新写入原件，`ingest_started` 只表示任务已启动，`indexed` 才表示当前内容已在库。入口繁忙返回 `INGEST_BUSY`；已关联后启动失败返回 `pending_indexing=true`，不是排队。可按原标识重试，来源关闭后仍可复用通过校验的本地附件。超时先用 `provider_documents(local_only=true)` 核对绑定和索引状态，确认后再按 `files` 查证。

`ingest_started` 与 `pending_indexing` 互斥；内容已在库、关联信息仍待更新时，`indexed` 可能与其中之一同时为真。复用导入可能没有 `pages` 或 `warnings`。若绑定查询返回 `BINDINGS_UNAVAILABLE` 或 `PENDING_UNAVAILABLE`，本次状态未知，不据此重试导入。

### 示例：单节锂电池供电，输出 3.8 V，要求高效和可开关

1. 先明确电池电压范围和负载。若输入是 3.0–4.2 V，会跨过 3.8 V，优先查可调升降压，不只搜固定值 `3.8V`。先问 `provider_catalogs(match="DC-DC", leaf=true, provider="lcsc")`，以实际 `catalog_id` 查询 `provider_filter` 的分面。
2. 用 `params=["功能类型=升降压型", "输出类型=可调"]` 初筛。缺少某项标注的商品会被对应条件排除，避免把“高效率”直接等同于商城标注“同步整流=是”。候选的首档价、库存和标称电流不能替代手册工作条件。
3. 核对型号与版本，限定 `files`。中文整问在英文手册的纯全文路径上可能零命中；拆成 `EN`、`MODE`、`FB`、`Efficiency`，用 `grep` 定位 `Setting the Output Voltage`。回读原文、页图并核对 `VOUT`、`VIN`、负载、工作模式。`3.8 V` 可能只是输入电压或横轴刻度；没有对应曲线就不要承诺目标工况效率。

## 2. 检索范围、输出预算与续读

`pdf_rag_list_categories` 返回 `categories/subcategories`；一级按分类名，多级用返回的完整目录前缀，如 `external/@roots/nas/研发/手册/传感器/温湿度传感器`。默认外部根用 `external/`，命名根用 `external/@roots/<根名>/`，读页或限定文件时原样传回，不拼接服务器路径。

`pdf_rag_list_files` 默认 30、最多 100 项，可筛选 `category/file/model_no/kind/manufacturer`；这里的 `file/model_no` 是不区分大小写的子串。`pages_basis=indexed_max_page` 表示最大已索引页号，不是原件总页数。文件项可带 `manufacturer`（原厂）、`current_manufacturer`（现厂家）和 `manufacturer_aliases`（可查名称）；共享手册合并名称，冲突的单值留空。

`list_files`、`search`、`grep`、`find_evidence` 的 `manufacturer` 对本地原厂、别名和后继厂家做全名精确匹配（NFKC 规范化，忽略首尾空白和大小写），与其他条件取交集。比如 `pdf_rag_list_files(manufacturer="德州仪器")` 可匹配登记为 TI 的手册。别名双向等价；收购 A→B 时，查 B 可找到 A 的手册，查 A 不包含 B 自有产品。未知厂家不匹配非空筛选；筛选本身不联网，也不改变检索模式或重排开关。

`search`、`grep` 和 `find_evidence` 的 `files` 是最多 50 个精确逻辑路径。省略不限，`[]`（REST 单独的 `files=`）表示零命中；不接受空路径与实际路径混传。搜索和 grep 还可用 `file` 做区分大小写的字面子串过滤，`%`、`_` 不是通配符。各条件同时生效。

`pdf_rag_search` 的 `query` 为 1–200 个字符，`top_k` 默认 5、范围 1–20，`max_per_doc=0` 沿用配置。MCP 和 REST 的选择一致：

| 参数 | 语义 |
|---|---|
| `mode` | 默认 `mixed`；`fts` 走全文与型号子串，`vector` 走向量；`auto` 在调用前根据问题和范围选路，不额外调用分类模型 |
| `rerank` | 显式布尔值优先。搜索省略时三个固定模式均重排，`auto` 自行决定；`find_evidence` 省略时始终关闭。纯本地指定 `mode="fts"` 与 `rerank=false`，不要用 `auto` 当离线开关 |
| `detail` | 默认 `standard`；`compact` 省略打分、检索轨迹和计时等诊断，保留引用、身份提示和降级信息；`debug` 另带实际开关、文件范围计数和 `debug.vector_stale_hits` |
| `structured` | 默认 `false`。显式开启无模型实体桥只补充检索线索，不关闭原有向量或重排调用 |

建议 Agent 按任务选工具，而非依次跑三种模式：精确原文用 `grep(match_mode="literal")`，引脚符号用 `grep(match_mode="symbol")`；要核验原件时用 `find_evidence`；探索性问题用 `search(mode="auto", detail="compact")`。

`auto` 运行时附 `strategy={intent, mode, rerank}`。`lookup`（完整料号或符号）走本地全文，未指定时不重排；`parameter`（带型号或范围的参数题）优先全文和小池重排；不重排且没有文件范围时改用混合召回。`comparison`（多型号、多条件）和 `semantic`（其他自然语言）使用混合召回。显式 `vector` 仍只查向量。意图仅用于排序，不能替代型号或版本确认，歧义在检索前就被拦截时不伪造策略。`debug.tuning` 给出自动路径生效的预算，索引或上游故障仍看 `degraded`。

先看顶层 `truncated` 和 `continuation`，不要把所有截断都当成翻页：

- `type=cursor`：文件、目录、grep、单页、多页和章节可续读。保持范围不变，把 `next_cursor` 原样传作 `cursor`。游标绑定进程、请求范围与版本；重启或换进程后从首批重读。
- `type=refine_query`：搜索、型号解析和证据查询**不接收游标**。改用更精确的型号、商品号或 `files/category` 重查。搜索因响应预算截断时还给出 `reason=response_budget`、`omitted_results` 和 `continuation_hint`，可改用 `compact`。`top_k` 本身不是全库匹配总数。
- 无需继续时 `continuation=null`。上述接口按序列化后的 JSON 控制在 32000 字节内；单项或必要元数据过大时可能返回 `ITEM_TOO_LARGE` 或 `RESPONSE_TOO_LARGE`。

## 3. 章节与来源引用

`pdf_rag_read_page` 返回 `file/kind/page/page_basis/total_pages/text/ocr/warnings`。页号从 1 开始：PDF 为物理页（`physical`），Markdown 按一级标题分页（`h1_section`），围栏代码块中的 `#` 不算标题。`pdf_rag_read_pages` 接受 `62,63`、`62-65` 等写法，最多 50 页。部分越界只在相应 `pages[]` 项返回 `error`；**全部越界则整次失败**（`PAGE_OUT_OF_RANGE`，HTTP 400）。

单页、多页与章节共享同一预算规则：`max_chars=0` 取 `page_max_chars`（初始 8000，实际最高 12000），也可显式指定 256–12000。一次请求共用预算，不是每页一份。OCR 失败保留可用原生文本并报 `OCR_FAILED`；`ocr` 表示实际用了 OCR 文本。同一修订版的提取和摘要短期缓存（5 分钟、64 项、16 MB），续读不保证永远免 OCR。

**按索引版本回读**：把搜索的 `snippet_ref.index_md5` 或 grep 的 `results[].index_md5` 原样传作 `expected_md5`（32 位十六进制）。单页、多页、章节和页图均支持，续读也应带上。通过后返回 `source_md5`，不一致报 `SOURCE_CHANGED`（HTTP 409）。省略则读当前原件，不保证与索引同版；文件名中的 `version` 不能代替摘要。

`pdf_rag_get_outline` 默认两级、60 项，最多六级、100 项。把 `outline[].section_id` 传给 `pdf_rag_read_section`，同名标题仍有不同标识。

- Markdown：按标题层级读取，包含子节，不包含下一个同级或上级标题。
- PDF：按书签页范围读取，`section_basis=bookmark_pages`；相邻书签共享物理页时可能包含相邻节，不伪称页内精确定位。无书签不自动推断章节。

搜索的 `snippet_ref` 含 `chunk_id/index_md5/start_offset/end_offset/offset_basis/truncated_before/truncated_after/table_header/warnings`。偏移基于索引块，不是实时读页偏移或图像坐标。窗口尽量保留完整行和连续表头，清理无意义控制字符，不猜测修复单位、公式或乱码。

主证据优先使用 `snippet_width` 预算；仅在有余量且副窗增加查询证据时才补第二窗。`snippet_ref` 只引用第一窗。`structured=true` 时另有 `evidence_refs[]`，逐窗提供块偏移及组合片段内的 `snippet_start/snippet_end`。开启 `rerank_on_window` 时重排使用基础窗口正文（可前置文档身份行）；关闭则用整代表块重排。`display_top_width` 大于 `snippet_width` 时，最终前两条结果在保留原证据范围和必要表头的前提下扩窗，引用随展示片段更新，不影响重排。

同 MD5、同物理页的候选可折叠，优先引用查询指定身份；不同字节的同型号/相似标题文件
不会自动合并版本。结果可含最多四个 `source_aliases`（`file/model_no/index_md5/scope=same_bytes`）
及 `source_aliases_omitted`。仅列本次候选中折叠的内容副本，不是全库别名清单，
也不表示料号等同、订购行正确或兼容。引用仍使用结果自身的 file/page/chunk。

旧索引不含 OCR 来源、页内坐标、原始表格单元格关系，不能从引用字段推断这些信息。响应协议更新不需要重建索引，也不会自动触发索引。

结构化命中的结果可含 `retrieval_trace`：`kind=entity_direct/entity_expansion`，
`chunk_id/index_md5` 指向参与实体召回的块；扩展还带 `seed_chunk_id/seed_file/seed_page/seed_index_md5`
和最多四个 `shared_entities`。`scope=retrieval_only` 明确这只是检索连接，不证明兼容、
因果或条件相同。`seed_page` 与搜索页号同为从 1 开始；种子和目标都按 uid 回主表确认，
孤儿种子不放行。轨迹块可能不同于该页最终片段块，以 `snippet_ref` 核对展示证据。

## 4. 精确查找与诊断

结构化搜索每页还可返回最多三条 `structured_facts`：`subject/parameter/symbol/values/unit/conditions/source`。
只接受单块内明确表头、数值角色及单位的完整 Markdown 表；`values` 保留原字符串，
条件空白不继承，同参数不同条件不合并。`source` 除 file/page、chunk_id/index_md5 外，还带
数据行 `start_offset/end_offset` 和表头 `header_start_offset/header_end_offset`，均基于索引块。
它是保守的行列投影，不是完整参数数据库，不推断缺列、修复 OCR 或数值换算；
缺失/破损表回退原文。事实可不在 snippet 窗口内，需单独按来源核对。

`pdf_rag_grep` 只查本地索引，`pattern` 为 1–300 个字符。`match_mode` 选法：

- `literal`：原样查 `AT+MODE` 等文本，`+` 不用转义。
- `symbol`：查 `VDD_IO` 也能命中 `VDD IO`，只有下划线和连续空白等价，其他字符按字面处理。
- `regex`（默认）：保留正则语义，特殊字符需转义。`flex_separator` 仅在此模式可调，默认 `true`，设为 `false` 使用原正则。

`max_hits` 按命中页计（默认 20，最多 100），`context` 指匹配前后各取多少字符（默认 60，范围 0–500）。`results[]` 每项一页，带 `index_md5`；旧索引无摘要或同页命中混有不同版本时可能为 `null`。`contexts[]` 最多五个不同窗口，含块标识和偏移；同块重叠窗口合并。`indexed_matches` 含正文/表格重复和分块重叠，不等于印刷页次数。`omitted_contexts` 只统计超出五个的窗口，`contexts_truncated` 不等于还有下一页。

向量通道成功但无命中是正常空召回。降级看 `degraded/notice/warnings`；`vector:stale_md5`（`VECTOR_STALE_MD5`）表示向量与主表版本不符，已跳过。降级结果不缓存。`identity` 的 `unconfirmed` 表示返回文档未确认该型号，重排分不是答案正确率。

`standard/debug` 下，`timings_ms` 只列实际执行的阶段。混合检索的向量与本地召回有重叠，不能把各段相加当作 `total`。命中结果缓存只计本次查找与总耗时；等待同一冷查询会有 `result_cache_wait`，不算缓存命中。`upstream` 只统计本请求的嵌入/重排调用、尝试、重试、耗时和查询向量缓存命中/未命中；不含正文、凭据或服务地址。

每次检索还会在服务端写一行 `retrieval_timing {json}` 日志，字段与响应中的计时同源，另带 `mode/rerank/structured/cached/degraded`；不含查询文本、文件名或正文。可用 `tools/timing_report.py` 汇总 p50/p95，默认排除结果缓存命中。

`pdf_rag_status` 中 `source_files` 是源目录内 PDF/Markdown 数，`indexed_files` 是索引文件数；
`unindexed_files` 和 `missing_source_files` 分别表示未索引文件与失效索引引用。按格式计数、
最多五个示例帮助定位，不返回整份差异清单。`source_status` 表示本次目录扫描是否完成；
`last_ingest_status=unknown` 明确表示没有可用的入库时间记录。状态只读本地文件名和真实调用历史，
不主动探测嵌入、重排或 OCR 服务。

`status.health` 是索引健康度，回答"索引本身是否可信"，只读本地索引与文件，不访问上游。
数据体积使用有界分批读取，并按主表身份和各表版本缓存；首次读取或版本变化后仍需扫描表数据，
但不会为计算体积整表物化 Arrow：

- `status` 为 `ok` / `degraded` / `missing` / `unknown`；`degraded` 时逐条给出 `warnings[].code`。
- `index_profile=unknown` 时检查 `INDEX_PROFILE` 和 `.index-profile.json`。`health.warnings` 包含 `INDEX_PROFILE_UNKNOWN`，已建库的 `vector_partitions` 为 `null`。
- `fts_index` 与 `vector_partitions[].indices` 列出实际存在的索引；缺失会报
  `FTS_INDEX_MISSING` / `VECTOR_MISSING` / `VECTOR_INDEX_MISSING`。`health.vector_partitions[].index_state` 取 `empty / exact / indexed / missing`。`exact` 是小分区（少于 4096 行）按设计进行的精确扫描，并非降级；达到阈值但缺少向量索引才报 `VECTOR_INDEX_MISSING`。
  `vector_partitions[].selected` 表示当前配置是否选中了这个物理分区。已有分区却一个也没选中时会报 `VECTOR_NO_PARTITION`，先检查模型名称（含厂商前缀）、维度、输入类型和分区优先级/排除项，不要直接重算全库。已选分区中只有部分物理表存在时会报 `VECTOR_PARTITION_UNAVAILABLE`。
  FTS 元数据读取失败返回 `FTS_INDEX_UNAVAILABLE`，不会把未知状态当成健康。
- `fragmentation_ratio` = 活动索引体积 / 真实数据体积（含向量列）。不计重建现场和数据包迁移的暂存、备份。超过 4 倍报
  `INDEX_FRAGMENTED`，提示可用 `tools/compact_index.py` 合并历史版本。
  数据量低于 1MB 时不判碎片，避免小索引的固定开销造成误报。任一分区不可读时返回
  `DATA_SIZE_UNAVAILABLE`，不使用部分体积计算碎片比。
- `last_ingest` 带上次入库的 `status/total_files/added/removed/chunks/elapsed/error_count/skipped`。`partial` 或 `failed` 报 `INGEST_INCOMPLETE`；`skipped` 含 `skipped_omitted`，无文本跳过另报 `FILES_SKIPPED`。恢复步骤见[运维手册](OPERATIONS.md#13-写入中断后怎样恢复)。
- `entity_snapshot` 只表示快照文件存在及其大小/时间；复用还须通过缓存格式、主表版本和 Lance 清单指纹校验。

采集失败不会让 `status` 整体失败：返回 `HEALTH_UNAVAILABLE` 并把其余字段照常给出。

## 5. 按需页图

`pdf_rag_render_page(file, page, clip?, max_size=1600, expected_md5?)` 在本地用 MuPDF 渲染 PDF，一次一页，不调用 OCR、视觉、嵌入或重排服务。

- `clip=[x0,y0,x1,y1]` 为当前页面方向的归一化坐标，需满足 `0≤x0<x1≤1`、`0≤y0<y1≤1`。
- 最长边 256–2400 像素，默认 1600；JPEG 不超过 2 MB，必要时自动缩小。
- MCP 返回一段引用 JSON 和一个原生图片块，不把 base64 塞进文本。
- `GET /api/v2/render` 返回 JPEG 二进制，引用 JSON 位于 `X-PDF-RAG-Metadata`，不落盘、不缓存响应。
- Markdown 不支持页图；是否能消费图片取决于客户端及其模型能力。

## 6. 错误与客户端

预期错误为 `error: {code, message, details}`，MCP 同时设置 `isError`。REST 只读查询按错误映射状态码，FastAPI 类型校验仍返回标准 422。管理端错误另见 [HTTP API 参考](HTTP-API.md)。

| 情况 | 处理 |
|---|---|
| 400 `INVALID_ARGUMENT`、`PAGE_OUT_OF_RANGE`、`CATEGORY_NOT_FOUND` | 检查参数、原件页数和类别；不要用索引中的最大页号推算物理页数 |
| 400 `MANUFACTURER_UNAVAILABLE` | 本地归档规则或商品绑定不可读，请管理员核对配置；不要忽略厂家条件改查全库 |
| 400 `INVALID_CURSOR` / `STALE_CURSOR` | 游标不属于本请求，或数据、提取配置已变。重读首批，章节标识失效则重新取目录 |
| 400 `INDEX_NOT_FOUND` / 404 `FILE_NOT_FOUND` | 区分缺索引与缺原件，分别检查索引和来源目录 |
| 400 `MODEL_DISABLED` | FTS-only 索引不支持向量、模型重排或器件实体桥；改用 `mode=fts, rerank=false, structured=false`，不要换库或改写查询 |
| 409 `SOURCE_CHANGED` | 原件与指定摘要不符。确认版本、补回原件或重索引后再查，不要去掉摘要拼接两版内容 |
| 409 `SEARCH_INVALIDATED` | 范围筛选与召回期间索引清单或配置发生变化；按原范围重新查询，不沿用旧候选 |
| 403 `MANUAL_FORBIDDEN` | 由客户端检查手册请求头、重复凭据或浏览器来源，不把凭据交给模型 |
| 503 `MANUAL_ACCESS_UNAVAILABLE` | 部署端修正手册模式、密钥或头名后重启；普通查询不受影响 |
| 409 `INGEST_BUSY` | 本次导入尚未取件，等待当前索引任务结束再试 |
| 503 `PROVIDER_RATE_LIMITED` | 数据源限流，等待 `details.retry_after` 秒后按原参数重试，不要改写查询或换用其他附件 |
| 503 `ARCHIVE_RULES_UNAVAILABLE` | 归档规则不可读，请管理员核对配置；不改用其他归档位置 |
| 502 `MANUAL_BACKEND_ERROR` | 独立 MCP 委托失败、响应不完整或来源、商品号、附件 ID 不匹配。不会回退到本地写入；先查绑定，切勿自动重复导入 |
| 500 `INTERNAL_ERROR` | 响应仅含安全摘要，细节看服务日志 |

Web 与 pi 使用统一协议，不猜测旧数组响应。pi 安装与工具说明见[客户端文档](../clients/pi/pdf-rag-pi/README.md)。

### 传输无状态与会话

内嵌和独立的 Streamable HTTP 都按 `stateless_http=True` 运行，不分配或校验 `Mcp-Session-Id`。工具不使用 sampling、elicitation、进度通知或资源订阅；重启后无需因旧会话重新 `initialize`。**会话无状态不表示游标跨进程有效**：游标和章节标识由当前进程签名，多副本部署需让同一次续读落在同一进程。

内嵌地址写成 `/mcp/`。`/mcp` 会 `307` 重定向到 `/mcp/`，不跟随重定向的客户端会失败。

## 7. 离线验收

`tests/providers/test_manual_access.py` 覆盖手册权限、HTTP 并发、独立 MCP 委托和真实 stdio 子进程；`tests/providers/test_archive.py` 对合成 PDF 执行预览、入库、重试与原文查证。`tests/runtime/test_mcp.py` 核对无状态传输、工具数量和读写声明；`tests/retrieval/test_query_experience.py` 对照 REST 与 MCP 的本地查询，`tests/documents/test_source_reading.py` 验证原件变更与越界，`tests/runtime/test_openapi_contract.py` 核对实际载荷和 OpenAPI。测试用临时文档和确定性替身，不以协议通过宣称检索准确率提升。质量评测方法见 [BENCHMARKS.md](BENCHMARKS.md)。
