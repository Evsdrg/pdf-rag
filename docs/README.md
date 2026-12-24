# 文档地图

先按任务选文档，不要在多份文档之间寻找同一问题的不同版本。每份文档遵循以下职责边界。

## 多领域知识库阶段一

| 文档 | 职责 |
|---|---|
| [阶段一实施与迁移边界](IMPLEMENTATION-PHASE1.md) | 现有 datasheet 与独立书籍库的兼容边界、验收、后续阶段 |
| [Document/Locator](DOCUMENT-CONTRACT.md) | 静态解析、格式范围、分块与证据定位 |
| [FTS-only 索引模式](FTS-ONLY.md) | 零模型入库、读写与安全选项 |
| [书籍 Collection](BOOKS-COLLECTION.md) | 独立书籍库配置、CLI、只读 MCP 与可选 Web REST |
| [Books 检索增强](BOOKS-LEXICAL-ENHANCEMENTS.md) | 自然问句、可选词典、精确标识符与数量约束的选用、MCP及兼容边界 |
| [Books 词法 profile](books-lexical-profiles.md) | natural 查询、词典契约与独立分库 |
| [技术标识符侧车](books-exact.md) | 严格标识符与有界构建 |
| [物理量侧车](books-quantity.md) | 显式量值证据与 unknown 回退 |
| [轻量 Graph Sidecar](GRAPH-SIDECAR.md) | 可选 SQLite 图构建和候选补召回 |
| [图增强检索实验](GRAPH-EXPERIMENT.md) | 设计边界、固定预算与评测门槛 |

## 使用与接入

| 文档 | 只负责什么 |
|---|---|
| [项目 README](../README.md) | 项目定位、快速上手、代码导航、开发入口和许可证摘要 |
| [部署总览](../DEPLOY.md) | 平台选择、共同配置/权限、交付包及 MCP 接入 |
| [uv 裸机部署](DEPLOY-UV.md) | Linux/NAS、Windows x64（试行）安装启动、回退与本地 OCR 环境 |
| [Docker Compose 部署](DEPLOY-DOCKER.md) | Linux/NAS、Windows WSL2、挂载/权限/命名卷、升级和回滚 |
| [配置说明](CONFIGURATION.md) | 配置来源与优先级、密钥边界、模型切换、OCR 与并发生效时机 |
| [数据源插件配置](PROVIDER-CONFIGURATION.md) | Provider 能力、归档兼容、受限的请求及缓存预算 |
| [pi 接入](../clients/pi/pdf-rag-pi/README.md) | pi 扩展安装、能力范围和离线适配测试 |

## 接口与运维

| 文档 | 只负责什么 |
|---|---|
| [MCP/Agent 协议](MCP-PROTOCOL.md) | 从型号定位到核验原件，区分本地与在线能力、缩小查询与游标续读 |
| [HTTP API 参考](HTTP-API.md) | 手册、Provider 与管理端点清单、请求参数和错误状态 |
| [总览接口](OVERVIEW-API.md) | 本地计数、占用、采样与数据源列表的只读口径和预算 |
| [运行统计接口](RUNTIME-METRICS-API.md) | MCP 聚合计数、查询范围、检索日志抽样和采集边界 |
| [运维手册](OPERATIONS.md) | 入库状态与补写、分区维护、数据包迁移、恢复边界和故障排查 |

## 设计与实验

