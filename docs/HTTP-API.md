# HTTP API 参考

REST 查询与读取统一使用 `/api/v2/*`，与 MCP 共用 `backend/agent_api.py`。本文列出端点和参数；返回字段、游标、页码、引用与错误语义以[MCP/Agent 协议](MCP-PROTOCOL.md)为准。

旧 `/api/search`、`/api/page`、`/api/pages`、`/api/grep`、`/api/outline`、`/api/files`、`/api/categories` 查询/读取别名已删除。索引、配置、数据包和统计管理接口仍使用各自的 `/api/*` 路径。

## 1. 查询与文档读取

| 方法与路径 | 主要参数 | 用途 |
|---|---|---|
| `GET /api/v2/search` | `query`、`category`、`file`、重复 `files`、`top_k`、`max_per_doc`、`mode`、`rerank`、`structured` | 混合检索；`file` 是字面子串，`files` 是精确文件路径集合；`structured=true` 启用默认关闭的实体桥 |
| `GET /api/v2/grep` | `pattern`、`category`、`file`、`max_hits`、`context`、`flex_separator`、`cursor` | 精确正则检索，按页聚合上下文 |
| `GET /api/v2/page` | `file`、`page`、`max_chars`、`cursor` | 读取单页，支持续读 |
| `GET /api/v2/pages` | `file`、`pages`、`max_chars`、`cursor` | 一次读取最多 50 页，整次共享预算 |
| `GET /api/v2/outline` | `file`、`max_level`、`limit`、`cursor` | 分页目录与 `section_id` |
| `GET /api/v2/section` | `file`、`section_id`、`max_chars`、`cursor` | 读取 Markdown 标题范围或 PDF 书签页范围 |
| `GET /api/v2/files` | `category`、`file`、`model_no`、`kind`、`limit`、`cursor` | 已索引文件元数据分页 |
| `GET /api/v2/categories` | 无 | 已索引类别 |
| `GET /api/v2/status` | 无 | 源文件/索引覆盖与 OCR 最近真实调用 |
| `GET /api/v2/render` | `file`、`page`、`clip`、`max_size` | 本地 PDF 页图 JPEG，不调用模型 |

`file` 是逻辑相对路径：普通手册相对 `PDF_ROOT`，`external/<相对路径>` 相对 `EXTERNAL_ROOT`。两类路径都拒绝绝对路径、`..` 穿越和 symlink 越界。搜索/grep 的 `file` 过滤是字面子串；重复传入的 `files` 是至多 50 个精确路径，可与 `file` 同时限定。`%` 和 `_` 不作为通配符。`render.clip` 在 HTTP 查询中用 JSON 字符串表示，例如 `[0,0,0.5,0.5]`；页图元数据位于 `X-PDF-RAG-Metadata`。

省略 `files` 不限制文件，显式传 `files=` 表示空集合（零命中，不发起检索）；空值与具体路径混传无效。等待同一查询期间若索引或缓存重置，可能返回 HTTP 409 `SEARCH_INVALIDATED`，请重新发起查询。

示例：

```text
GET /api/v2/search?query=QMC6309%20供电电压&file=QMC6309&top_k=3
GET /api/v2/page?file=01_传感器/QMC6309.pdf&page=5&max_chars=8000
```

成功返回 `schema_version=2` 的 JSON；搜索响应包含本次请求的 `timings_ms` 阶段耗时和 `upstream` 调用/重试计数（不含查询正文或凭据）；预期错误为 `{error:{code,message,details}}` 并使用相应 HTTP 状态码。FastAPI 参数类型校验保留标准 422。长结果看 `truncated/next_cursor`，续读时保持其余参数不变。

### Provider 数据源

| 方法与路径 | 主要参数 | 用途 |
|---|---|---|
| `GET /api/providers` | 无 | 查看已注册数据源及启用状态，不访问上游 |
| `GET /api/providers/{provider}/search` | `query`、`limit`（1–30） | 按需搜索商品，保留所有匹配候选 |
| `GET /api/providers/{provider}/products/{product_id}` | 商品 ID | 查询已选商品参数、库存与阶梯价 |
| `GET /api/providers/{provider}/products/{product_id}/documents` | 商品 ID | 列出上游附件及本地商品—手册绑定 |
| `POST /api/providers/{provider}/sync` | `X-Admin-Token` | 同步外部手册命名空间的新增、修改和删除 |
| `POST /api/providers/{provider}/products/{product_id}/import/{document_id}` | `X-Admin-Token` | 下载已列出的特定附件、验证 PDF、持久化商品绑定并定向入库 |

