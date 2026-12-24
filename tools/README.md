# 工具入口与执行边界

所有命令从仓库根目录执行。`tools/` 同时包含只读验证和会写索引的维护脚本，
不能因为脚本在工具目录里就批量运行。安装/启动见[部署指南](../DEPLOY.md)，
索引维护见[运维手册](../docs/OPERATIONS.md)。

## 检索与证据验证

| 入口 | 用途 | 模型/网络与写入边界 |
|---|---|---|
| `../eval_retrieval.py` | 历史55题检索对照，支持默认/结构化方案 | 默认mixed+rerank会调用模型；`--mode fts --no-rerank`不走模型。不是默认断网工具 |
| `eval_relations.py` | 关系证据集v2；支持标注校验及历史v1重放 | 内部封锁socket，只允许本地FTS/无重排；只读索引 |
| `migrate_relations.py` | v2 关系题的改名重定位与逐题复核清单 | 显式本地 LanceDB 快照，只读、断网；只新建输出文件和清单，不加载部署配置 |
| `eval_evidence_efficiency.py` | 冻结20题的来源、行绑定、补查、紧凑输出分项验证 | 内部封锁socket，只读索引；研究原型不接入生产API |
| `eval_evidence_protocol_cost.py` | 正式序列化/分页与按需详情成本情境 | 内部封锁socket；正文为索引Reader替身，不调用OCR；不是实际模型token计量 |
| `prepare_evidence_answer_trial.py` | 离线生成4题×两组回答对照输入 | 只有prepare入口，无模型发送代码；同名文件拒绝覆盖 |
| `bench_structured_latency.py` | 27关系题+旧55题的实体真实冷建、快照恢复、热态默认/结构化与可选重排替身对照 | 内部封锁socket，只读FTS；冷建/恢复在独立临时目录测量，不删真实快照；结果缓存关闭，替身分数不评价模型质量 |
| `bench_logic.py` | 逻辑性能：现有向量与确定性本地重排替身 | 不调用模型；向量检索使用现有分区，只读；需要断网保护时用独立进程额外封锁socket |
| `check_docs.py` | 跟踪Markdown相对链接与确定形态敏感信息检查 | 不访问外链，不修改文件；启发式扫描不是完备的密钥审计 |
| `timing_report.py` | 汇总日志中的 `retrieval_timing` 记录，输出阶段与总体 p50/p95 | 只读本地日志，不连服务、不调用模型；默认排除结果缓存命中 |

### 安全的收尾检查

```bash
.venv/bin/python -m unittest discover -s tests -t .
.venv/bin/python tools/check_docs.py
git diff --check
```

以上不需要运行模型实验或索引任务。测试使用临时夹具/替身并隔离运行设置；
不要为执行检查安装或升级依赖，也不要把历史测试通过状态当作当前检查结果。

### 显式选择离线实验

```bash
# 只检查标注；不执行检索或模型请求
.venv/bin/python tools/eval_relations.py --validate-only

# 输出只留本地；目录由调用者新建，不能与已有冻结实验混用
work=$(mktemp -d)
.venv/bin/python tools/eval_evidence_efficiency.py --variant compact --json "$work/metrics.json"
.venv/bin/python tools/eval_evidence_protocol_cost.py --json "$work/protocol-cost.json"
```

这些命令会读取现有本地索引并写指定结果文件，不会运行ingest。结果可能包含手册片段、
短表行或来源引用，不提交、不上传。重新跑分不应覆盖已有证据或重新生成冻结标注来追分。

### 检索计分与展示窗口对照

```bash
# 当前索引，每组独立进程，不改 settings.json，不传手册或查询给模型
work=$(mktemp -d)
uv run python eval_retrieval.py --mode fts --no-rerank --no-page-peak-per-channel --display-top-width 0 --json "$work/base.json"
uv run python eval_retrieval.py --mode fts --no-rerank --page-peak-per-channel --display-top-width 0 --json "$work/peak.json"
# 第三组只提高型号子串召回的权重，检查通用词命中是否挤掉指定型号
uv run python eval_retrieval.py --mode fts --no-rerank --page-peak-per-channel --substring-bonus-rank 0 --display-top-width 0 --json "$work/peak-model.json"
```

