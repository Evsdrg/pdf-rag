# Books 可选精确技术标识符查找

**默认关闭。不替换 Books FTS，不接 embedding/OCR/rerank，不修改原文、原索引、文档 ID 或定位。**
适合用户明确要查一个完整器件型号、版本、宏、代码标识符或带单位的字面量，而非语言理解或复杂关系问答。

## 用法

先通过现有 Books CLI 建好 collection。准备一个可信、独立、可写目录（不在任何原文目录或 Books 索引目录内）。sidecar 是生成的独立 SQLite 文件，路径必须为绝对路径，不能用符号链接或硬链接。

    python -m backend.books_exact --registry /abs/registry.json --collection books --sidecar /abs/sidecars/books-exact.sqlite3 build
    python -m backend.books_exact --registry /abs/registry.json --collection books --sidecar /abs/sidecars/books-exact.sqlite3 search 'TPS55289-Q1' --top-k 5
    python -m backend.books_exact --registry /abs/registry.json --collection books --sidecar /abs/sidecars/books-exact.sqlite3 search 'C++' --root technical

负数型查询在 CLI 用 -- 分隔选项：

    python -m backend.books_exact --registry /abs/registry.json --collection books --sidecar /abs/sidecars/books-exact.sqlite3 search -- '-3.3V'

search 支持与 Books 相同的 --root、--source、--category、--source-category、--doc-id、--file（file 必须带 root）、--top-k、--max-per-doc，以及 --scan-limit。分类仍是原 Books segment-prefix 的语义，不扩大范围。
Python 接口：

    from backend.books_exact import build, search
    stats = build(collection, "/abs/sidecars/books-exact.sqlite3")
    result = search(collection, "/abs/sidecars/books-exact.sqlite3", "USB-C", root_id="technical", top_k=3)

返回 mode=exact、generation、normalizer、atom、candidate_limit、scoped_postings_checked、skipped_unverified_or_stale、truncated 和 results。每个结果有原 Books block_id、version_id、doc_id、source_sha256、locator、text、heading_path、source_status、rank、exact_atom、exact_frequency（字面次数，非置信度）。与原 Books 一样，只有通过 Books read（expected_version + block_id + doc_id）回读原件并严格校验后才适合作为可引用证据。
已知负题且没有命中返回空列表；不自动回退模糊检索。如果查询不是一个受支持的完整 atom（例如「TPS55289-Q1 输出电压」「USB C」「降压转换器」「VIN」），会明确报错并建议使用普通 Books search。普通入口永远不会悄悄调用 sidecar。

## 刻意有限的归一化契约

当前 nfc-ascii-width-guarded-exact-v1：
- Unicode NFC、ASCII 全角字符 FF01–FF5E 到等价半角。未做广泛 NFKC 或 casefold，不进行简繁/拼音/同义词转换。
- 识别字母数字混合，内部 ./- 或下划线，重复内部标点，C++/C#（如 C++17、C#12），紧贴数字的 ASCII 正负号。支持原文型号和中文前后直接相邻；未支持的相邻 Unicode 字母、零宽/组合标记、Unicode 横线或悬挂操作符保守拒绝部分匹配。
- TPS55289-Q1、TPS55289-Q10、TPS55289Q1、TPS55289--Q1 是不同字面量；前/后下划线保留。USB-C 不自动匹配 USB-C2、USB C 或 USB-C+。C++ 不匹配 C++17 或 C#。
- 5mA 与 5MA、3.3V 与 3.30V、+3.3V 与 -3.3V、µF 与 μF 不合并。全角 TPS55301-Q1 可与半角对应，但不自动等价于 U+2010 / U+2212 等其它符号。不要把这种字面差别视为物理量不相等或业务语义不同；数值归一、单位换算、型号别名应由独立的显式策略负责。
- 仅索引正文块 atom，不索引文件名、标题或标题路径；不越块拼接，不自动纠正 PDF 断行或 OCR。非 ASCII 字母、科学计数法、复杂路径、带空格的单位和一般自然语言并非完整支持对象，保守漏召回优于悄悄扩展。查询长度不超过 512 字符，原子长度不超过128字符。过长 atom 不参与索引。
- 规范/边界策略变更须提升 sidecar schema version；禁止静默解释旧版。sidecar 是可回收生成物，不要人为修表。

## 生命周期和资源限制

build 对当前 Books 配置、DB 文件身份、generation、已索引版本建立读快照；sidecar schema/归一化版本、collection contract、DB 路径/文件身份不一致时搜索拒绝。重新索引、原索引替换或内容修改后须明确 rebuild，旧 sidecar 不会被当成当前结果。构建中发现缺失、改动、不可安全访问的原件会整次失败，不创建覆盖不全的索引；预算/异常失败不替换上一成功文件。重新建好 Books 后再 rebuild。查询时原件状态不匹配的候选会跳过，skipped_unverified_or_stale 可诊断；源文件大小/mtime 一致仍不能证明内容没变，必须回读校验。

sidecar 存储规范化 atom、posting 频次、block_id、doc_id、每文档一份 version 和 scope 元数据；不复制正文本体。用 scope SQL 先限制候选，再 LIMIT；用原 Books scope + version 重新验证、读取当前原始块并重新计数 atom，拒绝错误 posting。排名为 frequency DESC、block_id 平局排序，非 BM25 或语义相关性。默认 build 50,000 source blocks、500,000 postings、每块512种不同 atom，分别可显式调整至 500,000、2,000,000、2048；预算撞限整次失败，而不是部分建立。候选扫描上限为 min(指定 scan_limit, Books candidate_pool)，默认 scan_limit=1000，最大5000。若 cap 耗尽且未满 top_k，仍有候选时 truncated=true，不应将空或少量命中理解为完整否定结论。文档配额、stale 跳过也会占用候选预算。

先用小 collection 验证实际收益/存储，再决定启用。原研究的冻结 Zephyr 技术文档 + 合成题显示精确单 atom 有减少近邻错误的潜力（41题 Recall@5 96.35%→98.96%，MRR .9125→1）；研究首版边界有八个误匹配，独立事后硬化和扩充测试促成此版本。生产代码的 schema、生命周期、安全检查与研究脚本不同，不能将研究毫秒/空间数据宣称为此实现的生产性能。更多文档、实际 PDF 长文本、Unicode 边界/数量条件及长期增量成本仍需验证。
