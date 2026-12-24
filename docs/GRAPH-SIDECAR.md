# Graph Sidecar（Books 的独立、可选实验）

本阶段不是 GraphRAG 事实抽取系统，也不引入图数据库、语言模型或向量/重排模型。它是一个**附加的、可以随时关闭的 SQLite 图索引**：在现有 Books Collection 全文检索之后，用同一原文的结构邻接和用户明确提供的实体字面词表，有限扩展几个候选块，仍由 Document/Locator 负责引用和验证。旧 Datasheet、Books 的默认检索和现有 MCP 完全不改。

## 1. 边界

- 只处理已通过 [Books Collection](BOOKS-COLLECTION.md) 建好的一个本机 Books SQLite 索引。构建时只读该索引；没有原件复制、正文外发或重写索引。对源索引的读取使用固定的 SQLite 读事务（当前 Books 回滚日志 delete 模式）。
- 图是独立的、专用的 SQLite 文件。路径必须绝对、父目录存在且无符号链接歧义，不能位于选定 Collection 的 source roots 或 index_dir 内，不能与 Books DB 同文件/硬链，也不能覆盖旧非 Sidecar 文件或其他集合的 Sidecar。
- 不推断实体别名、分类、作者身份、历史事件或任何语义事实。实体名只是**操作者明确登记的字面字符串**；共现仅代表文本命中，不是人物关系、因果或证据。
- 图节点只有标识符：Block（绑定 collection 的 doc_id/version_id/block_id）、Section（绑定同一 doc/version/source unit 和标题路径的散列标识）、Entity（词表 ID）。图不存原文或原文摘要；词表指纹用于识别构建版本。
- 所有图结果的正文/Locator 从原 Books 索引只读提取，依然是未核验的候选。引用前必须调用 `books.read_block(c, doc_id, block_id, expected_version=version_id)` / Books MCP `books_read`；该功能严格验证原件散列、格式和 parser/locator 版本。即使图命中，也不能把 trace 当成事实。
- 初次实验无跨 Collection、无全局路由、无图专用 MCP、无独立远程授权体系。现有 Books MCP 继续提供原件回读。用户可在本机 CLI 或 Python 中明确启用图扩展，保持无图的原始入口不变。

## 2. 配置实体词表

先按实际文献许可与目录建立 Books 索引。另创建一个小 JSON 文件（下面是**示例字典**，并非系统自动抽取结果）：

```json
{
  "schema_version": 1,
  "collection": "books",
  "entities": [
    {"id": "baoyu", "terms": ["賈寶玉", "贾宝玉"]},
    {"id": "daiyu", "terms": ["林黛玉"]},
    {"id": "elizabeth", "terms": ["Elizabeth Bennet"]},
    {"id": "darcy", "terms": ["Mr. Darcy", "Fitzwilliam Darcy"]}
  ]
}
```

`collection` 必须等于本次明确选择的 Books 集合。terms 中不同拼写的同一实体映射由用户明确指定；代码不自动合并，也不做中文简繁转换。词表最多 256 实体、每实体最多 8 个 terms，每 term 128 字符、文件最多 256 KiB；规范化 NFKC、casefold 和空白后重复或歧义 term 拒绝。连续 CJK 用字面匹配；ASCII 单词边缘检查，避免把 `Darcy` 当作 `Darcysmith` 的一部分。重叠匹配采用长 term 优先的确定性局部策略，不保证识别所有嵌套实体；无 NLP、无模型、无联网消歧。空实体数组也允许，仅使用结构图。

字典最好先从实际书籍/目录可核验的实体或领域术语中确定，不为某道评测题专门写入答案、路径或关系。过于宽泛的词会使图失去区分能力；系统会自动剔除命中过多块的实体 hub，但仍建议从小规模、明确词表开始。

## 3. 操作流程

在仓库根、项目依赖环境内（Python >=3.13、现有 Books 已建索引）执行。将路径改成自己电脑上实际的 registry、独立 Sidecar 文件和词表。不要将 Sidecar 路径设置为 Books 或 Datasheet 的索引文件。

