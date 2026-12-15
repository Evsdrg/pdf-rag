# 运维手册

本文负责**索引维护、数据包迁移、状态检查和故障排查**。首次安装见[部署指南](../DEPLOY.md)，参数与模型选择见[配置说明](CONFIGURATION.md)。执行写操作前确认目标目录和配置；不要因目录名含 `tmp`、`backup` 就删除手册、索引或备份。

## 1. 状态与索引维护

### 1.1 先看哪组状态

| 入口 | 用途 |
|---|---|
| `GET /api/stats` | 已索引文档/块数、类别、持久化索引历史与各向量分区覆盖率 |
| `GET /api/v2/status` | 源文件与索引覆盖差异、索引健康度、OCR 最近真实调用、入库时间是否可知 |
| `GET /api/state` 或 `run_state.json` | 当前/最近一次索引任务进度，不是文档清单 |
| `GET /api/extract/report` | 按文档统计提取字符量和低文本告警 |
| `GET /api/ocr/health` | OCR 配置与最近一次真实调用；不主动探测上游 |

`source_files` 与 `indexed_files` 分别来自源目录和索引；`unindexed_files` 是尚未索引的文件，`missing_source_files` 是找不到原件的索引引用。这里只对比路径，不核验文件内容。

`last_ingest_status=recorded/unknown` 只说明有无历史时间。文档入库是否成功，看 `/api/state` 的 `phase`、`/api/history` 的 `status` 或 `health.last_ingest.status`：

- `done`：本轮没有错误，也没有因无文本而跳过的文件。无需更新也可正常结束，不追加空历史。
- `partial`：有错误或跳过，但已有成功写入或移除。`failed`：有错误或跳过，未计入成功写入或移除。两者 CLI 都非零退出，健康检查有对应历史时提示 `INGEST_INCOMPLETE`。
- `total_files` 是本轮需处理的文件数，不是库中总数；`done`（历史中为 `added`）、`chunks`、`removed` 统计已完成的写入和删除，不用提取进度替代。`error_count` 不含无文本的 `skipped`，两处都要看。

索引历史持久化在 `data/ingest_history.json`，最多保留最近 100 次真实入库记录，文件上限
512KiB。每条摘要最多保留 100 个跳过文件路径，其余仅记 `skipped_omitted` 数量；写入时优先
丢弃最旧摘要，不截断 JSON 文本。读取前检查文件大小，损坏、超限或非数组 JSON 不会被部分
解析或导致状态接口失败。写入采用临时文件、`fsync` 和原子替换；这是有界入库摘要，不替代
详细运行日志或永久审计记录。早期版本把 `ingest_history.json` 写在代码根目录；容器重建后
该临时文件消失，资料库的“索引历史”因此为空。现在读取时兼容旧路径，下一次入库会把旧记录
一并保留到 `data/`。运行状态与锁仍按进程管理，不把锁文件当作持久历史。

