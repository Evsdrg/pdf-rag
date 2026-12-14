# pdf-rag-pi

pi 原生扩展，注册与 MCP 同名的 **18 个只读** `pdf_rag_*` 工具。手册查询走 `GET /api/v2/*`，商品查询走 `GET /api/providers/*`，不提供归档管理、附件预览、下载、导入或修改索引的工具。**只读不等于离线**：以下“本地”指 PDF-RAG 服务不再请求商城或模型，pi 本身仍需连接该服务。

## 安装与配置

```bash
pi install <本目录路径>
export PDF_RAG_URL=http://127.0.0.1:8100
export PDF_RAG_TIMEOUT_MS=60000
```

默认地址如上，超时默认 30000 毫秒。`typebox` 和 pi SDK 由宿主提供，使用 Node 内置 `fetch`，无需安装运行依赖。需配套支持以下路由的后端，不回退旧协议。

## 手册查询怎么选

| 目的 | 工具与下一步 |
|---|---|
| 找原文或符号 | `pdf_rag_grep` 查本地索引。`match_mode="literal"` 查 `AT+MODE`，`symbol` 查 `VDD_IO`（下划线与空白等价），默认 `regex` 才使用 `flex_separator`。按页聚合，匹配数含索引重复。 |
| 确认型号、商品号与手册 | `pdf_rag_resolve_part(query=...)` 默认本地，显式指定 `provider` 才查商城。`resolution=exact` 不表示手册唯一，还要看 `manual_resolution`。核对厂商、后缀和同序的 `files`、`file_versions`。 |
| 找少量证据 | `pdf_rag_find_evidence` 默认本地 `fts`、`rerank=false`，返回 1–5 条（默认 3）。`model_no` 是确切型号；遇 `MANUAL_AMBIGUOUS`，按 `manuals` 确认一份再用 `files` 重查。`source_verified` 仅核对版本和页号；`include_context=true` 回读命中及相邻页，比对 `snippet_match`，可能联网 OCR。 |
| 探索问题 | `pdf_rag_search` 默认 `mixed` 并重排，返回 1–20 条（默认 5）。`detail` 三档：`compact` 省略评分、计时等诊断；`standard` 默认，含分数和计时；`debug` 另含实际模式和诊断。重排分不是正确率。 |
| 核对原文 | `pdf_rag_read_page` 读 PDF 物理页或 Markdown 一级标题页（从 1 开始）；`pdf_rag_read_pages` 一次最多 50 页，如 `1,3-5`。`pdf_rag_get_outline` 取目录，`section_id` 交给 `pdf_rag_read_section`；无目录用 `grep`。读页和读节可能联网 OCR，整次 `max_chars=0` 用服务配置，也可传 256–12000。 |
| 核对图表 | `pdf_rag_render_page` 本地渲染 PDF，不调 OCR，返回原生 JPEG。可传左上至右下归一化坐标 `clip=[x0,y0,x1,y1]`。 |
| 看范围和状态 | `pdf_rag_list_categories`、`pdf_rag_list_files`、`pdf_rag_status` 查看本地类别、已索引文件和覆盖情况，不探测上游。 |

`search` 和 `find_evidence` 都支持 `mode="fts"`（全文）、`mixed`（混合）、`vector`（向量）和 `auto`（自动）。`auto` 返回 `strategy.intent`、`strategy.mode`、`strategy.rerank`。两者默认都不启用实验性 `structured` 扩展。

- `search` 省略 `rerank` 或传 `null` 时，只有 `auto` 动态决定是否重排，其他模式仍为 `true`；显式布尔值优先。
- `find_evidence` 即使用 `auto`，也默认不重排；传 `rerank=true` 才开启。**关闭重排不等于关闭向量请求**，`mixed`、`vector` 和 `auto` 仍可能联网。只走本地检索用 `mode="fts", rerank=false`，且不回读上下文。
- `list_files`、`search`、`grep`、`find_evidence` 可传 `manufacturer="TI"`，按本地原厂、别名或现厂家精确匹配，与其余条件取交集。别名双向等价；A 被 B 收购后，查 B 可找到 A 的手册，查 A 不包含 B 自有产品。筛选本身不联网。`resolve_part` 不接收此参数，候选缺厂家且原厂唯一时回填 `manufacturer`。
- `search`、`find_evidence` 和 `grep` 的 `files` 为最多 50 个精确逻辑路径，原样保留 `external/` 或 `external/@roots/<根名>/` 前缀。省略不限，`[]` 表示零命中（REST `files=`）；`search` 和 `grep` 的 `file` 是路径子串，不是精确路径。