```bash
REG=/YOUR/CONFIG/books-registry.json
GRAPH=/YOUR/DEDICATED/GRAPH/books-graph.sqlite3
LEX=/YOUR/CONFIG/books-entities.json

# 1. 明确构建；失败则保留已有有效 Sidecar。
uv run --frozen python -m backend.graph_sidecar \
  --registry "$REG" --collection books --graph-path "$GRAPH" \
  build --lexicon "$LEX"

# 2. 对照：graph off 和 books.search 完全相同，不必有 Sidecar。
uv run --frozen python -m backend.graph_sidecar \
  --registry "$REG" --collection books \
  search "賈寶玉 林黛玉" --graph off --top-k 8 --max-per-doc 8 --match all

# 3. 同一库、同一范围/问题/预算，显式启用图。建议使用 --fill-only（只补空位）。
uv run --frozen python -m backend.graph_sidecar \
  --registry "$REG" --collection books --graph-path "$GRAPH" \
  search "賈寶玉 林黛玉" --graph on --fill-only --top-k 8 --max-per-doc 8 --match all

# 4. 保留现有 scope，例如根/来源/规范分类/文件取交集。
uv run --frozen python -m backend.graph_sidecar \
  --registry "$REG" --collection books --graph-path "$GRAPH" \
  search "Elizabeth Bennet" --graph on --fill-only --source gutenberg --category literature

# 5. 使用返回的实际三个 ID，按原来的 Books 方式核验一个候选。
uv run --frozen python -m backend.books \
  --registry "$REG" --collection books \
  read --doc-id DOC_ID --block-id BLOCK_ID --expected-version VERSION_ID
```

CLI 缺省 `--graph off`；off 的 Python 结果与 `books.search` 完全相同，连图诊断字段都不添加。有明确 scope 没命中、原索引未就绪、图已过期等情况不改用其他集合；`STALE_GRAPH` 必须明确重建 Sidecar 或由用户选择 off，不静默回退。

Python 接口：

```python
from backend import books, graph_sidecar

collection = books.load_collection("/your/books-registry.json", "books")
stats = graph_sidecar.build(collection, "/your/books-graph.sqlite3", "/your/lexicon.json")
base = graph_sidecar.search(collection, None, "Elizabeth Bennet", graph=False, top_k=8)
expanded = graph_sidecar.search(collection, "/your/books-graph.sqlite3", "Elizabeth Bennet",
                                graph=True, fill_only=True, top_k=8, source="gutenberg")
```

## 4. 图构造与查询

### 图构造

- 读取同一 doc/version 下 Locator 的实际 unit/spine 和 block 顺序，为连续块建立双向 `next` / `prev`；不跨文档、版本连结构边。
- 有非空 heading_path（或 toc_path）的块，按 doc/version/source unit 与其标题路径形成 Section ID。块与 Section 建立 `member_of` / `section_contains`；同名标题并不在全书/全库自动合并。没有标题仍可用相邻边。
- 每个字面实体匹配最多每块一个互逆 `mentions` / `mentioned_by` 关系；不建立实体间共现 clique，不把相邻、章节从属和 mention 看成知识事实。
- Entity 或 Section 超过最大度数时，**整个 hub 节点及其已有边都剔除**，不保留任意先来的前几条；避免高频词或超大章节把搜索扩展成全库。剔除列表/数量体现在 build stats。
- 原文文本只在构建期间从已有 Books 索引流式读取、匹配后丢弃。源状态失效（包括 parser 版本已变、文件缺失、mtime/size 变化）则跳过该文档并报告数量，不将其写入图。原文件同大小同 mtime 被替换可能仍未被 stat 发现，严格原件核验会检查 hash，必须回读才能引用。
- Sidecar 的元数据记录 schema、Collection ID、源 DB 路径、index contract、generation、源文件 stat identity（device/inode/size/mtime/ctime）、词表指纹、预算和统计。读取时重新检查，连同代次一致但物理替换的 DB 也失效。源元数据发生无内容版本变化的写入（例如 mtime 刷新）也可能保守失效；这是有意选择。

用 sqlite3 观察 `nodes`、`edges`、`metadata` 即可，无第三方图服务。图文件在目标同目录的独立临时 DB 中一次构建，完成事务和 quick_check、确认源 snapshot 后原子 replace；旧图不参与写入。坏词表、超预算、异常中断时保留之前的图（或无已发布文件），关闭连接并删除临时文件。备份时可完全不备份 Sidecar，它随 Books 索引及词表可重建。

### 查询策略

**建议策略：显式 `--graph on --fill-only`（Python `graph=True, fill_only=True`）。**
这是看过首轮冻结对照后新增的保守策略，不是首轮试验策略：严格 all 检索的改善主要来自填补缺少结果的空位，而宽松 any 的尾部替换可能造成额外噪声或丢失基线证据。fill-only 保护所有实际基线结果及原排名、保持 max_per_doc，仅在实际结果数不足 top_k 且存在合法 seed 时尝试填空，不替换任何原结果。满 top_k 的请求仍校验图身份/代次，但返回原排名，不遍历图；空基线也不遍历。诊断中的 `fill_only:true` 明确标识新增策略。

