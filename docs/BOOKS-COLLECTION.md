# Books Collection（独立本地全文试验库）

此实现是面向 EPUB / PDF / Markdown / TXT / HTML 的第一个**物理隔离书籍库**。它使用 SQLite FTS5，而原有 Datasheet 使用 LanceDB；两条入口独立，**不修改、不共享现有 `DB_PATH`、配置、索引或原件**。书籍库不请求嵌入、重排、OCR、Provider 或其他网络服务。后续可以替换 books 索引后端，或者引入完整 CollectionContext；当前没有全局跨库搜索、LanceDB 多模型分区或自动路由。

## 1. 环境与 registry

使用项目 Python >=3.13 依赖环境（`uv sync --frozen --group test`）；本功能要求 POSIX（Linux 上的 no-follow 安全源打开）、Python sqlite3 含 FTS5+JSON 函数。没有 FTS5 的环境初始化失败而不自动降级。当前实际测试环境 Python 3.13 / SQLite 3.46.1 / FastMCP 采用项目 lockfile 依赖。

复制 [示例 registry](../examples/books-registry.json)，**编辑其中所有绝对路径**，不要直接运行示例：

```bash
cp examples/books-registry.json /YOUR/CONFIG/books-registry.json
# 编辑 index_dir、roots[*].path 和分类映射。
# 将合法取得的原件在各自独立 source root 下按来源分类整理。
# index_dir 必须是专用新目录；不能使用已有 datasheet DB_PATH 或其子目录。
```

`collections` 可含多个书籍库，必须逐个显式选择 `--collection`；本 CLI/MCP 不会自动转换成“全库”。每库有独立 `index_dir/books.sqlite3`。一个源根可被不同书籍库有意识地复用；同库来源根不能重叠，所有索引目录不能互相重叠或与来源根重叠。配置文件与索引路径由可信本机操作者控制，不能从外来 bundle 或任意网络请求获取。

- `roots[*].id`：稳定根 ID，用于区分多来源同名文件。
- `roots[*].source`：操作者声明来源（如 gutenberg、local），只作元数据和筛选，不代表已经核实授权，也不触发下载。
- `roots[*].category_map`：由源文件相对目录路径派生 `source_category`，按最长明确 `source_prefix` 匹配，单独存 `category`（规范分类数组）。无映射的文档归为规范未分类 `[]`；`source_prefix: []` 可作有意设置的默认映射。它不移动或复制原件，不覆盖原始目录分类。示例路径标签仅演示。
- ingest profile：`max_chars`（100–8192；默认 1200），`max_file_bytes`（1 KiB–256 MiB；默认 128 MiB；具体格式仍受独立解析器更严格限制），`ocr:false`。只支持静态文本/原生 PDF，不提供 OCR 或受保护电子书的绕过。
- query profile：必须 `mode:"fts"`、`rerank:false`，模型字段必须 null/未设置；`top_k`、`max_per_doc`、`candidate_pool` 可调。未知配置字段和其他模式硬失败，不走原项目的模型配置。
- registry 的根路径/分类映射或入库参数（包括 max_chars）变化会使已有索引契约不一致，拒绝读写；需改用新专用 index_dir 重建后再切换。排序预算变更不必重建。

请只纳入合法下载的原件，保留单项来源 URL、授权、版本/取得时间的外部清单。目前 registry 记录操作者声明的来源和目录分类，不自动管理版权、远程 Provider 或出处元数据同步。

## 2. 操作入口

命令中的配置路径请换成实际值。以下例子在仓库根执行：

