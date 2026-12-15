# PDF-RAG

[![CI](https://github.com/Evsdrg/pdf-rag/actions/workflows/ci.yml/badge.svg)](https://github.com/Evsdrg/pdf-rag/actions/workflows/ci.yml)

本地元器件手册检索：对 PDF/Markdown 手册库做**语义向量 + 全文（FTS）+ 型号子串**三路混合检索，支持表格提取、低文本页 OCR、页图读取，并通过 Web、MCP 和 REST 对外提供服务。

目标不是泛泛地“找到一份手册”，而是定位**某个参数在哪份文档、哪一页、哪一段**，并保留可继续核对的来源引用。

```text
浏览器       → Web UI（Vue 3，由后端托管）
MCP 客户端   → /mcp/（20 个只读工具 + 单附件导入 pdf_rag_provider_import）
Web / pi     → /api/v2/*（手册查询与读取）及 /api/providers（可选元器件数据源）
管理接口     → /api/*（索引、配置、数据包和统计）
                    │
                    └→ LanceDB：主表文本/FTS + 按模型划分的向量分区
```

## 快速上手

默认使用 Python 3.14；项目支持 Python 3.13 及以上版本，并使用 [uv](https://docs.astral.sh/uv/)。前端产物已随仓库提供，仅使用系统时不需要 Node.js。

```bash
cp .env.example .env        # 填入自己的嵌入服务配置和 EMBED_API_KEY
uv sync
uv run run_backend.py       # http://127.0.0.1:8100
```

1. 将 PDF/Markdown 手册放入 `pdf/`，或设置 `PDF_ROOT`。打开 Web「索引状态」，手动触发**增量索引**。
2. 可选：设 `LCSC_ENABLED=1` 后在「元器件数据源」选附件，预览或直接导入。默认存入 `data/external/`，也支持[命名存储根](DEPLOY.md#21-准备配置)。「仅下载」只保存到本机。管理员可在「配置中心 → 手册归档」更改规则。
3. 在「检索测试」查询，或通过 MCP / REST [从型号查到可引用的原文](docs/MCP-PROTOCOL.md#1-从型号查到原文)。

**手册权限**：未设置令牌时默认信任能访问服务的用户，允许导入单份附件。需要鉴权时给服务端设置 `MANUAL_TOKEN`，客户端配置一次 `X-Manual-Token` 请求头；只配了 `ADMIN_TOKEN` 的旧部署仍要求管理头。详见[升级与鉴权](docs/CONFIGURATION.md#单份手册的访问权限)。这不是全站鉴权，勿把整个服务直接暴露到公网。

已有索引时，`pdf_rag_resolve_part` 默认只查本地。确认候选后把 `files` 传给 `pdf_rag_find_evidence`，默认走全文和型号子串、不重排，并核验原件。普通 `pdf_rag_search` 默认混合检索并重排，只查本地要同时指定 `mode="fts"` 和 `rerank=false`。新建索引仍需可用的嵌入服务；密钥只放在环境层，详见[配置说明](docs/CONFIGURATION.md)。

## 按任务查文档

| 要做什么 | 入口 |
|---|---|
| 安装、启动、接入 MCP | [部署指南](DEPLOY.md) |
| 配置模型、路径、OCR 与并发 | [配置说明](docs/CONFIGURATION.md) |
| 增量索引、数据包迁移、故障排查 | [运维手册](docs/OPERATIONS.md) |
| 调用 MCP / REST、理解游标和错误 | [MCP/Agent 协议](docs/MCP-PROTOCOL.md) · [HTTP API 参考](docs/HTTP-API.md) |
| 修改检索、索引或存储 | [架构设计](docs/ARCHITECTURE.md) · [向量分区](docs/VECTOR-PARTITION.md) |
| 对比检索质量、查阅历史实验 | [评测与实验记录](docs/BENCHMARKS.md) |
| 选择离线验证或维护脚本 | [工具入口与执行边界](tools/README.md) |
| 接入 pi 编码 agent | [pi 扩展](clients/pi/pdf-rag-pi/README.md) |
| 核对许可证 | [第三方声明](THIRD-PARTY.md) |

完整文档地图和维护约定见 [docs/README.md](docs/README.md)。

## 主要能力

- **三路召回与重排**：混合模式下向量检索与本地全文、型号子串检索并行，按固定顺序融合、去重和可选重排。可显式开启无模型实体桥实验，最终仍引用原始块。
- **手册归档与厂家筛选**：新导入的立创手册按「一级分类 / 可选二级分类 / 可选厂家 / PDF」保存，不搬旧文件。可[补录原厂和首发日期](docs/CONFIGURATION.md#立创手册归档)，用 `manufacturer` 按原厂、别名或收购方精确筛选；筛选本身不查商城。
- **可追溯结果**：命中带文件、物理页/伪页、块标识和偏移。回读原文或页图时传 `expected_md5`，避免把旧片段与新版原件混用。
- **有界 Agent 输出**：列表、grep、长页与章节支持游标续读；搜索、型号和证据结果过长时提示缩小范围重查。
- **保守 OCR**：根据整份文档画像、页面内容、图片和矢量特征决定是否请求 OCR；证据不足时保留 OCR。
- **独立并发**：本地解析进程与整轮 OCR 通路分别配置，不层层相乘；运行中的任务不动态扩容。
- **多模型向量分区**：主表文本与向量解耦，每个分区记录模型、维度和输入类型契约，旧分区可保留。已有库可[预建讯飞独立分区](docs/CONFIGURATION.md#讯飞-maas先建分区再切换)，核验覆盖后再切换服务。

设计理由与不能破坏的不变量见 [架构设计](docs/ARCHITECTURE.md)。

## 代码导航

```text
backend/
  main.py              应用装配、管理、统计与原文件
  agent_routes.py      手册查询与读取路由（/api/v2）
  provider_routes.py   元器件数据源只读路由（/api/providers）
  manual_access.py     单份手册的部署策略和请求授权
  manual_service.py    归档选项、预览和定向导入
  manual_delegate.py   独立 MCP 跨容器时委托给唯一写入后端
  api_models.py        REST 查询响应、错误与页图的 OpenAPI 声明
  agent_api.py         共享响应、错误、诊断与参数边界
  agent_tasks.py       型号/商品号解析与原件核验
  agent_documents.py   按需读页、目录、章节和续读缓存
  agent_grep.py        索引匹配与上下文聚合
  agent_images.py      本地 PDF 页图
  agent_paging.py      输出预算和版本绑定游标
  providers/           数据源能力、注册表、缓存与来源适配器
  provider_service.py  数据源调用与本地绑定查询
  document_import.py   外部附件校验、存储与入库衔接
  archive_rules.py     归档位置、分类、厂家关系与补录
  archive_layout.py    立创附件路径预览与分类目录预建
  provider_bindings.py 商品与本地手册的关联
  manufacturer_index.py 查询时合并本地厂家信息
  scope.py             分类、路径子串与精确文件集合的共同过滤规则
  retrieval.py         三路召回、可选实体桥、融合、去重与重排
  query_lex.py         完整料号、符号和单位边界
  entity.py            查询期确定性实体索引与有界扩展（默认关闭）
  windows.py           共用窗口评分与片段定位
  evidence.py          重排证据窗口与可选的前两条展示扩窗
  model_limits.py      跨进程的模型请求并发预算（可选）
  model_outputs.py     重排位置、向量维度与数值校验
  table_regions.py     原生表格坐标校验、显式区域识别与 OTSL 解析
  table_facts.py       明确表头/同行条件的保守 Markdown 表格投影
  vector_profile.py    讯飞独立分区预建与只读覆盖核验
  ingest.py            提取、嵌入与索引写入
  ingest_recovery.py   跨表待补清单、同盘重建与切换恢复
  library.py           表句柄、清单身份、元数据和源文件覆盖
  vecstore.py          uid、向量分区、契约与覆盖率
  doc_utils.py         PDF/Markdown 提取和表格处理
  ocr*.py              OCR 策略、后端与索引期请求队列
  bundle.py            数据包导出/导入
server.py              MCP 工具适配
web/                   Vue 3 + TypeScript + Vite 前端
clients/pi/            pi 原生扩展示例
tests/                 离线关键路径测试
tools/                 离线验证和维护工具（先读 tools/README.md 区分读写边界）
docs/                  设计、接口、配置、运维和实验文档
```

## 索引与数据包

```bash
uv run python -m backend.ingest            # 普通手册增量，重试当前分区待补文件
uv run python -m backend.ingest --rebuild  # 同盘重建主表和当前分区，先确认普通根和全部外部根齐全
```

`--rebuild-vectors`、碎片整理、指定文件重跑及数据包迁移属于运维操作，见[运维手册](docs/OPERATIONS.md)。系统不会仅因文档或配置改变而自动重建索引。

## 开发与验证

```bash
uv sync --frozen --group test
uv run --frozen --group test python -X dev -W error::ResourceWarning -W error::FutureWarning -m unittest discover -s tests -t .
pnpm --dir web install --frozen-lockfile && pnpm --dir web test && pnpm --dir web run build
node --experimental-strip-types --test clients/pi/pdf-rag-pi/tests/adapter.test.mjs
python tools/check_docs.py
```

- 后端和客户端测试使用临时夹具或确定性替身，不请求上游模型。
- 真实检索质量使用 `uv run python eval_retrieval.py` 评估；方法、环境和历史基线见[评测记录](docs/BENCHMARKS.md)，不要把离线协议测试当成准确率证明。
- GitHub Actions 分别在 Python 3.13 和 3.14 上运行后端测试，并运行前端测试与构建、文档检查；依赖安装仍需要可访问的软件包源。
- `web/dist` 是 Docker 镜像直接使用的受跟踪构建产物，前端改动后需重新构建。

## 鸣谢

感谢 [futureppo](https://api.futureppo.top/) 提供向量化/重排序模型测试资源。

## 许可证

本项目采用 **GNU AGPL v3.0 或更高版本**（`AGPL-3.0-or-later`），见 [LICENSE](LICENSE)。直接依赖的 PyMuPDF（MuPDF）采用 AGPL-3.0 / 商业双许可；修改后对外提供网络服务时需注意 AGPL §13 的对应源码义务。

第三方手册的版权属于各厂商，本仓库不附带其再分发授权。依赖核对与分发边界见[第三方声明](THIRD-PARTY.md)。
