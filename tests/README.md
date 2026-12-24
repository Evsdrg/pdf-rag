# 后端测试

使用标准库 `unittest`，不要求另装测试框架。所有测试使用本地合成数据、临时数据库或明确替身，不运行真实模型或商城请求。包初始化 `tests/__init__.py` 负责隔离 `data/settings.json`，不要绕过它直接运行测试源文件。

## 执行入口

从项目根目录执行：

```bash
uv sync --frozen --group test

# 日常快速回归：单元与轻量契约，不包含标注的真实跨组件集成。
uv run --frozen --group test python -m tests --suite quick

# 真实 CLI、MCP/REST、数据库、恢复、跨进程与迁移。
uv run --frozen --group test python -m tests --suite integration

# 完整严格回归：CI 仍使用原命令，快慢都跑。
uv run --frozen --group test python -X dev -W error::ResourceWarning -W error::FutureWarning -m unittest discover -s tests -t .

# 分域执行、列出用例（可重复 --domain；--suite 默认 full）
uv run --frozen --group test python -m tests --domain books --domain retrieval -v
uv run --frozen --group test python -m tests --suite quick --list
```

单模块/单类仍可直接通过 unittest 的模块名运行，例如 `python -m unittest -v tests.storage.test_fts_only`。快速与集成是本地执行分层，并不是删除或跳过任何用例；两者的测试 ID 互斥、合并为完整发现清单。平台本身不具备能力时现有 skip 条件仍由 unittest 决定，Windows/Ubuntu CI 及 Docker/跨平台迁移独立任务不变。不要使用 quick 结果宣称完整回归通过。

## 七个业务域

| 目录 | 职责 |
| --- | --- |
| `documents/` | 文档格式、路径与版本回读、分块、表格、OCR 策略/队列 |
| `storage/` | 实际索引、向量分区、FTS-only、状态、入库恢复、外部根、数据包 |
| `retrieval/` | 查询分析、过滤、排序、证据/片段、缓存与并发、实体桥 |
| `books/` | 独立 Collection、分词、词典、精确/数量/图 sidecar、Books MCP |
| `providers/` | 商品源、归档、手册权限、实际服务契约 |
| `runtime/` | REST/MCP/OpenAPI、配置、CPU、模型限流/输出、监控、Windows |
| `evaluation/` | 评测工具、路径和关系迁移、离线答案/成本、发布包 |

`fixtures/` 是共享辅助设施，不是依赖别的 test 模块的入口：配置快照、清理、临时 LanceDB、合成立创负载、MCP envelope、证据行。每项测试仍独立创建可写库和临时路径；不能复用可变数据库来节省运行时间。

## 增添与整理测试

- 同一职责优先加入现有模块。测试类可按契约划分，不为了一个负例新建文件，也不要将无关行为并进超大文件。
- 对真实数据库、CLI/子进程、并发生命周期或 REST/MCP 联调的类（也可标单个方法），导入 `from tests.fixtures import integration` 并用 `@integration` 标记。标记只分类，不会 skip，不改变 CI 完整发现。新增用例未标时默认由 quick 和 full 收录。
- 文件重组应有旧、新测试 ID 映射且一一对应；类/方法和平台许可不应被隐藏。证明覆盖不减时再比较行/分支覆盖与故障注入；覆盖数据不能替代实际子进程、文件系统及端到端验证。
- 原件路径、防越权、失败回滚、模型禁用、证据版本、防误覆盖等负例不得因执行较慢被删除。需要重构昂贵测试时，通过生产函数构造独立真实夹具，仅减少重复准备工作，保留真正承担端到端契约的 CLI 测试。
