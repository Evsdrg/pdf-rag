# SAG-inspired 结构化检索实验

## 1. 定位与边界

本项目没有引入 SAG 应用或 `zleap-sag` 依赖。本实验借鉴“实体连接、查询时局部扩展、
原始 chunk 作为证据”，而不是复刻 SAG 的 LLM event 抽取或完整动态超图引擎。

实现位于 `backend/entity.py`，共用 `backend/query_lex.py` 的词法，通过 `backend/retrieval.py` 的可选召回通道使用。
它不修改主表、uid、`model_no`、向量分区、OCR 或数据包格式，不要求重新索引。
实体桥本身不请求任何模型；完整搜索仍按 `mode/rerank` 选择是否调用原有嵌入和重排服务。

**默认关闭，只在请求显式传 `structured=true` 时运行。** 它是候选扩展实验，
不是结构化参数数据库，不能据此完成精确数值筛选、Min/Typ/Max 推断或兼容料号判定。

## 2. 调用与诊断

```text
GET /api/v2/search?query=QMC6309%20VDD&structured=true
```

MCP `pdf_rag_search`、Web「检索测试」和 pi 工具支持同名参数；`pdf_rag_find_evidence`（REST `/api/v2/evidence`）也可显式启用。开关只作用于本次请求，不改变 `schema_version=2` 或 `data/settings.json`。省略或设为 false 时不构建实体桥；来源去重、共享词法和内容感知惩罚也适用于默认三路。

查看诊断用 `search` 的 `detail=standard`（默认）或 `debug`。`compact` 和证据接口保留引用，不返回 `structured` 诊断对象。以下仅为字段示例，不是实测指标：

```json
{
  "enabled": true,
  "status": "used",
  "query_entities": 2,
  "direct_candidates": 4,
  "expanded_candidates": 2,
  "added_pages": 6,
  "index_rows": 100,
  "index_entities": 60,
  "index_build_ms": 25.0,
  "index_cached": true,
  "index_source": "snapshot",
  "index_load_ms": 12.0
}
```

- `disabled`：请求未启用；不会构建或访问实体索引。
- `skipped`：没有可靠参数/符号/接口信号（仅型号或数值也跳过），不构建索引，回退原有召回。
- `empty`：没有匹配候选；显式空文件集合也返回此状态，无需构建实体索引。
- `used`：产生了直接或扩展候选；不保证这些候选进入最终 top-k。
- `failed`：构建、预算或回表失败；`degraded` 包含 `structured`，继续使用其他检索通道。

`direct_candidates/expanded_candidates` 是有限候选页数，`added_pages` 是成功回表并通过过滤后
参与融合的页数，并非相对于其他通道的“新增页数”。`index_build_ms` 是当前内存索引最初的
构建耗时，不是每次查询耗时；`index_cached` 表示本次是否复用了实体索引。新增的
`index_source` 区分 `build/snapshot/memory`，`index_load_ms` 是本次取得实体索引的实际耗时。
整个搜索响应命中结果缓存时，结构化字段沿用缓存查询的结构化诊断，应结合顶层 `cached` 判断。

查询响应还包含 `timings_ms` 与 `upstream`：前者是本次请求的阶段耗时，结果缓存命中时只报告
缓存查找与总耗时；后者只含嵌入/重排调用、尝试、重试、累计毫秒和查询向量缓存计数。
二者不记录查询文本、文件路径、手册正文、密钥或服务地址，也不触发额外请求。

这些字段不是实体事实、正确率或条件满足证明。证据继续使用 `results[].snippet`、
`snippet_ref`、`file/page`，必要时读页、grep 或查看页图。

命中可带有界的 `retrieval_trace`，区分 `entity_direct` 与 `entity_expansion`；扩展包含
种子块、文件、物理页和最多四个共享实体，`scope=retrieval_only`。种子和目标均回主表核对，
找不到种子时不返回该条扩展。轨迹解释候选来源，不证明实体关系是事实；参与桥接的块与
同页最终展示的片段块可能不同，后者以 `snippet_ref` 为准。

