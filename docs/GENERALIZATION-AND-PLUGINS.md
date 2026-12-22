# 多领域大文档库与插件扩展评估（2026-12-22）

> **范围与口径**：本文记录 2026-12-22 基于当前代码实现（`main` 分支）开展的两项演进评估：
> 1. 能否通过「预设 / 参数」将系统扩展到百科全书、唐诗详解、宋代服饰研究等**多领域、大数量、单本超大 PDF** 的入库与查询场景；
> 2. 现有 Provider 插件系统是否相对独立，能否按需扩展更多 PDF 来源。
>
> 本文是面向后续演进的源码核查与架构分析，不代表当前已实现多库或通用书籍预设；现行契约仍以 [架构设计](ARCHITECTURE.md)、[配置说明](CONFIGURATION.md) 与 [向量分区](VECTOR-PARTITION.md) 为准。

---

## 1. 多领域大文档库：靠预设 / 参数扩展的可行性与瓶颈

### 1.1 结论

**整体可行，但仅靠调整现有可调参数还不够。**

当前底座（LanceDB 主表与向量分区解耦、ICU 中文全文分词、按页/章节/32KB 游标有界读页、保守 OCR）天然能处理中文长文档与书籍；但要同时满足「不同文档类型按预设入库与查询」和「大数量 + 单本几千页超大 PDF」，需要补齐两层能力：

1. **领域 Preset（Profile）抽象**：把硬编码的电子元器件规则从公共流水线抽离为可切换策略；
2. **大规模流式与索引扩展**：消除单本超大 PDF 与数十万～百万 chunk 规模下的内存与索引退化瓶颈。

### 1.2 现有底座可直接复用的能力

- **中文全文召回**：LanceDB `base_tokenizer="icu"` 对古籍、诗词、百科的中文切分天然有效；`backend/query_lex.py` 的中文虚词拆分与 2-gram 窗口定位可直接工作。
- **大部头有界读取**：`get_outline`、`read_section`、`read_page`、`read_pages` 配合 `MAX_RESPONSE_BYTES = 32KB` 游标续读（`backend/agent_paging.py`），适合查阅数千页书籍而不会一次性撑爆 Agent 上下文。
- **多模型向量分区**：`backend/vecstore.py` 将主表文本与向量按模型分表存放，已具备为不同领域选用不同嵌入模型的存储前提。

### 1.3 单靠调参数绕不开的领域耦合点（需抽成 Domain Preset）

将《百科全书》《唐诗详解》《宋代服饰研究》等非器件文档直接纳入现行管线时，以下硬编码假设会产生干扰或能力缺口：

| 层次 | 源码位置 | 现状（面向元器件手册） | 扩展到书籍 / 百科 / 研究专著时的需求 |
|---|---|---|---|
| 元数据解析 | `backend/ingest.py` (`parse_meta`, `fallback_model`) | 按立创 `C` 编号与字母+数字料号解析 `c_id` / `model_no` | 支持书名、作者、卷册、出版年份、学科标签等通用编目字段 |
| 分块与上下文 | `backend/ingest.py` (`split_into_chunks`) | 页内段落贪心聚合 + 超长 Markdown 表格续写表头 | 跨页条目/诗篇/章节容易脱离标题，需要**章节面包屑注入**或按目录/条目边界切分 |
| 版面与 OCR | `backend/ocr_policy.py`, `backend/table_regions.py` | 优先识别参数表区域，按低文本页触发 OCR | 百科/古籍/图谱常见双栏、竖排、脚注、插图配文；需由 Preset 控制表格提取开关与图注保留策略 |
| 窗口打分 | `backend/windows.py` (`score_active`) | 对含「数字 + 单位」（`VALUE_RE`）追加 `num_unit_bonus` | 人文/百科类 Preset 应默认关闭数值单位加分 |
| 重排与降权 | `backend/retrieval.py` (`_role_penalty`, `_meta_line`) | 硬编码 `data sheet / 数据手册 / 规格书` 封面与修订史降权；重排头拼 `型号` | 改为按 Preset 识别版权页、目录页、参考文献/索引页，重排头注入 `书名 \| 章节` |
| 选路与身份校验 | `backend/query_intent.py`, `backend/agent_api.py` (`_identity`) | `mode="auto"` 硬编码 `_POWER_PINS`、`AT+`、`0x...` 与型号/参数槽；未命中型号发 `MODEL_IDENTITY_UNCONFIRMED` | 非器件 Preset 关闭引脚短路与型号身份告警 |

