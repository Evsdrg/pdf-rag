# Docker Compose 部署（Linux / NAS / Windows WSL2）

本文只负责 Linux 容器的构建、挂载、启动与升级。直接运行 Python 的方式见 [uv 裸机部署](DEPLOY-UV.md)，交付包、通用权限与 MCP 客户端说明见 [部署总览](../DEPLOY.md)。

## 1. 平台与前置条件

- Linux/NAS 使用 Docker Engine 与 Compose v2。Windows 使用 Docker Desktop 的 **WSL2 后端和 Linux 容器**，在启用了 Docker 集成的 WSL2 Linux 发行版内执行下列 Bash 命令。不运行 Windows 容器；无需在宿主另装后端 Python/Node.js。
- 镜像使用 Python 3.14 slim；构建按 `uv.lock` 安装运行依赖并复制仓库中随附的前端构建产物。不修改前端时不需重新构建。Windows x64 经 Docker Desktop 使用相同 Linux 镜像；目前仅以 Linux 部署与验证为基线，Windows/WSL2 及不同 NAS 处理器、文件系统的完整验证仍待各目标环境完成。Windows ARM64 原生 uv 不支持，不把本镜像视为经过 ARM64 验收的发行包。
- Windows 推荐将仓库、`index.lance/` 和 `data/` 等写入密集目录放在 **WSL2 的 Linux 文件系统**，而非 `/mnt/c`、`/mnt/d`；手册正本可从 Windows 磁盘只读挂载。Docker 官方也建议 [WSL2 使用 Linux 文件系统挂载](https://docs.docker.com/desktop/features/wsl/best-practices/)。如需 Windows PowerShell 管理 Compose，仍须使用 Linux 容器；推荐按第 3 节用 Linux 命名卷承载运行数据。
- 相同活动索引不能由多个容器各自写入。跨容器不是同一 PID 空间；默认单容器负责 Web、REST、MCP 和索引写入。如果需要独立 MCP，见 [跨容器委托](../DEPLOY.md#43-独立-http--跨容器)。
- 只面向信任的局域网或本机；现有 Compose 端口配置将宿主端口发布到所有网卡。若只本机使用，将 `compose.yaml` 中端口映射显式改为 `127.0.0.1:${PDF_RAG_PORT:-8100}:8100`（保持 YAML 引号），并检查防火墙/反向代理边界。手册令牌和管理令牌不是全站鉴权，不应直接暴露公网。

## 2. 首次部署

Linux、NAS 或 WSL2（在 Linux 文件系统的部署目录中执行）：

```bash
git clone https://github.com/Evsdrg/pdf-rag.git
cd pdf-rag
cp .env.example .env
mkdir -p ../manuals index.lance parsed logs data
```

已有实例保留原 `.env`、项目目录、宿主挂载位置、容器用户、端口和数据，不要覆盖。将合法取得的手册放进已准备的宿主目录。编辑项目根目录的 `.env`（UTF-8，无 BOM）：

```dotenv
MANUALS_HOST_DIR=../manuals
PDF_ROOT=/manuals
DB_PATH=/app/index.lance
PDF_RAG_PORT=8100
PDF_RAG_USER=1000:1000
PDF_RAG_IMAGE=pdf-rag:latest
```

- 默认普通根 `/manuals` 为只读卷，`MANUALS_HOST_DIR` 是 **宿主实际路径**；例如 WSL2 可设置 `MANUALS_HOST_DIR=/mnt/d/manuals`，普通根仍写 `PDF_ROOT=/manuals`。其他绝对路径（`DB_PATH`、`EXTERNAL_ROOT` 等）必须填容器内路径且有对应挂载。默认外部手册写 `data/external/`。先确认宿主路径真实存在且可读（不要因挂载失败对空目录运行增量）。
- Compose 固定注入 `BACKEND_HOST=0.0.0.0` 和 `BACKEND_PORT=8100` 给容器；更换宿主端口用 `PDF_RAG_PORT`（例如 `8110`），不改容器健康检查端口。不应把 uv 裸机路径配置直接复制到容器配置。
- 默认 `PDF_RAG_USER=1000:1000`，含义为容器内 UID:GID，不是 Windows 登录用户名。在 Linux/NAS 可执行 `id` 核对实际数字，设置为能读取手册且可写运行目录的用户/组；必要时请管理员为这些专用目录授予相应所有者/权限。不要将整个宿主目录设全员可写、不要为方便而以 root/特权运行服务。
- `.env` 同时用于 Compose 插值和容器内只读 `/app/.env`；使用独立插值文件时，每条命令都加 `docker compose --env-file .env.compose …`，容器内配置仍来自 `.env`。先确认 `.env` 已是普通文件，避免缺失文件的挂载变成目录。进程环境优先读取；应用可调项也受 `data/settings.json` 覆盖。
- 对已有向量索引，应先核对 `vec_meta` 中模型、维度、输入类型；配置对应的嵌入服务，按需提供 `EMBED_API_KEY`。初次试用若只想验证本地全文，使用**独立空索引卷**并设置 `INDEX_PROFILE=fts_only`，具体见 [FTS-only](FTS-ONLY.md)。模型密钥仅通过环境配置，不随构建上下文、镜像或数据包分发。

Windows PowerShell 的操作者也可在 Windows 目录建立项目和配置，例如：

```powershell
git clone https://github.com/Evsdrg/pdf-rag.git
Set-Location pdf-rag
Copy-Item .env.example .env
New-Item -ItemType Directory -Force index.lance,parsed,logs,data | Out-Null
```

`.env` 的 `MANUALS_HOST_DIR` 可填实际 Windows 路径（例如 `D:/manuals`），但需确保 Docker Desktop 文件共享可访问，并运行配置/挂载验证。如果 Windows 路径的短语法解析存在歧义，请将该项改为长语法：

```yaml
# 在原 compose.yaml 的 pdf-rag 服务 volumes 中替换 /manuals 对应一项
- type: bind
  source: ${MANUALS_HOST_DIR:-../manuals}
  target: /manuals
  read_only: true
```

在 Windows 磁盘上的运行数据不具备与 Linux 文件系统相同的锁和文件切换语义；建议改用第 3 节命名卷，或整个项目移至 WSL2 Linux 文件系统（停止服务并备份后再迁移）。

## 3. 存储根与可选命名卷

默认 Compose 将宿主的 `index.lance/`、`parsed/`、`logs/`、`data/` 绑定到同名容器目录。目录必须可写；索引重建与数据包还原需要同文件系统上的暂存和回滚空间。不要让多个不同项目实例使用同一个活动索引/data 目录。手册可按需在独立可写根登记，勿强行修改只读的 `/manuals`。

### 3.1 另盘存放外部手册

先准备宿主的专用可写目录，再登记容器内路径。Linux 示例在原 `compose.yaml` 的 pdf-rag 服务 `volumes` 增加：

```yaml
- /srv/manuals-ext:/mnt/manuals-ext:rw
```

`.env` 设置：

```dotenv
EXTERNAL_ROOTS_JSON='{"nas":"/mnt/manuals-ext"}'
```

管理员在「配置中心 → 手册归档 → 存储位置」选择 `nas`，填相对前缀 `研发/手册`，得到逻辑路径 `external/@roots/nas/研发/手册/…`；不在 Web 登记机器磁盘路径。普通根、默认外部根、各命名根互不重叠，根缺失不回退默认根。迁移时另备份映射和规则，参见 [通用部署约定](../DEPLOY.md#21-准备配置) 与 [数据包迁移](OPERATIONS.md#3-数据包迁移)。

### 3.2 Windows 可选：Linux 命名卷

若项目位于 Windows 文件系统，可以在 `compose.yaml` 中把原来四条运行目录绑定逐条**替换**为下列命名卷（不要同时保留相同 target 的旧挂载；`.env` 和手册仍按原方式挂载）。在文件末尾的顶层 `volumes:` 声明：

```yaml
# pdf-rag 服务的 volumes 中四条替换值
- rag-index:/app/index.lance
- rag-parsed:/app/parsed
- rag-logs:/app/logs
- rag-data:/app/data
```

```yaml
# 顶层声明（与 services 同级）
volumes:
  rag-index:
  rag-parsed:
  rag-logs:
  rag-data:
```

命名卷在 Docker 的 Linux VM 文件系统中。第一次建卷后，需要确认专用目录允许服务用户写入；对于**全新空卷**且默认 `1000:1000` 用户，可先构建镜像，再仅将新卷的根目录改为该用户：

```bash
docker compose build pdf-rag
docker compose run --rm --no-deps --user 0 --entrypoint sh pdf-rag -c 'chown 1000:1000 /app/index.lance /app/parsed /app/logs /app/data'
```

如改了 UID:GID，同步替换数字。不要对已有共享宿主目录递归改权限。后续启动仍使用普通用户。空卷不会自动继承之前的绑定目录数据：已有实例先停服务、备份并显式搬迁，再校验文件和索引（尤其 `data/settings.json`、归档绑定、索引 marker/待补清单）；硬切空卷会表现为丢库。命名卷不会出现在宿主原 `./data/` 等目录，备份需从卷本身导出，保留项目名称和卷名，不执行 `docker compose down -v` 或无差别 volume prune。

独立 [Books Collection](BOOKS-COLLECTION.md) 必须使用另一个专用索引位置，并按 registry 明确挂载其原件根与配置到容器可读位置。它不是主服务自动读取的额外库，也不能共用主库索引路径。当前不提供 Books 的独立生产 Compose 服务；使用 Linux/WSL2 内的 CLI/MCP 路线或经核对的独立 Linux 进程，保持安全原件读取约束。

## 4. 启动、健康检查和 MCP

```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail 100 pdf-rag
```

以上 Compose 命令在已安装 Docker Desktop 的 PowerShell 中亦可运行。Compose 只在构建时复制代码和前端产物，运行手册、配置、数据和备份不会进入构建上下文。首次构建可能耗时，注意锁文件中记录的包镜像可达性。

检查实际宿主端口（默认 8100），Web 打开 `http://127.0.0.1:8100`。Bash 示例：

```bash
curl --fail --silent http://127.0.0.1:8100/api/health
curl --fail --silent http://127.0.0.1:8100/api/stats
docker compose exec pdf-rag python -c "import os; print(os.listdir('/manuals')[:5]); print(os.access('/app/index.lance', os.W_OK), os.access('/app/data', os.W_OK))"
```

PowerShell 可用 `Invoke-RestMethod http://127.0.0.1:8100/api/health`，以及 `(Invoke-RestMethod http://127.0.0.1:8100/api/stats).files` 检查。空库统计为 0 是正常的；确认实际手册目录、`/api/v2/status` 和可写运行目录后再通过 Web「索引状态」做增量索引。需要执行 CLI 维护时在同一后端容器执行，例如 `docker compose exec pdf-rag python -m backend.ingest`（先确认没有其他入库/恢复任务），参数见 [运维手册](OPERATIONS.md)。

MCP 客户端通过发布的宿主端口访问 `/mcp/`（注意尾斜杠），其他同网络容器可用 Compose 服务名访问内网端口 8100。独立 stdio 通常不需要容器版；若要升级旧双容器部署，请按 [MCP 接入](../DEPLOY.md#4-接入-mcp) 设置独立 MCP 容器中的 `MCP_MANUAL_BACKEND=http://pdf-rag:8100`，委托手册操作给唯一的索引写入者。

## 5. 可选 OCR

镜像不预装 PaddleOCR，也不包含本地 OCR 独立服务脚本。默认 `OCR_URL=http://127.0.0.1:8900` 在容器内指向容器自身，不是 Windows/Linux 宿主的 OCR。可选：

- 不使用模型/OCR 的场景（原生文字型手册）：使用独立的新 FTS-only 库（不是已有 full 库的开关）。
- 使用可被容器安全访问的远程 OCR，按 [配置说明](CONFIGURATION.md) 配置。
- 若在宿主按 [uv OCR 方式](DEPLOY-UV.md#5-可选本地-ocr) 安装 OCR，必须另外验证其监听地址、路由和防火墙确实允许容器访问。Docker Desktop 的 `host.docker.internal` 是宿主网络的特殊 DNS 名称，不保证宿主上仅绑定 `127.0.0.1:8900` 的服务可达（本项目 OCR 脚本目前固定监听环回）；Linux Engine 也不应假定存在该名字。不要仅把 `OCR_URL` 改成这个地址就认为已经连通，也不要把无独立鉴权的 OCR 服务直接暴露到公网。需要默认环回 OCR 时，裸机 uv 后端与 OCR 共用同宿主是更简单的方案。

连接前从实际后端容器核验网络和 OCR 配置，连接失败请看 OCR 状态及日志；不应自动把本地手册改送未经授权的远程服务。

## 6. 升级和回退

先停止写入任务、备份 `.env`、`data/`、完整索引及外部原件和根映射，用 [运维手册](OPERATIONS.md#3-数据包迁移) 选择相符的迁移方案。FTS-only 索引不支持生产数据包导入/导出，保留完整库目录及原件。向只读 `/manuals` 恢复时需先在宿主备好原件，导入时关闭「还原手册」。已部署镜像可先通过运行容器标记回退标签，再更新仓库。内网部署不要随意覆盖项目目录、挂载点或配置。

已有单容器 Git 部署（Linux/NAS/WSL2 Bash；在原 Compose 项目目录执行）：

```bash
set -e
docker compose config --quiet
rev=$(git rev-parse --short HEAD)
old_image=$(docker inspect -f '{{.Image}}' pdf-rag)
docker image tag "$old_image" "pdf-rag:before-$rev"
# 确认没有未保存的源码修改且分支允许快进，再同步源码
git pull --ff-only
docker compose build --build-arg VCS_REF="$(git rev-parse HEAD)" pdf-rag
docker compose up -d --no-build --pull never pdf-rag
docker compose ps
```

修改前端时用 Node.js 24 在 `web/` 执行 `pnpm install --frozen-lockfile` 和 `pnpm build`，将 `web/dist` 与源码一起提交，容器构建直接复制前端产物。镜像标签来自 Compose 插值，复用原项目 `PDF_RAG_IMAGE` 变量；不要误用其他实例镜像。

PowerShell 操作者可按相同顺序使用 Compose，变量换成 PowerShell 语法。记录并标记现有容器，例如：

```powershell
docker compose config --quiet
if ($LASTEXITCODE -ne 0) { throw "Compose 配置无效" }
$rev = git rev-parse --short HEAD
$oldImage = docker inspect -f '{{.Image}}' pdf-rag
if ($LASTEXITCODE -ne 0) { throw "未找到原容器镜像" }
docker image tag $oldImage "pdf-rag:before-$rev"
if ($LASTEXITCODE -ne 0) { throw "备份镜像标签失败" }
# 确认源码没有未保存修改、备份成功且分支允许快进，再同步源码
git pull --ff-only
if ($LASTEXITCODE -ne 0) { throw "源码更新失败" }
$commit = git rev-parse HEAD
docker compose build --build-arg "VCS_REF=$commit" pdf-rag
if ($LASTEXITCODE -ne 0) { throw "构建失败" }
docker compose up -d --no-build --pull never pdf-rag
if ($LASTEXITCODE -ne 0) { throw "容器启动失败" }
docker compose ps
```

最后核验健康、日志、文件数与证据回读。若新容器失败，**在没有数据格式不兼容修改时**，可复用同一终端的备份镜像回退：

```bash
PDF_RAG_IMAGE="pdf-rag:before-$rev" docker compose up -d --no-build --pull never pdf-rag
```

PowerShell（保留原进程环境设置）：

```powershell
$previousImage = $env:PDF_RAG_IMAGE
try {
    $env:PDF_RAG_IMAGE = "pdf-rag:before-$rev"
    docker compose up -d --no-build --pull never pdf-rag
    if ($LASTEXITCODE -ne 0) { throw "回退失败" }
} finally {
    $env:PDF_RAG_IMAGE = $previousImage
}
```

回退只切换镜像。若新版已迁移数据格式，还需恢复兼容的数据/配置快照并保留升级期间产生的原件，不能仅回退旧镜像。普通临时停止用 `docker compose stop`（保留容器和卷），不要用删除卷的命令清理正在使用的数据库。