## 3. 确定性实体规则

| 类型 | 来源与约束 |
|---|---|
| `model` | 文档仅使用既有 `model_no`，查询识别字母数字料号；保留 `-C/-TR/#PBF` 和 `-3.3V` 等完整后缀 |
| `interface` | I²C、SPI、QSPI、UART、USART、USB、GPIO、CAN、SDIO、I²S、PWM 白名单 |
| `symbol` | VDD、VIN、VOUT、VDD_APC、SDA、SCL 等有限符号；下划线/横向空白安全归一 |
| `parameter` | 供电电压、电流、频率、地址、封装、引脚、温度、功耗等有限中英文别名 |
| `value` | 原文中的数字+单位字符串，只作为辅助排序信号，不形成条件事实 |

具体约束：

- 不从文件名或正文猜测缺失的 `model_no`，不回写主表身份字段。
- 精确料号存在时不扩成其他前缀变体。精确身份不存在且查询型号至少五字符时，可做
  单向字面前缀候选匹配；这是模糊召回，不是型号等同，仍须核对返回的文件身份。
- 连字符连接的多完整料号（如 `MSM8216-MSM8616-MSM8916`）可分别建索引；普通后缀不拆。
- 显式型号无法解析时实体桥返回空候选，不放宽到其他型号；原有三路检索不受影响。
- `mA` 与 `MA`、`mΩ` 与 `MΩ` 保持不同；只归一空白、微符号和摄氏度符号。
  不换算 `3300 mV = 3.3 V`，不猜测 `mhz/UF` 等非规范写法。
- 大写 `CAN` 才按总线抽取，避免英语助动词 `can`。大小写不明确可能漏召回，交给其他通道。
- 不推断工作条件或 Min/Typ/Max；结构化事实只按明确的表头和同行条件列保守解析，
  不推断封装、兼容或替代关系。

## 4. 查询流程、预算与缓存

```text
已有 chunks 主表（只读、分批投影）
          │
          ▼
进程内 uid ↔ typed entity 反向索引
          │
查询实体 ─直接命中─> 有限候选页
          │               │
          └─共享实体─> 有限邻居页
                          │
                          ▼
主表按 uid 回表 → 页级 RRF → 去重 → 原有重排 → 原文 snippet/引用
```

查询先按型号、`category`、`file` 字面子串和 `files` 精确集合过滤，再按查询信号的文档稀有度选择每条 posting。多级分类按逻辑目录前缀匹配，种子和邻居都不能越出范围。
种子来自原有 FTS/子串/向量召回中的高相关页，不再直接把实体直召页当作检索管线种子。
最多八个种子页做一跳扩展；只有页眉型号而无当前查询参数/符号/接口的页不扩展。
显式型号限制邻居仍在解析出的型号范围内；无型号时只沿查询中的非通用符号/接口连接，
并要求至少两个共同实体。种子、直召和扩展按型号×显式参数线索组织有界队列；
查询最多 24 个证据槽，已识别的多个条件赋值可分别占槽，单位大小写保留，不推断条件满足。
候选池与最终结果优先覆盖尚缺的参数槽，再保留原相关性顺序；多型号剩余名额继续轮转。
这会调整 opt-in 名额/顺序，不修改 reranker 原始分数，也不保证每槽都存在完整答案。

诊断增加 `seeds/pruned_neighbors/by_model`，分别表示种子页数、剪枝次数和每型号候选页数。
`pruned_neighbors` 按检查路径计数，同页经不同边被拒可能多次计数，不是全库不相关页总数。

实体通道每页最多补一个块，新页的 RRF 名次从原有通道候选上限之后开始；已有页只补缺失块，
不额外累加 RRF、不改变代表块。`added_pages` 仍计成功回表参与的页数，不仅是新增评分页。
不把实体分数混入 reranker 分数；补充候选和证据仍可能改变 opt-in 查询排序。