### 1.4 大数量 + 单本超大 PDF 会撞上的 5 个工程瓶颈

当语料增长至数百～上千本、单本 1000～3000 页（总规模约 **50 万～200 万 chunks**）时，当前实现存在以下明确瓶颈：

1. **入库期全量驻留内存（OOM 风险）**
   - `backend/ingest.py` 的 `_extract_phase()` 会把本轮所有待入库 PDF 的提取结果全部保存在内存列表 `extracted` 中，全部提取完毕后才进入 `_index_phase()` 做向量化和写入；单本 `extract_chunks()` 也会先把整本所有页文本存入 `pages = []` 再统一分块。
   - **改造方向**：改为按文件或按页批**流式提取 → 分批嵌入 → 边写边释放**的流水线。
2. **向量索引聚类数写死为 16**
   - `backend/vecstore.py` 将 IVF-Flat 的聚类数固定为 `IVF_PARTITIONS = 16`。在数万块规模下运行良好，但在百万块规模下每个分区将超过 6 万条，导致查询变慢且召回质量下降。
   - **改造方向**：按行数动态计算 `num_partitions`，并在超大规模下支持 IVF-PQ 或 HNSW 索引选项。
3. **子串投影表整表常驻内存**
   - `backend/retrieval.py` 的 `_proj_table()` 会执行 `table.to_arrow().select(_PROJ_COLS)`，将含全量 `text` 列的投影表常驻内存以支撑型号前缀子串扫描。百万块下内存占用将达到 GB 级。
   - **改造方向**：非器件 Preset 直接关闭型号子串通道，避免触发全表 `text` 投影物化。
4. **文件元数据全表扫描与实体桥硬上限**
   - `backend/library.py` 的 `files_index()` 在每次表版本变化后扫全表 chunks 聚合文件清单；百万块规模下应拆出独立的轻量 `documents` 元数据表。
   - `backend/entity.py` 对实体索引设有 `MAX_INDEX_ROWS = 200_000` 硬上限；非器件 Preset 默认关闭实体桥即可。
5. **单库混放导致召回污染与策略冲突**
   - 所有文档当前共享同一张 `chunks` 表与同一套全局配置。芯片手册、百科全书、唐诗详解若混在同一库，既相互干扰语义召回，也无法各自使用不同的分块大小、Preset 与嵌入模型。
   - **改造方向**：引入**子库（Collection / Library）级隔离**，由每个子库独立绑定 `profile`（如 `datasheet` / `book_humanities` / `encyclopedia`）、存储根与向量模型。

---

## 2. 插件（Provider）系统独立性与 PDF 来源扩展评估

### 2.1 结论

**底层抽象独立性较高，但上层导入、归档与前端胶水层仍存在多处 `'lcsc'` 硬编码耦合（半解耦状态）。**

- 若仅需新增一个**只读检索 + 下载 + 固定路径导入**的 PDF 来源插件，底层协议已足够干净，接入成本低；
- 若希望新 PDF 来源插件同样复用**归档选项、归档预览、目录规则与前端统一界面**，需先剥离外围的 `'lcsc'` 特判。

### 2.2 独立性较好的设计基础

- **能力声明驱动**：`backend/providers/base.py` 定义了 `Provider` 基类、`DocumentImporter` Protocol、统一异常体系与反射式 `capabilities`（`search`、`product`、`price_stock`、`attachments`、`download`、`import`、`sync`、`catalogs`、`filter`）。新的纯 PDF 来源插件无需实现价格、库存或多级参数筛选，只实现检索、详情、附件、下载与路径方法即可自动暴露对应能力。
- **显式安全注册与下载范式**：`backend/providers/registry.py` 采用显式注册（不盲扫环境中的未知插件代码）；`backend/providers/manufacturer.py` 已提供流式下载、大小上限、重定向校验与 PDF 完整性校验范式。

### 2.3 当前阻碍即插即用的 5 处 `'lcsc'` 硬编码耦合点

