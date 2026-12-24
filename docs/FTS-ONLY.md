# FTS-only 原生全文入库（试行，PDF/Markdown）

这是独立的、显式 opt-in 的**生产 LanceDB 主表 + ICU 全文索引**工作模式，不是 SQLite 研究原型；不等同默认 `mode=fts`，也不是把嵌入维度改为0。当前仅覆盖现有 PDF/MD 入库、原页引用及其检索；EPUB/书籍结构化文档使用独立的 [Books Collection](BOOKS-COLLECTION.md) 入口，不通过本模式的旧 PDF/MD 入库链路。

## 初始化与运行

使用新的独立 DB_PATH 和原件/外部存储根，不要把已建好的向量库设成 FTS-only。可选择下列任一方式启用：

```bash
export PDF_ROOT=/path/to/lexical/source
export DB_PATH=/path/to/new-empty-lexical-index
export EXTERNAL_ROOT=/path/to/lexical/external
export INDEX_PROFILE=fts_only
# 使用项目既有环境；CLI 参数也允许新库一次性显式 opt-in
uv run python -m backend.ingest --fts-only
uv run python -m backend.ingest --only 'example.pdf'
uv run python -m backend.ingest --rebuild
uv run python -m backend.ingest --rebuild-fts
```

初始化只允许新建空索引目录；在 DB_PATH 创建版本化 .index-profile.json（index_profile: fts_only）。已有未标记主表、任意向量分区/契约、旧带 vector 字段主表、模型 pending、未完成的旧重建现场均拒绝转换。后续未指定 INDEX_PROFILE 也由这个标记保持 lexical；显式 INDEX_PROFILE=full 拒绝在此库写入。禁止 --rebuild-vectors，不允许直接改变标记来切换该库模型。需要完整向量模式请新建独立索引目录；后续会另做安全迁移/向量回填协议。

管理页面之前的索引触发器（/api/ingest、/api/ingest/files、外部来源同步）还是调用同一 ingest 子进程，正常继承部署环境并识别持久标记；无需新增动态 Web 配置。按服务器进程部署设置，不在配置覆盖中临时切换。原有 Provider 在线附件查询/下载**不是模型请求**但也不是离线操作：本模式不能代替用户对来源访问及权限的核验；只用本地原件才是全离线运行。

## 具体契约

