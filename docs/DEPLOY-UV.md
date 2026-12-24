# uv 裸机部署（Linux / Windows x64）

本文只负责安装、启动、验证和升级，适合直接在主机上运行服务。容器方案见 [Docker Compose 部署](DEPLOY-DOCKER.md)，通用权限、交付包、MCP 客户端接入见 [部署总览](../DEPLOY.md)。

## 1. 平台与前置条件

- 准备 Git 和 [uv](https://docs.astral.sh/uv/getting-started/installation/)；无需为后端单独安装系统 Python。项目默认使用 CPython 3.14，依赖锁文件也覆盖 3.13；使用这两个版本的常规解释器。前端 `web/dist/` 已随仓库提供，仅运行服务不需要 Node.js。
- Linux x86_64 是现有部署和测试基线，包括 NAS。Windows x64（AMD64）原生是**试行兼容路径**，依赖锁中 3.13/3.14 有对应轮子，但完整原生 Windows 实机、驱动和大库迁移尚未验证。不要把 Linux 测试通过等同于 Windows 认证。Windows ARM64 原生暂不支持，锁文件的 LanceDB、PyArrow、PyMuPDF 缺少该架构的轮子。
- 独立 [Books Collection](BOOKS-COLLECTION.md) 的安全原件读取依赖 POSIX no-follow 目录描述符，**不支持 Windows 原生进程**；在 Windows 上使用 WSL2/Linux 或 Linux 容器的 Books CLI/MCP。这里的 Windows 裸机指南针对主服务（datasheet/PDF 与 Markdown、Web/REST/MCP），不改变 Books 的安全约束。
- Windows 建议使用本地 NTFS，项目、索引和可写外部根保持在短路径、可写目录，例如 `D:/pdf-rag`；手册正本可放另一块盘。避免 Windows 设备保留名、大小写冲突、超长路径和重解析点。Windows 证据回读使用本机文件变更时间区分同大小、同 mtime 的修改；exFAT、SMB/NAS 共享盘的硬链接、文件变更时间、并发锁与原子替换行为没有相同保证；默认外部根和运行索引优先用本机磁盘，不共享同一活动库给多台机器。迁移前备份、检查路径/文件名；不通过放宽路径校验来迁就不同系统。
- 本服务面向内网或本机，默认只监听环回；单份附件默认信任能访问服务的使用者，手册令牌与管理令牌**不是全站鉴权**。不要直接暴露到公网，按 [部署总览的权限约定](../DEPLOY.md#1-选择部署方式) 配置。

## 2. 安装与配置

Linux/NAS（Bash，在希望存放项目的位置执行）：

```bash
git clone https://github.com/Evsdrg/pdf-rag.git
cd pdf-rag
cp .env.example .env
mkdir -p pdf
uv sync --frozen --python 3.14
```

Windows（PowerShell，在希望存放项目的位置执行）：

```powershell
git clone https://github.com/Evsdrg/pdf-rag.git
Set-Location pdf-rag
Copy-Item .env.example .env
New-Item -ItemType Directory -Force pdf | Out-Null
uv sync --frozen --python 3.14
```

已有项目只需切到项目根目录，不要再次复制 `.env.example` 覆盖原配置，不要删除已有索引。使用 Python 3.13 时，两条安装/启动命令都显式换为 `--python 3.13`；跨平台不复制 `.venv/`。如果版本下载或锁定源不可达，先检查网络、代理和锁文件来源，不擅自修改锁文件或切换依赖版本。

编辑项目根目录 `.env`（UTF-8，无 BOM）。至少核对手册路径、索引路径和模型契约：

- `PDF_ROOT=`、`DB_PATH=` 留空表示项目内 `pdf/`、`index.lance/`。确认手册正本实际存在，再做增量入库。使用本地目录时填绝对路径，Windows 推荐正斜杠；不要填容器内部路径。
- `EXTERNAL_ROOT` 默认为项目内 `data/external/`，必须与普通根互不嵌套。所有可写根、配置和索引需允许启动服务的当前用户写入。
- 完整向量模式需配置 `EMBED_BASE_URL`、`EMBED_MODEL`、`EMBED_DIMENSIONS` 等，并按服务商要求提供 `EMBED_API_KEY`。不能把文档示例模型覆盖到已有索引；先核对其 `vec_meta`。如只进行本地纯全文试用，使用**独立空索引目录**并设 `INDEX_PROFILE=fts_only`，不需要模型或 OCR，细节见 [FTS-only](FTS-ONLY.md)。不可直接转换已有向量库。
- `BACKEND_HOST` / `BACKEND_PORT` 是裸机服务的监听地址和端口，默认为 `127.0.0.1:8100`。例如需要换端口，在 `.env` 中写 `BACKEND_PORT=8110` 后重启；部署进程环境中的同名变量优先于文件。与 Compose 的宿主端口变量 `PDF_RAG_PORT` 不同。
- 进程环境优先于 `.env`，Web 保存的可调项覆盖默认/环境初值；详见 [配置说明](CONFIGURATION.md)。密钥只通过环境提供，不提交 `.env`，不进数据包。

Windows 手册另盘示例（以下为 `.env`，先准备目录）：

```dotenv
PDF_ROOT=D:/manuals
DB_PATH=D:/pdf-rag-index
EXTERNAL_ROOT=E:/manuals-ext
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8100
```

使用 `EXTERNAL_ROOTS_JSON` 可登记其他可写盘；例如 `EXTERNAL_ROOTS_JSON='{"lab":"F:/lab-manuals"}'`（Linux/NAS 使用自己的 Linux 绝对路径）。默认外部根与各命名根必须独立，普通根下的 `external/` 和默认外部根下的 `@roots/` 是保留名字。逻辑根名保持稳定，归档规则和迁移约定见 [通用部署约定](../DEPLOY.md#21-准备配置)。

## 3. 启动与验证

在项目根目录启动；PowerShell 和 Bash 命令相同，无需激活 `.venv`：

```bash
uv run --frozen --python 3.14 run_backend.py
```

这是后端守护进程，不要重复启动相同项目；后台服务崩溃时自动重启。另开终端检查本机实际监听端口，打开 Web 页面。Bash（示例默认端口）：

```bash
curl --fail --silent http://127.0.0.1:8100/api/health
curl --fail --silent http://127.0.0.1:8100/api/stats
```

PowerShell：

```powershell
Invoke-RestMethod http://127.0.0.1:8100/api/health
(Invoke-RestMethod http://127.0.0.1:8100/api/stats).files
```

健康接口正常应有 `ok: true`；空库的统计数量为 0 属于正常情况。模型契约、文件根与库状态另查 `/api/v2/status`。如果首次启动未监听，检查 `logs/backend.log`（Bash `tail -n 100 logs/backend.log`，PowerShell `Get-Content logs/backend.log -Tail 100`），不要盲目杀死其他占端口的进程。

准备少量自己有权使用的文本型 PDF/Markdown，确认 `PDF_ROOT` 后在 Web「索引状态」手动触发增量入库，再核查检索、读页、证据回读。也可在同一项目环境用 `uv run --frozen python -m backend.ingest` 执行（写索引；先检查当前没有在运行的任务）。默认 full 模式可能请求配置的模型/低文本页 OCR；要无模型/无 OCR 测试，先使用上述独立的 FTS-only 库。

默认 Web、REST 与 MCP 共享 `http://127.0.0.1:8100`，MCP 客户端接入 `/mcp/`，注意尾斜杠。独立 stdio 的解释器在 Linux 是 `.venv/bin/python`，Windows 是 `.venv/Scripts/python.exe`；客户端 cwd 必须为项目根，具体 JSON 和鉴权见 [MCP 接入](../DEPLOY.md#4-接入-mcp)。

正常停止时，先等待入库、恢复和数据包任务结束，再在启动终端 Ctrl+C；确认 Web 已停止、守护未再次拉起服务。配置了管理员令牌的实例也可以使用既有管理关闭接口。不要在活跃写入期间删除锁文件、直接结束任意 Python 进程或移动索引目录。

## 4. 升级、回退与运维

1. 停止维护及入库任务；按上节正常停止 Web/MCP（含独立 stdio），备份原件、完整索引、`.env`、`data/` 及其他外部根/Books registry。见 [数据包迁移和恢复](OPERATIONS.md#3-数据包迁移)；FTS-only 不支持生产数据包，须保留完整索引（包含 marker/待补状态）与原件。
2. 记录原 `git rev-parse HEAD`，确认源代码没有未保存的修改；若是普通 Git 部署且分支允许快进，再执行 `git pull --ff-only`。交付包按 [交付包部署](../DEPLOY.md#3-交付包部署) 安装。
3. 执行 `uv sync --frozen --python 3.14`，再按原配置启动，检查健康、统计以及少量代表性的原件回读。依赖更新不重建索引，不要顺手更换模型或重置设置。仅在明确需要时按 [运维手册](OPERATIONS.md) 执行索引更新。
4. 回退先停服务。**仅在数据格式与配置确定向后兼容时**恢复旧源码版本及其锁文件、用 `uv sync --frozen` 重建旧依赖；若升级已修改数据且不兼容，按已验证的备份恢复数据，不能只切回旧代码。不要覆盖升级过程中产生且需要保留的原件、数据或日志。

Windows 若遇到共享冲突、`PermissionError`、`WinError 32` 等，检查是否其他 Web/MCP 进程、索引子进程、杀毒/同步软件占用文件。重建/恢复使用同盘原子替换，针对暂时的 Windows 共享/访问冲突有界重试，永久故障保留失败和恢复现场，不以复制-删除模拟提交。全量 CLI 重建优先停 Web/MCP 和其他读写进程；若用 Web 恢复，先停止并发检索和其他独立客户端。不能删除活动索引/待补清单。外部手册导入使用同目录硬链接进行不覆盖的发布，不支持硬链接的目标应更换成具备所需语义的本地文件系统（如 NTFS），不放宽安全边界。数据包恢复、同盘重建与模型分区维护要保留可回滚空间，见 [运维手册](OPERATIONS.md)。NAS 长期运行可由宿主已有服务管理方式托管，但本指南不提供 Windows 服务或系统自启安装器。

## 5. 可选本地 OCR

需要本机 PaddleOCR 时，单独创建约 4.9 GB 的 `ocr-env`，不要让它与后端环境混用。远程 OCR 不需要此环境。默认 OCR 服务监听 `127.0.0.1:8900`，适合与 uv 后端在同一个宿主运行。CPU 和 GPU **二选一**，GPU 需要匹配的 CUDA 环境；固定版本为现有项目的 OCR 示例，不属于后端 lockfile，也未在所有 Windows 设备上验证。

新建独立环境需显式 `--seed`（普通 `uv venv` 默认没有 pip）。已创建但无 pip 的环境，可用 `uv pip install --python <OCR解释器>` 安装相同依赖，而不是重建/覆盖既有 OCR 环境。

Windows PowerShell：

```powershell
uv venv ocr-env --python 3.12 --seed
# CPU：
.\ocr-env\Scripts\python.exe -m pip install paddlepaddle==3.2.1
# 或 GPU（不要与 CPU 包同时安装）：
# .\ocr-env\Scripts\python.exe -m pip install paddlepaddle-gpu==3.2.1 -i https://www.paddlepaddle.org.cn/packages/stable/cu126/
.\ocr-env\Scripts\python.exe -m pip install "paddleocr==3.7.0" "paddlex==3.7.2"
.\ocr-env\Scripts\python.exe ocr_service.py
```

Linux/NAS Bash：

```bash
uv venv ocr-env --python 3.12 --seed
# CPU：
ocr-env/bin/python -m pip install paddlepaddle==3.2.1
# 或 GPU（不要与 CPU 包同时安装）：
# ocr-env/bin/python -m pip install paddlepaddle-gpu==3.2.1 -i https://www.paddlepaddle.org.cn/packages/stable/cu126/
ocr-env/bin/python -m pip install "paddleocr==3.7.0" "paddlex==3.7.2"
ocr-env/bin/python ocr_service.py
```

首次运行可能下载模型；空闲时模型卸载、串行推理和日志说明见 [运维手册](OPERATIONS.md)。后端运行配置用 `OCR_URL=http://127.0.0.1:8900`（同一宿主），或按 [配置说明](CONFIGURATION.md) 选择远程 OCR；更换部署环境后注意 Web 已保存的运行时覆盖值。OCR 只对低文本候选页进行补充，不能保证恢复所有扫描页、曲线化文字或图表。Docker 中使用宿主 OCR 的网络约束另见 [Docker 部署](DEPLOY-DOCKER.md#5-可选-ocr)。
