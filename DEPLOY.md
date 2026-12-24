# 部署指南

本文只回答**如何安装、配置并启动系统，以及怎样接入 MCP**。索引维护、数据包迁移和故障排查见[运维手册](docs/OPERATIONS.md)，参数优先级和模型切换见[配置说明](docs/CONFIGURATION.md)。

## 1. 选择部署方式

| 方式 | 适用场景 | 启动入口 |
|---|---|---|
| 仓库 + uv | 本机开发或裸机运行 | `uv run run_backend.py` |
| 仓库 + Docker Compose | 单容器部署 Web、REST 和 MCP | `docker compose up -d --build` |
| 交付包 | 将源码、索引和可选手册一起迁移到另一台机器 | 解压后按包内布局启动 |

三种方式共用 `.env` 和 `data/settings.json` 的配置语义。裸机默认监听 `127.0.0.1:8100`，Compose 已设容器内监听 `0.0.0.0:8100`。

**升级注意：未配置任何令牌时，单份手册由默认拒绝变为默认允许。** 这适合只有可信用户能访问的实例。立创在线访问仍需 `LCSC_ENABLED=1`。如需限制取件，请在升级前设置 `MANUAL_ACCESS=token` 并通过部署环境注入 `MANUAL_TOKEN`；只配置了 `ADMIN_TOKEN` 的旧部署仍需原管理头。重启、关闭、归档规则、目录预建和外部全量同步仍要求 `ADMIN_TOKEN`，未配置则禁用。两种令牌都不是全站鉴权，配置、索引维护和数据包等路由仍需从网络或反向代理限制访问。

## 2. 仓库部署

### 2.1 准备配置