| 文档 | 只负责什么 |
|---|---|
| [架构设计](ARCHITECTURE.md) | 分层、检索/索引流水线、设计理由与关键不变量；改代码前先读 |
| [前后端能力对齐与总览页开发计划](FRONTEND-BACKEND-REFRESH-PLAN-2026-12-24.md) | 总览、配置职责、Provider、证据查询与独立知识库的界面和接口实施顺序 |
| [WebUI 第二轮](WEBUI-ROUND2-2026-12-24.md) | 全宽布局、自用管理、已注册插件与运行统计的实施验收 |
| [前端组件治理](FRONTEND-COMPONENTS-2026-12-24.md) | 按需图表、通用统计组件和数据口径修正、迁移与验收 |
| [向量分区](VECTOR-PARTITION.md) | 向量存储契约、覆盖率、多模型选择和迁移设计 |
| [工具入口与执行边界](../tools/README.md) | 区分默认可能调用模型、强制离线验证、仅准备输入和写索引维护；不批量执行工具 |
| [评测与实验记录](BENCHMARKS.md) | 带环境、样本与日期约束的基线、性能、否定性实验；证据效率阶段按离线验证收尾 |
| [SAG 延迟优化](SAG-LATENCY-OPTIMIZATION.md) | 请求内解析复用、按需窗口、正则改写的冷热成本与逐字等价对照；本地逻辑不冒充线上总延迟 |
| [SAG 结构化检索实验](SAG-STRUCTURED-RETRIEVAL.md) | 默认关闭的实体桥、证据边界、离线评测与接受/拒绝条件 |
| [回答模型对照准备](EVIDENCE-ANSWER-TRIAL.md) | 暂存的4题×两组离线输入与判分规范；未外发、未实测，后续需明确安排 |
| [证据效率逐项验证](EVIDENCE-EFFICIENCY-VALIDATION.md) | 冻结新题的来源/行条件/补查/紧凑输出实验与成本，区分字节代理和真实token/答案准确率 |
| [SAG 退化归因](SAG-ROOT-CAUSE-ANALYSIS.md) | 来源去重、窗口、角色惩罚和评测语义错误的实证归因与修复优先级 |
| [在线手册导入实测与边界记录](PROVIDER-IMPORT-VALIDATION.md) | MCP 在线导入与路径穿越实测记录，含落盘边界与暂缓的并发取舍（已修复项已移除） |
| [多领域大文档库与插件扩展评估](GENERALIZATION-AND-PLUGINS.md) | 评估按预设适配书籍/百科超大 PDF 的耦合点与规模瓶颈，及 Provider 插件层 `'lcsc'` 解耦清单 |
| [公版 PDF 来源调研](PUBLIC-DOMAIN-PDF-SOURCES.md) | 三个公版库的 PDF 可用性、访问约束与 Gutenberg 最小接入形态（含 2026-12-22 实测口径） |

## 许可与内部记录

- [THIRD-PARTY.md](../THIRD-PARTY.md)：依赖许可和第三方分发边界。
- `DEPLOY-NAS.md`：具体内部主机的部署记录，含内网地址、账号或主机路径，只保留在本机，不进入公开源码或发布包。它不是通用部署文档，也不是公开事实的权威来源。

## 内容分层约定

1. **当前契约**：接口字段、配置优先级、命令行为，以当前代码和实测为准。
2. **历史实验**：必须带环境、样本范围和日期；不能写成当前生产指标或对所有数据的保证。
3. **内部状态**：某台机器的地址、账号、文档数量和运行路径只留在内部记录，不混入公开文档。
4. **设计理由与操作步骤分开**：为什么这样做放架构/向量分区，怎样执行放部署/运维。
5. **字段语义与端点清单分开**：协议文档解释数据含义，HTTP 参考列出路径；避免两份完整表格各自漂移。
6. **可变数字谨慎引用**：文档数、块数、包数量、性能数据不写成永久事实；确需保留时标明测量环境。
7. **保留否定性结果**：已被实验否决的方案不能因文档精简又变成推荐做法。
8. **不隐藏不确定性**：离线测试、真实业务抽查和完整评测必须区分，不把协议通过写成检索准确率提升。

## 修改后的检查

- 改接口时同步协议、HTTP 参考、客户端说明和必要的契约测试。
- 改配置或命令时同步配置说明、运维手册、`.env.example` 和交付包文本。
- 改架构时检查相关不变量，避免把历史实现步骤写成当前约束。
- 链接使用相对当前文件的路径；移动文件后先查引用。
- [测试目录与运行分层](../tests/README.md)：快速单测、集成回归和完整 CI 的执行入口。
- 运行 `python -B -m unittest tests.runtime.test_docs` 核对路由、工具和配置数量，再用 `python -B tools/check_docs.py` 检查跟踪文档的链接和跟踪文件中的敏感信息。
- `.env` 只保存本机配置与密钥；`.env.example` 只保留示例。手册、索引、运行数据和内部运维记录不提交。发布源码以 `git archive HEAD` 为准。

