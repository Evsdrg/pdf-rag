# 数据源插件：能力、部署配置、归档命名空间

数据源插件由服务端受信任代码显式注册（`backend/providers/registry.py`），不从网页载入任意插件、脚本或 URL。前端只根据 `/api/providers` 返回的注册名称、启用状态和能力展示入口；没有显式 `archive` 能力的源不能执行归档预览或选择目录，没有 import/download 能力不能执行对应写/下载操作。启用状态不代表已主动联网探测。独立 Books Collection 不采用商品/商城模型。

## 立创运行预算

以下参数由部署环境或 `.env` 提供，重启生效，独立于 Embedding/Rerank HTTP 参数和网页 `settings.json`。未配置或留空使用默认值；越界、NaN、非整数重试/并发等在服务启动阶段明确拒绝，禁用源也不 silently 回退错误配置。不发送实际网络请求来验证配置。

| 环境变量 | 默认 | 允许范围 | 说明 |
|---|---:|---:|---|
| LCSC_ENABLED | 0 | 0/1 | 默认关闭在线查询；本地已关联附件仍可查看/重试入库 |
| LCSC_TIMEOUT_SECONDS | 8 | 1–120 秒 | 单次 HTTP 请求超时（不等于整个重试总截止时间） |
| LCSC_RETRIES | 2 | 0–5 | 失败重试次数，不含首个请求 |
| LCSC_BACKOFF_SECONDS | 0.2 | 0–5 秒 | 指数退避基数；现有单次退避仍硬封顶 2s |
| LCSC_COOLDOWN_SECONDS | 20 | 1–300 秒 | WAF 203 触发共享冷却；429 的现有 Retry-After 解析保留 |
| LCSC_MAX_CONCURRENCY | 3 | 1–8 | 同一 LCSCClient 同时接收响应数；流式附件在响应关闭前持有 slot |
| LCSC_IDENTITY_CACHE_TTL_SECONDS | 300 | 0–3600 秒 | 商品身份缓存；0 表示不保留跨请求缓存 |
| LCSC_DETAIL_CACHE_TTL_SECONDS | 1800 | 0–86400 秒 | 商品详情与分类/属性缓存 |
| LCSC_PRICE_STOCK_CACHE_TTL_SECONDS | 300 | 0–3600 秒 | 价格、库存缓存，优先保持较短 |
| LCSC_ATTACHMENT_CACHE_TTL_SECONDS | 120 | 0–1800 秒 | 稳定附件列表缓存，签名/不完整列表已有不缓存规则 |
| LCSC_CACHE_MAX_ENTRIES | 512 | 1–4096 | 各身份/详情/价库/附件 LRU 最大条目；分类树固定 1 项，facet 上限32 |

低资源部署建议先保留默认，若频繁限流先降低并发，不为追求吞吐扩大重试次数。上游域名白名单、HTTPS/同 host 跳转、公开原厂 DNS/IP/TLS 保护、分页上限及外部文件大小上限继续强制执行；不开放任意 host。原厂外链采用独立匿名下载器，其重定向、响应体和总截止时间保护不受上述商城 HTTP 参数影响。文件下载仍有全局的 2 路大响应保护，不把 LCSC 每客户端并发等同于本地多任务入库并发。

## 归档与兼容

- `archive` 是独立能力。插件必须明确实现 `validate_attachment_url()`（基础类默认拒绝且不广告下载、导入能力；真实网络 I/O 要在每跳校验）、`archive_metadata()`、可选 `archive_class_levels()` 与历史路径钩子。归档插件不必实现旧固定布局的 import_paths；只有非归档固定布局适配器需要它。通用层只接受源自己的附件 ID，重新列出后确认 URL，不从前端接受 URL。
- `classification=provider` 表示按当前附件数据源分类；旧值 `lcsc` 继续作为兼容值。预设分类每行的 `catalog_provider` 与 `catalog_ids` 联合限定来源，省略 provider **固定指向旧立创命名空间**，不是首个可用源；不同源可复用相同数值分类号。显式预设仍可手动选用。
- 人工商品修正每行的 `provider` 与 `product_id` 联合匹配，省略依然仅绑定旧立创编号。只有立创 C 号兼容大小写，其他源 opaque ID 必须用其服务端返回的规范编号精确匹配。旧索引 `c_id` 永远只表示立创编号，不会被其他提供商的 C 开头编号污染。新源身份由 `source_bindings.json` 的 provider + external_id 表示。
- `POST /api/admin/archive/directories` 可显式传 `provider` 以查询选定源分类，省略仍使用旧立创来源；原有管理员鉴权、路径约束不变。前端在已注册源间选择，不猜分类归属。默认旧命名空间写盘省略新增字段以便旧规则安全回滚；使用新来源/新 classification 值之前应备份规则，旧版本无法解析新语义。
- 单附件 import 响应保留 `product_id` 为适配器已规范化的编号；若与请求原始编号不同，新增 `requested_product_id` 回显原始编号，让浏览器/pi 按后端规范化契约核对，不把所有 source ID 强行转大小写。旧服务无此字段时客户端保留立创大小写的历史兼容判断。
- 现有立创目录与旧文件复用不搬迁、不重新命名；只有新源新增归档规则能力。尚不自动发现第三方插件、不实现任意格式来源下载，不将非立创的分类/标识符强制转成数值分类或 C 号。

## 插件目录 WebUI

「插件」页面通过 `GET /api/providers/plugins` 列出服务端实际注册的适配器（包括未启用的适配器），显示名称、网站、能力、启用状态及明确公开的数值部署参数。不会向网站发起探测、执行检索、扫描本地库，也不会返回凭据或任意构造参数。启用状态不代表网站当前在线。

当前内置网站适配器只有立创商城（`lcsc`）。Books 知识库、原件存放来源及曾调研的资源网站不属于已安装插件；后续接入新网站时，为该网站注册独立的 `ProviderSpec`，可提供 `display_name`、`website` 和 `description` 元数据。注册的插件即使没有公开元数据也会显示，不推断网站信息。原有数据源页面继续负责已声明的查询、同步和手册归档操作。
