---
name: pdf-rag
description: 检索本地元器件手册库(已索引的 PDF/Markdown 数据手册)以回答引脚、电气参数、寄存器、封装、订购型号等问题。当需要查阅芯片/模组/器件手册,或用户提到某个元件型号并想知道其规格时使用。
---

# 元器件手册库检索

这里的手册检索针对**已索引的 PDF/Markdown 语料库**，不是工作区文件系统。查工作区代码或文档请用内置 `grep`/`read`。16 个 `pdf_rag_*` 工具均为只读；只读不代表一定离线。

## 先选工具

| 需要 | 使用方式 |
|---|---|
| 确认型号、商品编号或候选手册 | `pdf_rag_resolve_part(query="W25Q32JW")`，可选 `limit`（1–30）。省略 `provider` 只查本地，只有明确传 `provider="lcsc"` 才在线查询。多个候选时核对厂商、后缀和封装，不自动认定第一项。 |
| 在指定型号或手册中找少量证据 | `pdf_rag_find_evidence(query="供电电压", model_no="W25Q32JW", top_k=3, include_context=true)`。必填 `query`，可选 `model_no`、`category`、`files`、`top_k`（1–5）和布尔值 `include_context`。默认 `mode="fts"`、`rerank=false`、`structured=false`。 |
| 探索自然语言问题或扩大召回 | `pdf_rag_search(query="W25Q32JW 供电电压")`。默认 `mode="mixed"`、`rerank=true`、`structured=false`，`detail` 可选 `standard`（默认）、`compact`、`debug`。 |
| 查已知符号、引脚名或精确表述 | `pdf_rag_grep(pattern="VDD_APC", match_mode="symbol")`，不走向量或重排。 |

**型号精确不代表手册唯一。** `resolve_part` 的 `resolution=exact` 仍可能伴随 `manual_resolution=ambiguous`。核对 `files` 与同序的 `file_versions`；`find_evidence` 提示 `MANUAL_AMBIGUOUS` 时查看 `manuals`，向用户确认厂商或版本，再传 `files=[确认的完整路径]`。不选首项、不用 `top_k=1` 代替消歧。比较版本时分开查询，分别引用单位、条件和参数，不能跨手册拼接。

`find_evidence` 和 `search` 都可选 `mode="fts"`（全文）、`"mixed"`（混合）或 `"vector"`（向量），并独立设置 `rerank` 和 `structured`。只需本地全文检索时用 `mode="fts", rerank=false`。

`pdf_rag_list_providers()` 无参数，可查看数据源启用状态和能力，不探测上游。已知明确商品编号时，`pdf_rag_provider_documents(provider="lcsc", product_id="C123", local_only=true)` 只查本地绑定，不取在线附件。需要在线数据且数据源已启用时，才使用 `pdf_rag_provider_search` 查商品、`pdf_rag_provider_part` 读详情或 `pdf_rag_provider_documents` 查附件。商品信息不能替代手册原文，工具不会自动下载或入库。

## 从候选页到可引用的原文

1. **定位**：`snippet` 是候选片段，不保证含答案，也可能缺表头、单位、条件或脚注。核实具体型号后，原样使用命中的库内相对路径 `file` 和页码 `page`，不要拼接前缀。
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

用 `pdf_rag_list_categories` 取实时类别，用 `pdf_rag_list_files` 按类别、文件或型号筛选。文件列表只含**已索引**文件，源目录和索引的差异见 `pdf_rag_status` 的 `source_files`、`unindexed_files`。

`find_evidence`、`search`、`grep` 都可用 `category` 和 `files` 缩小范围。`files` 最多接收 50 个精确的库内相对路径。省略表示不限定文件；显式传 `files: []`（REST `files=`）表示**零命中**，不要把空集合改成全库查询。`search` 和 `grep` 还支持 `file` 按路径字面子串筛选。

## 引用规范

回答时给出**具体出处**:`文件路径` + 页码。例:"W25Q32JW 工作电压 1.7–1.95V
(`02_存储/C2456252_NOR+FLASH_W25Q32JWSSIQ+TR_规格书_WJ210118.PDF` 第 5 页)"。
手册数据可能有版本差异,给出处便于用户复核。