- PDF/MD 原样保留 legacy chunks schema（不造 vector 列/占位向量）、文件/MD5/物理页/MD伪页、原有 UID 算法、分类和元数据。写入 ICU FTS，并刷新索引；只有 chunks 主表，没有新建 vec_meta/vec_ 分区。
- 只取 native text 与本地原生表格识别，按文档页画像识别不足（最低200字符判断线，即使 OCR_MIN_CHARS=0 也不跳过低文本风险检测）。纯文字的稀疏页/没有文字、图形或注解的空白页可以保留物理页顺序，分别标记 FTS_ONLY_SPARSE_NATIVE / FTS_ONLY_EMPTY_PAGE（若原有智能判定确认内容完整则无需额外告警）。空白页没有文本块，但不重编号后续页。若文字不足且存在图形、无有效文字、注解等疑似需要 OCR 的情况，告警 FTS_ONLY_OCR_REQUIRED；按整文件判别：需要 OCR 的页**超过一半**时整文件不发布替代结果，明确失败/partial、待补重试，保留旧版索引（全扫描 PDF 不假装成功）；少数封面/插图页仍按原生文字入库并保留该页告警，需人工核对。即使文本很多，也不能证明所有插图/表格已被捕获，仍须看原页核验。
- OCR worker 池不会启动，embedding/rerank/OCR 的请求入口另有防护；原件回读不触发模型 OCR，不渲染供识别的临时图片。用户显式要求原始页图的本地读取不等于 OCR。
- 增量与 --only 在提取前以独立 lexical pending 标记，源 MD5 变化时停止发布、同 hash 的未确认文件也会重试；--only 不扫描/清理其它文件。已存在文件以 LanceDB 单事务 merge_insert 替换本批受影响文件的行（同时删除同文件过期 UID），失败保留旧版本并保留 pending。新文件可 append；未确认批次重试。
- --rebuild 使用现有同盘 staging/恢复协议，只切换完整 chunks；拒绝空语料、扫描待补、解析/写入失败，不替换现役索引，不新增未变文件的 pending。成功后销账，持久 profile 标记位于根目录不参与表目录替换。重建仍沿用原有 extraction/embedding 阶段调用框架（lexical 不请求模型）；当前尚非百万块流式 generation pipeline。
- REST/MCP 的 search：默认 mixed、auto 被显式限制在纯 FTS（strategy.mode=fts，rerank=false，FTS_ONLY_PROFILE warning），没有型号子串或实体桥，也没有网络上游调用；显式 vector、rerank=true、structured=true 返回 400 `MODEL_DISABLED`。要明确请求纯全文模式时用 mode=fts,rerank=false,structured=false。`GET /api/health`、`/api/stats`、`/api/v2/status` 与 `health.index_profile` 返回 `fts_only`，Web 据此自动固定为全文模式并关闭重排与结构化扩展；首次搜索等待健康探测。旧服务不返回该字段时保持原默认选项。探测失败、超过 5 秒或返回 unknown 时，页面提示并限制为全文参数，刷新后重新探测。标记损坏时服务端仍可拒绝检索。预设 auto 的 intent 仅作诊断，不决定模型启用。非 lexical 旧库的模式默认值与原有通道不变。
- `status.health` 在 FTS-only 库上不报 `VECTOR_MISSING`、`VECTOR_NO_PARTITION` 等向量告警（按契约没有向量分区），`vector_partitions` 为空数组；`/api/stats` 的 `vectors` 也不报当前模型分区名。
- find_evidence/read_page 继续校验 source MD5；原件变化后的未更新旧索引不能作为当前证据引述，按旧有 SOURCE_CHANGED 机制处理；普通搜索仍可能返回旧版本，需看其 MD5 并回读核验。读页缓存与检索缓存分离 profile。
- 现在 **不支持 FTS-only 生产数据包导入/导出**：现有 bundle 协议仍以模型契约为中心；lexical 源/目标、带 lexical marker 或 profile 的旧包都会拒绝。避免包切换、恢复造成 profile 标记丢失后默认为 full。请保留原件、索引目录（包括 marker/待补状态）并在新环境从原件重新索引，待将来定义迁移契约。默认 full 的既有包协议不改变。

## 验证记录与边界

- 通过真实 CLI 在独立目录用开放授权 SRD 5.1 PDF（403物理页、源 SHA256 2504d2a0abb0a4d491a939be4f17910a2dde0312570ab8d208080225ccf0a1f0）建库 950块、403/403物理页，仅 chunks；云端一次构建74.7秒，不能外推为生产吞吐。第2页官方标记 intentionally blank，但有原生页眉/说明，正常保留。
- 本地网络 connect 阻断下检索：Dwarven Resilience top5 含 p3，Potion of Healing 含 p68，Uncanny Dodge 含 p38/p40，strategy 明确 fts/rerank=false，上游指标无请求。实际授权见官方发布页 https://www.dndbeyond.com/srd 与 CC BY 4.0。
- 新测试 tests/storage/test_fts_only.py：真实 CLI PDF/MD、空白页、旧 UID、全文更新、跨文件删除隔离和 rebuild、扫描旧版保留与 pending、模型/向量库拒绝、bundle 拒绝、源变更、合并失败处理；使用临时库及 sitecustomize 阻止 IPv4/IPv6 connect/模型网络请求，未改真实数据库。
- 现有默认 legacy OCR/embedding 单元测试使用内部 fixture/mock；云端环境的代理变量会令本地 httpx mock/OCR loopback 失败，测试时下列仅对测试进程清理代理变量（不改变生产 SDK 行为）。

```bash
env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u http_proxy -u https_proxy -u all_proxy \
  uv run python -m unittest -v tests.storage.test_fts_only
```
