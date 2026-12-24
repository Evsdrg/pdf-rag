# Books 独立物理量辅助索引（Opt-in）

这是对 Books 本地词法检索的**显式数值约束辅助**。不替换默认 Books、旧 Datasheet 检索，不自动识别用户自然语言中的物理量，不使用图、OCR、嵌入、重排模型或外部请求。此处的工作是定位明确文字中的量值证据，不验证器件真实性、测量条件、标准适用性或工程选型安全。

## 建立、使用及回退

先按 [Books Collection](BOOKS-COLLECTION.md) 建好索引。量值侧车应使用专用绝对路径，父目录已存在，不得在 Books 索引或原件根下，不得指向其他集合、其他种类侧车、符号链接、原库或无关文件。构建过程固定只读源库快照，单独暂存 SQLite、检查完整性和源 identity 后原子发布；失败保留已有版本。

```bash
REG=/absolute/path/to/books-registry.json
Q=/absolute/dedicated/path/books-quantity.sqlite

uv run --frozen python -m backend.books_quantity \
  --registry "$REG" --collection books --sidecar "$Q" build
# 无显式约束：调用 Books.search，结果结构不改变，不需要侧车。
uv run --frozen python -m backend.books_quantity \
  --registry "$REG" --collection books search "voltage"
# 数值约束：转换为原词法候选中的明确证据，未知项独立返回。
uv run --frozen python -m backend.books_quantity \
  --registry "$REG" --collection books --sidecar "$Q" \
  search "voltage" --concept voltage --op eq --value 5 --unit V --top-k 8
# 闭区间要求整个报告区间处于 3–5 V；显式核验原件。
uv run --frozen python -m backend.books_quantity \
  --registry "$REG" --collection books --sidecar "$Q" \
  search "voltage" --concept voltage --op between --value 3 --upper 5 --unit V \
  --root local --verify-original
```

root/source/category/source_category/file/doc_id 的范围由 Books 原始查询执行，并在每个候选及最终返回时重新校验。不要提供未配置的 root；未知 source/分类交集返回无结果，不扩大范围。默认从相同 query 的 Books 词法前 50 个候选中查找（仍受当前索引 candidate_pool 和 Books 50 上限约束），可以用 `--pool` 指定有界候选深度；`--top-k` 和 `--max-per-doc` 控制两个结果组的总数/每文档数量。若词法没有 seed，侧车绝不全库另找答案。旧侧车遇到源数据库/contract/generation/identity 改变会拒绝；重建或明确取消量值约束回退 Books。

Python:

```python
from backend import books, books_quantity

c = books.load_collection("/your/registry.json", "books")
books_quantity.build(c, "/your/books-quantity.sqlite")
result = books_quantity.search(
    c, "/your/books-quantity.sqlite", "voltage",
    {"concept":"voltage","op":"eq","value":"5","unit":"V"},
    top_k=8, source="local"
)
# 不传 request（或 None），即原 Books.search，不读取侧车。
base = books_quantity.search(c, None, "voltage", top_k=8)
```

## 数值契约

显式 request 的必需字段：concept、op、value、unit；between 还需 upper。数字用十进制字符串（Python API 亦接收 Decimal），不接收浮点数/布尔值或 NaN、Infinity。支持符号（包括 Unicode minus）与简单科学计数表示；比较时为准确 Decimal 而非浮点近似。

| Concept | 支持单位示例（精确大小写） |
|---|---|
| voltage | V, mV, kV, MV, µV/μV |
| current | A, mA, nA, kA, µA/μA |
| power | W, mW, kW, MW, µW/μW |
| length | m, mm, cm, km, µm/μm, nm |
| mass | kg, g, mg |
| time | s, ms, ns, µs/μs, min, h |
| frequency | Hz, kHz, MHz, GHz, mHz |
| resistance | Ω/Ω, kΩ/kΩ, MΩ/MΩ |
| pressure | Pa, kPa, MPa, µPa/μPa |
| temperature | K（未支持 °C / °F 或温差） |
| speed | m/s, km/s |

