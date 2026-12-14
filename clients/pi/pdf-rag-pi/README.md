# pdf-rag-pi

pi 编码 agent 的原生接入包，注册 **16 个只读** `pdf_rag_*` 工具，与 MCP 同名。手册检索和料号解析使用 `/api/v2`，数据源列表和商品查询使用 `/api/providers`。

## 安装与配置

```bash
pi install <本目录路径>
export PDF_RAG_URL=http://127.0.0.1:8100
export PDF_RAG_TIMEOUT_MS=60000
```

`typebox` 和 pi SDK 由宿主供给，`fetch` 使用 Node 内置实现，无需安装运行依赖。此版要求支持 `/api/v2/*` 的后端，不静默回退旧响应。

## 工具

### 型号和数据源

- `pdf_rag_list_providers`：无参数，列出数据源、启用状态和能力，不探测上游。
- `pdf_rag_resolve_part`：必填 `query`，可选 `limit`（1–30）和字符串 `provider`。省略 `provider` 只查本地；仅在需要在线查询时显式传 `provider="lcsc"`。有多个候选时需核实具体型号和商品编号。
- `pdf_rag_provider_search`、`pdf_rag_provider_part`：在线搜索已启用的数据源、读取指定商品详情。
- `pdf_rag_provider_documents`：默认查询附件和本地绑定；传 `local_only=true` 和明确的商品编号只查本地绑定。工具不自动下载或入库。

### 检索和核对

- `pdf_rag_find_evidence`：必填 `query`，可选 `model_no`、`category`、`files`、`top_k`（1–5）、布尔值 `include_context`。默认 `mode="fts"`、`rerank=false`、`structured=false`。`source_verified` 只核对原件版本和页号；`snippet_match` 默认 `not_checked`，传 `include_context=true` 才比对命中页文字。
- `pdf_rag_search`：按问题检索候选页，保留 `mode="mixed"`、`rerank=true`、`structured=false` 的默认行为；`detail` 可选 `standard`（默认）、`compact`、`debug`。它和 `find_evidence` 均支持 `mode="fts"`（全文）、`"mixed"`（混合）、`"vector"`（向量），可独立选择重排和实验性实体扩展。
- `pdf_rag_grep`：按页聚合匹配。`match_mode="regex"`（默认）沿用 `flex_separator`；`"literal"` 精确匹配字面串；`"symbol"` 按字面匹配但视下划线和空白为等价。
- `pdf_rag_read_page`、`pdf_rag_read_pages`、`pdf_rag_get_outline`、`pdf_rag_read_section`：读单页、多页、目录和章节。
- `pdf_rag_render_page`：本地渲染 PDF，返回原生图片块，不调用 OCR。查看图片需要宿主和模型支持。
- `pdf_rag_list_categories`、`pdf_rag_list_files`、`pdf_rag_status`：查看类别、分页文件列表、本地状态和 OCR 最近真实调用，不探测上游。

`resolve_part` 的 `resolution=exact` 只确认型号或编号。手册另看 `manual_resolution` 和截断前的 `manual_count`，`file_versions` 与 `files` 同序。`find_evidence` 返回 `MANUAL_AMBIGUOUS` 时不会给出证据；按 `manuals` 核对厂商和版本后，用 `files` 指定确切的一份手册重查，不要默认选第一份或跨版本组合条件和值。

`search`、`find_evidence` 和 `grep` 的 `files` 是最多 50 个库内精确路径。省略表示不限定文件，`files: []` 明确表示空范围（REST `files=`），不会查全库。`search` 和 `grep` 仍可用 `file` 按路径字面子串筛选。

## 续读与引用

文本结果在 `content` 返回 JSON，结构保留在 `details`。`truncated=true` 只说明结果不完整。**仅当有非空 `next_cursor` 时**，将它作为 `cursor` 传回，其他参数不变。`search` 可能返回 `continuation.type="refine_query"`；这时应细化查询或缩小文件范围后重查，不是翻页。

`snippet` 是候选片段，不保证包含答案。引用前核对型号、条件、单位和原文。`read_page`、`read_pages`、`read_section`、`render_page` 均可传 `expected_md5`，取同一文件的 `snippet_ref.index_md5` 或 `grep` 命中页的 `index_md5`。若返回 **HTTP 409 `SOURCE_CHANGED`**，请重索引后重新检索；不要去掉校验重试，也不能混引新旧版本。更多示例见 [技能说明](skills/pdf-rag/SKILL.md) 和 [协议说明](../../../docs/MCP-PROTOCOL.md)。

## 离线测试

Node 24 及以上可直接用内置测试运行器；无需先安装 pi SDK 或 TypeBox，也不要从该目录运行 `pnpm test`：

```bash
node --experimental-strip-types --test clients/pi/pdf-rag-pi/tests/adapter.test.mjs
```

测试用临时模块、TypeBox/宿主替身和 `fetch` 替身，验证 16 个只读工具的注册、参数和路由，以及空文件范围、续读提示、原件版本冲突和图片载荷。不调用模型或实际服务。
