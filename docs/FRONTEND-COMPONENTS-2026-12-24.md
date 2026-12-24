# 前端组件治理与可扩展图表

基线为已部署 `d3b8999`，从本地主分支新建 `frontend-components-20261224`。继续使用 Vue + Naive UI，仅引入按需 ECharts，不重写业务组件或整个 UI 库。UI 组件库的默认行为和统计口径应分别验证，原则是抽取确有重复的业务组件，而非机械地包装所有控件。

## 本轮改动

- 图表统一组件 `web/src/components/ui/RagChart.vue` 与类型化的 `chartModel.ts` 定义业务数据契约：类别、系列、缺失值、图形类型和当前未完成桶；只有渲染层使用 ECharts。锁定 `echarts@6.1.0` / `vue-echarts@8.4.0`，使用 SVG renderer、按需注册 Line/Bar/Grid/Legend/Tooltip/ARIA，无 CDN、无额外 API 请求。按图表组件异步导入，默认总览的轻量组成条与独立相对大小比较继续使用 CSS，真实覆盖率和任务用 Naive NProgress。手写时序 SVG 和无用自定义 geometry 移除。
- 运行统计按实际时间桶呈现成功/错误堆叠柱及平均耗时折线，null 保持空缺，末桶标进行中；显示 UTC 桶粒度、本地时区、精确表格和既有日志样本数与截断。未重构指标数据库、留存策略或主动采集。分类图使用真实分块数、降序 Top12 和其余，提供占比明细；未对原始文档做前端聚合或扫描。
- 复用 RagStat、RagProgress；数值 null 与零不同，进度不伪造未知；指标用统一 NStatistic，具体布局仍依语义。低复杂度表用 NTable、既有 NDataTable 保留滚动和服务端游标；分区 slug、包 name、历史记录签名与重复序号作为稳定行身份，最近历史在前，兼容旧历史无 task ID 的情况。
- 修正健康卡的 Arrow 活跃数据字节与索引目录逻辑字节不能相减当作存储构成；展示独立度量和碎片代理比值，告警来自后端；全文索引无法读取和明确无索引分别显示。总览“路径覆盖完整”不代表同路径原件版本一致；文件密度注明索引字符、PDF页/Markdown节与启发式复核；融合分和重排分不冒充概率。数据包统一名称/单位，MiB 与 MB 区分。
- 统一中文 locale、共享高风险确认对话框（明确确认才执行，取消/关闭/ESC/离开均不执行）；设置页 float 不再强制两位小数，合法 0.006 可以原样输入和失焦。原有后端范围、校验、授权、配置预检和 revision 保留。输入控件的可访问名称转入 input-props。
- 保留 Naive UI 的短确认、表格、证据卡、CSS Grid 和语义 HTML，继续保留自主表单草稿、配置来源及后端校验；没有机械地把全部组件再包一层。未改动任何后端/API、MCP 工具或 NAS。
- ECharts、Vue ECharts、zrender、tslib 的实际 npm 许可和 Apache NOTICE、附属许可随 `web/public/third-party-charts/` 及构建产物分发。参考 [ECharts 按需引入](https://echarts.apache.org/handbook/en/basics/import/)、[Vue ECharts](https://github.com/ecomfe/vue-echarts)。

## 验证记录

- 云端使用 Node 24.24、锁定 Vue 3.5.40 / Naive UI 2.44.1 / Vite 8.2.0，新增依赖以确切版本锁定，已有运行和开发依赖未升级。106 项 Web Node 测试全通过，Vue 类型检查及正式构建通过。旧 SVG geometry 测试改为真正 ECharts 选项与 null 数据契约测试，新增类别余项、重复历史键和时区粒度等测试。
- Chromium 合成 fixture 分别在 1440/768/360px 实测运行统计 ECharts 的渲染、范围切换、28桶明细；默认总览确证没有请求 ECharts chunk，路径覆盖提示正确。100条重复时间历史保持全部显示、最新在前、空分区不显示100%，向量卡仍在历史上方。索引健康未知时没有伪造 0% 进度，错误的存储构成图已移除。实际前端设置控件初始 0.006 focus/blur 不改值，录入 0.007 不舍入；风险保存取消、草稿离开取消及确认均验证，零写请求、零浏览器外部请求和页面脚本异常。本轮未调用真实 NAS 或模型接口。
- 构建后的公共壳层理论 gzip 约 106.4 KiB；总览首次依赖约 127.9 KiB（旧约 108.4 KiB，增加来自通用确认和统计组件，不包含 ECharts）；图表异步 chunk 约 185.3 KiB gzip，仅访问手册统计或运行统计时获取。所有 JS/CSS 约 1,575,442 B raw / 503.8 KiB gzip。单独图表 chunk 的 minified raw 超过 Vite 500 kB 提示阈值，已单独按需加载，暂不做多余的图表分包/禁用告警。上述为已生成资源的逐文件 gzip 估算，并非真实 NAS 网络测速。
- 后端源码和契约均未修改，基线后端 960 项（957通过、3 Windows 专属跳过）已在上一轮执行；本轮没有重复重跑 Python 全量。后续若需要新的多维统计或真实历史容量组成，应先定义后端口径及采集成本，不在浏览器推断未观测数据。