```bash
REG=/YOUR/CONFIG/books-registry.json
uv run --frozen python -m backend.books --registry "$REG" --collection books \
  index --root gutenberg --file "Fiction/Book.epub"

# 明确扫描一个根；仅支持解析器识别的后缀，不遍历符号链接，不推断删除。
uv run --frozen python -m backend.books --registry "$REG" --collection books \
  index --root gutenberg --scan --limit 100

# 若返回 truncated=true，从 next_after 继续（必须是上次实际返回的路径）。
# 续扫跳过已完成的子树，仍列举游标所在目录及祖先目录。游标消失或变为符号链接时需重新扫描。
uv run --frozen python -m backend.books --registry "$REG" --collection books \
  index --root gutenberg --scan --limit 100 --after "Fiction/Book.epub"

# 过滤已索引元数据
uv run --frozen python -m backend.books --registry "$REG" --collection books \
  list --source gutenberg --category literature --category fiction

# 中文和英文全文检索，默认对查询词 AND；允许显式 --match any/OR。
uv run --frozen python -m backend.books --registry "$REG" --collection books \
  search "Elizabeth Bennet" --source gutenberg --top-k 5
uv run --frozen python -m backend.books --registry "$REG" --collection books \
  search "賈寶玉 林黛玉" --root local --match all

# 引用前严格复核原件；复制真实搜索结果的三个不透明字段。
uv run --frozen python -m backend.books --registry "$REG" --collection books \
  read --doc-id DOC_ID --block-id BLOCK_ID --expected-version VERSION_ID
```

`--category`/ `--source-category` 每个参数是一个独立层级，按段前缀而非模糊文件名匹配；`--source`、`--root`、`--doc-id`、`--file` 都与它们取交集，file 必须同时确定 root。未知 collection/root 拒绝；未知分类/source 无匹配返回空；不会放宽范围。MCP 中分类传 `[]` 表示未分类，null 表示不限；CLI 重复参数表示非空层级。list 可用 `--after` 和上一页的 `--expected-generation` 续读，索引代次变化必须重新列表。

`index` 单文件原子提交；scan 逐文件提交，有失败时返回每文件结果并退出 1（成功为 0，参数/整体错误为 2）。相同内容、相同解析器版本及分块契约返回 unchanged；同源文件新 SHA256/version 或 parser 版本变更会重新解析。可显式 `index ... --force` 重新抽取；当前不推断删除/改名、不提供自动 prune（旧索引项可被 list 识别为 missing_or_unsafe，而搜索跳过）。若要删除历史失效条目，当前安全方式是构建一个新的专用索引目录、核验后切换，不直接改 SQL 表。

## 3. 独立只读 MCP（stdio）

现有 pdf-rag MCP 保持不变。Books 单独启动固定 registry/collection；默认仅有 `books_list`、`books_search`、`books_read` 三个工具；操作者明确配置侧车才注册对应的只读增强工具，禁止导入、任意文件读取、模型请求、任意 collection 切换。必须先通过 CLI 建索引，然后用现有 Python venv 或 uv 启动：

```bash
uv run --frozen python -m backend.books_mcp --registry "$REG" --collection books
```

通用 stdio 客户端配置示意（各客户端外层配置格式可能不同；使用实际解释器和仓库绝对路径）：

```json
{
  "mcpServers": {
    "pdf-rag-books": {
      "command": "/absolute/path/to/pdf-rag/.venv/bin/python",
      "args": ["-m", "backend.books_mcp", "--registry", "/absolute/path/to/books-registry.json", "--collection", "books"],
      "cwd": "/absolute/path/to/pdf-rag"
    }
  }
}
```

若客户端不支持 cwd，但支持 env，可把仓库根加入该进程 PYTHONPATH；不需要开放网络端口。该接口面向本机可信操作者，**不作为对公网提供的多租户服务**：OS 文件权限和 stdio 进程配置是访问边界。工具响应 32KB UTF-8 JSON 预算；search 提供至多 1000 字符预览，必要时减少完整结果项并注明 omitted_for_budget，不能替代 `books_read`。工具名称与既有 pdf-rag MCP 不冲突。

显式 `match=natural` 等价于同一范围、同一候选预算的 `any` OR 检索；默认仍为 `all`。可选词典 profile、精确标识符与数值辅助索引、MCP 启用方式见 [Books 检索增强](BOOKS-LEXICAL-ENHANCEMENTS.md)。

## 4. 内部设计及证据约定