只在兼容量纲间按白名单精确倍数转换。mV 与 MV 不相同，未知单位、单位不兼容、拼错大小写、未知概念和非法区间均报错；不会退化为无约束匹配。

op：eq、lt、le、gt、ge、between（包含端点）。文本报告的标量是退化闭区间；源范围如 -3–-1 V，则整个区间均需满足约束。eq 只认可单值精确相等；between 是整个范围包含于请求范围，不是相交、不表示至少一个可能的工作点。值的公差、近似、复合量纲、带偏移转换、任意文本式计算尚未实现。

## 结果语义

- `matches`：在现行同版本 Books 索引中重新定位，并对原候选 text 的字面 span、归一化数值和 sidecar 记录进行一致性校验；每项 quantity_status=literal_match、quantity_spans 含原文字符偏移、literal、概念以及归一后上下限和 SI 单位，保留原 block_id/version_id/locator/text。排名为字面匹配优先，组内仍保持原词法顺序，lexical_rank 保留原排名。
- `unknown`：语法未识别、量纲/单位/关联不明确、不完整等，独立于 matches 且**绝不表示满足数值限制**。它们是人工核对的线索，即使某条实际上相关也不自动断言。
- `diagnostics.mismatch`：只在文段中的全部已知概念字面出现都被有限语法覆盖且没有满足的量值时计入，不返回为 matches。语法覆盖不等于语义完备（隐含量、未知别名仍可能遗漏）。
- `candidate_limit`、match_count、unknown_count、诊断都只描述有界词法候选。不是整库所有匹配数。unknown 使用剩余结果名额，不能挤掉明确匹配。无匹配不是证明整库没有相应量值。
- 默认 matches 的源状态仍为 stat_match_unverified，与 Books 一致，表示当前索引预览，**不是原件已核验**。引用前使用原有 Books read_block 或 MCP books_read。可显式 `--verify-original`（Python verify_original=True）逐个回读候选原件校验 SHA/Locator，失败跳过并统计；仅核验 matches，不核验 unknown。此选项可能较慢（长 PDF/EPUB 需重读），严格预算仍在词法候选上限内。
- retrieval_only=true：即使原件已验证，也只能证实文字真的存在，不可把表述指向未说明的设备、工况、时间或特定主体。

## 安全边界和已知局限

当前仅有限英文概念/句法，如直接的 `Voltage: 5 V` / `voltage is 5 V`，不会把附近的其他数字视作概念数值。规则检查明确局部否定、条件、近似、典型/额定、复合量纲尾部、多个替代值等；未做全面自然语言解析，跨句、跨表格、OCR 丢字符、中文概念语法、关系/主体/单位继承、工作温度/额定与绝对最大值等不受完整覆盖保证。数值约束不是工程真值过滤器，禁止将关键词邻近或 regex 命中当作器件参数保证。

默认 build 限制 50,000 源块（最多 200,000，超限拒绝），最多 1,000,000 量值记录，每块每概念最多 64 个明确值；只存 ID、概念、数值、位置，不重复存正文。源状态过期或缺失时拒绝整次构建，保留旧侧车，避免静默漏索引。更大或不同类型文献需按场景验证召回、误报、缺漏、版本和资源峰值。当前独立臂的研究结果支持明确 quantity 辅助，在真实文档复杂句法上改进有限；不是默认启用的依据。

## 测试

```bash
uv run --frozen --group test python -X dev -W error::ResourceWarning -W error::FutureWarning \
  -m unittest -v tests.books.test_lexical_evidence
```

测试使用本地合成 Books 文档，实际 CLI、来源约束、单位大小写、signed/range、条件/否定、未知/直接证据组、原件回读、源变更、过期侧车、失败构建原子保留和无网络。没有线上模型或真实用户数据。
