# 总览页与采样 API

Web 默认 hash 路由 `#/overview` 是只读总览；旧 `#/status`、`#/library`、`#/files` 等仍保留。总览读取 `GET /api/overview`（OpenAPI response schema `Overview`）。

- **不访问上游**：没有商品查询、嵌入、重排或 OCR 调用。Provider 列表仅返回可信已注册来源的名称和启用状态；正常情况下不会访问上游来验证可用性。
- **索引计数**：`indexed.chunks` 来自主表行数；仅分批取 `file` 元数据列算文档数、格式分类（PDF/Markdown），不扫描主表正文或分区向量。 `indexed.health` 只表示主表及 FTS 索引状态，不等同于向量分区健康；详细维护仍用 `/api/v2/status`。
- **源文件数**：仅统计配置中的文档根（内部、默认外部、命名外部）的 PDF/Markdown 逻辑路径，遵循保留目录/路径边界；不读文件内容。源目录不可读、目录命名冲突、扫描到目录逃逸等均不会伪报为空库。 `unindexed_files` 和 `missing_source_files` 只有源和索引文件路径集合都完整时才有值；这两项是路径差集，不是任务剩余数、不包括内容变化。
- **存储**：`storage.source.logical_bytes` 是本次见到的源文件逻辑大小，`storage.index.logical_bytes` 是活动索引内常规文件的逻辑大小（包含旧版本，排除临时重建/导入工作区）；硬链接可拥有多个逻辑路径、物理压缩及稀疏文件可能造成与磁盘真实消耗的差异。运行数据及备份不混入以上两项。按文件系统设备去重返回 `volumes`，只提供逻辑标签、容量和剩余空间；不同根不重复累加磁盘，不能保证文件系统配额/子卷报告同一视角。当容量采样不完整，`volumes_complete=false`。
- **任务状态**：采样首选本地 PID reservation 的存活状态，记录阶段与进程状态不符时返回准备中/中断，`task.active=null` 表示无法确认；未记录值为 null，保留最近实际入库时间。详细任务页读取 `/api/state` 的原有字段，以及新增 `task_active` 与 `current_index_profile`；进度不把上次终态当成新任务，FTS-only 显示 `native_index`，非向量入库。
- **有界采样**：独立进程内 TTL 60 秒，锁合并并发采样。目录遍历的源与索引预算各 100,000 个目录项（非文档也计数），源根至多128、目录深度128、设备至多64；索引文件元数据采样至多 200,000 行、批量1024，每个扫描阶段协作式2秒上限（系统调用阻塞不受 Python 截时保证）。接口不需要前端反复分页请求全库，缓存不会保留 Lance 原生句柄。
- 数量及字节的 `status` 为 `complete`、`partial`、`unavailable`；后者数值为 null，partial 数量为已见到的下界；不同时间的采样过程中真实文件系统可变更，非事务性的监控数值。 `sampled_at` 与 `refresh_after_seconds` 标明新鲜度，HTTP 返回 `Cache-Control: no-store`。UI 在可见时按缓存周期更新，失败保留上次采样并标出错误，不在后台频繁轮询。
- 不返回物理根路径、文档名、模型凭据、具体进程 PID 或自由形式的日志文本；错误用固定中文文案和稳定告警代码。此接口仍依赖既有可信部署/访问控制，不能替代鉴权。

数据管理页先按当前索引 profile 屏蔽不支持的 FTS-only/未知模式向量数据包写操作，配置导入先向后端预检差异，显示变更并等待显式确认，预检 revision 随应用请求发送。后端才是最终执行与权限/兼容性判断者。

独立 Books 通过 `collections` 列出已登记 ID（未启用为空，采样不可用为 null）。不会读取各库索引或字典来计算总览文档数；所有 source/indexed/storage 数值均为主手册库口径。各独立库的文档、块和索引占用在单库状态接口内显示，避免跨库重复计数。
