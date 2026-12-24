# 配置说明

本文定义配置的**来源、优先级、密钥边界和生效时机**。安装命令见[部署指南](../DEPLOY.md)，模型迁移和故障处理见[运维手册](OPERATIONS.md)。

## 1. 两类配置与读取优先级

| 类别 | 内容 | 来源与生效 |
|---|---|---|
| 环境/部署常量 | `PDF_ROOT`、`DB_PATH`、`EXTERNAL_ROOT`、`EXTERNAL_ROOTS_JSON`、数据源开关、密钥、MCP 挂载、监听地址 | 从 `.env` 或进程环境读取，通常需要重启 |
| 可调参数 | 嵌入契约、向量分区、检索、缓存、提取、并发、OCR | 内置默认值 → `.env` 中对应 `env_key` 的初始值 → `data/settings.json` 覆盖值 |

当前注册表有 **59 项可调参数 / 10 个后端分组**。Web 配置中心再按任务组织常用项和高级项，不应把前端任务分类与后端分组数量混为一谈。

`data/settings.json` 只保存运行时覆盖值。Web 或 `PUT /api/config` 按批校验，写入临时文件并替换成功后才更新内存；校验或落盘失败，整批不生效。

- 新写入的布尔项接受 `true/false`、`1/0`、`yes/no`、`on/off`；数值必须有限且在范围内，布尔值不能充当数字，整数项不截掉小数。
- 恢复默认会清除对应覆盖，回到环境初值或内置默认值（进程环境优先于 `.env`）。`POST /api/config/reset` 不带请求体或传 `{}` 才是重置全部；指定 `names` 时须为非空的有效名称数组。
- 保存、重置和导入配置会重置本进程的检索客户端与缓存；独立 stdio 进程不会自动重读覆盖文件。

`EMBED_API_KEY`、`OCR_API_KEY`、`ADMIN_TOKEN`、`MANUAL_TOKEN` **只在环境层**，不进入 `config.SPECS`、设置快照、数据包或前端。测试必须重定向 `SETTINGS_FILE`，不能写穿实际运行配置。

## 2. 常用环境变量

