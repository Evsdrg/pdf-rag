# PDF-RAG

[![CI](https://github.com/Evsdrg/pdf-rag/actions/workflows/ci.yml/badge.svg)](https://github.com/Evsdrg/pdf-rag/actions/workflows/ci.yml)

面向电子元器件手册（PDF / Markdown）的本地检索与知识库服务。

它针对 datasheet 的特点（型号密集、中英混排、表格参数多）设计：用**语义向量 + ICU 中文全文（FTS）+ 型号子串**三路混合召回，结合表格提取、保守 OCR 与页图读取，把查询结果直接定位到**哪份手册、哪一页、哪一段**，并通过 **Web UI、MCP 和 REST API** 提供同一套能力。

```text
浏览器       → Web UI（Vue 3，由后端托管）
MCP 客户端   → /mcp/（20 个只读工具 + 1 个定向导入工具）
Web / pi     → /api/v2/*（查询、读页、目录与页图） /api/providers（可选在线数据源）
管理接口     → /api/*（索引、配置、数据包与统计）
                    │
                    └→ LanceDB：主表文本与 ICU 全文索引 + 按模型隔离的向量分区
```

## 多领域书籍库（独立试用）

书籍库可单独试验 [轻量 Graph Sidecar](docs/GRAPH-SIDECAR.md)：确定性实体出现边、文档结构边和有界补召回，默认检索与既有索引不变。设计/评测门槛见 [图增强检索实验](docs/GRAPH-EXPERIMENT.md)。

书籍库还支持显式自然问句检索、可选词典 profile、严格技术标识符和显式数值约束，默认索引和现有检索不变，见 [Books 检索增强](docs/BOOKS-LEXICAL-ENHANCEMENTS.md)。

现有器件手册的默认工作方式不变。新增不依赖模型的文档解析与引用契约、独立 FTS-only 索引模式，以及按来源和分类管理的书籍 Collection。EPUB、HTML、TXT 与 PDF/Markdown 可通过独立书籍入口做离线索引、查询和版本核验；不需要将 EPUB 伪装成 PDF。详见 [阶段一实施与迁移边界](docs/IMPLEMENTATION-PHASE1.md)、[Document/Locator](docs/DOCUMENT-CONTRACT.md)、[FTS-only](docs/FTS-ONLY.md) 与 [书籍 Collection](docs/BOOKS-COLLECTION.md)。使用独立的索引目录，不要直接覆盖现有向量库。

## 核心特性

- **三路混合召回**：语义向量负责跨语言与近义表达，ICU 全文索引支持中英文混排词切分，型号子串专门覆盖 `W25Q32` → `W25Q32JW` 这类前缀匹配盲区；支持按一级或任意多级目录前缀缩小范围。
- **可核验的证据定位**：每条命中都附带文件路径、物理页/伪页、块标识与字符偏移，支持回读原文、按章节读取和渲染 PDF 页图，并通过 `expected_md5` 校验原件版本一致性。
- **面向 Agent 的输出控制**：列表、正则检索、长页与章节原生支持游标分页和体积预算；型号解析（`pdf_rag_resolve_part`）与证据核验（`pdf_rag_find_evidence`）默认走本地索引，减少无效联网与误判。
- **可选的立创（LCSC）在线补充**：开启 `LCSC_ENABLED=1` 后，可在 Web 或 MCP 中搜型号、查参数/库存/价格、预览归档路径，并将规格书下载入库。自动归档按立创分类层级下钻（如 `电源管理/线性稳压器(LDO)/厂家/`），也支持自定义预设与命名存储根。
- **表格与保守 OCR**：提取 Markdown 表格并识别原生表格区域；结合文档画像和页面特征按需触发 OCR，避免对纯文本页产生多余请求。
- **低成本可维护存储**：主表文本与向量按模型分表存放。切换或预建新向量模型不必重提 PDF，切换中文分词器支持 `--rebuild-fts` 零重嵌重建，也支持导出/导入完整数据包迁移。

## 快速开始

项目默认使用 Python 3.14（兼容 Python 3.13+）和 [uv](https://docs.astral.sh/uv/)；前端构建产物已包含在仓库中，仅运行服务时不需要 Node.js。下面是 Linux/NAS 裸机示例；Windows x64 PowerShell（试行）及 WSL2/Linux 容器可分别参考 [uv 裸机部署](docs/DEPLOY-UV.md) 和 [Docker Compose 部署](docs/DEPLOY-DOCKER.md)。Windows ARM64 原生暂不支持，独立 Books Collection 仍需 POSIX/Linux。

```bash
cp .env.example .env        # 填写嵌入服务地址与 EMBED_API_KEY
mkdir -p pdf
uv sync --frozen
uv run --frozen run_backend.py       # 默认监听 http://127.0.0.1:8100
```

启动后按以下流程使用：

1. **导入本地手册**：把 PDF 或 Markdown（支持 YAML Frontmatter 提取标题/版本/分类）放入 `pdf/`，或通过 `PDF_ROOT` 指向已有手册目录；在 Web「索引状态」触发**增量索引**。
2. **检索与核验**：在 Web「检索测试」中查询，或接入 MCP / REST 使用（见 [MCP/Agent 协议](docs/MCP-PROTOCOL.md#1-从型号查到原文)）。
3. **（可选）接入立创数据源**：在 `.env` 设置 `LCSC_ENABLED=1`，即可在「元器件数据源」页面或通过 MCP 搜索并按需导入缺口规格书。

> **权限说明**：单份附件导入默认信任可访问服务的使用者；如需鉴权，请设置 `MANUAL_TOKEN` 并让客户端携带 `X-Manual-Token`（详见[配置说明](docs/CONFIGURATION.md#单份手册的访问权限)）。本服务面向内网或本机使用，**请勿直接暴露到公网**。

## 典型工作流

| 场景 | 推荐入口 |
|---|---|
| 日常查参数、翻阅原页与表格 | Web「检索测试」→ 打开抽屉核对原文或页图 |
| Agent 严谨核验某个器件参数 | `pdf_rag_resolve_part`（定位本地手册）→ `pdf_rag_find_evidence`（全文+子串定位并核验原件） |
| 探索性问答或跨手册对比 | `pdf_rag_search`（默认混合检索 + 可选重排）→ `pdf_rag_read_page` / `pdf_rag_read_section` |
| 发现缺手册、从商城补全 | `pdf_rag_provider_search` → `pdf_rag_provider_documents` → `pdf_rag_provider_preview` → `pdf_rag_provider_import` |

## 常用索引命令

```bash
uv run python -m backend.ingest                # 增量索引（并自动补跑待补文件）
uv run python -m backend.ingest --rebuild-fts  # 仅重建 ICU 全文索引（零重嵌）
uv run python -m backend.ingest --rebuild      # 同盘重建主表和当前向量分区
```

更进阶的运维命令（`--rebuild-vectors`、碎片整理 `tools/compact_index.py`、路径迁移、数据包导出/导入）见[运维手册](docs/OPERATIONS.md)。

## 项目结构

```text
backend/
  main.py, agent_routes.py, provider_routes.py   应用入口与 REST 路由
  agent_*.py                                     MCP/REST 共用的查询、读页、grep、页图与分页
  retrieval.py, query_lex.py, windows.py, ...    三路召回、融合重排、窗口定位与可选实体桥
  ingest.py, ingest_recovery.py, doc_utils.py    提取、分块、OCR 策略、增量入库与恢复
  library.py, vecstore.py, bundle.py             表句柄、向量分区契约与数据包迁移
  providers/, provider_*.py, archive_*.py        在线数据源适配、附件校验与自动归档规则
  manual_*.py, document_import.py                单附件授权、导入与独立 MCP 委托
server.py                                        MCP 工具适配层（/mcp/）
web/                                             Vue 3 + TypeScript + Vite 前端（含已构建 dist/）
clients/pi/                                      pi 编码 agent 扩展示例
tools/                                           离线验证与索引维护脚本（见 tools/README.md）
tests/                                           离线单元测试与文档契约测试
docs/                                            架构、协议、配置、运维与实验记录
```

各模块的详细职责和依赖边界见[架构设计](docs/ARCHITECTURE.md)。

## 文档导航

| 主题 | 文档 |
|---|---|
| 安装方式选择、交付包与接入 MCP | [部署总览](DEPLOY.md) |
| Linux/NAS 裸机、Windows x64 PowerShell | [uv 部署指南](docs/DEPLOY-UV.md) |
| Linux/NAS、Windows WSL2 容器 | [Docker Compose 部署指南](docs/DEPLOY-DOCKER.md) |
| 模型、路径、OCR、鉴权与并发参数 | [配置说明](docs/CONFIGURATION.md) |
| 增量维护、碎片整理与故障排查 | [运维手册](docs/OPERATIONS.md) |
| MCP / REST 协议、游标与错误码 | [MCP/Agent 协议](docs/MCP-PROTOCOL.md) · [HTTP API 参考](docs/HTTP-API.md) |
| 架构分层、向量分区与检索设计 | [架构设计](docs/ARCHITECTURE.md) · [向量分区](docs/VECTOR-PARTITION.md) |
| 评测基线、实测记录与问题归因 | [评测与实验记录](docs/BENCHMARKS.md) · [在线导入实测](docs/PROVIDER-IMPORT-VALIDATION.md) |
| 维护脚本与执行边界 | [tools/README.md](tools/README.md) |
| 接入 pi 编码 agent | [pi 扩展说明](clients/pi/pdf-rag-pi/README.md) |
| 第三方依赖与许可边界 | [THIRD-PARTY.md](THIRD-PARTY.md) |

完整文档地图见 [docs/README.md](docs/README.md)。

## 开发与验证

后端测试按业务域组织，快速/集成/完整入口见 [测试指南](tests/README.md)。

```bash
uv sync --frozen --group test
# 日常快速回归（完整回归仍须执行下方命令）
uv run --frozen --group test python -m tests --suite quick
uv run --frozen --group test python -X dev -W error::ResourceWarning -W error::FutureWarning -m unittest discover -s tests -t .
pnpm --dir web install --frozen-lockfile && pnpm --dir web test && pnpm --dir web run build
node --experimental-strip-types --test clients/pi/pdf-rag-pi/tests/adapter.test.mjs
python tools/check_docs.py
```

- 后端和客户端测试均使用本地夹具或替身，不请求外部模型或商城接口；修改 `web/` 源码后需重新构建并提交 `web/dist/`。
- 真实检索质量评估使用 `uv run python eval_retrieval.py`，具体方法与基线见[评测记录](docs/BENCHMARKS.md)。

## 鸣谢与许可证

感谢 [futureppo](https://api.futureppo.top/) 提供向量化与重排序模型测试资源。

本项目采用 **GNU AGPL v3.0 或更高版本**（`AGPL-3.0-or-later`），见 [LICENSE](LICENSE)。直接依赖的 PyMuPDF（MuPDF）采用 AGPL-3.0 / 商业双许可，修改后对外提供网络服务时请注意 AGPL §13 的源码公开义务。仓库不包含任何第三方手册的再分发授权，详情见 [THIRD-PARTY.md](THIRD-PARTY.md)。