检索通过 `backend/windows.py` 评分、`backend/evidence.py` 在同页命中块中选主证据，优先保留完整行与条件。副窗必须有新增查询信息且能完整放入余量，最多两个窗口，共用 `snippet_width`，不为副窗缩减主窗。开启窗口重排时，重排正文与最终 snippet 默认共用这份证据包。`display_top_width` 大于 `snippet_width` 时，前两条实际返回的结果会在排序后尝试扩窗；若重选会丢掉原有主副窗范围或必要表头，则只用余量补充相邻完整行，不会增加发往上游的内容。`snippet_ref` 只引用最终展示的第一窗；开启 `structured` 后，`evidence_refs[]` 逐窗给出块内与组合片段内的偏移。

预算是保守实现常量，不是额外配置中心参数：

- 每块最多 48 个实体，查询最多 16 个；每块最多保留前 16 个数值实体。
- 直接候选最多 `min(64, limit/2)` 页，扩展候选最多 `min(32, limit/4)` 页；
  每个型号、每条直接 posting 最多 256 个合格块，每条扩展边最多检查 64 个合格块。
  过滤后按查询相关性、实体文档稀有度选取；多型号在组间轮转，组内仍按原有顺序。
- 内存实体索引最多 200000 块、累计 512000000 字节主表投影和 4000000 条实体连接。
  按 512 行一批读取，超限拒绝构建，不发布部分索引。这是输入规模预算，不是 Python RSS 上限。
  上限按“1000+ 手册”的目标规模设定：线上实测约 75.3 块/文件，1000 手册约 75300 块；
  索引本体实测约 1.3KB/块（8561 块 = 11MB，不含构建期 Arrow 临时量），20 万块约 254MB。
  旧值 50000 块在约 660 个同规模手册就会被拒绝，使 `structured=true` 静默降级。

每次搜索内复用同页/相同正文块的解析；证据窗口按需生成，开启窗口重排仍读取全候选池，
无重排只为实际展示页生成。复用不跨请求保留正文，不减少预算或改变输出；热点正则的前缀分组与
安全占有量词均做完整实体/偏移等价验证。冷热成本与限制见[延迟优化](SAG-LATENCY-OPTIMIZATION.md)。

进程内只保留一份实体索引，按表句柄身份和 `table.version` 失效。并发首查串行共享一次冷建，
因此同批结构化查询会等待首次构建完成；默认关闭的查询不进入该锁。预算超限按表版本缓存
失败，避免每次重扫；主表变化或 `retrieval.reset_cache()` 后可重试。临时读取异常不缓存失败。
数据包替换仍按既有流程成对清理表句柄和检索缓存。

构建结果可写入 `data/entity_index.pkl`。复用需同时匹配缓存格式、`table.version` 和 **Lance 版本清单指纹**（`library.table_identity`）。即使路径、版本号都相同，整库替换也不是同一份表；取不到清单身份时不读写快照。快照用临时文件、`fsync` 和改名发布，写入失败只影响下次冷建，不影响本次检索。
构建与加载结束后调用 `malloc_trim(0)` 归还堆：实测 RSS 从 +80MB 降到 +11MB。
`reset_cache(clear_snapshot=True)` 才会删除快照；默认保留，进程重启后仍须核对清单。

空召回不是降级。构建/回表失败显式返回告警，不缓存该次搜索结果。孤儿 uid 丢弃，
`category/file/files` 回表后再校验，原有片段偏移和证据链保持不变。

## 5. 保守的表格条件事实

`structured=true` 的每页结果另含 `structured_facts[]`（最多三条）。仅处理该页命中块中
自足的 Markdown pipe 表，要求明确参数/符号、单位、数值角色和完整分隔行；
`values.min/typ/max/value`、`unit`、`conditions` 均保留原单元格字符串。
`subject` 只取原 `model_no`。条件仅来自显式条件列，空白不继承上一行；同参数不同条件
分别返回，不合并。`source` 包含 file/page、chunk_id、index_md5、数据行和表头的块内偏移。
事实可以位于同页另一窗口之外，需按各自 source 回读，不能假定 snippet 展示了整表。

