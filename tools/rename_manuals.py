# -*- coding: utf-8 -*-
"""按「立创风格」生成手册重命名方案(**只输出方案,不改文件**)。

    uv run python tools/rename_manuals.py --root /path/to/芯片手册
    # 产出 <root>/../rename_plan.tsv,交给 tools/apply_rename.py 执行

命名目标:`<厂商>_<型号>_<类别>_<描述>_<版本>`,参考立创的
`C126672_姿态传感器-陀螺仪_LSM6DSLTR_规格书.pdf` 形态。

三条原则(2026-11 那批 424 个文件的实际结论):

1. **只改有明确问题的名字。** 含空格、中文与料号粘连、前置文档编号/序号、
   单段里混着描述词、占位符或 git 分支名。已经清晰的纯料号不为"统一风格"而改
   —— 改名要重跑索引,收益低就不做。
2. **版本号原样保留。** `RevM` / `Rev21` / `V1.0` / `V1-0-1` / `V6.1.4` 都照抄,
   只去掉中间空格(`Rev M` → `RevM`)。不做大小写或补零的"规范化"。
3. **厂商名一律保留。** 目录虽已表达厂商,但文件名里的 KEMET / Quectel 仍是
   有效区分信息。只有与型号重复的前缀才剔除。

文档编号(AN0005 / DS-00526)、出版物日期(05042026)、git 分支名(master)、
修饰词(Plus / Preliminary)不进新文件名 —— 它们是来源噪声,不是器件信息。
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend.ingest import parse_meta                  # noqa: E402

VENDORS = {
    "xtx", "tastek", "quectel", "wch", "lierda", "simcom", "fibocom", "espressif",
    "gigadevice", "winbond", "renergy", "invensense", "ilitek", "realtek", "bosch",
    "sensirion", "richtek", "samsung", "murata", "kemet", "tdk", "yageo",
}
DOC_TYPE_MAP = {"ds": "规格书", "datasheet": "规格书"}
LANG_WORDS = {"cn", "en", "zh"}
CATEGORY_ORDER = ["NOR", "NAND", "FLASH"]
DIR_CATEGORY = {"02_存储": "NOR+FLASH"}
NOISE_WORDS = {"plus", "preliminary", "series", "industrial", "grade"}

DOC_NUMBER_RE = re.compile(r"^(?:DS|AN|PB|TN|UG|RM|AP)[-_]?\d{3,}$", re.I)
DATE_RE = re.compile(r"^\d{6,8}$")
VERSION_RE = re.compile(r"(Rev\s*[0-9A-Za-z.]+|V\d+(?:[-_.]\d+)*)", re.I)
SAFE_RE = re.compile(r'[\\/:*?"<>|]')

# 通用文档:文件名里没有料号,继承目录型号会造出不存在的器件(实测 6 个沁恒
# 通用文档被标成 CH592)。这类只能人工登记「厂商_主题_类型」。
GENERIC_META = {
    "沁恒MESH APP管理配网应用手册.pdf": ("WCH", "MESH配网管理", "应用手册"),
    "沁恒低功耗蓝牙MESH软件开发参考手册.pdf": ("WCH", "低功耗蓝牙MESH", "开发参考手册"),
    "WCH蓝牙空中升级（BLE OTA）.PDF": ("WCH", "蓝牙空中升级BLEOTA", "说明"),
    "沁恒低功耗蓝牙软件开发参考手册.PDF": ("WCH", "低功耗蓝牙", "开发参考手册"),
    "I2C接口使用指南.PDF": ("I2C", "接口", "使用指南"),
    "WCH触摸库使用说明.pdf": ("WCH", "触摸库", "使用说明"),
    "WCH触摸应用指南.pdf": ("WCH", "触摸应用", "指南"),
    "CH592评估版说明书.pdf": ("WCH", "CH592评估板", "说明书"),
    "蓝牙芯片的电路及PCB设计的重要注意事项.pdf": ("WCH", "蓝牙芯片电路及PCB设计", "注意事项"),
    "LTE-CAT1-Module-Docs-README.md": ("LTE-CAT1", "模组文档", "README"),
}

# 人工精简:长英文描述译成简短中文。键是**原相对路径**(改名后就不匹配了,
# 下一批要重新登记)。值只写新文件名。
MANUAL_OVERRIDES = {
    "03_无线模块/01-AN0005-EC-CAT1-ECM_RNDIS_PPP-Application-Note_V1.2.pdf":
        "EC-CAT1_ECM_RNDIS_PPP_应用笔记_V1.2.pdf",
    "03_无线模块/FS-MCore-E800系列(AT)快速使用指南_V1.0.pdf":
        "FS-MCore-E800_AT快速使用指南_V1.0.pdf",
    "03_无线模块/M65&M08-R_AT Commands Manual.pdf":
        "M65&M08-R_AT命令手册.pdf",
    "03_无线模块/Tastek-E27-R产品资料/01_基本文档/Tastek LTE-EC71x OpenCPU 死机dump抓取与分析指导文档_V1.0.pdf":
        "LTE-EC71X_OpenCPU_死机dump抓取与分析指导_V1.0.pdf",
    "03_无线模块/Tastek-E27-R产品资料/01_基本文档/Tastek LTE-EC71x Open入门_点亮LED_Rev1.1.pdf":
        "LTE-EC71X_Open入门_点亮LED_Rev1.1.pdf",
    "07_接口与逻辑/FS8025B系列USB的PD和OC快充协议电压诱骗控制器IC.pdf":
        "FS8025B_USB_PD_OC快充诱骗控制器IC.pdf",
    "09_MCU与SoC/DS_HC32F334系列数据手册_Rev1.10.pdf":
        "HC32F334_数据手册_Rev1.10.pdf",
    "09_MCU与SoC/HPM先楫半导体/数据手册/HPM67006400ErrataV24.pdf":
        "HPM67006400_ErrataV24.pdf",
    "09_MCU与SoC/esp-hardware-design-guidelines-zh_CN-master-esp32c3.pdf":
        "esp32c3_硬件设计指南.pdf",
    "10_开发板资料/CH592/EVT/PUB/CH592EVT Evaluation Board Manual.pdf":
        "CH592_评估板手册.pdf",
    "10_开发板资料/CH592/EVT/PUB/CH592评估版说明书.pdf":
        "CH592_评估板说明书.pdf",
    "10_开发板资料/PY32F002BF1xP_START_V2.0/documents/PY32F002BF1xP_START_UserGuide_EN V1.0.pdf":
        "PY32F002BF1xP_START_用户指南_EN_V1.0.pdf",
    "10_开发板资料/PY32F002BF1xP_START_V2.0/documents/PY32F002BF1xP_START_UserGuide_zh-CN V1.0.pdf":
        "PY32F002BF1xP_START_用户指南_zh-CN_V1.0.pdf",
}


def split_version(text: str) -> tuple[str, str]:
    """剥出最后一个版本标记;版本号只去空格,不改大小写或补零。

    版本标记必须**可判定为独立字段**才拆:

    * 前面是分隔符或串首 —— `..._Rev 1.1` / `V1.0.pdf`
    * 前面是中文 —— `原理图设计指南V1-0-1`,中文不会吸收拉丁版本后缀
    * 前面紧贴拉丁字母时**不拆** —— `HPM67006400ErrataV24` 的 `V24` 属于
      文档名(Errata V24),拆成 `Errata_V24` 会让人误以为是独立版本字段
    """
    matches = []
    for m in VERSION_RE.finditer(text):
        if m.start() == 0 or text[m.start() - 1] in " _-.":
            matches.append(m)
        elif "\u4e00" <= text[m.start() - 1] <= "\u9fff":
            matches.append(m)
    version = matches[-1].group(0) if matches else ""
    rest = text
    if version:
        idx = text.rfind(version)
        rest = text[:idx] + text[idx + len(version):]
    return rest.strip(" _-"), version.replace(" ", "")


def tidy(text: str) -> str:
    text = SAFE_RE.sub("", text)
    text = re.sub(r"\s+", "", text)
    text = re.sub(r"[_\-]{2,}", "_", text)
    # 剥掉型号后常见的空括号残留(如「使用指南（EC718PM）」→「使用指南（）」)
    text = re.sub(r"[（(]\s*[）)]", "", text)
    text = re.sub(r"[（(]+$|[）)]+$", "", text)
    # 括号必须成对:不配对的残缺括号会让文件名看起来像被截断。
    # 括号内若是厂商名(如 规格书(Torex)),改成 `_Torex` 保留信息而不是丢弃。
    text = re.sub(r"[（(]([^（()）]+)[）)]$", r"_\1", text)
    text = re.sub(r"[（(]([^（()）]*)$", r"_\1", text)
    text = re.sub(r"^([^（()）]*)[）)]", r"\1", text)
    text = re.sub(r"[_\-]{2,}", "_", text)
    return text.strip("_-")


def pick_model(rel: str, stem: str) -> str:
    """型号优先用 ingest 的结果;`01-Quectel_EG800Z` 这类前缀组合要重找。

    序号(01-)和厂商名会被误当成料号,所以先剥掉再在剩余分段里找料号形态。
    """
    model = parse_meta(rel, "")["model_no"]
    if (re.match(r"^\d{1,3}[-_]", model) or model.lower() in VENDORS
            or model.lower() in DOC_TYPE_MAP or model.lower() in LANG_WORDS):
        working = re.sub(r"^\d{1,3}[-_]", "", stem)
        working = re.sub(r"^\d{6,}[-_]", "", working)
        for part in re.split(r"[-_\s]+", working):
            if (re.fullmatch(r"[A-Za-z]{2,}\d{2,}[A-Za-z0-9\-]*", part)
                    and part.lower() not in VENDORS):
                return part
    return model


def classify_words(rest: str, directory: str) -> tuple[list[str], list[str]]:
    """把剩余分段分成 (类别词, 描述词)。类别词按立创写法合并(NOR+FLASH)。

    SPI / FLASH 在描述段里有实义(LTE-EC71X 的 SPI 开发指导),不能当噪声删;
    只有 02_存储 目录下才作为器件类别处理。
    """
    found, described = [], []
    for token in re.split(r"[_\s]+", rest):
        low, upper = token.lower(), token.upper()
        if low in DOC_TYPE_MAP:
            if DOC_TYPE_MAP[low] not in described:
                described.append(DOC_TYPE_MAP[low])
        elif DOC_NUMBER_RE.match(token) or DATE_RE.match(token) or low in NOISE_WORDS:
            continue                          # 编号/日期/修饰词不进文件名
        elif re.search(r"(?:^|[-_])(?:master|main|dev|release)(?:$|[-_])", low):
            continue                          # git 分支名不进文件名
        elif low in LANG_WORDS:
            continue                          # 语言标记不进文件名
        elif low in VENDORS:
            described.append(token)            # 厂商名保留(用户确认)
        elif any(v in token for v in ("如般微", "如般", "沁恒", "立创")):
            remainder = token                 # 中文厂商名常与描述粘连,剥掉留描述
            for vendor in ("如般微", "如般", "沁恒", "立创"):
                remainder = remainder.replace(vendor, "")
            if remainder:
                described.append(remainder)
        elif upper in CATEGORY_ORDER and pathlib.PurePosixPath(directory).name == "02_存储":
            if upper not in found:
                found.append(upper)
        elif token:
            described.append(token)
    merged = []
    if found:
        ordered = [c for c in CATEGORY_ORDER if c in found]
        if ordered == ["NOR"]:
            ordered = ["NOR", "FLASH"]
        merged.append("+".join(ordered))
    elif pathlib.PurePosixPath(directory).name in DIR_CATEGORY:
        merged.append(DIR_CATEGORY[pathlib.PurePosixPath(directory).name])
    return merged, described


def needs_rename(stem: str) -> bool:
    """只改有明确问题的名字;已清晰的不为"统一风格"而改。"""
    if " " in stem:
        return True
    if re.search(r"[\u4e00-\u9fff]", stem) and re.search(r"[A-Za-z0-9]", stem):
        return True
    if re.match(r"^\d{1,3}[-_](?:AN|DS|PB|TN|UG|RM|AP)\d{3,}", stem, re.I):
        return True
    # `01-Quectel_EG800Z` 这类:序号后紧跟厂商名,parse_meta 会把
    # 「01-Quectel」整段当料号,必须改名才能正确提取。
    head = re.match(r"^\d{1,3}[-_]([A-Za-z]{3,})(?:[-_]|$)", stem)
    if head and head.group(1).lower() in VENDORS:
        return True
    if "-_-" in stem or re.search(r"[-_](?:master|main|dev|release)[-_]", stem, re.I):
        return True
    if len(stem.split("_")) == 1 and re.search(
            r"(?:datasheet|manual|evaluation|errata|preliminary)", stem, re.I):
        return True
    return False


def plan_one(rel: str) -> tuple[str, str] | None:
    path = pathlib.PurePosixPath(rel)
    directory, filename = str(path.parent), path.name
    if rel in MANUAL_OVERRIDES:
        return rel, str(pathlib.PurePosixPath(directory) / MANUAL_OVERRIDES[rel])
    stem, suffix = filename.rsplit(".", 1)
    suffix = "." + suffix

    if re.match(r"^C\d+_", stem):
        return None                            # 立创 C 编号约定已经规范
    parts = stem.split("_")
    pure = (len(parts) == 1 and re.fullmatch(r"[A-Za-z0-9\-+.#()&,]+", stem)
            and not re.search(r"[\u4e00-\u9fff ]", stem)
            and not VERSION_RE.search(stem) and "-_-" not in stem)
    if pure or not needs_rename(stem):
        return None

    model = pick_model(rel, stem)
    if filename in GENERIC_META:
        vendor, topic, kind = GENERIC_META[filename]
        _, version = split_version(stem)
        new_stem = f"{vendor}_{topic}_{kind}" + (f"_{version}" if version else "")
        return rel, str(pathlib.PurePosixPath(directory) / (new_stem + suffix))
    if not model:
        return None

    # 先剥前置序号(01-)、项目号(1018265944-)与段首厂商名,再找型号
    working = stem
    advance = re.match(r"^(\d{1,3})[-_]", working)
    if advance and not re.match(r"^\d{4,}", working):
        working = working[advance.end():]
    project = re.match(r"^(\d{6,})[-_]", working)
    if project:
        working = working[project.end():]

    rest = working.replace(model, " ", 1).strip(" -_")
    rest, version = split_version(rest)
    categories, described = classify_words(rest, directory)

    leading = [d for d in described if d.lower() in VENDORS]
    described = [d for d in described if d.lower() not in VENDORS]
    # 型号前紧邻的厂商名也算品牌前缀;剥掉后不能再残留在 rest 里,
    # 否则会生成 Quectel_01-Quectel_EG800Z 这样的重复前缀。
    head_vendor = re.match(r"^([A-Za-z]{3,})[-_]", working)
    if head_vendor and head_vendor.group(1).lower() in VENDORS:
        vendor = head_vendor.group(1)
        if vendor not in leading:
            leading.insert(0, vendor)
        rest = rest.replace(vendor, " ", 1).strip(" -_")
        described = [d for d in described if d.lower() != vendor.lower()]

    chunks = leading + [model] + categories + described
    # 全局去重:同一段(不区分大小写)只留第一次出现。实测
    # XTX_SPI_NOR_XT25B... 会同时带出厂商与型号两条 XTX。
    pieces, seen = [], set()
    for item in chunks:
        text = tidy(item)
        if not text:
            continue
        low = text.lower()
        if low in seen and not re.fullmatch(r"(?:Rev|V)\d.*", text, re.I):
            continue
        seen.add(low)
        pieces.append(text)
    new_stem = "_".join(pieces)
    if version:
        new_stem = f"{new_stem}_{version}"
    # 只差一个分隔符(- vs _)不改:收益低却要重跑索引
    if new_stem.replace("_", "-") == stem.replace("_", "-") or new_stem == stem:
        return None
    return rel, str(pathlib.PurePosixPath(directory) / (new_stem + suffix))


def collect(root: pathlib.Path) -> list[str]:
    out = []
    for path in sorted(root.rglob("*")):
        if path.is_file() and path.suffix.lower() in (".pdf", ".md"):
            out.append(path.relative_to(root).as_posix())
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description="生成手册重命名方案(不改文件)")
    ap.add_argument("--root", required=True, help="手册库根目录")
    ap.add_argument("--out", default=None,
                    help="方案输出路径(TSV:旧<TAB>新),默认写在根目录同级的 rename_plan.tsv")
    args = ap.parse_args()

    root = pathlib.Path(args.root).resolve()
    if not root.is_dir():
        raise SystemExit(f"目录不存在: {root}")
    files = collect(root)
    rows = [r for r in (plan_one(f) for f in files) if r]
    print(f"共 {len(files)} 个文件;需重命名 {len(rows)} 个;"
          f"保持不变 {len(files) - len(rows)} 个\n")
    for old, new in rows:
        print(f"  {old}\n   → {new}\n")

    targets = [n for _, n in rows]
    dupes = {t for t in targets if targets.count(t) > 1}
    collide = [t for t in targets if t in set(files)]
    if dupes:
        print("!! 目标名内部冲突:", dupes)
    if collide:
        print("!! 与现有文件重名:", collide)
    if dupes or collide:
        raise SystemExit("方案有冲突,先修 plan_one 再执行")

    out = pathlib.Path(args.out) if args.out else root.parent / "rename_plan.tsv"
    out.write_text("\n".join(f"{o}\t{n}" for o, n in rows) + "\n", encoding="utf-8")
    print(f"方案已写入 {out}(下一步:tools/apply_rename.py)")


if __name__ == "__main__":
    main()
