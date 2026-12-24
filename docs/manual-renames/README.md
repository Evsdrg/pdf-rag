# 手册重命名记录

每个 `YYYYMMDD.tsv` 是一次实际执行过的改名方案，格式为 `旧相对路径<TAB>新相对路径`，
路径相对手册库根目录。

保留它们的原因：索引里的 `file` 字段就是相对路径，改名后旧路径会从索引里消失。
需要回溯"某个型号为什么查不到""这条引用原来指向哪个文件"时，只有这份映射能对上。
`tools/apply_rename.py` 的 `rollback.sh` 是逆序执行同一份映射，也可以直接用它反推。

## 20261125

76 个文件，NAS 手册库（424 个文件）。按立创风格规整为
`<厂商>_<型号>_<类别>_<描述>_<版本>`。执行时逐文件校验 SHA256，改名后 76/76
重新入库零错误。回滚脚本在 NAS 的 `_backup/rename-20261125/rollback.sh`。

这批暴露的命名形态已经固化成 `tools/rename_manuals.py` 的规则和
`tests/evaluation/test_path_tools.py` 的用例。

## 新增一批时的做法

```bash
uv run python tools/rename_manuals.py --root <手册库根>
# 逐条看方案,过长/生硬的英文描述手工登记到 MANUAL_OVERRIDES
uv run python tools/apply_rename.py --root <手册库根> \
    --plan <方案.tsv> --backup <手册库根>/../_backup/rename-YYYYMMDD
uv run python tools/apply_rename.py ... --execute
uv run python tools/reingest_files.py --list affected_files.txt
```

方案确认无误后把同一份 TSV 复制到本目录，命名成执行当天的日期。