## 商城查询

先用 `pdf_rag_list_providers()` 查看启用状态和能力，不探测上游。以下操作按需联网，`provider` 取返回的名称（例如 `lcsc`）。

1. 按型号或关键词查候选用 `pdf_rag_provider_search`，默认 30 条；`stock=true` 只看现货。
2. 按条件选型先用 `pdf_rag_provider_catalogs`，可用 `match`、`leaf=true` 找末级分类，`limit` 1–100、默认 30。把 `catalog_id` 传给 `pdf_rag_provider_filter`，或直接传 `query`，也可两者并用。筛选默认 10 条、仅现货；`preorder=true` 包含可预订商品。
3. 先传 `facets=true` 查看选项，再用品牌 ID `brands`、封装 `packages`、包装 `arrange` 和参数表达式 `params` 筛选。`brands`、`packages`、`params` 三个数组各最多 30 项，REST 使用重复键，保留单项中的逗号。价格上下限 `min_price`、`max_price` 传非负十进制字符串。`facets_truncated` 表示仅展示部分选项。
4. `provider_search`、`provider_filter` 都可传 `limit` 1–30、`page` 1–150 和 `sort`：0 综合、1/2 价格升/降、6 销量、8/9 库存降/升。立创用 `has_more` 判断是否可继续翻页，`capped` 提醒总数或页数受限。条件筛选可直接比较 `stock_quantity`、`first_tier_price`、`first_tier_minimum_quantity` 和 `currency`，未知不等于零。
5. 确认 `product_id` 后用 `pdf_rag_provider_part` 读详情；`include_price=false` 跳过额外的价格和库存请求。`pdf_rag_provider_documents` 列出附件和本地绑定，`kind` 为 `all`（默认）、`spec` 或 `cert`。传 `local_only=true` 和确切商品编号只查本地，在线来源关闭时也可用。

列附件不会访问原厂或下载文件。`external=true` 只表示原厂链接，不表示禁止下载，也不保证能下载。管理员可在 Web / REST 按 `product_id` 和 `document_id` 选择「仅下载」或「下载并索引」。若原厂返回网页等非 PDF 内容，服务不保存，仍可在 Web 选择「打开原厂链接」。

## 续读与引用

`content` 中只有一个 `schema_version=2` JSON 文本块，页图另有图片块；`details` 保留宿主使用的解析结果。检查 `warnings` 和 `degraded`。只有非空 `next_cursor` 才能作为 `cursor` 续读，其他条件保持不变。`continuation.type="refine_query"` 表示应缩小范围重查，不要构造游标。

`snippet` 仅供定位。回读或看图时，将同一文件的 `snippet_ref.index_md5` 或 `grep` 页的 `index_md5` 传给 `expected_md5`。收到 **409 `SOURCE_CHANGED`** 就停止引用，请重索引后重新检索；不要去掉校验重试。核对型号、条件、单位和原文，引用给出文件及页码。更多示例见[技能说明](skills/pdf-rag/SKILL.md)。

## 离线测试

Node 24 及以上可在仓库根目录直接运行，无需先安装 pi SDK 或 TypeBox：

```bash
node --experimental-strip-types --test clients/pi/pdf-rag-pi/tests/adapter.test.mjs
```

测试使用临时模块以及宿主、TypeBox 和 `fetch` 替身，覆盖注册与路由、自动模式、重复数组、空文件范围、续读、版本冲突和图片载荷，不请求实际服务。
