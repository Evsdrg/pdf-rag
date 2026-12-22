# 公版 PDF 来源调研（2026-12-22）

> **范围与口径**：本文记录 2026-12-22 在本机直连环境（无代理、低频单次请求）对三个公版资料库的 PDF 可用性与访问约束实测，以及 Project Gutenberg 的最小接入建议。当前只评估 PDF，TXT、EPUB 等格式暂不处理。文中的数量、大小与耗时均为当次快照，不是永久指标。插件层解耦评估见 [多领域大文档库与插件扩展评估](GENERALIZATION-AND-PLUGINS.md)。

## 1. 结论

| 来源 | 作为 PDF 来源 | 依据 |
|---|---|---|
| Project Gutenberg | 可以，但 PDF 书很少 | 官方 RDF 目录共 79,828 本，其中 1,299 本列出 PDF（2,188 个 PDF 文件）。公版标注且类型为 Text 的 1,187 本，英文 1,019 本；中文书 444 本中仅 3 本有 PDF，且是英文写的译介。 |
| 中国哲学书电子化计划（ctext） | 不接入 | 服务条款禁止抓取；非浏览器访问返回反爬页，页面声明识别到抓取后会故意返回错误数据。官方 API 需机构订阅，且提供的是文本而非 PDF。 |
| 维基文库 | 本机目前不可用 | 到 `zh.wikisource.org`、`upload.wikimedia.org` 的 TCP 443 可连，但 TLS 握手一直超时（换 SNI 相同）。官方导出工具 `ws-export.wmcloud.org` 可达：EPUB 导出 2.5 秒成功；PDF 导出三次均失败（一次 180 秒无响应，两次约 270 秒后返回 503）。 |

## 2. Project Gutenberg 访问约束

- **站点仅供人工访问**：官方 robot 政策说明自动访问会被临时或永久封 IP；允许的自动化途径是官方目录包（`/cache/epub/feeds/`）和镜像站。`robots.txt` 禁止 `/ebooks/search`；批量下载接口 `/robot/harvest` 不提供 `pdf` 类型（请求返回 404）。
- **目录包**：`pg_catalog.csv.gz`（5.3 MB）不含文件格式列（Text#、Type、Issued、Title、Language、Authors、Subjects、LoCC、Bookshelves）；PDF 可用性只能从 `rdf-files.tar.bz2`（121 MB，含每本书 `pgterms:file` 的 MIME 类型和字节数）判断。当次 RDF 包最后更新于 2026-11-15，CSV 更新于 2026-12-20。
- **下载地址改写**：RDF 中的 PDF 链接全部指向 `www.gutenberg.org`，需换成镜像主机（如 `gutenberg.pglaf.org`、`mirror.cs.odu.edu`、`www.mirrorservice.org`）。两种路径均已核实：
  - `files/<id>/...` → 镜像 `<d1>/<d2>/<d3>/<d4>/<id>/...`，目录按书号末位数字反序逐位展开（如 38769 → `3/8/7/6/38769`）。核实了 `38580-pdf/38580-pdf.pdf` 与 `38769-pdf.pdf` 返回 200。
  - `ebooks/<id>.pdf.images`、`.pdf.noimages` → 镜像 `cache/epub/<id>/pg<id>-images.pdf`、`pg<id>.pdf`。核实了 181 的两个文件返回 200。
  - RDF 中 2,188 个 PDF 文件里 652 个是 `.pdf.images`、652 个 `.pdf.noimages`（由 HTML/EPUB 生成的版本），642 个是原生的 `<id>-pdf.pdf`。
- **版权口径**：1,299 本中 1,201 本标注 `Public domain in the USA.`，98 本标注 `Copyrighted...`。前者只是美国法律口径，接入时只保留公版标注的书。
- **文件规模与文本层**：PDF 大小中位数 0.6 MB，90 分位 2.7 MB，最大 53.9 MB。抽查两本（10836《The Algebra of Logic》、49965《Dao De Jing: A Minimalist Translation》）：分别为 102 页和 136 页，每页中位字符 1,793 和 2,127，没有空白页，均有文本层，不需要 OCR。
- **本机下载速度**：主站目录包约 260–390 KB/s；三个镜像约 6–20 KB/s。按镜像速度，中位大小约需 30 秒–1.7 分钟，90 分位约需 2–7.5 分钟，最大文件更久，会超过 pi 客户端默认 30 秒超时。服务端收到请求后仍会完成导入，客户端按现有约定先查本地绑定；异步导入属阶段二。

## 3. 建议的最小接入形态

1. **本地目录**：定期下载官方 RDF 包，解析出「类型 Text、标注公版、含 `application/pdf` 文件」的候选表，只列 MIME 为 `application/pdf` 的附件，TXT、EPUB、HTML、MOBI 按 MIME 排除。搜索与详情读本地目录，不访问站点。
2. **下载**：把 RDF 链接的主机换成可配置的镜像地址（默认 `gutenberg.pglaf.org`），按上面的两类规则改写路径，沿用现有的路径校验、大小上限和重定向校验范式。
3. **前置工作是阶段一插件解耦**。经代码核对，与新增来源直接相关的 `'lcsc'` 硬编码有：
   - `backend/document_import.py`：第 79、166、245、283、302 行的 5 处 `provider == 'lcsc'` / `provider != 'lcsc'` 判断（预览与归档选项的非 lcsc 分支返回 501/400），以及第 61 行的 `import_paths('lcsc', ...)`。
   - `backend/archive_layout.py:85,140`：`catalog_levels('lcsc', ...)`、`catalog_paths('lcsc', ...)`。
   - `backend/archive_rules.py:120`：`classification: Literal['lcsc', 'preset']`。
   - `backend/provider_bindings.py:199`、`backend/manufacturer_index.py:65`、`backend/agent_tasks.py:25-26,69`：`C` 编号与立创厂商特判。
   - Web：`ProvidersView.vue:30` 的 `canArchive`、`useProviderSearch.ts:66,376,398` 的默认数据源与守卫、`ArchiveSettings.vue` 的分类查询、`api.ts` 的商品号比较与 `classification` 类型。
   - pi：`extensions/pdf-rag.ts:191` 的立创商品号大小写规范化。
4. **已知限制**：没有中文 PDF。中文公版要等格式兼容，建议先做 EPUB：ws-export 的 EPUB 导出可用；Gutenberg 有 444 本中文书，格式为 TXT、EPUB、HTML，harvest 接口可按语言批量下载；入库管线已支持 Markdown（`backend/ingest.py` 接受 `.pdf` 与 `MD_SUFFIXES`），EPUB/TXT 可在导入时转成 Markdown 复用现有提取与索引。

## 4. 对评估文档的补充核对

- 评估文档列出的 5 处耦合点基本成立，但 `document_import.py` 是 5 处 `provider ==/!= 'lcsc'` 比较加 1 处 `import_paths('lcsc', ...)`（另有 `archive_layout.py` 的 2 处分类树调用）；`VALUE_RE` 定义在 `backend/query_lex.py:29`，`windows.py` 只是引用。
- 评估文档中「百万块规模下每个分区超过 6 万条会导致召回质量下降」与 [评测记录](BENCHMARKS.md) 的结论方向相反：实测 nlist 增大（每簇行数变少）才漏召回（nlist=16 召回 1.0，128/256 降到 78/80、73/80）。分区数调整必须按数据规模实测重调探测参数，不能直接调大。