`--display-top-width 1200` 可单独对照前两条展示扩窗；`--legacy-snippet` 只用代表块的前 400 字符评分，不改重排输入。重排池比较用 `--rerank-pool-mult 4 --rerank-pool-floor 24` 和 `--rerank-pool-mult 8 --rerank-pool-floor 64`。**只有启用重排时池大小才有效；省略 `--no-rerank` 会发送候选正文；使用 `mixed` 或 `vector` 会发送查询。**

`--dataset <path>` 选择同样包含 `query/expect/must_contain` 的 JSON 题集。`--mode auto` 逐题决定检索方式，`--rerank` / `--no-rerank` 可强制覆盖。自动策略可能发送查询，即使传了 `--no-rerank`。`records[].strategy` 是生效路径，`effective_tuning` 为检索预算和权重，`result_bytes` 为底层命中列表的 JSON 字节量，并非完整 MCP 消息或 token。先用获准的独立题库与分区，不要把私有库当作多供应商评测的输入。

不传的调参选项沿用当前配置。JSON 的 `tuning` 记录生效值，`records` 含逐题的 `candidates` 和 `search_ms`。`timing.total_ms` 汇总检索 p50、p95 和最大值，含首查，不含评分阶段的整页核对。评测关闭结果缓存，但不强制清空查询向量缓存。对照须保持同一索引、题集及其它参数，并同时检查 `degraded_queries` 和 `timing.upstream`。

### 关系题随手册改名迁移（仅 v2）

索引 `uid` 包含路径。迁移只接受本地、已存在的 LanceDB 目录（里面有 `chunks.lance`），
不读取或改写原件，不修改源题集。旧版 v1 仍用评测器重放，不自动补造 v2 审校信息。

```bash
work=$(mktemp -d)
old=/path/to/trusted-snapshot
new=/path/to/renamed-snapshot
.venv/bin/python tools/migrate_relations.py --dataset eval_relations.json \
  --trusted-old-index "$old" --index "$new" \
  --output "$work/relocated.json" --review "$work/review.json"
# 仅退出 0 且检查清单后，针对目标快照重新做正式校验
DB_PATH="$new" .venv/bin/python tools/eval_relations.py --dataset "$work/relocated.json" --validate-only
```

- `--trusted-old-index` 是操作者确认与旧标注一致的快照。先对旧题做正式校验，按旧路径、UID、原件 MD5、型号、物理页和原偏移核对旧块。旧反例未标 UID 时，必须在旧文件指定页中唯一定位到含全部反例字面的块。不要把改名后的库当成旧库。
- 改名前可把两个索引参数都指向同一份可信旧快照，先生成带 `evidence.chunk_sha256` 的新副本。该值是**完整索引块正文**原样 UTF-8 的 SHA-256（小写十六进制），不归一化空白、换行或大小写。以后以此副本为 `--dataset` 可省略旧库。
- 新库中只按 `index_md5 + model_no + 物理页（从 1 开始）+ chunk_sha256` 唯一重定位。重复路径副本、同页重复块、正文或切块改变都不能由排名或字面近似决定。原 UID、MD5、偏移、参数、值、条件、错值、身份词、来源策略及反例仍接受正式校验；辅助摘要不能替代 UID，隔离题不解禁。
- **没有旧摘要也没有可信快照**时，省略 `--trusted-old-index` 只列可核对的候选。即使新 UID 未变也不回填摘要。逐题查看 `review.json` 的 `old_errors`、`targets/forbidden_variants` 中的 `reason/candidates` 及 `validation_errors`。任一项未决则整题保留原标注；带 `migration_pending_review` 的草稿不能评分。须找回可信快照重跑，或逐题回查原文和审校记录，另存人工审定的 v2 文件再校验，不可只删除标志。
- `--output` 和 `--review` 必须是索引目录外两个不同的新文件。退出码 `0` 表示全部通过锚点与字面校验（非语义确认），`1` 表示已输出待复核草稿及清单，`2` 表示参数、输入或写入失败。清单含库内路径和摘要，应仅在本地保留。

## 当前研究状态