Web「索引状态」页顶部的「索引健康」卡把上述覆盖差异与 `status.health` 可视化：
文件覆盖率进度条、索引/数据体积、存储开销、全文与向量索引、实体快照及上次入库的跳过文件。
源目录不可读时覆盖率显示未知并透出 `SOURCE_UNAVAILABLE`，不把空值换算成 100%；上次跳过数包含
`skipped_omitted`，路径示例仍有界。
“存储构成”条按现有字段只区分“文档与向量数据”与“索引与版本开销”，不把未细分的空间
推断为历史版本或某一种索引。真实数据量按批读取并按主表/分区版本缓存，不做整表 Arrow 物化；
任一分区不可读时不计算碎片比。卡片的“刷新”只读本地索引和源目录，不触发索引、嵌入或 OCR。
字段口径与告警码见[MCP/Agent 协议](MCP-PROTOCOL.md#4-精确查找与诊断)。

### 1.2 常用索引命令

```bash
# 增量
uv run python -m backend.ingest

# 只重提取所选手册，使用文件库返回的完整逻辑路径（示例）
uv run python -m backend.ingest --only "01_传感器/example.pdf"
uv run python -m backend.ingest --only "external/@roots/nas/研发/手册/传感器/温湿度传感器/厂商A/C123_ABC123_规格书.pdf"

# 同步默认及所有命名外部根，不清理 PDF_ROOT 记录
uv run python -m backend.external_ingest

# 全量重提取普通根与所有外部根，同盘重建主表和当前向量分区
uv run python -m backend.ingest --rebuild

# 只重建主表全文索引，不重提取或重算向量
uv run python -m backend.ingest --rebuild-fts

# 让当前模型分区覆盖全部块；先把该模型设为当前 embed_model
uv run python -m backend.ingest --rebuild-vectors <同名模型>
```

同步前核对 `PDF_ROOT`、`EXTERNAL_ROOT` 和 `EXTERNAL_ROOTS_JSON` 中每个命名根的挂载及实际内容。外部扫描遇到未登记的历史根名、命名根不可读或扫描失败时应先修复，不能当作空库。命名根有索引或待补记录但整根扫描为空时，服务拒绝清空；普通根和默认外部根仍保留原有显式删除语义，**挂载错位但目录可读且为空**时应先恢复挂载。

- 普通增量只扫描 `PDF_ROOT`，额外重试明确待补的外部文件，不据此删除外部记录。`backend.external_ingest` 和管理员通过已启用来源启动的 `sync` 同步整个 `external/`（包括所有命名根），不限于所选位置或某个商品，不刷新商城。确认原件确实已删后再同步清理索引。
- `--only`（Web「重新提取所选」、`/api/ingest/files`）只重处理列出的路径，不推断删除。改 OCR 或分块策略后，普通增量仍会跳过 MD5 未变且不在待补清单中的文件。
- 换模型后，增量不负责填满新分区。只想重算向量用 `--rebuild-vectors`，它只重建目标分区和契约表，也使用同盘暂存和中断恢复，不替换主表。默认保留不在当前主表中的旧向量；`--drop-old-vectors` 在成功发布时才丢弃它们。见[配置说明](CONFIGURATION.md#更换或新增模型)。

- 讯飞预建使用 `python -m backend.vector_profile xfyun` 只读检查；在允许将索引正文发往该服务并提供预建专用凭据后才可加 `--build`。不覆盖旧分区，不自动切换。用 `--verify` 复核后，再按[配置说明](CONFIGURATION.md#讯飞-maas先建分区再切换)切换运行模型与密钥。
- 迁移改名手册时保留改名前的可信索引快照；[关系题锚点迁移](../tools/README.md#关系题随手册改名迁移仅-v2)只新建题集和复核清单，不应通过放宽页号、条件或原件校验来取得分数。

### 1.3 写入中断后怎样恢复

**增量、定向重跑和外部同步**分批写主表与当前分区，不是跨表原子事务。写前把文件记入 `DB_PATH/.ingest-pending-<slug>.json`。中断后即使主表 MD5 已更新，也要在原模型分区下备齐原件、重跑入库。`pending` 只记录开始双写但未确认的文件，不表示整库向量缺口，也不是后台重试队列。提取或嵌入阶段就失败的指定文件，修复后应重新指定。

外部商品附件也按当前模型的待补清单判断状态。主表已写但向量补写未完成时，`exists=true`、`indexed=false`，可以重新导入同一附件来触发 `--only`，不必重新下载。若提示 `PENDING_UNAVAILABLE`，先检查清单可读性，不要手删。在外部目录中移动手册后，先同步索引；再次导入时，只有旧路径不存在、索引中仅有一个匹配的外部目标且原件双摘要一致，才会更新原路径上的商品关联。保留多个副本时不自动迁移关联。

**`--rebuild`** 扫描普通根和全部外部根，同盘暂存主表、当前分区和分区元数据，保留其他模型分区。先预留暂存空间；空语料、已有外部索引缺原件、提取跳过或写入不完整时不发布。切换前旧表仍在；切换中断时保留 `DB_PATH/.ingest-rebuild`，下次持锁入库先恢复未提交的旧表，已提交则只清理暂存。不要手删该目录，重启 Web 不会代为恢复。切换按表进行，不保证并发读者看到跨表一致的瞬间快照。

### 1.4 碎片与向量索引

文档入库结束时会尝试自动整理主表、当前分区与契约表。整理按**版本创建时间**保留最近 10 分钟的版本，避免立即删除近期读者可能仍在使用的版本。这不是读事务保证，也不是定时清理：刚入库时磁盘占用可能暂时升高，过期版本要等下次整理才会回收。若仍有大量历史版本或碎片，先观察再整理：

```bash
uv run python tools/compact_index.py --dry-run
uv run python tools/compact_index.py
```

脚本会同时整理**主表 `chunks` 与当前模型向量分区**两张表。膨胀几乎都在向量分区：
实测某次主表约 106 MB、分区 1.6 GB，只优化主表看似成功却几乎不释放空间。
整理只合并碎片和清理旧版本，不应改变行数据。操作前保留现有索引与必要备份，
完成后让后端重新持有最新表句柄。

`--keep-hours` 默认保留最近 1 小时的版本；只有停掉所有读写进程后，才可用 `--keep-hours 0` 彻底清理历史版本
（实测 1.96 GB → 288 MB，碎片率 11.0 → 1.59）。

`health.vector_partitions[].index_state` 区分 `empty`（空表）、`exact`（不足 4096 行，按设计精确扫描）、`indexed`（已有加速索引）和 `missing`（达到阈值却无向量索引）。只有 `missing` 会报 `VECTOR_INDEX_MISSING`。行数不符、未选中及分区不可读另行判断；`indices` 也可能包含标量索引，不能只看数量。老库需要补建 `IvfFlat` 时：

```bash
uv run python tools/build_vec_index.py
# 明确需要全部重建时：uv run python tools/build_vec_index.py --rebuild
```

写入流程会自动维护向量索引，不要把补建当成每次查询前的例行操作。

### 1.5 立创归档与旧资料补录

- **单份手册与管理分开**：在 `GET /api/providers` 或 `pdf_rag_list_providers` 查看 `manual_access`。`trusted` 不用填令牌；`token` 在 Web「手册访问令牌」输入或在客户端预设请求头。403 时核对头名和浏览器来源，503 `MANUAL_ACCESS_UNAVAILABLE` 检查[部署配置](CONFIGURATION.md#单份手册的访问权限)。同步整个外部根、改规则和预建目录仍需管理员令牌。

- **预建分类目录**：在「配置中心 → 手册归档」加载并保存[归档规则](CONFIGURATION.md#立创手册归档)。展开「预建目录」，选择位置、勾选本地预设，或点「联网查立创分类」选择商城分类。点「预览目录」核对后再「确认批量创建」。仅选预设时不联网；选了立创分类会读取分类树。只建所选分类，不建厂家目录、不下载或入库。
- **预览附件**：在「元器件数据源」选立创商品和附件。默认可直接「下载并索引」或先「预览路径」；要覆盖默认值，点「选择位置和分类」→「预览后导入」，核对逻辑路径、复用提示和告警，再「确认导入并索引」。预览可能查商城元数据，不下载 PDF；最终路径以导入结果为准。
- **补录旧资料**：修改规则不会搬迁 `external/LCSC/<C号>/`、`external/<品类>/LCSC/<C号>/` 等旧目录。用「单项修正」按商品编号、完整型号或文件库返回的完整路径补原厂或芯片首发日期，未知日期留空。保存后刷新「文件库」看原厂、现厂家及别名；文件库关键词是子串，「检索测试」的厂家条件是精确匹配。

## 2. OCR 运行维护

- 本地 Paddle 服务与后端环境分离，PP-StructureV3 推理串行化；默认空闲 300 秒卸载模型，可用 `OCR_IDLE_TIMEOUT_SECONDS` 调整。
- 远程 OCR 使用真实读页或索引调用，地址/模型/提示词按配置读取，密钥只在环境层。
- 低文本页先经过内容策略，OCR 不是每页固定执行的预处理。零文本、复杂矢量、截图和无法确认的内容倾向保留 OCR。
- 单页失败保留原生文本并返回告警；单个坏文件不应丢弃整轮其他文件。
- 日志主要看 `logs/backend.log` 和本地 OCR 日志。不要把上游响应中的密钥、完整请求或内部节点信息复制到公开记录。
- 飞牛 fnOS 等宿主机面板会对已发布端口做存活探活：先发 TLS ClientHello，再发明文 `HEAD / HTTP/1.0`。明文 HTTP 端口必然拒绝前者，uvicorn 对每个连接打一条 `Invalid HTTP request received.`（随后仍对 HEAD 返回 200）。应用只过滤这一条固定告警，保留访问日志与其他协议警告；探活频率与返回码不变，这不是错误也不是服务降级。

没有 OCR 或调用失败不等于所有页面为空；原生文本仍可能存在。曲线、封装和图内数值可改用 `pdf_rag_render_page` 读取真实页面，不要根据拉平文本猜图。

## 3. 数据包迁移

数据包用于迁移**索引、可选手册和可调配置**，不包含密钥。构建、预检、导入是三个独立步骤：

```bash
# 构建（含普通手册，不含外部原件和密钥）
curl -X POST "http://127.0.0.1:8100/api/export/bundle?include_docs=true&level=3"

# 预检：比较包内服务配置与当前环境，返回阻断原因
curl -X POST -H "Content-Type: application/json" \
  -d '{"name":"包文件名"}' http://127.0.0.1:8100/api/import/inspect

# 确认预检结果后执行导入
curl -X POST -H "Content-Type: application/json" \
  -d '{"name":"包文件名","restore_docs":true,"replace_index":true,"apply_provider":true}' \
  http://127.0.0.1:8100/api/import/bundle
```

### 3.1 先检查原件与恢复现场

- 数据包始终携带索引，`include_docs` 和 `include_external` 分别选择普通与外部**原件**，不是索引过滤器。外部范围包括默认和命名根。导出所选原件时，引用的命名根未登记或不可用会中止；单份原件已缺失才跳过并列入 `missing_documents`、`warnings`。打包途中丢失或与索引 MD5 不符则导出失败。清单文档数是索引引用数，`/api/import/inspect` 不能代替实际恢复校验。
- **先恢复根名映射，再还原原件**：目标机用相同根名重新配置 `EXTERNAL_ROOTS_JSON`，物理路径可以不同。核对挂载、写权限和逻辑前缀；`external/@roots/nas/…` 只能还原到本机 `nas` 根下，不回落到默认根，不经过符号链接，也不按新归档规则改放。
- `include_external` 默认关闭。只有明确开启，才携带路径和内容均匹配的随包 PDF 绑定；复用普通手册的商品关联还须同时勾选普通手册。导入按 MD5 和 SHA-256 复核后合并，不迁移价格库存缓存。
- API 构建和导入数据包与入库共用任务锁，忙时返回 409。索引根有 `.ingest-rebuild` 时，拒绝导出、替换本地索引或从含该现场的旧包恢复索引。先在相应库重新运行入库，由持锁入口恢复后再迁移；只补原件不受此限制。
- `.ingest-pending-<slug>.json` 跟随活动索引迁移，不与旧库清单合并；导出时 `manifest.warnings` 会提示。迁移不会自动补写，须备齐对应原件并切回相应模型分区重跑入库。

### 3.2 选择恢复范围

- 只补原件：`replace_index=false, restore_docs=true`。不应用包内配置，不要求向量模型一致。先校验整批文件，同路径同内容跳过，不同内容报冲突。
- 替换索引：`replace_index=true`。`restore_docs=false` 不还原手册和商品绑定；开启时可覆盖同路径不同内容的普通手册，外部手册仍拒绝冲突。只读挂载应先在宿主备好原件。两个恢复开关不能同时关闭。
- `apply_provider` 指**嵌入服务**，不是商城开关。替换索引时，设为 `true` 以清单的生效契约为准；`false` 保留本地服务和分区选择，包内须有本地模型可用的分区。已有明确优先级时不自动改选；留空时可补入匹配分区。其他可调覆盖仍可随包恢复，导入后核对 `/api/config` 和 `/api/stats`。

### 3.3 备份与回滚

先确认空间足够，独立备份索引、各根原件、`data/settings.json`、`data/source_bindings.json` 和 `data/archive_rules.json`。**配置导出和数据包都不携带归档规则或命名根映射**；另存部署映射，恢复后核对规则中的根名、默认位置和补录路径。普通索引目录在同级保留 `<目录名>.bak-<时间>`；`DB_PATH` 是挂载点时不改名挂载根，在目录内逐项切换，旧内容留在 `.pdfrag-index-bak-*`。成功后按 `index_backup` 核对备份位置。活动索引体积和再次导出均排除 `.pdfrag-index-*`、`.bundle-*` 暂存与备份，但它们仍占磁盘。

导入先校验，再在目标文件系统暂存，依次发布手册、配置、索引和商品绑定。**本次进程能捕获的异常**会触发逆序回滚；撤销失败时保留并报告恢复路径。它不是跨目录原子事务，也没有断电后自动回滚保证。硬中断或提示回滚未完成时，先暂停写入，保留现场，按路径核对原件、设置、绑定和旧索引，再决定恢复哪一份。

完整交付包的生成使用 `tools/build_release.py`，见[部署指南](../DEPLOY.md#3-交付包部署)。

## 4. 配置与发布检查

- 修改 `.env` 通常需要重启；`data/settings.json` 的检索参数即时生效；并发在下一轮索引用。
- 密钥只在环境层。导出配置或数据包后仍应检查内容，不把“设计上不含密钥”替代实际敏感信息扫描。
- 发布源码使用 `git archive HEAD`，前端使用当前 `web/dist` 构建结果。
- 文档链接与敏感信息检查：`python tools/check_docs.py`。
- 后端、前端和 pi 的关键测试命令见[项目 README](../README.md#开发与验证)。

## 5. 故障排查

### 搜索不到预期文档

1. 看 `/api/v2/status`：文件是否已索引，源目录是否包含该文件。
2. 看搜索响应的 `degraded/notice/warnings`：区分正常无匹配、向量分区不可用、嵌入失败或重排失败。
3. 看 `/api/stats`：目标分区是否被排除、覆盖率是否不足。`vector:stale_md5` 表示分区与主表中的原件摘要不同；过期向量已跳过，核对该分区是否需要补建。
4. 用 `pdf_rag_grep` 查字面串（`literal`）或符号（`symbol`），区分排序问题与索引文本缺失。
5. 用 `pdf_rag_resolve_part` 确认型号和商品号，限定 `files` 再查证据。若 `search` 有结果而 `find_evidence` 没有，检查原件和 `warnings`。`SOURCE_CHANGED` 需补回同版原件或重建对应索引；`SEARCH_INVALIDATED` 则重新检索。

### 向量或重排质量突然变差

先保留本次真实响应和降级字段，再检查模型、维度、输入类型、分区优先级和上游限流。完整质量评估使用 `eval_retrieval.py`；`degraded` 非空时，该轮成绩不能代表正常水平。不要把单次重排分或名次变化当成确定性回归。

### 页面没有文本或 OCR 失败

检查该页是否本来以图为主、是否为扫描/曲线化正文、OCR 配置与真实调用记录。优先保留原生文本和 `warnings`；需要看图时调用页图工具。修复提取后由用户显式重跑指定文件，旧索引不会自动变化。

### 文件存在但读不了

普通相对路径在 `PDF_ROOT` 中解析；`external/<相对路径>` 用 `EXTERNAL_ROOT`，`external/@roots/<根名>/<相对路径>` 用登记的命名根。核对根名大小写、挂载和权限，不要删掉前缀或把 `@roots` 建成实体目录。PDF 页码从 1 开始且是物理页；Markdown 按一级标题形成伪页。损坏或加密文档会返回结构化错误，不应把异常文本当作手册内容。

### Web 或进程问题

- 空白页：确认 `web/dist/index.html` 存在且完整；前端改动需重新 `pnpm build`。
- 首屏显示 0：检查是否在读任务进度而非索引统计，文档数以 `/api/stats` 和文件库为准。
- 端口占用：调整 `BACKEND_PORT`，或确认并停止真正占用者，不要盲目杀相关进程。
- 客户端调用旧 `/api/search`、`/api/page` 等：查询与读取已统一到 `/api/v2/*`，按[HTTP API](HTTP-API.md)迁移，旧别名不保留。
- MCP 连接失败：确认地址保留尾斜杠 `/mcp/`。Streamable HTTP 已无状态，服务更新后无需因旧
  `Mcp-Session-Id` 重新 initialize；再用工具清单和 `schema_version=2` 核对版本。

更多性能数据和历史故障背景见[评测与实验记录](BENCHMARKS.md)，接口字段见[MCP/Agent 协议](MCP-PROTOCOL.md)。