默认使用 Python 3.14；项目支持 Python 3.13 及以上版本，并使用 [uv](https://docs.astral.sh/uv/)。前端 `web/dist` 已随仓库提供，不修改前端时不需要 Node.js。

```bash
cp .env.example .env
```

至少核对手册路径、索引路径和嵌入服务。`EMBED_API_KEY` 由部署者自行提供，不随仓库或数据包分发。不要用文档中的示例地址、模型或维度覆盖自己索引的实际契约；完整规则见[配置说明](docs/CONFIGURATION.md)。

```bash
uv sync
uv run run_backend.py
```

Docker Compose 部署时，先在项目根目录的 `.env` 中设置以下路径和参数。已有实例保留原来的宿主机目录、端口和运行用户。

```dotenv
MANUALS_HOST_DIR=../manuals
PDF_ROOT=/manuals
PDF_RAG_PORT=8100
PDF_RAG_USER=1000:1000
PDF_RAG_IMAGE=pdf-rag:latest
```

Compose 默认读取 `.env`，容器也将它挂载到 `/app/.env`。若另用 `.env.compose` 做插值，每次命令都要显式加 `docker compose --env-file .env.compose`，容器内配置仍来自 `.env`。先确认手册目录存在，创建可写的运行目录，再启动。

```bash
mkdir -p index.lance parsed logs data
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Compose 默认把宿主 `MANUALS_HOST_DIR`（未设时为 `../manuals`）只读挂到 `/manuals`，需在 `.env` 中设置 `PDF_ROOT=/manuals`。确认手册已挂载，容器用户能写 `data/` 和 `index.lance/`。外部手册默认写 `data/external/`。恢复到只读手册根时应先在宿主备妥原件，导入时关闭「还原手册」；挂载点内的索引备份见[数据包迁移](docs/OPERATIONS.md#3-数据包迁移)。

**可选：命名存储根。** 默认外部根 `default` 由 `EXTERNAL_ROOT` 指定。要另用一块盘，先在服务端挂载，再在部署环境中登记，例如：

```dotenv
EXTERNAL_ROOTS_JSON='{"nas":"/mnt/manuals-ext"}'
```

裸机填本机绝对路径；Compose 需另外给 `pdf-rag` 服务挂载可写卷（如 `/srv/manuals-ext:/mnt/manuals-ext:rw`），JSON 填**容器内**路径。普通根、默认外部根、各命名根的真实路径不得相同或互相嵌套；保留 `PDF_ROOT/external/` 和 `EXTERNAL_ROOT/@roots/`，不要创建同名目录。所有读写进程都要能按同一根名访问对应原件，变更后重启。

管理员在「配置中心 → 手册归档 → 存储位置」选择 `nas`，填相对前缀 `研发/手册`，得到逻辑路径 `external/@roots/nas/研发/手册/…`。不在 Web 登记磁盘路径；根缺失不回退到 `default`。迁移时[另备份映射和归档规则](docs/OPERATIONS.md#3-数据包迁移)。

升级前确认没有正在执行的入库或维护任务。修改前端时用 Node.js 24 在 `web/` 中运行 `pnpm install --frozen-lockfile` 和 `pnpm build`，将 `web/dist` 与源码一起提交。Docker 构建直接复制该目录。以下命令适用于已有的单容器 Git 部署，在原 Compose 项目目录执行。

```bash
rev=$(git rev-parse --short HEAD)
docker compose config --quiet &&
docker image tag "$(docker inspect -f '{{.Image}}' pdf-rag)" "pdf-rag:before-$rev" &&
docker compose build --build-arg VCS_REF="$(git rev-parse HEAD)" pdf-rag &&
docker compose up -d --no-build --pull never pdf-rag
docker compose ps
```

若新容器启动失败，检查 `docker compose logs --tail 100 pdf-rag`。本次升级未变更数据格式时，可在同一终端运行 `PDF_RAG_IMAGE="pdf-rag:before-$rev" docker compose up -d --no-build --pull never pdf-rag` 回退镜像。不要用代码同步命令覆盖 `.env`、`data/`、`index.lance/`、日志或手册目录。

### 2.2 验证

打开 `http://127.0.0.1:8100`，再检查统计接口：

```bash
python -c "import json,urllib.request; print(json.load(urllib.request.urlopen('http://127.0.0.1:8100/api/stats'))['files'])"
```

首次没有索引时，先通过 Web「索引状态」手动运行增量索引。文档数以 `/api/stats` 和文件库为准；`run_state.json` 只表示最近一次任务进度，不是索引内容清单。

## 3. 交付包部署

`tools/build_release.py` 可生成 `.tar.zst`、`.zip` 或两者。包内容取决于构建选项：

```text
pdf-rag-<日期>/
├── backend/、server.py、run_backend.py
├── web/                    前端源码与已构建 dist
├── .env.example、DEPLOY.md、MANIFEST.txt
├── pdf/                    索引引用的原始 PDF/Markdown（可选）
├── parsed/                 块级 JSONL 与按页重建文本，供审阅
└── index.lance/            主表、全文索引和向量分区
```

`MANIFEST.txt` 记录源码提交、数量、体积和当前服务配置；各向量分区的契约以索引内 `vec_meta` 为准。`parsed/` 供审阅，不是启动所需的额外索引。

交付包与 Web 数据包不同。构建前先停止入库及恢复任务。交付包会跳过索引根下的备份、暂存目录，遇到 `.ingest-rebuild` 则拒绝打包；保留活动索引及待补清单。`pdf/` 只复制已核验的普通原件，不复制外部原件或商品绑定；**索引和解析文本仍包含所有已索引的来源**。需要按来源选择原件、携带商品绑定时，另用[数据包迁移](docs/OPERATIONS.md#3-数据包迁移)。

### 3.1 解压

`.tar.zst` 是 zstd 压缩的 tar。可使用支持该格式的 7-Zip/WinRAR，或：

```bash
zstd -d pdf-rag-<日期>.tar.zst
tar -xf pdf-rag-<日期>.tar
```

也可在 Python 3.13 或更高版本中解包**可信的自有交付包**：

```bash
python -c "import tarfile,zstandard as z; f=open('pdf-rag-<日期>.tar.zst','rb'); tarfile.open(fileobj=z.ZstdDecompressor().stream_reader(f),mode='r|').extractall('.',filter='data')"
```

`.zip` 用常见解压工具即可。随后进入解压目录，复制 `.env.example` 为 `.env`，按 `MANIFEST.txt` 与 `vec_meta` 核对服务配置，执行 `uv sync` 和 `uv run run_backend.py`。`PDF_ROOT`、`DB_PATH` 留空时分别使用包内 `pdf/` 和 `index.lance/`。

包内已有索引时通常不需要重新提取或嵌入。若未随包携带手册，可先查索引；读页、页图和证据核验仍需对应版本的原件。先核对来源目录和 `/api/v2/status`，不要对未挂载好或空的手册目录运行增量同步。

## 4. 接入 MCP

系统提供 21 个 `pdf_rag_*` 工具，20 个只读，只有 `pdf_rag_provider_import` 会写库。默认与后端同进程、同端口挂载在 `/mcp`；也可独立以 stdio 运行，按需选择一种。

接入后可用 `pdf_rag_status` 看本地覆盖，再用 `pdf_rag_resolve_part` 查型号，把确认的 `files` 交给 `pdf_rag_find_evidence`。这条路径默认不访问商城或模型。普通 `pdf_rag_search` 默认混合检索并重排，只查本地需同时传 `mode="fts"`、`rerank=false`。读页和补上下文可能触发 OCR。

可选数据源用 `pdf_rag_list_providers` 查看能力和启用状态，不发起探测。立创默认关闭；按需设置 `LCSC_ENABLED=1` 后重启。即使在线查询关闭，仍可在 Web「元器件数据源」按完整商品号仅查本地，或给 `pdf_rag_provider_documents` 传 `local_only=true`。从「仅查本地」转到「检索关联手册」时，首次检索限定到关联文件，使用全文检索且关闭重排；可在检索页手动更改。按 `pdf_rag_provider_documents` 给出的商品和附件 ID，可用 `pdf_rag_provider_preview` 预览，或直接 `pdf_rag_provider_import` 按默认规则导入；指定位置和分类时用 `pdf_rag_archive_options` 查 ID。仅下载 PDF、修改归档规则及全量同步留给 Web / REST。

#### 手册操作鉴权

- **可信自用**：不配置令牌即可使用下方 HTTP 或 stdio 示例。已配置 `ADMIN_TOKEN` 却想单独开放手册时，显式设 `MANUAL_ACCESS=trusted`。
- **按头鉴权**：服务端设置 `MANUAL_ACCESS=token`、注入独立 `MANUAL_TOKEN` 并重启。HTTP MCP 客户端在该连接的 `headers` 里配置 `X-Manual-Token`，值由客户端的密钥管理功能注入。若服务端另设 `MANUAL_TOKEN_HEADER=X-Lab-Key`，则改用 `X-Lab-Key`。只配置旧管理员令牌的服务仍用 `X-Admin-Token`；推荐分配独立手册令牌，不向 Agent 分发管理员凭据。
- `pdf_rag_list_providers` 的 `manual_access` 说明模式、所需头名和配置可用性，不返回密钥。客户端不要把密钥放入工具参数、URL 或对话。Web 只在需要时显示输入框；命令行客户端见下文。完整优先级见[配置说明](docs/CONFIGURATION.md#单份手册的访问权限)。

### 4.1 Streamable HTTP

```json
{
  "type": "http",
  "url": "http://127.0.0.1:8100/mcp/",
  "timeoutMs": 60000
}
```

令牌模式下，为上面的连接添加请求头配置，例如 `"headers": {"X-Manual-Token": "<客户端注入的密钥引用>"}`。占位符不是真实值，引用语法取决于所用客户端。只向受信的服务发送，远程用 HTTPS。反向代理需保留真实 Host、协议和专用头，不记录头值。浏览器调用手册接口仅允许同源及开发来源 `http://localhost:5173`、`http://127.0.0.1:5173`，不依赖 CORS 阻止跨站写入。

Streamable HTTP 按无状态运行，服务更新后不要求因旧 `Mcp-Session-Id` 重新 initialize 或重连。
客户端地址应保留尾斜杠；`/mcp` 只会收到到 `/mcp/` 的 `307` 重定向，不跟随重定向的客户端会失败。

### 4.2 独立 stdio

```json
{
  "type": "stdio",
  "command": "<项目>/.venv/bin/python",
  "args": ["<项目>/server.py"],
  "cwd": "<项目>",
  "timeoutMs": 60000
}
```

Windows 将 Python 路径改为 `.venv\\Scripts\\python.exe`。`cwd` 必须是项目根目录，以便读取 `.env`、语料和索引。stdio 无 HTTP 请求头；令牌模式由**启动客户端的进程环境**提供 `PDF_RAG_MANUAL_TOKEN`，不从项目 `.env` 自动授权。pi 使用同名客户端变量，另可设置 `PDF_RAG_MANUAL_TOKEN_HEADER`。可信模式均无需这些客户端变量。

### 4.3 独立 HTTP / 跨容器

同一项目目录、同一 PID 空间下可以共享 `ingest.lock`。不同容器不能用这个 PID 锁协调入库，**升级旧双容器部署时，在独立 MCP 容器设置 `MCP_MANUAL_BACKEND=http://pdf-rag:8100`**（见 `compose.yaml` 注释示例），将手册操作委托给同库唯一写入后端；两端保持手册权限配置一致。地址只接受固定 HTTP(S) 源，不带凭据、路径、查询或片段。委托不跟随跳转，失败不回退本地写入。未配置委托时 `server.py` 直接使用所在目录的本地服务逻辑。

工具清单、返回字段和调用顺序见[MCP/Agent 协议](docs/MCP-PROTOCOL.md)，HTTP 对照见[API 参考](docs/HTTP-API.md)。pi 的原生接入包见[客户端说明](clients/pi/pdf-rag-pi/README.md)。

## 5. 可选：本地 OCR 环境

需要本机 PaddleOCR 时，单独建立约 4.9 GB 的 `ocr-env`，不要让它的依赖替换后端环境。远程 OCR 不需要此环境，配置方式见[配置说明](docs/CONFIGURATION.md)。

```bash
uv venv ocr-env --python 3.12
```

安装 Paddle 和 OCR 组件（Windows 示例）：

```bash
ocr-env\Scripts\python.exe -m pip install paddlepaddle-gpu==3.2.1 -i https://www.paddlepaddle.org.cn/packages/stable/cu126/
# CPU 可改装 paddlepaddle==3.2.1 的 CPU 包
ocr-env\Scripts\python.exe -m pip install "paddleocr==3.7.0" "paddlex==3.7.2"
ocr-env\Scripts\python.exe ocr_service.py
```

Linux/macOS 将可执行文件路径换成 `ocr-env/bin/python`。GPU 包要求匹配的 CUDA 环境；CPU 不需要 GPU。

本地服务默认监听 `127.0.0.1:8900`，首次运行可能下载模型。空闲模型卸载、串行推理和日志行为见[运维手册](docs/OPERATIONS.md)。OCR 只按低文本页策略处理候选页，不能保证恢复所有扫描、曲线化正文或图表内容。

## 6. 启动后的下一步

- 新增或更新手册：[索引维护](docs/OPERATIONS.md#1-状态与索引维护)。
- 迁移索引与配置：[数据包导入导出](docs/OPERATIONS.md#3-数据包迁移)。
- 查询或读页：[MCP/Agent 协议](docs/MCP-PROTOCOL.md) 与 [HTTP API](docs/HTTP-API.md)。
- 检索异常：[故障排查](docs/OPERATIONS.md#5-故障排查)。