为可复现首轮实验，以下原始 Graph-on 策略保留不变（只用 `--graph on`，不要使用 `--fill-only`）；两种模式的图结构、seed、边和预算相同。

1. 完全原样调用现有 `books.search` 作为基线，使用相同的 query、scope、match、top_k、max_per_doc，不修改词法算法。空结果绝不从字典凭空找 seed。
2. Graph on 至少保留原基线前 `ceil(0.6 * top_k)` 条（若基线不足，则保留所有已有前缀）。`top_k=1` 无替换。允许图候选占剩余预算，实际输出不超过相同 top-k，不强制两组返回结果数相等。
3. 取少量原始 lexical seeds，沿图做最多两跳的 BFS；限制每节点 fanout、访问节点预算。**每一个中间/最终 Block 都用 Books metadata scope 下推及源版本/新鲜度复核**，未通过的 Block 不作为下一跳，不返回，也不出现在 trace 中。实体节点可被集合内共享；实体入口仅从合法 seed 出发，出范围的邻接目标无法用于扩展。
4. 图候选排序以查询词覆盖数、跳数、seed 排名、边类型顺序、稳定 ID 做确定性规则。候选不代表模型相关性分数；图新增项 `bm25:null`，仅附 `graph_trace`（seed、每条边类型/节点 ID、跳数、词法重合、`retrieval_only:true`）。不把相邻/mention 推断成真实关系，不把不同评分范围直接合成。
5. 图分配剩余位后仍有空位时继续按原基线排名填充，且所有结果遵守 max_per_doc。返回 `graph` 诊断：generation、基线数、受保护基线数量、seed_count、visited、expanded、预算是否触顶等。可以用这些信息评估为何出现某条候选。

## 5. 限额和实验指标

目前是小型可撤销实验，预算故意保守：

| 参数 | 默认 | 硬上限 |
|---|---:|---:|
| build max_blocks | 50,000 | 200,000 |
| build max_edges（有向） | 500,000 | 2,000,000 |
| build max_entity_degree | 128 | 1,000 |
| build max_section_degree | 64 | 1,000 |
| build max_mentions_per_block | 12 | 24 |
| search seeds | 3 | 5 |
| search max_hops | 2 | 2 |
| search fanout | 16 | 32 |
| search max_visits（各 seed 累计） | 100 | 200 |

build 使用 `--max-blocks` 等对应参数；search 使用 `--max-hops`、`--fanout`、`--max-visits`、`--seeds`。节点预算为 2×max_blocks + 256。超限不发布部分图，不建议直接把所有上限调到最大；大书库应先测增量和资源峰值，再决定是否值得把 Sidecar 纳入服务。图读取每步 fanout 先有界，再在主索引内复核 scope；窄 scope 可能因此没有拿到足够合法候选，这是召回/资源的保守取舍，不会扩大范围。

### 如何比较

- 相同 Collection snapshot、query/metadata scope、词表（题目冻结前给定）、`match`、top_k、max_per_doc；分别 graph off/on。
- 检查保护前缀、越权/错误来源率（必须 0）、目标原文块命中、联合证据块覆盖、nDCG/MRR/Recall@k 等指标、额外候选中的错误/无关项、建立文件大小和耗时、P50/P95、peak RSS、路径长度和各 hub 剪枝。
- 图对**已有明确结构线索、同一章节上下文、同一注册实体跨块的证据发现**可能有帮助；却可能引入同一人物的无关情节、共同术语或邻近非答案。全语料广泛而基线找不到 seed 的开放问题不会因这套图自动解决。固定前缀减少破坏原排序风险，并不保证图提升证据质量。先看对照结果再决定默认启用与否。
- 日常默认仍为原 lexical 检索：这是新增的实验入口，不改变旧系统。

本模块独立单测执行：

```bash
uv run --frozen --group test python -X dev -W error::ResourceWarning -W error::FutureWarning \
  -m unittest -v tests.books.test_graph_sidecar
```

用合成档案验证实际 CLI、图前缀/范围/原件回读、旧图失败不覆盖、同字节不同 inode 的源索引替换、source variation、实体和章节 hub、预算、无文本存储、无网络。真实公开 EPUB/PDF 的效果对照另行进行；不要把单元测试或固定小样本当成生产规模或事实准确率保证。

后续仅在验证有效后考虑：更好的结构节点/主题词表、分区增量构建、适配现有 Datasheet 的旧 SAG（不改默认行为）、可选统一 CollectionContext。**不建议现阶段引入图数据库、自动复杂实体关系或全库 LLM 抽取。**