立创功能需在环境中设置 `LCSC_ENABLED=1` 后重启；默认不请求商城。只读查询按用户请求访问上游。下载与同步必须携带管理令牌，并要求 `EXTERNAL_ROOT` 位于可写的独立根目录。导入只接受 Provider 当前返回的附件 ID，不接受任意 URL；原厂外链仅展示，不能经此接口代抓取。导入沿用现有 ingest 锁，任务繁忙时同步接口返回 409。

- 详情中的价格或库存单独查询失败时，保留 `detail`，返回 `price_stock=null` 和 `warnings`；本地绑定不可读时，附件清单仍返回远程附件和 `BINDINGS_UNAVAILABLE`，不会把损坏的绑定文件覆盖为空。
- 附件 ID 由数据源、商品、类型、主机和路径生成；名称或签名变化不影响 ID。导入响应中，`stored` 表示本次新写入 PDF；`indexed=true` 表示已核验并复用现有索引，`ingest_started=true` 表示已启动定向任务，不代表建库已完成。若下载期间有其他任务先启动，返回 `pending_indexing=true`，待任务结束后可再次导入或执行外部同步，不会自动排队。

## 2. 原文件、统计与提取质量

| 方法与路径 | 用途 |
|---|---|
| `GET /api/pdf?file=` | 原文件内联/下载；PDF 可用 `#page=N`，Markdown 按下载处理 |
| `GET /api/health` | 轻量存活探针，不扫描索引或访问上游，供容器健康检查 |
| `GET /api/stats` | 索引文档/块数、类别、历史与向量分区覆盖率 |
| `GET /api/state` | 当前或最近一次索引任务进度 |
| `GET /api/history` | 索引历史 |
| `GET /api/extract/report?limit=` | 逐文档提取质量与低文本告警 |
| `GET /api/ocr/health` | OCR 配置与最近一次真实调用，不主动探测 |

`/api/stats` 与 `/api/v2/status` 用途不同：前者偏索引和向量分区，后者增加源目录覆盖对比。`run_state.json` 的进度不能替代索引数量。

## 3. 配置

| 方法与路径 | 用途 |
|---|---|
| `GET /api/config` | 读取可调参数、默认值、范围和覆盖状态，不含环境密钥 |
| `PUT /api/config` | 保存 `{"values":{...}}` 中的可调参数 |
| `POST /api/config/reset` | 恢复全部或指定项默认值 |

配置类别、优先级和生效时机见[配置说明](CONFIGURATION.md)。

## 4. 索引任务

| 方法与路径 | 用途 |
|---|---|
| `POST /api/ingest?rebuild=` | 启动增量或主表重建任务 |
| `POST /api/ingest/files` | 对 `{"files":[相对路径,...]}` 仅重新处理指定文件，不扫描/删除其他文件 |

这些接口会改变索引，不是只读状态查询。调用前确认目标文件与任务锁，不能当作检索可用性探针。

## 5. 配置与数据包导入导出

| 方法与路径 | 用途 |
|---|---|
| `GET /api/export/config` | 导出可调配置，不含密钥 |
| `POST /api/import/config` | 导入可调配置 |
| `POST /api/export/bundle` | `include_docs`、`include_external`、`level` | 构建数据包；外部来源手册必须单独明确勾选 |
| `GET /api/export/bundles` | 列出数据包 |
| `GET /api/export/download` | 下载数据包 |
| `DELETE /api/export/bundle` | 删除指定数据包，需明确名称 |
| `POST /api/import/inspect` | 导入预检与契约比较 |
| `POST /api/import/bundle` | 执行数据包导入 |

迁移顺序和备份语义见[运维手册](OPERATIONS.md#3-数据包迁移)。

## 6. 管理接口

| 方法与路径 | 用途 |
|---|---|
| `POST /api/admin/restart` | 重启后端，需 `X-Admin-Token` |
| `POST /api/admin/shutdown` | 关闭后端，需 `X-Admin-Token` |

`ADMIN_TOKEN` 留空时管理接口返回 403。令牌只在环境层，不能通过配置接口或数据包传递。