缺表头、单位不明、数值损坏、列错位、重复歧义列、HTML 合并单元格、代码块、
明显硬切的表一律保守跳过；过长单元格跳过整行，不截断条件后伪称完整事实。
只识别一块内完整行列，不跨块/跨页拼接，不做数值换算，也不从正文或曲线猜参数。
事实只作为原文结构的只读投影，不参与自动条件筛选或最终排序。未返回事实不代表手册没有该参数。

## 6. 验证方式

下列质量对照不调用模型，不运行 ingest，不改持久配置或索引：

```bash
uv run --frozen python eval_retrieval.py --mode fts --no-rerank --json /tmp/baseline.json
uv run --frozen python eval_retrieval.py --mode fts --no-rerank --structured --json /tmp/structured.json
uv run --frozen python tools/bench_logic.py --structured-only --json /tmp/bench-structured.json
```

`eval_retrieval.py` 保留历史 `snippet@k` 字面值指标，另报：

- `grounded_snippet_at_1/at_k`：正确文件身份且片段含全部答案字面值。
- `grounded_page_at_k`：正确文件身份且命中整页的索引文本含全部答案字面值。

“grounded”仍不证明数值列、单位、条件和版本正确，只排除来自错误文件的数值碰巧命中。
纯逻辑基准把模型替换为确定性本地替身，只测计算成本，不测模型排序质量。
关系集 `eval_relations.json` 当前为 v2：保留 32 题、80 个目标，其中 A04/A05/A06/A07/D03
因参数语义、OCR 单位或跨页条件疑点整题隔离，实际评分 27 题、66 个目标。历史 v1 保留在
`eval_relations.v1.json`，可用 `--dataset eval_relations.v1.json` 重放，但不能与 v2 直接比较。
先运行 `tools/eval_relations.py --validate-only` 检查唯一来源、参数词、值、条件和块内锚点，
再用默认离线 `--mode fts --no-rerank`、可选 `--structured` 和 `--json` 做对照；脚本强制禁止网络。
`source_policy=exact` 要求指定来源，`content` 只允许同 MD5 内容副本；不允许无独立锚点的额外页。
`identity_terms` 另计订购身份字面覆盖，内容覆盖不等于料号、订购行或兼容性确认。
`reviewed` 表示本轮按索引参数上下文审校，不是模型裁判或自动语义正确性保证。
全证据页覆盖、平均目标召回、来源/页/参数/条件片段覆盖、标注错值共现事件、错误变体题占比、
补读页代理及延迟分布分别报告，不折算为一个“答案准确率”。补读页只计命中整页有证据但
片段不全的唯一文件页，不是真实 Agent 读页次数。条件错配也只是标注字面共现，不证明理解列归属。

八题真实重排实验仅在用户明确授权后执行，并单独记录请求限额/冷却/重复结果；
它不改变 `tools/eval_relations.py` 默认断网设计，不作为定时探测或自动回归任务。

历史阶段对照见 [BENCHMARKS.md](BENCHMARKS.md) §4.7–§4.9；本次修复的审校集、逐步负结果
和最终离线对照见 §4.10–§4.14，不能跨数据版本比较分数。

## 7. 当前结论与后续边界

旧版评测的参数错标和同字节别名矛盾已在 v2 修正或隔离；检索也已修复来源误合并、
伪型号、固定双窗均分及无条件首页惩罚，并增加有界参数证据覆盖。默认三路的词法、
去重和惩罚同样改变。逐步对照保留了中间退化，不能把最终开发集覆盖当无偏泛化结果。
最终离线覆盖改善，但错误变体、订购行、首位排序及跨页齐全仍有不足，详见评测记录。
保守表格投影的字面引用检查不等于数值语义正确。

2026-11-01 历史八题真实重排实验中，默认方案优于当时升级版；它没有测试本次新候选和新窗口。
本次仅复用固定历史输入/分数验证页面惩罚，不新增请求，未验证新实现的真实 mixed+rerank。
实体桥继续默认关闭，不宣称生产准确率提升；生产部署、索引及新增模型测试各需授权。