证据效率研究按**离线验证收尾**。真实回答模型的8次对照请求尚未执行，既有本地输入保留；
准备工具和绿色测试不能证明最终答案准确率或实际token节省。随后`78eeacb`经明确授权完成
可回滚服务升级，仅部署已实现的检索/延迟修复，实体桥仍默认关闭，研究原型未接入API。
部署验收与较大索引冷建代价见[评测记录 §4.20](../docs/BENCHMARKS.md#420-授权部署验收与实际规模冷建2026-11-01)。未推送远端仓库。

- 当前已实现的可选检索能力：[SAG结构化检索](../docs/SAG-STRUCTURED-RETRIEVAL.md)。
- 分项结果、负结果与成本：[证据效率验证](../docs/EVIDENCE-EFFICIENCY-VALIDATION.md)。
- 尚未执行的回答模型对照与判分规则：[离线冻结规范](../docs/EVIDENCE-ANSWER-TRIAL.md)。
- 历史质量/性能对照：[评测记录](../docs/BENCHMARKS.md)。

`backend/evidence_probe.py` 仅由研究工具和测试使用；它不增加MCP工具，不改变生产API/schema。
对照输入的外发、回答模型选择、真实usage测量都需要新的明确安排，不因仓库整理自动开始。

## 索引、数据包及交付维护

`reembed_index.py`、`build_vec_index.py`、`compact_index.py`、`migrate_vec_partition.py`
与增量/重建索引属于写入维护，不是测试收尾动作。数据包导入/导出和交付构建也应先查看
[运维手册](../docs/OPERATIONS.md)、[向量分区](../docs/VECTOR-PARTITION.md)及各脚本参数。
保留唯一备份、手册、运行数据和冻结实验产物，不执行通配清理。

`compact_index.py` 同时整理主表与当前向量分区（膨胀几乎都在分区里）。

## 手册命名与定向重提取

手册库的命名会直接影响型号提取：`parse_meta()` 以文件名为主路径，过于不规范的名字
只能靠重命名解决，无限制扩正则会让提取变慢且更难维护。

```bash
# 1) 生成方案（只输出 TSV，不改文件）；先看清单再决定
uv run python tools/rename_manuals.py --root /path/to/芯片手册
# 2) 演练：校验源齐全/目标不冲突，产出改名清单与回滚脚本
uv run python tools/apply_rename.py --root /path/to/芯片手册 \
    --plan /path/to/rename_plan.tsv --backup /path/to/_backup/rename-YYYYMMDD
# 3) 确认后真正改名
uv run python tools/apply_rename.py ... --execute
# 4) 按清单定向重提取（不要用 shell 展开路径，含空格会退化成全量重建）
uv run python tools/reingest_files.py --list affected_files.txt
```

回滚使用备份目录内生成的跨平台 Python 回滚脚本 `rollback.py`，例如在项目根目录运行 `uv run --frozen python <备份目录>/rollback.py`；Windows PowerShell 给含空格的脚本路径加引号。原有 Bash `rollback.sh` 保留给 Linux 既有工作流。回滚前暂停索引写入、先核对清单与原件版本，不直接覆盖其他文件。

命名约定：`<厂商>_<型号>_<类别>_<描述>_<版本>`，参考立创的
`C126672_姿态传感器-陀螺仪_LSM6DSLTR_规格书.pdf`。版本号原样保留（`RevM`、`V1.0`、
`V1-0-1`），只去空格；厂商名一律保留。只改有明确问题的名字，已清晰的纯料号不动。

## 纯图像 PDF 的补录

没有文本层的扫描件会被提取流程判为「无文本」跳过，索引里没有它的行，状态里表现为
`FILES_SKIPPED`。这类文件要先由 OCR 服务拿到逐页文本，再单独写入：

```bash
uv run python tools/ingest_ocr_text.py --file "07_接口与逻辑/xxx.pdf" \
    --pages ocr_pages.json --md5-file ocr_md5.txt --dry-run
# 核对页数与型号无误后去掉 --dry-run
```

只覆盖这一个文件的行（按 `file` 先删后插），不影响其它文件。OCR 调用本身不在本脚本内
——它不主动访问上游，输入必须是你已经拿到的识别结果。