1. **注册入口单一**：`backend/providers/registry.py`（`create_default_registry()`）与 `backend/provider_service.py` 仅接收 `lcsc_enabled`，缺少多来源的声明式注册清单。
2. **导入与预览层特判**：`backend/document_import.py` 中存在 6 处 `provider == 'lcsc'` 判断——非 `'lcsc'` 插件调用 `preview_document()` 会直接返回 `501 该数据源未提供归档预览`，传入 `location` / `category` 会返回 `400 该数据源未提供归档选项`。
3. **归档规则与绑定层绑定立创语义**：
   - `backend/archive_layout.py` 直接调用 `provider_service.catalog_levels('lcsc', ...)` 与 `catalog_paths('lcsc', ...)`；
   - `backend/archive_rules.py` 写死 `classification: Literal['lcsc', 'preset']`；
   - `backend/provider_bindings.py`、`backend/manufacturer_index.py`、`backend/agent_tasks.py` 中存在针对 `'lcsc'` 的 `C` 编号与厂商特判。
4. **数据模型命名偏元器件电商**：`backend/providers/models.py` 的 `ProductDetail` 以 `manufacturer_part_number` / `manufacturer` / `package` 为主字段，接入图书、论文或国标等非器件 PDF 来源时需借 `attributes` 兜底映射。
5. **前端 UI 强绑定 `'lcsc'`**：`web/src/views/ProvidersView.vue`、`web/src/composables/useProviderSearch.ts`、`web/src/components/settings/ArchiveSettings.vue` 直接用 `provider === 'lcsc'` 控制默认数据源、分类选项与归档预览/导入按钮。

### 2.4 面向“按需扩展 PDF 来源”的最小解耦方案

1. **将 `'lcsc'` 特判下沉为 `Provider` 可选能力钩子**：在 `Provider` 基类抽象附件 URL 校验、归档元数据建议与分类路径查询钩子，使 `document_import.py` 与 `archive_layout.py` 只依赖能力声明而非写死名称，所有支持 `import` 的插件均可共享 `location` / `category` 归档预览与入库。
2. **声明式内置插件清单**：在 `registry.py` 中维护显式来源表与启停配置，既支持按需扩展，又保持不扫描未知代码的安全边界。
3. **前端按 `capabilities` 驱动界面**：依据 `/api/providers` 返回的能力字段动态显隐价格、筛选、分类与归档按钮，移除硬编码的 `provider === 'lcsc'` 判断。

### 2.5 公版 PDF 来源实测结论（2026-12-22）

三个候选公版库的 PDF 可用性、访问约束与 Gutenberg 最小接入形态见 [公版 PDF 来源调研](PUBLIC-DOMAIN-PDF-SOURCES.md)。要点：

- **Project Gutenberg 是唯一可接入的 PDF 来源**，但 PDF 书很少（官方目录 79,828 本中 1,299 本有 PDF，公版且类型为 Text 的 1,187 本，中文仅 3 本）；只能通过官方目录包和镜像站访问，不能抓取站点页面。
- **ctext 不接入**：服务条款禁止抓取，API 需机构订阅且是文本而非 PDF。
- **维基文库本机不可用**：站点 TLS 握手超时；ws-export 的 EPUB 导出可用、PDF 导出失败。
- 新增来源前需先做阶段一解耦：上文 2.3 的耦合点经核对成立（`document_import.py` 为 5 处 `provider ==/!= 'lcsc'` 加 1 处 `import_paths('lcsc', ...)`，`VALUE_RE` 位于 `backend/query_lex.py`）。
- 上文 1.4 第 2 条「分区过大导致召回下降」与 [评测记录](BENCHMARKS.md) 的结论方向相反：实测是 nlist 增大、每簇行数变少才漏召回；分区数须按数据规模实测重调探测参数。

---

## 3. 建议演进顺序

1. **阶段一：解耦 Provider 插件层**——消除上述 5 处 `'lcsc'` 外围硬编码，无数据迁移成本，即可顺畅扩展新的 PDF 来源插件。
2. **阶段二：大文档流式入库与索引伸缩**——改造 `_extract_phase()` / `extract_chunks()` 为流式管道、动态化 `IVF_PARTITIONS`、拆分轻量 `documents` 元数据表。
3. **阶段三：子库（Collection）与 Domain Preset**——支持按子库绑定 `datasheet` / `book` / `encyclopedia` 等预设、独立分块/面包屑策略与独立向量模型。