- `documents` 独立目录表记录 root_id、file、source、source 和规范分类、title、format、源 SHA256/MD5、parser_version 及 blocks；`blocks` 内存有界生成并逐条写入，`blocks_fts` 以本地全文索引提供 BM25，标题/标题层级有有限权重。CJK 文本使用 Unicode NFKC + 连续汉字/假名/韩文字元 unigram/bigram 的确定性词法特征（查询连续 CJK 串优先 bigram）；其他文字 Unicode 词。中文简繁不互转、英文不做词干/语义同义扩展。v1 不是领域优化好的 ICU 或语义检索效果，后续需按真实问题评估。
- `doc_id=hash(collection_id,root_id,relative_path)`，索引位置身份稳定但移动/改名会改变它，切换后端时应逐步引入独立 catalogue 的持久 identity。原件版本使用 SHA256，`version_id` 绑定 doc_id、源 SHA、格式、parser version、分块预算，`block_id` 再绑定完整 Locator。不同 Collection 同名文件互不污染；不以标题去重不同版本或翻译。
- SQLite 单文件事务保证 document/blocks/FTS/generation 一起提交；解析/写入中途失败关闭连接并回滚，旧索引保留；如果旧原件已经被修改，则旧缓存片段被搜索跳过。读事务固定一个代次。批量操作不是整根全有或全无；没有隐式下载、全库重索引、删除操作。
- 源路径必须是配置根下的普通文件，路径穿越/绝对路径/符号链接拒绝；Linux 的 no-follow fd 逐级安全打开并创建有界私有快照供解析器处理。parser 自身还有独立文件快照，因此在解析期间临时磁盘可能达到约两倍文件大小，另有 SQLite 数据与事务日志开销；小资源主机可降低 max_file_bytes，使用逐文件 scan。同样的安全快照用于证据读回，不用用户给出的 Locator 作为任意路径。
- 查询词法和 metadata predicates 在同一 SQL 的候选 LIMIT 前执行；候选池和 max_per_doc 有上限。查询结果 `source_status:stat_match_unverified` 只表示源文件大小/mtime 未提示变化且 parser 契约匹配；不是内容证明。原件同长度、同 mtime 被替换仍可能暂时显示缓存，**引用必须先 read**；read 对真实原件 SHA256、parser/Locator 全字段和文本哈希严格复核（解析前后核对源）。读回失败或版本变化不返回旧片段，不回退到其他文件。证据定位遵循通用 Document Contract：PDF 物理页，EPUB spine/fragment，HTML/文本/Markdown 逻辑块，不把 EPUB 单元编号误称固定页码。
- Profile 不同、原件根不同可建两个物理 Books SQLite 库。当前没有跨库融合、向量模型配置、书籍章节级多跳路由，也不宣称与 LanceDB 同一索引后端；现有 Datasheet 的 [`INDEX_PROFILE=fts_only`](FTS-ONLY.md) 与 Books FTS-only 各自独立。若以后迁移至 LanceDB/其他引擎，保持源/version/Locator evidence 契约，把存储与排序实现替换即可。

## 5. 回滚和备份

原件放在可信独立根内，不在 books SQLite 目录。进行策略试验或大规模变更时，最安全是保存旧 registry，修改副本使用全新 index_dir，重扫并验证若干引用，再在 MCP 配置切换；旧 index_dir 保留可快速回滚。SQLite 在线简单复制数据库文件并不等价于事务一致备份：关闭本库写进程（无活动索引事务），再复制整个专用目录及 registry、源原件/授权清单；或后续增加 SQLite backup API。恢复后不能将外来 registry 的任意路径/端点当可信配置。切换只影响 Books，不触碰现有 pdf-rag DB_PATH。

## 6. 测试

```bash
uv run --frozen --group test python -m unittest -v tests.books.test_books tests.books.test_mcp
```

单测含独立集合/同名文件、范围下推、全文中英文、SHA 与 parser 升级增量、源变化、解析失败回滚、路径/符号链接、代次分页、无模型及实际 CLI 与 MCP stdio 调用。研究和集成测试使用临时目录、合法样本或合成文本，不对用户电脑执行，也不下载/入库外部 Provider。生产大库性能、长书级层次检索、整库删除和跨库模型并行仍是后续工作。
