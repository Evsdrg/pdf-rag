# Books 检索增强：自然问句、技术标识符与显式数量

本阶段只扩展独立 Books SQLite 数据库；原有 Datasheet LanceDB、向量化、重排模型、OCR、Graph Sidecar 保持原状。每个功能都应由操作者明确选择，不自动更改旧索引或扩大 scope。技术侧车不等于知识图谱，不推断实体关系、规格事实或答案。

## 推荐使用顺序

1. 日常自然语言问题使用 `match=natural`（即显式 OR/BM25 策略），严格字面证据检索保持默认 `all`，也可以明确使用旧 `any`。没有模型、意图识别、停用词自动删减或者跨库兜底。长问题可能匹配太多普通片段，需结合分类与证据核验；不要把自然问句模式理解为语义搜索。
2. 对明确的单个技术标识符（含连接符或特殊标点的型号、API 标记等），在技术 collection 中构建独立 Exact Sidecar；使用 strict 查询，不把大小写、型号后缀或不同量纲自动合并。没有匹配表示该通道没有找到，不自动切换更宽泛查询。
3. 只有用户明确给出概念、比较运算、数值、单位时，使用显式 Quantity Sidecar 辅助：原词法候选池内优先显示具有可解析字面证据的块；unknown 区域不宣布约束成立。自然语言、表格、条件和规格角色不保证可靠抽取，不应做全局硬过滤。
4. 对磁盘紧张、中文普通文章为主的独立 collection，可考虑可选词典词法 profile。索引契约与词典哈希必须匹配，不能和既有 v1 混写、也不能直接用另一 profile 查询旧表。分词模型没有自动下载，字典由用户提供并管理许可；稀有词、姓名、古汉语、技术词等事先做实测。

## CLI 与 MCP

- 自然问句与词典：详见 [Books 词法 profile](books-lexical-profiles.md)。
- 严格标识符转换、构建参数、CLI：详见 [技术标识符侧车](books-exact.md)。
- 量值类型、单位、范围、CLI：详见 [物理量侧车](books-quantity.md)。

例如操作者已建立 Books 基础索引，配置下面两个可选文件，先用 CLI 构建，再注册只读 MCP 工具：

```bash
REG=/absolute/config/books-registry.json
EX=/absolute/sidecars/books-exact.sqlite3
QU=/absolute/sidecars/books-quantity.sqlite3
uv run --frozen python -m backend.books_exact --registry "$REG" --collection books --sidecar "$EX" build
uv run --frozen python -m backend.books_quantity --registry "$REG" --collection books --sidecar "$QU" build
uv run --frozen python -m backend.books_mcp --registry "$REG" --collection books --exact-sidecar "$EX" --quantity-sidecar "$QU"
```

仅有 `--exact-sidecar` 时额外注册 `books_search_exact`；仅有 `--quantity-sidecar` 时额外注册 `books_search_quantity`；两个都未指定时仍只有原三工具。MCP 调用者不得指定文件路径、构建或切换集合。工具每次验证 sidecar 和源库身份，若 stale 只该增强工具报错，仍可显式使用 Books 普通检索。

- 自然问句：`books_search({"query":"这个接口的工作原理是什么","match":"natural"})`
- 严格标识符：`books_search_exact({"query":"TPS55289-Q1","root_id":"technical","top_k":5})`
- 数量：`books_search_quantity({"query":"voltage","concept":"voltage","op":"eq","value":"3300","unit":"mV","top_k":5})`

其中 root_id 必须按 registry 设置。Quantity 的 matches 与 unknown 分开且总数受 top_k 限制。全部新增 MCP 工具保留 32KB 字节预算、至多 1000 字符 snippet、完整 Locator；超出时保留完整项前缀/计数，值的字符偏移相对于全文 block，仍可用原 `books_read` 完整回读。

## 生命周期与安全

- Source、index_dir 和辅助 sqlite 文件分别存放；辅助文件必须为绝对路径，专用、普通、非硬链接、非符号链接，且不在 registry 任何 collection 的 index_dir 或原件根路径内。辅助目录属于可信本机操作者，不能由 HTTP/MCP 调用者提供任意路径，也不能打开第三方未验证数据库。请为不同 collection/sidecar kind 使用各自目录和文件名。
- Exact/Quantity 的构建从固定 Books 只读事务读取，绑定 collection ID、Books DB 路径、schema contract、generation、文件 identity 与 sidecar kind/version；构建遇到陈旧/缺失原件或其他失败不覆盖旧文件，源 DB 发生任何代次或文件身份变化后，需要显式重建。重建只允许覆盖同一 kind、同一 collection、同一 index contract 生成的文件。读取 stale sidecar 报错而不是静默当作当前索引。
- 侧车仅处理原已索引块，不会下载/导入，源正文不另外复制。查询执行现有 Books scope 筛选，保留当前 doc/block/version ID、Locator；原件不存在或 stat/parser 变化的候选不返回。引用前必须使用 `books_read` 或 CLI read 核验 SHA/Locator；数值语法解析只是字面证据，不是现实世界真值。
- 保持构建单进程、行流式、上限明确；索引数据越大仍需要实际资源规划。NAS 并发设置 `EXTRACT_WORKERS` 是原 PDF 提取器的配置，不等于侧车 SQLite 可共享写事务。为数据安全请使用稳定本机 POSIX 文件系统与 Books DELETE journal 模式，不在其他进程修改文件时复制数据库；更换源或恢复备份后重建侧车。
- 如果回滚，只需撤掉可选 MCP 参数、使用旧 v1 registry 与 DB，辅助文件仍是独立产物，不影响基础检索。不要删除原件或运行在旧 LanceDB 路径内的文件。

## 前序实验证据及限制

2026-12-23 的研究采用 79 个真实 C-MTEB/T2Reranking 问句、Zephyr 固定版技术文件、NIST SP 811 及合成反例。真实中文小池严格 ALL R@10 4.44%，ANY 70.75%；词＋选择性 bigram ANY R@10 70.24%，研究 FTS 库体积降 54.2%，延迟/RSS 没有证明更优。不能按此结果声称所有生产索引都缩小 54%。技术标识符 R@5 96.35→98.96%，9 个负例中有候选由 3→0，但初版边界在后验探针暴露缺陷，需要保守语法。数量合成例有明显收益，真实 NIST 召回不变且很多量值不能可靠解析。这些研究结果是小样本、特定硬件上的对照，不是 NAS SLA 或新版本上线效果。完整材料为另行交付的 ablation ZIP。

本阶段无额外 Python 包或模型。单元/集成测试验证的是契约与边界，不代表任意文档的语义正确性。