| 变量 | 用途与注意事项 |
|---|---|
| `PDF_ROOT` | 手册根目录；留空使用 `<项目>/pdf`。只接受其下的相对文档路径 |
| `EXTERNAL_ROOT` | 默认外部根 `default`，留空使用 `<项目>/data/external`；逻辑路径 `external/<相对路径>` |
| `EXTERNAL_ROOTS_JSON` | 服务端登记额外根名到绝对路径的 JSON 对象，默认 `{}`（不要填空字符串）；逻辑路径 `external/@roots/<根名>/<相对路径>`。见[部署示例](../DEPLOY.md#21-准备配置) |
| `EXTERNAL_MAX_BYTES` | 单份外部下载的最大字节数；默认 67108864（64 MiB） |
| `LCSC_ENABLED` | 默认 `0`；设为 `1` 后启用按需立创查询，不在启动时探测商城；可选运行预算见[数据源插件配置](PROVIDER-CONFIGURATION.md) |
| `DB_PATH` | LanceDB 专用目录；留空使用 `<项目>/index.lance`。不要把配置或手册放在其下；挂载点内要为切换与备份留空间 |
| `INDEX_PROFILE` | 留空或 `full` 为完整向量模式；`fts_only` 只用独立空库或已标记的纯全文库并禁止模型请求。见 [FTS-only](FTS-ONLY.md) |
| `EMBED_BASE_URL` | 嵌入与重排共用的兼容接口根地址（含 `/v1` 或 `/v2`，不含 `/embeddings`、`/rerank`） |
| `XFYUN_API_KEY` | 仅 `backend.vector_profile xfyun --build` 读取的专用凭据，不借用当前模型密钥 |
| `MODEL_MAX_CONCURRENCY` | 同一 `data/` 卷上的模型请求总在途上限。0（默认）不额外限制；启用时 1–256 |
| `MODEL_QUEUE_TIMEOUT` | 等待共享名额的秒数，默认 180，范围 `(0, 3600]`；不等同于单次 HTTP 超时 |
| `EMBED_API_KEY` | 嵌入/重排服务凭据；不随源码或数据包提供。无需认证的本地服务可留空，此时不发 Authorization 请求头 |
| `EMBED_MODEL` | 新写入向量时使用的当前模型，不是所有旧分区的全局查询契约 |
| `EMBED_DIMENSIONS` | 新分区的向量维度；查询时仍以各分区元数据为准 |
| `EMBED_INPUT_TYPE_DOC` / `EMBED_INPUT_TYPE_QUERY` | 建库/查询输入类型，Cohere 等模型需要成对配置 |
| `RERANKER_MODEL` | 重排模型，不改变向量空间 |
| `OCR_API_KEY` | 远程 OCR 凭据，只在环境层 |
| `MANUAL_ACCESS` | 留空自动选择或显式 `trusted` / `token`，见下表。仅用于归档选项、预览、仅下载和单附件导入（含重试） |
| `MANUAL_TOKEN` / `MANUAL_TOKEN_HEADER` | 独立手册令牌和可选专用头名，默认 `X-Manual-Token`；配置后重启 |
| `ADMIN_AUTH_MODE` | 默认 `token`；明确设 `trusted_local` 后管理员功能免令牌。未知值拒绝管理接口，不能在 Web 修改 |
| `ADMIN_TOKEN` | 在 `token` 管理模式下，归档规则、预建目录、重启关闭及 Provider 全量同步要求 `X-Admin-Token`；未配置或令牌不符返回 403。不是全站鉴权 |
| `MCP_MANUAL_BACKEND` | 只用于独立 MCP 的手册委托。跨容器指定唯一后端服务源地址，如 `http://pdf-rag:8100`，不含路径、凭据、查询或片段 |
| `MCP_INPROC` / `MCP_PATH` | 默认 `1`，与后端同进程挂载 `/mcp`；设 `0` 只取消挂载，不自动拉起独立服务 |
| `MCP_TRANSPORT` / `MCP_HOST` / `MCP_PORT` | 独立 `server.py` 默认 `stdio`；选择 `http` 时默认监听 `0.0.0.0:8101` |
| `BACKEND_HOST` / `BACKEND_PORT` | 裸机监听地址和端口，默认 `127.0.0.1:8100`；进程环境优先于项目 `.env`，改动需重启守护 |
| `PDF_RAG_PORT` | Compose 宿主发布端口（默认 8100），容器内固定监听 `0.0.0.0:8100`，更改宿主端口不需改容器端口；见 [Compose 部署](DEPLOY-DOCKER.md#2-首次部署) |

`.env.example` 是示例，不是所有部署都应照抄的服务契约。完整可调项及范围以 Web 配置中心和 `backend/config.py` 注册表为准。

### 自用管理模式

仅在受控本机、可信 LAN 或有可靠入口认证的环境中设 `ADMIN_AUTH_MODE=trusted_local`，重启服务。Web 自动隐藏管理员令牌输入，支持归档规则、目录预建、数据源同步及设置页高级服务操作；所有能直连该实例的客户端都能调用管理接口。不要发布公网端口，也不要把任意转发头、客户端 IP 或浏览器来源检查当作身份认证。可信模式拒绝跨站 API 写操作和跨站管理请求；原生客户端无浏览器来源头仍允许访问。反向代理应传递原始 Host 并配置正确的外部 HTTPS 协议，不允许任意 Host；绑定可信 IP/防火墙/入口认证仍是必需的安全边界。

`ADMIN_AUTH_MODE` 不可由 Web 设置、配置导入或数据包改变。单份手册仍遵守显式的独立 `MANUAL_ACCESS` 策略；可信管理模式仅取消未显式配置手册策略时因旧 `ADMIN_TOKEN` 产生的兼容鉴权。恢复 `ADMIN_AUTH_MODE=token` 并重启即可恢复原管理令牌模式。关闭/重启动作保留确认，索引任务占用时拒绝；Docker 自动重启策略可能在请求关闭后重新拉起服务。

### 单份手册的访问权限

| 配置 | 手册权限 |
|---|---|
| 全部留空或可信管理模式未显式配置手册策略 | `trusted`，不发送令牌。**从旧版升级后，原本因未配管理员令牌被拒绝的单附件操作会开放** |
| 仅设置 `ADMIN_TOKEN`，未配置手册策略，且非可信管理模式 | 兼容模式，仍以 `X-Admin-Token` 校验管理员令牌 |
| 显式 `MANUAL_ACCESS=trusted`，手册令牌和头名留空 | 即便启用管理员令牌，手册操作也免令牌 |
| 设置独立 `MANUAL_TOKEN`，模式留空或设为 `token` | 客户端发送一次配置的 `X-Manual-Token`（或自定义头），不再用管理头替代 |

非可信部署建议显式指定 `MANUAL_ACCESS=token`，并用部署密钥注入 `MANUAL_TOKEN`，这样遗漏密钥也不会退回可信模式。请使用独立高熵随机值（如 32 字节随机数的十六进制串），限非空可打印 ASCII，不含首尾空白或逗号。若头名与默认值不同，通过 `MANUAL_TOKEN_HEADER` 设置，最长 64 个字符，须匹配 `X-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*`，不区分大小写。不可用 `X-Admin-Token`、`X-Real-IP`、`X-Request-ID`、`X-Rewrite-URL`、`X-Method-Override`、`X-Requested-With` 或以 `X-Archive-`、`X-Forwarded-`、`X-Original-`、`X-HTTP-`、`X-MCP-` 开头的名称。

未知模式、`trusted` 同时配置手册凭据、只设头名、显式 `token` 缺密钥、两种令牌设为相同值或其他格式错误时，仅手册操作不可用（503）。普通查询和 `GET /api/providers` 不要求令牌；顶层 `manual_access` 的 `available` 仅说明策略配置有效，不代表调用者已认证。手册接口拒绝错误、重复或混用的凭据（403），不尝试其他头、不降级。Web 仅在当前页面内存中保存输入；HTTP MCP、stdio 和 pi 见[接入说明](../DEPLOY.md#4-接入-mcp)。

可信模式不检查内网地址，**所有能访问实例的原生客户端均能导入**，索引可能调用已配置的模型。只在可信网络内使用或在入口限制访问；手册和管理员令牌都不保护通用配置、索引维护、数据包等全部写接口。

### 立创手册归档

管理员在「配置中心 → 手册归档」加载并单独保存 `data/archive_rules.json`，不走 `settings.json`。布局只用于新写入的 PDF，不移动或重命名旧文件。厂家关系和补录可直接用于已索引文件的查询，不触发重建或联网。

- **部署与根名**：`EXTERNAL_ROOTS_JSON` 只在服务端登记，如 `{"nas":"/mnt/manuals-ext"}`。根名限 1–64 位英文字母、数字、`_`、`-`，首位为字母或数字，忽略大小写不能重复或占用 `default`。所有手册根的真实路径不得重合或嵌套。
- **存储位置**：`locations` 中如 `{"id":"lab","root":"nas","path":"研发/手册"}`，`path` 相对已登记的根，留空用根目录；以 `/` 分隔，不接受绝对路径、反斜杠、空段、`.`、`..` 或 `@roots`。必须保留内置位置 `default`（根 `default`、空前缀），可用 `default_location` 改选默认位置。
- **布局**：位置下为 `一级分类/[二级分类]/[厂家]/文件名.pdf`。`second_level`、`by_manufacturer` 默认开启，缺失或与一级相同的二级不重复建，未知厂家省略。文件名以 C 号开头，保留有效附件标题和版本，通用标题改用型号，标明规格书、证书或附件；如 `C123_ABC123_规格书.pdf`。
- **分类**：导入时指定的预设优先。自动分类默认 `classification=lcsc`，按立创唯一路径的首、末级取名；`preset` 用商品 `catalog_id` 匹配 `categories[].catalog_ids`，取预设的 `primary/secondary`。一个编号只能映射一次；未映射回退立创，取不到唯一路径用商品分类名，再缺失用「未分类」。不填编号的预设仍可手选、预建。
- **厂家别名与收购**：`manufacturers` 中 `name` 与 `aliases` 双向等价（如 TI 与德州仪器）。A 被 B 收购，在 A 行填 `successor=B` 和已知的 `acquired_on`。A→B 只沿后继方向关联，不能成环；查 B 可找到 A 的资料，查 A 不扩大到 B 自有产品。
- **单项修正**：`overrides` 每条只选商品编号 `product_id`、完整型号 `model_no` 或完整逻辑路径 `file` 之一，补录原厂 `manufacturer`、芯片首次发布日期 `release_date` 或两者。各字段按商品编号、文件、型号依次取首个非空值；文件条件用于存量资料，不能指定导入目的地。
- **厂家目录**：`ownership=original`（默认）用原厂，`current` 用收购链末端。`historical` 按首发时归属，**商品编号或型号明确指定的原厂优先于日期**。否则首发早于收购日仍归 A，当天及以后归 B。日期用 `YYYY-MM-DD`；缺少首发或收购日期就停在已知厂家，核对预览告警后再补录，不拿 PDF 修订、上传或入库时间猜测。

## 3. 向量模型与分区选择

每个向量分区由 `model + dim + input_type_doc` 标识，元数据还记录查询所需的 `input_type_query`。查询向量必须按**被选中分区的契约**生成，不能仅按当前 `.env` 猜测。

- `vector_models_priority`：逗号分隔的分区 slug 或模型名，决定检索顺序；留空时只使用当前配置对应的分区。
- `vector_models_exclude`：排除指定分区或模型，与优先级冲突时以排除为准。
- 同一查询可使用多个分区，同一块只计第一个通过版本核对的命中，不混算不同模型的距离。
- `vector_coverage_min` 默认 1.0，按主表与分区匹配的 `(uid, md5)` 统计块覆盖率。设为 0 只关闭覆盖率告警，仍会跳过过期向量并报 `vector:stale_md5`。
- 分区选择或覆盖不足不等于文档不存在。用 `/api/stats` 看分区覆盖，用 `/api/v2/status` 看源文件与索引覆盖。

详细设计见[向量分区](VECTOR-PARTITION.md)。

### 更换或新增模型

1. 将 `embed_model`、维度、输入类型和服务地址设为新契约。
2. 普通增量只处理新增、变化和当前分区明确待补的文件，不代表完整迁移。
3. 需要让新模型覆盖全部块时，先把它设为当前模型，再运行：

   ```bash
   uv run python -m backend.ingest --rebuild-vectors <同名模型>
   ```

4. 配置 `vector_models_priority` 选择目标分区，并检查覆盖率。
5. 旧分区默认保留，便于回退；`--drop-old-vectors` 只清理目标模型自己的分区，默认关闭，不能当作通用清理命令。

`--rebuild` 重新提取普通根和全部外部根的手册，在同盘暂存主表和当前分区。只有整份文档的块、正文和版本等均吻合且不在待补清单中，才复用当前分区的向量；其他模型分区保留原样。只想换模型时不必重提取。`embed_dimensions=0` 仅表示请求不发送维度，不是离线建库开关；写分区请设置明确的正维度。

### 讯飞 MaaS：先建分区再切换

已有库**不必先改线上模型**。以下命令与服务使用同一工作目录、`DB_PATH` 和入库锁；Docker 部署请在同一个后端容器中执行。预检和核验不访问上游。只有明确运行 `--build` 才会把 `chunks` 中的**全部文本（含外部来源手册）**提交给讯飞，须先确认这些内容允许外发。它不上传 PDF，不调用 OCR，不改 `settings.json`，不接管现有模型的凭据。

```bash
uv run python -m backend.vector_profile xfyun           # 只读预检
# 单独为预建进程设置 XFYUN_API_KEY 后，确认有权外发全部索引正文才执行下一行
uv run python -m backend.vector_profile xfyun --build   # 只建新分区，拒绝覆盖或提前选中
uv run python -m backend.vector_profile xfyun --verify  # ready=false 时退出码非零
```

命令的标准输出是 JSON 报告，构建进度和错误发到标准错误。`--build` 必须完整拼写。检查时注意：

- `source_keys_valid` 要求主表非空、UID 非空且唯一、每行有格式有效的原件 MD5。旧库即使可按 UID 查询，也不能省略切换核验所需的摘要。
- `selected` 是当前已选分区。`target_configured=true` 表示优先级或默认模型已指向目标，建表后可能自动选用；即使现在 `selected` 为空或暂时排除了目标，预建仍会拒绝。
- `ready` 要求同名契约唯一，模型、服务根地址、输入类型、向量类型和维度符合预期，声明块数、实际行数与逐块 `(uid, md5)` 覆盖均匹配。它不表示已选中或语义准确，也不验证同一原件重新 OCR 后的文字差异。若已存在不完整的同名分区，不要改名复用其它 Qwen 向量；核对来源后按[更换或新增模型](#更换或新增模型)走暂存重建。

确认 `ready=true` 后再在维护窗口切换：保存旧配置和分区选择，停止旧进程，将 `recommended_settings` 中的模型和检索参数、配套的 `EMBED_API_KEY` 同时应用到服务，再启动并检查 `/api/stats` 及一次 `mode=vector` 查询。**不要给仍在使用旧地址的进程换上新密钥**。如果保留历史 `data/settings.json`，先核对其中的覆盖值和 `vector_models_exclude`；不要为了迁移而清除所有设置。回退时恢复原配置和配套密钥，旧分区无需重建。

全新部署可直接配置以下环境值；不需要预建命令，正常入库即可。远程 OCR 需要另行启用并提供 `OCR_API_KEY`，仅配置向量不启用 OCR。

```dotenv
EMBED_BASE_URL=https://maas-api.cn-huabei-1.xf-yun.com/v2
EMBED_MODEL=xop3qwen8bembedding
EMBED_DIMENSIONS=768
EMBED_INPUT_TYPE_DOC=
EMBED_INPUT_TYPE_QUERY=
VECTOR_MODELS_PRIORITY=xop3qwen8bembedding__768__
RERANKER_MODEL=xop3qwen8breranker
EMBED_BATCH=16
EMBED_WORKERS=1
MODEL_MAX_CONCURRENCY=1
RERANK_POOL_MULT=4
RERANK_POOL_FLOOR=24
# 以下为可选的远程 OCR，启用后会外发候选页图
# OCR_BACKEND=remote
# OCR_API_BASE=https://maas-api.cn-huabei-1.xf-yun.com/v2
# OCR_MODEL=xoppaddleocrv16
# OCR_PROMPT=OCR
# OCR_WORKERS=1
```

## 4. 检索与缓存

`mode/rerank/detail/structured` 是请求参数，不写入配置。普通搜索默认混合召回并重排；只查本地同时传 `mode=fts` 和 `rerank=false`。证据查询默认就是这组参数，另开 `include_context` 才可能触发 OCR。`mode=auto` 按意图和范围选择通道，可能发送查询，**不是离线开关**；实际选择见 `strategy`，详见[检索协议](MCP-PROTOCOL.md#2-检索范围输出预算与续读)。`local_only` 只用于商品附件查询，不是全局离线开关。

- `snippet_width`（默认 900）控制基础证据窗口及窗口重排输入；滑窗步长约为宽度除以 `window_stride_div`。`display_top_width`（默认 0）比它大时，按最终返回顺序扩展前两条证据，并同步更新引用。新窗口必须保留原有主副窗范围和必要表头，不能通过换块或移走原片段来扩窗。设为 1200 可以多保留一些上下文；不会把额外文字发给重排器，也不会绕过响应字节预算。
- `page_peak_per_channel` 默认关闭。开启后，全文、型号子串和向量各自只计同页最高分，再合计三路分数；同页其余块仍可用于证据定位。`auto` 在不重排时为本次请求开启该策略；开启重排时沿用配置。三个显式模式仍按配置计分。
- `auto` 选中全文且开启重排时，在原重排池基础上再限制为不超过 `max(top_k, 16)` 页；`top_k` 较大时不会因这个上限少取。型号权重和展示窗不因自动选路改变。
- `cand_*` 控制每路召回。重排池取 `max(top_k × rerank_pool_mult, rerank_pool_floor)`；默认 `4 / 24`，`top_k=5` 时最多 24 页，`top_k=10` 时最多 40 页。`file` 或 `files` 限定时另有 `max(top_k × 4, 24)` 上限。不重排时不受重排池限制。恢复旧配置可设为 `8 / 64`。调整前按[评测方法](BENCHMARKS.md#6-测试方法学)比较候选覆盖及降级次数。
- `max_per_doc` 限制同一文件结果数，跨型号比较时可避免单文档占满结果。
- 查询结果按主表清单身份、请求范围和检索参数缓存。向量检索还核对所选分区的清单身份与查询契约；只更新分区或同路径替换同版本号的索引也会失效。查询向量缓存另区分服务地址、模型、输入类型、维度和查询文本。
- `penalty_cover/penalty_toc_rev` 需内容特征才生效；有数值+参数/符号证据或模型原始相关性≥0.9时不罚，不把第1页一概当封面。
- `block_sim_threshold` 仅为旧配置兼容保留，已停用；来源去重只折叠同 MD5 同页，不按标题/型号相似度选最新版。
- **降级结果不缓存**，避免临时故障被固化到 TTL 内。
- `page_max_chars` 是单页/多页/章节的默认文本预算，单次实际预算最高 12000；超出部分通过游标继续，不再静默截断。

`rerank_score` 是相关性信号，不是答案正确率概率。型号身份提示也不能替代原文核对。

## 5. 本地解析与嵌入并发

| 参数 | 作用 | 生效时机 |
|---|---|---|
| `extract_workers` | 同时解析多少份本地文档，包含文本、表格和渲染；默认自动 | 下一轮索引 |
| `ocr_workers` | 整轮索引共享的 OCR 请求通路数，同一 PDF 也可多页并行 | 下一轮索引 |
| `embed_batch` | 每批嵌入请求携带的块数 | 下一轮索引 |
| `embed_workers` | 嵌入请求并发数 | 下一轮索引 |

未手动设置时，`extract_workers` 按当前进程可用逻辑 CPU 数（Python 3.13 的
`os.process_cpu_count()`、可用时的 CPU affinity；否则 `os.cpu_count()`）与 Linux
可读 cgroup v1/v2 CPU quota 取较小值。有限 quota 除以周期后向下取整（不足 1 则 1，
例如 1.5 CPU → 1 进程），自动值限制在 1–32；无法探测则保守使用 1。
当前每文件抽取会持有文本及中间结果，且整轮提取存在内存峰值，暂保留自动和手动 32 上限，避免高核心机器默认开过多进程；待流式入库与资源压测验证后再考虑扩展。
`EXTRACT_WORKERS=auto`、留空或未设置均自动；整数 1–32 是明确手动值。
Web 配置覆盖优先于 .env，重置 Web 覆盖后回到 .env（若 .env 是固定整数，不会变成自动）。
旧部署已有固定的 `EXTRACT_WORKERS=4` 或 Web 覆盖时保持原设置，需自行清除或改为 auto。
每轮索引实际进程数不超过待解析文档数。自动值只是 CPU 并行预算，不估算内存、温度或功耗；
低内存 NAS 可手动降到 1–2，较高性能机器可比较 1–32 的实测吞吐/RSS 后手动选值。
独立的 OCR、嵌入并发不随 CPU 自动值改变。

`extract_workers × ocr_workers` **不是**总 OCR 并发。读页不属于索引 OCR 池；需要约束整台部署时，在所有相关进程启动前设置相同的 `MODEL_MAX_CONCURRENCY`，并让它们共享可写、支持独占文件锁的 `data/` 卷。启用后，入库嵌入、查询向量、重排、远程整页/区域 OCR 共用 `.model-slots/` 中的名额。只在网络调用期间持有，退避和本地解析不占名额，进程退出后由系统释放。不要在运行时删除这些锁文件。不同卷、关闭限流的进程、其他机器和本地 Paddle 服务不受此预算约束。它不是 QPS 限制，也不保证请求公平性。

模型返回的重排编号须是请求位置的完整排列，分数须有限；异常时保留原召回顺序并报 `rerank` 降级。嵌入响应也校验数量、编号、维度、float32 分量及零向量，不缓存或写入不可信结果。

## 6. OCR 与文本提取

- `ocr_backend=local` 使用本机 Paddle 服务；`remote` 使用 OpenAI 兼容视觉接口。地址、模型和提示词属于可调参数，密钥仍只在环境层。
- `ocr_min_chars` 是低文本候选线，不是“低于此值就一定 OCR”的硬规则。
- `ocr_smart_filter` 结合整份文档的低文本分布、连续段、图片、矢量和页面文字位置，证据不足时保留 OCR；关闭后恢复仅按字数触发。
- `min_chars_per_page` 是文档提取质量告警线，不是 OCR 触发线。
- 改变策略不会自动重提取旧文件；需要由用户显式重跑指定文件或索引任务。入库和读页均用原生线框检测表格，不调用曾导致读页进程异常退出的 PyMuPDF 2.2 布局推理。无框表格可能只有原生文字，请核对页图。
- 远程 OCR 必须正常结束。`OCR_TRUNCATED`、`OCR_INVALID_RESPONSE`、`OCR_LOW_QUALITY`、`OCR_EMPTY` 或 `OCR_FAILED` 时保留原生文本并报告告警。质检针对截断、明显重复、乱码和表格文字漂移，不能证明每个符号、条件或数值都正确。
- `table_regions` 默认关闭。启用时按原生 PDF 的表头及词坐标核对数值列；无法确定的行不转表，出现 `TABLE_UNCERTAIN` 时回看页图。不会自动请求表格 OCR。对于明确的 Min/Typ/Max，数值逆序的行不产生结构化事实。启用后若要更新已索引的正文，请按需对指定文件运行 `--only`。
- 独立区域识别只接受指定 PDF、物理页、原件摘要和一个裁剪框，要求 `table_regions=true`、`ocr_backend=remote`、`ocr_min_chars>0`。确认页图允许外发后，设置 `DIGEST` 为检索返回的 `snippet_ref.index_md5`，运行 `python -m backend.table_regions --file '目录/手册.pdf' --page 5 --expected-md5 "$DIGEST" --clip 46 99 566 215`。坐标单位为 **PDF 点**，不是 `/render` 的归一化坐标。仅发送裁剪区一次，用 `Table Recognition:` 识别，返回 Markdown 或拒绝原因，不写索引。合并、未知标签或错列时不自动猜测缺失值。

策略与并发边界见[架构设计](ARCHITECTURE.md#5-索引构建流水线)。

## 7. 运行与排障约束

- 系统不主动、定时探测嵌入、重排或 OCR 服务。状态只反映本地配置、索引和最近一次真实调用。
- 要验证上游能力，应执行一次真实业务查询，并同时检查响应中的 `degraded/notice/warnings`。
- 环境常量改变通常需要重启；检索参数即时生效；索引并发在下一轮任务生效；运行中的池不动态扩缩容。
- 保存配置不等于重建索引。模型、提取策略或语料变化后，按[运维手册](OPERATIONS.md)选择最小必要操作。

### 配置元数据与实际生效

`GET /api/config` 的 `specs` 在原有字段上增加 `source`（override/environment/default）、`effect`（immediate/next_ingest/query_and_ingest/inactive）、`risk`、`deprecated`；枚举的 `choices` 与条件依赖的 `requires` 由服务端给出。解析并发额外返回 `automatic`、`automatic_workers`、`automatic_on_reset`，区分自动推荐、当前有效值和清除运行时覆盖后是否自动。环境指定固定并发时，清除覆盖仍会回到环境指定值；更改部署环境后需重启。已停用的 `block_sim_threshold`、`rerank_rank_weight` 仍接受旧配置，但不影响实际排序，Web 以只读兼容项显示。读页预算有效上限 12000，历史较大值读取/导入时按实际上限归一；OCR backend 新写入仅接受 local/remote；分块重叠必须小于分块最大长度。保存或导入时后端最终校验，不信任前端约束。

注意：配置的内部接口仍遵循原有可信网络部署口径，新增元数据不改变鉴权。服务地址/模型契约变更应确认真实请求目标、已有分区和凭据用途，重建、索引维护另行确认。