本轮已实现上述五项有限升级：关系评测、查询种子剪枝与多型号配额、检索轨迹、
证据对齐以及明确表头的同行条件事实；不是 SAG 全量引擎或持久化条件事实数据库。
全库 LLM event 抽取、自动条件筛选和默认开启仍在范围外。前述开发验证不包含生产部署；
随后经用户明确授权，`78eeacb`已在既有服务上完成可回滚升级，实体桥仍默认关闭，
验收仅使用本地 FTS、无重排，未请求上游模型或运行索引。检索实验背景见[评测记录](BENCHMARKS.md)。

后续证据效率研究的来源/条件绑定、定向补查与紧凑输出仅在隔离原型中验证，不等同于当前 API 的 `detail=compact` 或 `find_evidence`。额外回答模型测试未执行，保留输入和未验证门槛，不因收尾宣称真实准确率或
实际token节省通过。详见[证据效率报告](EVIDENCE-EFFICIENCY-VALIDATION.md)，执行边界见
[工具导航](../tools/README.md)。

## 8. 交付核对（2026-11-01）

| 推荐项 | 实现产物 | 直接验证 |
|---|---|---|
| 关系评测集 | `eval_relations.json`、`tools/eval_relations.py` | v2保留32题/80目标，27题/66目标评分；块内锚点校验，旧v1保留；来源/别名/订购身份分开 |
| 来源/词法/参数覆盖 | `query_lex.py`、`entity.py`、`retrieval._cover_evidence` | 同字节同页折叠、实体不重复加分、完整料号/单位边界、无信号回退与有界证据槽测试 |
| 有界检索路径 | `retrieval._entity_trace/_channel_structured` | `test_expansion_path_is_hydrated_and_bounded`；真实索引种子文件/页/MD5 回表检查 |
| 重排/片段证据对齐 | `backend/evidence.py`、`retrieval._rerank_docs` | `tests/retrieval/test_evidence.py` 验证正文相等、两窗共预算、块偏移与连续表头边界 |
| 同行条件事实 | `backend/table_facts.py`、`retrieval._structured_facts` | `tests/documents/test_tables.py` 验证不继承/不串用、歧义拒绝、原文偏移；57文档319条字面投影抽查 |
| 协议和客户端 | 统一 Agent API、`StructuredEvidence.vue`、pi JSON 透传 | `test_structured_fields_survive_single_payload_and_response_budget`；浏览器合成响应验收；前端/pi测试 |

执行的验证入口：

```bash
uv run --frozen --group test python -m unittest discover -s tests -t .
uv run --frozen python tools/eval_relations.py --validate-only
pnpm --dir web test && pnpm --dir web run build
node --experimental-strip-types --test clients/pi/pdf-rag-pi/tests/adapter.test.mjs
python tools/check_docs.py
git diff --check
```

实际本轮使用已有 `.venv/bin/python` 运行，避免改动依赖锁；未安装或升级第三方依赖。
本次修复中使用同一只读索引和独立断网进程，v2及旧55题均重复两轮；模型替身性能不代替质量。
主会话独立完成修改与复审，没有启动子代理。具体测试数与性能见评测记录。
本次修复阶段不推送、不部署、不运行 ingest，不修改手册/持久索引/运行配置，也不再次同步本地 pi 安装。
后续授权部署单列记录，不能反过来将开发阶段的质量结论视为线上全面验证。
仓库 pi 指南已更新内容副本边界，安装副本仍是先前获授权同步的版本。
默认模式不会构建实体桥或返回轨迹/条件事实，但共享词法、来源和惩罚修复会影响排序。

## 9. 参考

- [SAG 官方仓库](https://github.com/Zleap-AI/SAG)
- [SAG 论文](https://arxiv.org/abs/2606.15971)

官方英文多跳问答指标不能直接外推到元器件手册；本文件只定义本仓库的借鉴实现和边界。
