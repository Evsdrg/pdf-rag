import argparse
import hashlib
import json
import multiprocessing
import os
import re
import sys
import tempfile
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor, as_completed
from datetime import datetime
from pathlib import Path

import pymupdf as fitz
import httpx
import lancedb
import pyarrow as pa

from . import config
from . import doc_utils
from . import ingest_lock
from . import library
from . import ocr_policy
from . import ocr_queue
from . import vecstore

# 分块与 OCR 阈值统一由 config 提供,便于前端调整(见 config.SPECS「文档提取」组)
C_ID_RE = re.compile(r"^C\d+")
# 文档类型词:文件名不含 C 编号约定时,若 model_no 命中这些词则视为无效型号
DOC_TYPE_WORDS = ("规格书", "手册", "指南", "说明书", "原理图", "参考", "用户", "快速", "使用")

MB = 1024 * 1024


# ---------- 文件扫描 ----------

def iter_pdfs(root: str, *, exclude: tuple[str, ...] = ()):
    excluded = tuple(os.path.realpath(path) for path in exclude)
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in config.SKIP_DIRS and
                       not any(os.path.commonpath((os.path.realpath(os.path.join(dirpath, d)), item)) == item
                               for item in excluded)]
        for fn in filenames:
            if fn.lower().endswith((".pdf",) + doc_utils.MD_SUFFIXES):
                full = os.path.join(dirpath, fn)
                # 归一为正斜杠:索引里的路径会被 bundle 导出、eval 断言、客户端
                # 引用,必须与平台无关。eval_queries.json 里 43/55 条 expect 曾是
                # Windows 反斜杠路径(早期在 Windows 上建索引),Linux 侧全部失配。
                rel = os.path.relpath(full, root).replace(os.sep, "/")
                yield full, rel


def source_files() -> dict[str, str]:
    """扫描两个明确的数据根,并为外部来源保留稳定命名空间。"""
    doc_utils.source_roots()
    files = {}
    for full, rel in iter_pdfs(config.PDF_ROOT):
        if rel == "external" or rel.startswith("external/"):
            raise ValueError(doc_utils.RESERVED_SOURCE_ERROR)
        files[rel] = full
    for full, rel in iter_pdfs(config.EXTERNAL_ROOT):
        files[doc_utils.EXTERNAL_FILE_PREFIX + rel] = full
    return files


def source_root(rel: str) -> str:
    return config.EXTERNAL_ROOT if rel.replace("\\", "/").startswith(doc_utils.EXTERNAL_FILE_PREFIX) else config.PDF_ROOT


def file_md5(path: str) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(MB), b""):
            h.update(chunk)
    return h.hexdigest()


# ---------- 元数据解析 ----------

def parse_version(stem: str) -> str:
    """从文件名提取版本号:V1.9 / V1.2.0 / RevD,无则空"""
    m = re.search(r"[Vv](\d+(?:\.\d+)*)", stem)
    if m:
        return m.group(1)
    m = re.search(r"Rev\.?\s*([A-Za-z]+)", stem)
    if m:
        return m.group(1).upper()
    return ""


# 版本号形态(V1.0 / V6.1.4 / 1.2.0 / revD 之类),不是型号
_VER_LIKE_RE = re.compile(r"^[VvRr]?[Ee]?[Vv]?\.?\s*\d+([._\-]\d+)*[A-Za-z]?$")


def _is_part_like(s: str) -> bool:
    """判断一个分段是否像料号。

    料号的共同特征:纯 ASCII、同时含字母与数字、且不是版本号。
    单看"含数字"会把 V1.0 / V6.1.4 这类版本段误当型号(实测踩过);
    不限 ASCII 则会把中文描述段(如 "4G系列")当型号。

    先 strip:实测 `..._V1.1 .pdf` 的分段是 `"V1.1 "`(带尾空格),而
    `_VER_LIKE_RE` 的 `$` 不匹配尾随空格,版本号因此被当成型号写进索引。
    """
    s = s.strip()
    if not s or not s.isascii():
        return False
    if not (re.search(r"[A-Za-z]", s) and re.search(r"\d", s)):
        return False
    if _VER_LIKE_RE.match(s):
        return False
    return not any(w in s for w in DOC_TYPE_WORDS)


def _pick_model(parts: list[str]) -> str:
    """从文件名分段里挑型号。找不到合格候选时返回空串 —— 宁可不填,也不填错。

    据此可跳过厂商/品牌段与版本段:
        Quectel_EC800M-CN_硬件设计手册_V1.2  → EC800M-CN(而不是 Quectel)
        Murata_BLM31_磁珠_规格书              → BLM31
        KEMET_T491_钽电容_规格书              → T491
        HTTP_HTTPS用户手册_V6.1.4             → ""(没有料号,也不该填 V6.1.4)
    """
    for p in parts[:3]:
        if _is_part_like(p):
            return p
    return ""


# ---------- 型号补救(仅当上面取不到时) ----------
# 新批次手册的命名与旧约定不同,实测三类形态会漏提取:
#   XTX_SPI_NOR_XT25BF128F-W_Rev 1.1.pdf   型号在第 4 段,且后缀带空格版本
#   DS_HC32F334系列数据手册_Rev1.10.pdf     型号与中文文档词粘连
#   Tastek LTE-EC71X OpenCPU ... .pdf       型号前有厂商词,中间是空格
# 这些只在原逻辑返回空时尝试,已提取到的值一律不动,避免改变既有去重与检索行为。

# 纯版本/修订形态,不是料号
_REV_SUFFIX_RE = re.compile(r"[-_ ]?[Rr]ev\.?\s*[0-9A-Za-z.]+$")
# 料号核心:字母+数字混合,允许 - + . / 等后缀
_PART_CORE_RE = re.compile(
    r"(?<![A-Za-z0-9])([A-Za-z]{1,8}[0-9]{2,}[A-Za-z0-9\-+./]*|[0-9]{2,}[A-Za-z]{2,}[A-Za-z0-9\-+./]*)")
_CJK_RE = re.compile(r"[\u4e00-\u9fff]")
# 粘在料号尾部的文档词,需循环剥离(可能出现 "HC32F334系列数据手册" 叠加)
_TAIL_DOC_WORDS = ("系列", "数据手册", "规格书", "手册", "指南", "说明书", "应用指导",
                   "开发指导", "用户手册", "参考手册")
# 明确的通用术语/接口/文档词,整段等于其中之一时不算料号
_NOT_PART_WORDS = {
    "AT", "USB", "SPI", "NOR", "NAND", "MCU", "SOC", "IC", "PDF", "MD", "CN", "EN",
    "OTA", "LTE", "BLE", "MESH", "I2C", "UART", "GPIO", "PWM", "ADC", "RTC", "SIM",
    "SMS", "FS", "NV", "NW", "LBS", "MQTT", "HTTP", "HTTPS", "TCP", "FTP", "SSL",
    "FOTA", "DFOTA", "SOTA", "PMU", "LWM2M", "GNSS", "FILE", "IPV6", "AEP", "VSIM",
    "APP", "README", "MLCC", "PCB", "PD", "OC", "DS", "REV", "V", "PROTO", "EMCP",
}


def _strip_tail_words(token: str) -> str:
    """剥掉料号尾部粘连的中文文档词与 Rev 后缀,循环到稳定。"""
    token = _REV_SUFFIX_RE.sub("", token)
    changed = True
    while changed:
        changed = False
        for word in _TAIL_DOC_WORDS:
            if token.endswith(word) and len(token) > len(word):
                token = token[: -len(word)]
                changed = True
    return token


# ---------- 型号清洗(整段被误当型号时) ----------
# 文件名不含下划线时 stem 只有一整段,旧逻辑会把它整体当作型号,实测产生:
#   DS-00526-GD25Q256E-Rev1.3   文档编号+型号+修订粘在一起
#   Renergy-RN8209D             厂商名粘在型号前
#   LTE-CAT1-Module-Docs-README 纯文档元信息
# 清洗只处理这几类可判定的形态,判定不了就原样返回,不猜。

# 文档编号前缀:DS-00526- / AN-0005- / AN0005- / 01-AN0005-。前缀字母与数字间
# 可有可无分隔符,但必须是纯数字编号段;否则 pm8916- 会被误当成 "PM" 前缀(实测踩过)。
_DOC_ID_PREFIX_RE = re.compile(
    r"^(?:\d{1,3}[-_])?(?:DS|AN|PB|TN|UG|RM|AP)[-_]?\d{3,}[-_]", re.I)
# 纯数字前置编号段(996598660- 这类项目号),只剥一层
_LEADING_NUMBER_RE = re.compile(r"^\d{4,}[-_]")
# 明确的文档修订标记;不匹配 V6 / V27 这类料号内部版本
_DOC_REV_TAIL_RE = re.compile(r"[-_ ]Rev\.?\s*\d+([.\-_]\d+)*$", re.I)
# 粘连在料号后的勘误/评估板标记(ErrataV24 / EVT),不是料号本身。
# 用词边界而非 $ 锚定:实测 `CH592EVT Evaluation Board Manual` 的 EVT 在中间。
_ATTACHED_SUFFIX_RE = re.compile(r"(?:Errata|EVT|EVB|Demo)\s*[Vv]?\d*(?![A-Za-z0-9])", re.I)
# 料号后面用 - 连接的描述段(PROTO / EMCP / ECM / V1-2 之类),只在末尾剥,
# 且要求剩余部分仍是合法料号形态。**不含裸 V\d+**:WS2812B-MINI-V6 的 -V6 是
# 料号内部版本,实测被误剥。
_TRAILING_DESC_RE = re.compile(
    r"[-_](?:PROTO|EMCP|ECM|EVB|EVT|DEMO|SERIES|NOTE|AN)(?![A-Za-z0-9]).*$", re.I)
# 已知厂商名(只在段首剥离一层)
_VENDOR_WORDS = {
    "renergy", "invensense", "ilitek", "realtek", "bosch", "sensirion",
    "richtek", "quectel", "simcom", "fibocom", "lierda", "tastek", "wch",
    "espressif", "xtx", "gigadevice", "winbond", "micron", "issi", "esmt",
    "samsung", "murata", "kemet", "tdk", "yageo", "panasonic", "vishay",
}
# 纯元信息词;整段只由这些构成时判为空
_META_WORDS = {"readme", "docs", "master", "main", "index", "changelog", "license"}
# 目录说明类文件名,永不提取型号
_META_STEMS = {"readme", "index", "license", "changelog", "contents", "toc"}
# 与料号同段出现的文档/版本/描述词,提取核心时应剔除
_NOISE_WORDS = {
    "datasheet", "manual", "evaluation", "board", "errata", "application", "note",
    "plus", "series", "preliminary", "specification", "reference", "guide", "user",
    "revision", "release", "date", "for", "industrial", "grade", "spi", "qspi",
}
_PART_SHAPE_RE = re.compile(
    r"^[A-Za-z]{1,8}[0-9]{2,}[A-Za-z0-9\-+./,()]*$"          # ABC123 / ABC123-XY
    r"|^[0-9]{2,}[A-Za-z]{2,}[A-Za-z0-9\-+./,()]*$"          # 123ABC
    r"|^[A-Za-z]{2,}-[0-9]{2,}[A-Za-z0-9\-+./,()]*$"         # ICM-20948
    r"|^[A-Za-z]{2,}-[A-Za-z]{1,8}[0-9]{1,}[A-Za-z0-9\-+./,()]*$"  # EC-CAT1
    r"|^[A-Za-z]{2,}-[A-Za-z]{2,}-[0-9]{2,}[A-Za-z0-9\-+./,()]*$")  # EC-CAT1-ECM
# 料号核心:字母数字混合的一段(允许内部 - + . / 与括号后缀)
_PART_TOKEN_RE = re.compile(
    r"(?<![A-Za-z0-9])([A-Za-z]{1,10}[0-9]{2,}[A-Za-z0-9\-+./()]*"
    r"|[0-9]{2,}[A-Za-z]{2,}[A-Za-z0-9\-+./()]*)(?![A-Za-z0-9])")


def _core_model(segment: str) -> str:
    """从含噪声词的整段里抠出料号核心;取第一个形似料号的 token。

    例:`W25Q256JV SPI RevR 05042026 Plus` → `W25Q256JV`
        `GD32F103xx Datasheet`           → `GD32F103xx`
        `HPM67006400ErrataV24`           → `HPM67006400`(V24 是勘误版本)
    """
    for match in _PART_TOKEN_RE.finditer(segment):
        token = match.group(1).rstrip("-+./")
        if _VER_LIKE_RE.match(token) or token.upper() in _NOT_PART_WORDS:
            continue
        return token
    return ""


def _has_doc_noise(value: str) -> bool:
    """是否含明确的文档/版本噪声(需要清洗的信号)。

    只认强信号:文档类型词、Rev 标记、Errata/EVT、空格分隔的描述词。
    单纯的 `-V6`、`#PBF`、`(TOKMAS)` 都是料号的一部分,不算噪声。
    """
    low = value.lower()
    if any(word in low for word in ("datasheet", "manual", "evaluation", "errata",
                                    "application", "note", "revision", "specification")):
        return True
    if re.search(r"[-_ ]rev\.?\s*\d", low):
        return True
    return " " in value.strip()


def _has_prefix_noise(value: str) -> bool:
    """段首是否有可判定的非料号前缀。

    只认两种强形态:文档编号(01-AN0005-)与 git 分支名(CN-master-)。
    FS-MCore-E800xG 这类厂商前缀+型号的组合不在此列,保持原值。
    """
    # PM 不在白名单:它既是 Power Management 文档前缀,也是 pm8916 这类料号开头,
    # 实测 `pm8916-pm8916-1` 会被误剥成 `pm8916-1`。
    if re.match(r"^(?:\d{1,3}[-_])?(?:DS|AN|PB|TN|UG|RM|AP)[-_]?\d{3,}[-_]", value, re.I):
        return True
    return bool(re.match(r"^[A-Za-z]{2}[-_](?:master|main|dev|release)[-_]", value, re.I))


def clean_model(raw: str, *, from_whole_stem: bool = False) -> str:
    """清洗整段误提取的型号;无法可靠判定时原样返回。

    处理顺序:元信息整段 → 多型号并列 → 独立分段直接保留 → 文档编号/厂商/修订剥离
    → 抠料号核心。`from_whole_stem` 表示原值就是整个文件名 stem(无下划线可切),
    只有这种情况才需要激进清洗。
    """
    if not raw:
        return ""
    s = raw.strip()
    if not s:
        return ""

    segments = [t for t in re.split(r"[-_\s]+", s) if t]
    if segments and all(t.lower() in _META_WORDS for t in segments):
        return ""
    if segments and any(t.lower() in _META_WORDS for t in segments) and not any(
            _PART_SHAPE_RE.match(t) for t in segments if t.lower() not in _META_WORDS):
        return ""

    # 含 & 的是多型号并列(EC200S&EC600S&EC600N、M65&M08-R):整段都是料号信息,
    # 切分会丢掉并列型号。实测按尾部描述剥离会截成 EC200S / M65。
    if "&" in s:
        return s

    # 原值是文件名的独立分段(以下划线切出来的)时直接保留 —— 清洗只为"整段被
    # 误当型号"服务。实测放开会误剥 G5Q-14-DC12、LT8350SAV#PBF、FS-MCore-E800xG。
    # 例外:段内仍带可判定的文档编号/分支名噪声时继续清洗。
    has_alpha_num = bool(re.search(r"[A-Za-z]", s) and re.search(r"\d", s))
    if (has_alpha_num and not _has_doc_noise(s) and s.isascii()
            and not from_whole_stem and not _has_prefix_noise(s)):
        return s

    # 分支名段(CN-master-esp32c3):直接剥前缀取剩余部分
    branch = re.match(r"^[A-Za-z]{2}[-_](?:master|main|dev|release)[-_](.+)$", s, re.I)
    if branch:
        rest = branch.group(1).strip()
        if _PART_SHAPE_RE.match(rest):
            return rest

    # 文档编号前缀(01-AN0005- 之类)、纯数字项目号、段首厂商名
    stripped = _DOC_ID_PREFIX_RE.sub("", s)
    stripped = _LEADING_NUMBER_RE.sub("", stripped)
    parts = stripped.split("-")
    if len(parts) > 1 and parts[0].lower() in _VENDOR_WORDS:
        parts.pop(0)
    stripped = "-".join(parts)

    # 段尾厂商名(如 RTL8125BG-CG-Realtek 的 Realtek)
    tail = stripped.split("-")
    if len(tail) > 1 and tail[-1].lower() in _VENDOR_WORDS:
        tail.pop()
        stripped = "-".join(tail)

    stripped = _DOC_REV_TAIL_RE.sub("", stripped).strip()
    stripped = _ATTACHED_SUFFIX_RE.sub("", stripped).strip()
    # 末尾描述段(MSM8916-PROTO-EMCP-V1-2 → MSM8916),仅在剥后仍是料号时采纳
    candidate = _TRAILING_DESC_RE.sub("", stripped).strip()
    if candidate and candidate != stripped and _PART_SHAPE_RE.match(candidate):
        stripped = candidate
    # 剥离后可能残留空格分隔的描述词(CH592 Evaluation Board Manual),
    # 取第一个 token;只有它本身是合法料号才采纳
    head = stripped.split()[0] if stripped.split() else ""
    if head and head != stripped and _PART_SHAPE_RE.match(head):
        stripped = head
    if stripped and stripped != s and _PART_SHAPE_RE.match(stripped):
        return stripped

    # 仍不像料号(含空格描述词、粘连的勘误/版本号)→ 抠第一个料号核心
    if not _PART_SHAPE_RE.match(s):
        core = _core_model(s)
        if core and core != s:
            return core
    return s


def _is_fallback_part(token: str) -> bool:
    """补救路径的料号判定,比 _is_part_like 更严:通用术语一律排除。"""
    t = _strip_tail_words(token.strip()).strip()
    if not t or not t.isascii() or t.isdigit():
        return False
    if _VER_LIKE_RE.match(t) or t.upper() in _NOT_PART_WORDS:
        return False
    if not (re.search(r"[A-Za-z]", t) and re.search(r"\d", t)):
        return False
    return not re.fullmatch(r"[Rr]ev[0-9A-Za-z.]*|[Vv][0-9.]*", t)


def _fallback_tokens(stem: str) -> list[str]:
    """括号内内容单独作候选,其余按下划线/空格切分。"""
    tokens = list(re.findall(r"[（(]([^）)]*)[）)]", stem))
    bare = re.sub(r"[（(][^）)]*[）)]", " ", stem)
    tokens.extend(t for t in re.split(r"[_\s]+", bare) if t)
    return tokens


def fallback_model(rel: str) -> str:
    """原逻辑取不到型号时的补救提取;仍然取不到就返回空串。

    顺序:分段直接命中 → 中文粘连段里抠料号核心 → 目录名兜底。
    目录兜底只取形如 `ML307R`、`Tastek-E27-R产品资料` 这类含料号的目录,
    纯中文目录(如「厚膜贴片电阻」)不会凭空造出型号。
    """
    stem = os.path.splitext(os.path.basename(rel))[0]
    # 目录说明类文件不提取型号:实测 `乐鑫ESP32/README.md` 会从目录名推断出
    # `ESP32`(系列名),而同目录其它文件都是具体型号(esp32-c3 等)。
    if stem.lower() in _META_STEMS:
        return ""
    for token in _fallback_tokens(stem):
        cand = _strip_tail_words(token).strip()
        if _is_fallback_part(cand):
            return cand
    for token in _fallback_tokens(stem):
        for match in _PART_CORE_RE.finditer(token):
            cand = _strip_tail_words(match.group(1).rstrip("-+./"))
            if _is_fallback_part(cand):
                return cand
    for parent in reversed(rel.split("/")[:-1]):
        cleaned = re.sub(r"[-_]?(产品资料|资料|文档|docs?)$", "", parent, flags=re.I)
        if _CJK_RE.search(cleaned):
            for match in _PART_CORE_RE.finditer(cleaned):
                cand = _strip_tail_words(match.group(1).rstrip("-+./"))
                if _is_fallback_part(cand):
                    return cand
            continue
        if _is_fallback_part(cleaned):
            return cleaned
    return ""


def parse_meta(rel: str, category_dir: str) -> dict:
    stem = os.path.splitext(os.path.basename(rel))[0]
    parts = stem.split("_")
    c_id = parts[0] if parts and C_ID_RE.match(parts[0]) else ""
    if c_id and len(parts) > 2:
        # C 编号约定:C<id>_<类别>_<型号>_<文档类型>_...
        model = parts[2] if _is_part_like(parts[2]) else _pick_model(parts[2:])
    elif parts and not c_id:
        model = _pick_model(parts)
    else:
        model = ""
    # 型号疑似文档类型词 → 清空,避免去重时被错误型号干扰
    if model and any(w in model for w in DOC_TYPE_WORDS):
        model = ""
    # 仍取不到时按新批次命名形态补救;已取到的值不参与,保持既有行为
    if not model:
        model = fallback_model(rel)
    else:
        # 取到了但可能是"整段"误提取(文件名无下划线时 stem 是一整段),
        # 只做可判定的清洗;判不了就保留原值。原值恰好等于整个 stem 时
        # 才允许激进清洗,否则按独立分段原样保留。
        model = clean_model(model, from_whole_stem=(model == stem))
    category = category_dir or (parts[1] if c_id and len(parts) > 1 else "")
    return {"c_id": c_id, "category": category, "model_no": model,
            "version": parse_version(stem)}


def category_from_dir(path: str, root: str) -> str:
    rel_dir = os.path.relpath(os.path.dirname(path), root)
    if rel_dir == ".":
        return ""
    top = rel_dir.split(os.sep)[0]
    return top


# ---------- PDF 提取与分块 ----------

def clean_text(s: str) -> str:
    return s.encode("utf-8", errors="ignore").decode("utf-8")


_MD_TABLE_SEP_RE = re.compile(r"^\|\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?$")
_TABLE_LABEL_RE = re.compile(r"^\[表格\d*\]$")


def _md_table_header(para: str) -> str:
    """若段落以 Markdown 表格开头(允许前导 `[表格]` 标记),返回 `表头行\\n分隔行`。"""
    lines = para.split("\n", 3)
    if len(lines) < 2:
        return ""
    offset = 1 if _TABLE_LABEL_RE.match(lines[0].strip()) else 0
    if len(lines) < offset + 2:
        return ""
    header, sep = lines[offset], lines[offset + 1]
    if header.lstrip().startswith("|") and _MD_TABLE_SEP_RE.match(sep.strip()):
        return f"{header}\n{sep}"
    return ""


def split_into_chunks(text: str, max_chars: int = 0, overlap: int = -1) -> list[str]:
    """按空行(段落)边界贪心聚合到 max_chars,相邻块间保留 overlap 字重叠。

    优先在段落边界切断,避免参数表/句子被硬拆;重叠缓解边界处的信息断裂。
    单段落超长时按换行硬切,尽量保留表格/列表的行结构;超长 Markdown 表格在
    续块首行自动补回表头与分隔行,避免后续块丢失列名与单位上下文。
    """
    max_chars = max_chars or config.get("chunk_max_chars")
    overlap = config.get("chunk_overlap_chars") if overlap < 0 else overlap
    paras = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    if not paras:
        return []
    chunks: list[str] = []
    cur = ""
    for p in paras:
        table_header = _md_table_header(p) if len(p) > max_chars else ""
        # 仅当表头本身足够短时续写,保证每次切分至少消耗一半预算、绝不死循环
        carry_header = (table_header if table_header and len(table_header) + 1 < max_chars // 2
                        else "")
        # 单段落超长:按换行硬切
        while len(p) > max_chars:
            if cur:
                chunks.append(cur)
                cur = cur[-overlap:] if overlap else ""
            cut = p.rfind("\n", 0, max_chars)
            if cut < max_chars // 2:
                cut = max_chars
            chunks.append(p[:cut])
            p = p[cut:].lstrip()
            if carry_header and p and p.lstrip().startswith("|") and not p.startswith(carry_header):
                p = f"{carry_header}\n{p}"
        if not p:
            continue
        # 并入当前块;放不下则收尾并开启新块(带重叠)
        if cur and len(cur) + 1 + len(p) > max_chars:
            chunks.append(cur)
            cur = (cur[-overlap:] + "\n" + p) if overlap else p
        else:
            cur = f"{cur}\n{p}" if cur else p
    if cur:
        chunks.append(cur)
    return chunks


def render_ocr_page(page, workdir: str) -> str:
    path = os.path.join(workdir, f"ocr_p{page.number}.png")
    try:
        page.get_pixmap(dpi=config.get("ocr_dpi")).save(path)
    except BaseException:
        try:
            os.unlink(path)
        except OSError:
            pass
        raise
    return path


def ocr_page(page: "fitz.Page", workdir: str) -> tuple[str, str]:
    """渲染无文本页为图片,调 OCR 服务识别。返回 (文本, 错误信息)。

    错误信息必须回传:历史上这里 except 后直接返回空串,调用方看到"OCR 无增益"
    就继续入库,于是整份图片型 PDF 带着每页十几字符的页眉进了索引,在库里等于
    不存在(实例:XBL1117-3.3 手册,14 页共 156 字符)。
    """
    try:
        img = render_ocr_page(page, workdir)
        from . import ocr as ocr_mod
        text, err = ocr_mod.ocr_image(img)
        if err:
            return "", err
        return clean_text(text), ""
    except Exception as e:
        return "", f"{type(e).__name__}: {e}"


class _PageText:
    """单页文本抽取的累计结果:告警与 OCR 用量。

    抽成小对象是为了把原先三层判断(是否低文本 → OCR 是否成功 → 表格是否失败)
    收进一处,避免主流程嵌套过深。
    """

    def __init__(self):
        self.warnings: list[str] = []
        self.ocr_calls = 0
        self.ocr_failed = 0
        self.decisions: dict[str, int] = {}

    def harvest(self, page, number: int, ocr_dir: str, policy=None, pending=None) -> str:
        """返回该页最终文本(含表格 markdown)。"""
        if policy is None:
            policy = ocr_policy.DocumentPolicy(page.parent)
        text = policy.texts[number - 1]
        decision = policy.decide(number - 1)
        self.decisions[decision.reason] = self.decisions.get(decision.reason, 0) + 1
        if decision.needs_ocr:
            producer = ocr_queue.producer()
            if producer is not None and pending is not None:
                self.ocr_calls += 1
                try:
                    task = producer.submit(lambda: render_ocr_page(page, ocr_dir))
                except Exception as exc:
                    self._use_ocr(number, text, "", f"{type(exc).__name__}: {exc}")
                    return self._append_tables(page, number, text)
                pending.append((number - 1, task, text))
                return self._append_tables(page, number, "")
            text = self._rescue_by_ocr(page, number, text, ocr_dir)
        return self._append_tables(page, number, text)

    def _rescue_by_ocr(self, page, number: int, text: str, ocr_dir: str) -> str:
        """文本层缺失或极稀少(正文被转成矢量曲线等)时用 OCR 兜底。"""
        self.ocr_calls += 1
        ocr, err = ocr_page(page, ocr_dir)
        return self._use_ocr(number, text, ocr, err)

    def _use_ocr(self, number: int, text: str, ocr: str, err: str) -> str:
        if err:
            self.ocr_failed += 1
            self.warnings.append(f"p{number} OCR 调用失败: {err}")
        elif len(ocr) > len(text):
            return clean_text(ocr)
        else:
            self.warnings.append(
                f"p{number} 低文本({len(text)} 字符)且 OCR 无增益({len(ocr)} 字符)")
        return text

    def finish_page(self, pages, pending, producer):
        number, task, native = pending
        ocr, error = producer.receive(task)
        text = self._use_ocr(number + 1, native, ocr, error)
        pages[number] = re.sub(r"\n{3,}", "\n\n",
                               clean_text(text) + "\n\n" + pages[number]).strip()

    def _append_tables(self, page, number: int, text: str) -> str:
        from .doc_utils import table_to_md
        try:
            for t in page.find_tables().tables:
                md = table_to_md(t.extract())
                if md:
                    text += f"\n\n[表格]\n{md}"
        except Exception as e:
            self.warnings.append(f"p{number} 表格提取失败: {type(e).__name__}")
        return re.sub(r"\n{3,}", "\n\n", clean_text(text)).strip()

    def check_document(self, chunks: list, n_pages: int):
        """入库前体检:整份文本量异常偏低说明提取与 OCR 都没成功,需告警。

        实例:XBL1117-3.3 手册曾以每页 11 字符(只有页眉)入库,在库里等于不存在。
        """
        if not chunks:
            return
        total = sum(len(c[0]) for c in chunks)
        per_page = total / max(1, n_pages)
        threshold = config.get("min_chars_per_page")
        if per_page < threshold:
            self.warnings.append(
                f"整份文本量异常: {total} 字符 / {n_pages} 页 = {per_page:.0f} 字符/页"
                f"(低于阈值 {threshold}),该文档入库后基本不可检索")


def _extract_md(path: str, rel: str, category_dir: str) -> tuple:
    """Markdown 提取:按一级标题切伪页后分块,与 PDF 路径产出同构的元数据。"""
    meta = parse_meta(rel, category_dir)
    with open(path, encoding="utf-8", errors="ignore") as f:
        fm, _ = doc_utils.split_md_frontmatter(f.read())
    # 标题:优先 frontmatter title,其次首个一级标题,否则用型号
    outline = doc_utils.md_outline(path)
    h1 = next((o["title"] for o in outline if o["level"] == 1), "")
    meta["title"] = fm.get("title") or h1 or meta.get("model_no", "")
    if not meta.get("version") and fm.get("version"):
        meta["version"] = fm["version"]
    if not meta.get("category") and fm.get("category"):
        meta["category"] = fm["category"]
    chunks: list[tuple[str, int]] = []
    for number, page in enumerate(doc_utils.md_pages(path)):
        # 保留各级标题文字(仅去掉行首 # 标记):子标题常含 AT 指令、寄存器与章节名,
        # 整行删除会让 FTS/向量/片段凭空丢失章节语义。
        body = "\n".join(re.sub(r"^#{1,6}\s+", "", ln) for ln in page.split("\n"))
        chunks.extend((seg, number) for seg in split_into_chunks(body))
    return meta, chunks


def _drain_ocr(pages: list[str], pending: list, producer, tracker: _PageText) -> list:
    """回收已完成的 OCR 任务并合入对应页,返回仍在排队的任务。"""
    completed = producer.completed()
    remaining = []
    for item in pending:
        if item[1] in completed:
            tracker.finish_page(pages, item, producer)
        else:
            remaining.append(item)
    return remaining


def extract_chunks(path: str, rel: str, category_dir: str, ocr_dir: str):
    if doc_utils.is_markdown(path):
        return _extract_md(path, rel, category_dir)
    meta = parse_meta(rel, category_dir)
    tracker = _PageText()
    chunks: list[tuple[str, int]] = []
    doc = fitz.open(path)
    try:
        # 文档标题:优先 PDF 元数据标题,否则型号,否则留空(由调用方兜底)
        meta["title"] = (doc.metadata or {}).get("title", "").strip() or meta.get("model_no", "")
        n_pages = len(doc)                     # 必须在此取值:doc.close() 后不可再访问
        policy = ocr_policy.DocumentPolicy(doc)
        pending = []
        pages = []
        producer = ocr_queue.producer()
        for number, page in enumerate(doc):
            pages.append(tracker.harvest(page, number + 1, ocr_dir, policy, pending))
            if producer is not None:
                pending = _drain_ocr(pages, pending, producer, tracker)
        for item in pending:
            tracker.finish_page(pages, item, producer)
        for number, text in enumerate(pages):
            chunks.extend((seg, number) for seg in split_into_chunks(text))
    finally:
        doc.close()

    tracker.check_document(chunks, n_pages)
    meta["ocr"] = {"calls": tracker.ocr_calls, "failed": tracker.ocr_failed,
                   "decisions": tracker.decisions, "document": policy.summary()}
    meta["warnings"] = tracker.warnings
    return meta, chunks


# ---------- embedding ----------

def _new_client() -> httpx.Client:
    return httpx.Client(timeout=180, headers={"Authorization": f"Bearer {config.EMBED_API_KEY}"})


def embed_batch(client: httpx.Client, texts: list[str]) -> list[list[float]]:
    url = f"{str(config.get('embed_base_url')).rstrip('/')}/embeddings"
    payload = {"model": config.get("embed_model"), "input": texts}
    input_type = config.get("embed_input_type_doc")
    if input_type:                 # Cohere 系需要;留空则不发送(OpenAI 兼容模型)
        payload["input_type"] = input_type
    dim = config.get("embed_dimensions")
    if dim:                        # 显式声明维度,与查询侧保持一致
        payload["dimensions"] = dim
    last_err = None
    attempts = config.get("embed_attempts")
    for attempt in range(attempts):
        try:
            r = client.post(url, json=payload)
            if r.status_code in _THROTTLE_STATUS:
                # 限流按分钟计,退避得比"偶发失败"长得多,否则整轮索引白跑
                # (实测一次全量重算在建到一半时被 429 打断)。
                # 服务商给了 Retry-After 就照办,没有则按 5s 起指数退避。
                wait = _retry_after(r) or 5 * (2 ** attempt)
                print(f"  [限流] embedding HTTP {r.status_code},"
                      f"等待 {wait:.0f}s 后重试 ({attempt + 1}/{attempts})",
                      file=sys.stderr, flush=True)
                last_err = f"HTTP {r.status_code} 限流"
                time.sleep(wait)
                continue
            r.raise_for_status()
            data = r.json()["data"]
            return [item["embedding"] for item in sorted(data, key=lambda x: x["index"])]
        except Exception as e:
            last_err = e
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"embedding 失败({attempts}次重试): {last_err}")


_THROTTLE_STATUS = (403, 429)


def _retry_after(r) -> float | None:
    """服务商给的 Retry-After(秒);没有或不是数字则返回 None。"""
    try:
        return float(r.headers.get("Retry-After", ""))
    except ValueError:
        return None


def embed_file(rel: str, chunks: list[tuple[str, int]], n_batches: list[int]) -> list[dict]:
    texts = [c[0] for c in chunks]
    out = []
    batch_size = config.get("embed_batch")
    with _new_client() as client:
        for start in range(0, len(texts), batch_size):
            batch = texts[start : start + batch_size]
            vecs = embed_batch(client, batch)
            for (text, page), v in zip(chunks[start : start + batch_size], vecs):
                out.append({"text": text, "page": page, "vector": v})
            n_batches[0] += 1
    return out


# ---------- LanceDB ----------

def ensure_fts_index(table, *, replace: bool = False) -> None:
    """用新版 unified API 确保主表全文索引存在;已有索引由 optimize() 增量更新。"""
    if not replace:
        try:
            if any(str(i.index_type).upper().find("FTS") >= 0
                   or str(i.index_type).upper().find("INVERT") >= 0
                   for i in table.list_indices()):
                return
        except Exception:
            pass
    import lancedb.index as LI

    table.create_index("text", config=LI.FTS(base_tokenizer="icu"), replace=True)

def schema() -> pa.schema:
    """主表 schema:元数据 + 文本,**不含向量**。

    向量按模型分表存放(见 backend/vecstore.py),主表因此与模型无关 ——
    换模型不必重建主表,FTS 索引也不必重建。
    """
    return pa.schema([
        pa.field("text", pa.string()),
        pa.field("file", pa.string()),
        pa.field("page", pa.int32()),
        pa.field("category", pa.string()),
        pa.field("model_no", pa.string()),
        pa.field("c_id", pa.string()),
        pa.field("version", pa.string()),
        pa.field("title", pa.string()),
        pa.field("md5", pa.string()),
        pa.field("uid", pa.string()),
    ])


def esc_file(file: str) -> str:
    return file.replace("'", "''")


_PROJ_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE_FILE = os.path.join(_PROJ_ROOT, "run_state.json")
LOCK_FILE = os.path.join(_PROJ_ROOT, "ingest.lock")
# 运行状态/锁保持进程级;只有需要跨容器保留的历史由 library 写到 data/。


def acquire_lock():
    try:
        ingest_lock.claim(Path(LOCK_FILE))
    except ingest_lock.IngestBusy as exc:
        sys.exit(f"错误: {exc},请勿重复启动")


def release_lock():
    ingest_lock.release(Path(LOCK_FILE))


def dir_size_mb(path: str) -> float:
    total = 0
    if not os.path.isdir(path):
        return 0.0
    for dirpath, _, filenames in os.walk(path):
        for fn in filenames:
            try:
                total += os.path.getsize(os.path.join(dirpath, fn))
            except OSError:
                pass
    return round(total / 1048576, 1)


def write_state(state: dict):
    state["db_size_mb"] = dir_size_mb(config.DB_PATH)
    try:
        tmp = STATE_FILE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False)
        os.replace(tmp, STATE_FILE)
    except Exception:
        pass


def extract_one(args):
    rel, full, md5, root = args
    if root is None:
        root = source_root(rel)
    ocr_dir = tempfile.mkdtemp(prefix="pdfrag_ocr_")
    try:
        category_dir = category_from_dir(full, root)
        meta, chunks = extract_chunks(full, rel, category_dir, ocr_dir)
        return rel, full, md5, meta, chunks
    finally:
        try:
            producer = ocr_queue.producer()
            if producer is not None:
                producer.finish()
        finally:
            import shutil
            shutil.rmtree(ocr_dir, ignore_errors=True)


WRITE_FLUSH_CHUNKS = 2000
_DELETE_BATCH_FILES = 200
_DELETE_BATCH_UIDS = 500
# 入库末尾立即清理本次入库/压缩产生的中间旧版本;若保留 >0 分钟,刚生成的
# pre-compact data 与旧索引文件全都不会被清理,单次增量就会膨胀到 4-5 倍。
_AUTO_OPTIMIZE_KEEP_MINUTES = 0.0


def _table_files(table) -> set[str]:
    """只投影 file 列获取表内已有文件集合,避免为增量写入物化整表正文。"""
    if table is None:
        return set()
    rows = table.count_rows()
    if not rows:
        return set()
    return {r["file"] for r in table.search().select(["file"]).limit(rows).to_arrow().to_pylist()}


def _delete_files_batch(table, files: list[str]) -> None:
    """按 file IN (...) 分批删除,避免逐文件产生大量 MVCC 版本与碎片。"""
    unique = list(dict.fromkeys(files))
    for start in range(0, len(unique), _DELETE_BATCH_FILES):
        chunk = unique[start:start + _DELETE_BATCH_FILES]
        quoted = ",".join(f"'{esc_file(rel)}'" for rel in chunk)
        table.delete(f"file IN ({quoted})")


def _delete_uids_batch(table, uids: list[str]) -> None:
    """按 uid IN (...) 分批删除。"""
    unique = list(dict.fromkeys(uids))
    for start in range(0, len(unique), _DELETE_BATCH_UIDS):
        chunk = unique[start:start + _DELETE_BATCH_UIDS]
        quoted = ",".join("'" + u.replace("'", "''") + "'" for u in chunk)
        table.delete(f"uid IN ({quoted})")


def _auto_optimize(tables: list[tuple[str, object]], *,
                   keep_minutes: float = _AUTO_OPTIMIZE_KEEP_MINUTES) -> None:
    """合并小碎片、增量刷新 FTS/向量索引并立即清理旧版本,从源头防止体积膨胀。

    LanceDB `optimize()` 会一并合并数据文件并更新已有 FTS/向量索引;默认
    `keep_minutes=0` 立即回收本次入库与压缩产生的历史版本,避免单次增量后
    残留多份数据/索引副本触发碎片告警。
    """
    from datetime import timedelta

    cutoff = timedelta(minutes=keep_minutes)
    for name, tbl in tables:
        if tbl is None:
            continue
        try:
            tbl.optimize(cleanup_older_than=cutoff)
            print(f"  已自动整理碎片: {name}")
        except Exception as exc:
            print(f"  [警告] 自动整理 {name} 失败(不影响检索): {type(exc).__name__}: {exc}",
                  file=sys.stderr)


def _refresh_entity_snapshot(table) -> None:
    """若已生成过实体桥快照(entity_index.pkl 存在),入库后顺手刷新以避免首查卡顿。"""
    if table is None:
        return
    try:
        from . import entity
        if not entity.cache_path().exists():
            return
        entity.reset_cache(clear_snapshot=False)
        entity.get_index(table)
        print("  实体快照已刷新")
    except Exception as exc:
        print(f"  [警告] 实体快照刷新失败(首次结构化查询将自动重建): {type(exc).__name__}: {exc}",
              file=sys.stderr)


def _prepare_rebuild_vectors(db, args):
    """校验 --rebuild-vectors 参数并准备主表行与目标向量分区。"""
    want = args.rebuild_vectors
    cur = str(config.get("embed_model"))
    if want != cur:
        sys.exit(f"--rebuild-vectors {want} 与当前 EMBED_MODEL({cur}) 不一致。\n"
                 f"分区标识由 模型+维度+建库 input_type 决定,必须先把 embed_model 设成 {want}"
                 f"(以及配套的 EMBED_DIMENSIONS / EMBED_INPUT_TYPE_DOC),否则算出的向量"
                 f"会落到错误的分区")
    if "chunks" not in vecstore.table_names(db):
        sys.exit("主表不存在,先跑一次普通索引")
    table = db.open_table("chunks")
    dim = config.get("embed_dimensions")
    if not dim:
        sys.exit("EMBED_DIMENSIONS 未设置;分区表需要明确维度")
    slug = vecstore.current_slug()
    if args.drop_old_vectors:
        existed = vecstore.drop_partition(db, slug)
        print(f"已清空分区 {slug}" if existed else f"分区 {slug} 原本不存在")
    rows = library.scan_columns(table, ["uid", "file", "page", "category", "md5", "text"])
    return cur, slug, dim, rows


def _run_rebuild_vectors(db, args):
    """对指定模型重算全部块的向量(缓冲批量落盘,避免每 64 块产生版本碎片)。"""
    cur, slug, dim, rows = _prepare_rebuild_vectors(db, args)
    if not rows:
        print("主表为空,无需重建")
        return
    print(f"对模型 {cur} 重算 {len(rows)} 块的向量 → 分区 {slug}", flush=True)

    part = vecstore.ensure_partition(db, slug, dim)
    need_delete = not args.drop_old_vectors and part.count_rows() > 0
    batch = config.get("embed_batch")
    t0, done = time.time(), 0
    pending_rows: list[dict] = []
    pending_uids: list[str] = []

    def _flush_vec():
        if not pending_rows:
            return
        if need_delete:
            _delete_uids_batch(part, pending_uids)
        part.add(pending_rows)
        pending_rows.clear()
        pending_uids.clear()

    def work(item):
        start, chunk = item
        with _new_client() as client:
            return start, embed_batch(client, [r["text"] for r in chunk])

    batches = [(i, rows[i:i + batch]) for i in range(0, len(rows), batch)]
    with ThreadPoolExecutor(config.get("embed_workers")) as ex:
        for start, vecs in ex.map(work, batches):
            chunk = rows[start:start + len(vecs)]
            for r, v in zip(chunk, vecs):
                pending_rows.append({
                    "uid": r["uid"], "file": r["file"], "page": int(r["page"]),
                    "category": r.get("category", ""), "md5": r.get("md5", ""),
                    "vector": v,
                })
                pending_uids.append(r["uid"])
            if len(pending_rows) >= WRITE_FLUSH_CHUNKS:
                _flush_vec()
            prev_pct = done * 100 // len(rows)
            done += len(chunk)
            pct = done * 100 // len(rows)
            if pct > prev_pct or done == len(rows):
                el = time.time() - t0
                eta = (len(rows) - done) / (done / el) if done and el else 0
                print(f"  {done}/{len(rows)} ({pct}%)  {done/el:.1f} 块/s  "
                      f"ETA {eta:.0f}s", flush=True)
    _flush_vec()

    meta = vecstore.upsert_partition_meta(
        db, slug, blocks=part.count_rows(), files=len({r["file"] for r in rows}))
    if vecstore.ensure_vector_index(part, replace=True):
        print(f"  分区索引已重建: {slug}")
    _auto_optimize([(slug, part), (vecstore.META_TABLE, vecstore._meta_table(db))])
    print(f"完成: 分区 {slug} 现有 {part.count_rows()} 行 ({meta['files']} 个文件),"
          f"耗时 {time.time()-t0:.0f}s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rebuild", action="store_true",
                    help="清空**主表**全量重建(向量分区不动:文件没变则 uid 不变,向量仍有效)")
    ap.add_argument("--only", nargs="+", default=None,
                    help="仅重处理指定的库内路径,不扫描其它文件或清理删除项")
    ap.add_argument("--force", nargs="*", default=None,
                    help="强制重处理 PDF_ROOT 文件(相对路径),不带参数则扫描该根下全部文件")
    ap.add_argument("--rebuild-vectors", metavar="MODEL", default=None,
                    help="对指定模型重算**全部块**的向量(需先把它设为当前 embed_model)。"
                         "默认保留该模型原有分区数据(按 uid 覆盖写入)")
    ap.add_argument("--drop-old-vectors", action="store_true",
                    help="配合 --rebuild-vectors:重建前先清空**目标模型自己的**分区"
                         "(默认关闭)。名字里的 old 指该分区的旧数据,**不影响其他模型"
                         "的分区** —— 要清理某个模型的分区,只能把它设为当前模型后再重建")
    ap.add_argument("--rebuild-fts", action="store_true",
                    help="仅重建主表全文索引(切换/升级分词器时使用,不重提 PDF、不重算向量)")
    args = ap.parse_args()

    acquire_lock()
    try:
        _run(args)
    finally:
        release_lock()


def _plan_work(files: dict, known: dict, args) -> tuple[list, set]:
    """算出待处理的文件与已删除的文件。md5 未变且未显式 --force 的跳过。"""
    force_all = bool(args.force is not None and len(args.force) == 0)   # --force 无参 = 全部
    forced = {f.replace("\\", "/") for f in (args.force or [])}
    todo = []
    for rel, full in files.items():
        md5 = file_md5(full)
        if known.get(rel) == md5 and not (force_all or rel.replace("\\", "/") in forced):
            continue
        todo.append((rel, full, md5))
    return todo, set(known) - set(files)


def _extract_phase(to_index: list, root: str, state: dict, t0: float) -> list:
    """本地多文档进程池与整轮共用的 OCR 线程通路。"""
    total = len(to_index)
    parse_workers = min(config.get("extract_workers"), max(1, total))
    workers = config.get("ocr_workers")
    state.update({"phase": "extracting", "extract": {"done": 0, "total": total},
                  "concurrency": {"extract_workers": parse_workers, "ocr_workers": workers}})
    write_state(state)
    extracted = []
    values = {name: item["value"] for name, item in config.snapshot().items()}
    context = multiprocessing.get_context("spawn")
    with ocr_queue.OCRPool(context, parse_workers, workers) as pool:
        with ProcessPoolExecutor(parse_workers, mp_context=context,
                                 initializer=ocr_queue.initialize_worker,
                                 initargs=(values, pool.channels)) as ex:
            futures = {ex.submit(extract_one, (rel, full, md5, root)): (rel, full, md5)
                       for rel, full, md5 in to_index}
            for done, fut in enumerate(as_completed(futures), 1):
                try:
                    rel, full, md5, meta, chunks = fut.result()
                except Exception as exc:
                    rel = futures[fut][0]
                    state.setdefault("errors", []).append(f"{rel}: {type(exc).__name__}: {exc}")
                    state.update({"extract": {"done": done, "total": total},
                                  "current": rel, "elapsed": round(time.time() - t0, 1)})
                    write_state(state)
                    continue
                audit = state.setdefault("ocr", {"calls": 0, "failed": 0, "decisions": {}})
                detail = meta.get("ocr", {})
                for key in ("calls", "failed"):
                    audit[key] += detail.get(key, 0)
                for reason, count in detail.get("decisions", {}).items():
                    audit["decisions"][reason] = audit["decisions"].get(reason, 0) + count
                for warning in meta.get("warnings", []):
                    state.setdefault("warnings", []).append(f"{rel}: {warning}")
                state.update({"extract": {"done": done, "total": total},
                              "current": rel, "elapsed": round(time.time() - t0, 1)})
                if not chunks:
                    print(f"  [跳过-无文本] {rel}")
                    state["skipped"].append(rel)
                else:
                    extracted.append((rel, full, md5, meta, chunks))
                write_state(state)
    return extracted


def _rows_from_embedding(emb: list, rel: str, md5: str, meta: dict) -> tuple[list[dict], list[dict]]:
    """把嵌入结果拆成 (主表行, 分区行)。

    主表行含文本与元数据(无向量),分区行只含 uid + 过滤列 + 向量。两侧按 uid 对应。
    块序按页内出现顺序编号 —— uid 依赖它保证唯一(同页可能有逐字相同的块)。
    """
    main_rows, vec_rows = [], []
    seq_by_page: dict[int, int] = {}
    for e in emb:
        page = int(e["page"])
        seq = seq_by_page.get(page, 0)
        seq_by_page[page] = seq + 1
        uid = vecstore.make_uid(rel, page, seq)
        main_rows.append({
            "text": e["text"], "file": rel, "page": page,
            "category": meta["category"], "model_no": meta["model_no"],
            "c_id": meta["c_id"], "version": meta["version"],
            "title": meta.get("title", ""), "md5": md5, "uid": uid,
        })
        vec_rows.append({
            "uid": uid, "file": rel, "page": page,
            "category": meta["category"], "md5": md5, "vector": e["vector"],
        })
    return main_rows, vec_rows


class _BatchWriter:
    """按 WRITE_FLUSH_CHUNKS 缓冲批量写入主表与向量分区,仅为已有文件发起删除。"""

    def __init__(self, db, table, part, existing_main: set[str], existing_vec: set[str], state: dict):
        self.db = db
        self.table = table
        self.part = part
        self.existing_main = existing_main
        self.existing_vec = existing_vec
        self.state = state
        self.main_rows: list[dict] = []
        self.vec_rows: list[dict] = []
        self.files: list[str] = []
        self.written = 0

    def add(self, rel: str, main_rows: list[dict], vec_rows: list[dict]) -> None:
        self.main_rows.extend(main_rows)
        self.vec_rows.extend(vec_rows)
        self.files.append(rel)
        if len(self.main_rows) >= WRITE_FLUSH_CHUNKS:
            self.flush()

    def flush(self) -> None:
        if not self.main_rows:
            return
        count = len(self.main_rows)
        main_overwrite = [f for f in self.files if f in self.existing_main]
        vec_overwrite = [f for f in self.files if f in self.existing_vec]
        try:
            if self.table is None:
                self.db.create_table("chunks", data=self.main_rows, schema=schema())
                self.table = self.db.open_table("chunks")
            else:
                if main_overwrite:
                    _delete_files_batch(self.table, main_overwrite)
                self.table.add(self.main_rows)
            if self.part is not None and self.vec_rows:
                if vec_overwrite:
                    _delete_files_batch(self.part, vec_overwrite)
                vecstore.add_rows(self.part, self.vec_rows)
            self.existing_main.update(self.files)
            if self.part is not None and self.vec_rows:
                self.existing_vec.update(self.files)
            self.written += count
        except Exception as e:
            label = self.files[0] if len(self.files) == 1 else f"{len(self.files)} 个文件批次"
            print(f"  [失败] {label}: {e}")
            self.state["errors"].append(f"{label}: {e}")
            write_state(self.state)
        finally:
            self.main_rows.clear()
            self.vec_rows.clear()
            self.files.clear()


def _index_phase(db, table, extracted: list, state: dict, t0: float, n_batches: list,
                 known_files: set[str] | None = None):
    """阶段二:并发 embedding,主线程批量写库。返回 (table, 写入块数)。"""
    total = len(extracted)
    state.update({"phase": "indexing", "done": 0, "embed": {"done": 0, "total": total}})
    slug = vecstore.current_slug()
    dim = config.get("embed_dimensions")
    part = vecstore.ensure_partition(db, slug, dim) if dim else None
    existing_main = set(known_files) if known_files is not None else _table_files(table)
    writer = _BatchWriter(db, table, part, existing_main, _table_files(part), state)

    with ThreadPoolExecutor(config.get("embed_workers")) as ex:
        futures = {ex.submit(embed_file, rel, chunks, n_batches): (rel, full, md5, meta, chunks)
                   for rel, full, md5, meta, chunks in extracted}
        for i, fut in enumerate(as_completed(futures), 1):
            rel, full, md5, meta, chunks = futures[fut]
            state.update({"embed": {"done": i - 1, "total": total},
                          "current": rel, "elapsed": round(time.time() - t0, 1)})
            write_state(state)
            try:
                emb = fut.result()
            except Exception as e:
                print(f"  [失败] {rel}: {e}")
                state["errors"].append(f"{rel}: {e}")
                write_state(state)
                continue
            if not emb:
                continue
            main_rows, vec_rows = _rows_from_embedding(emb, rel, md5, meta)
            writer.add(rel, main_rows, vec_rows)
            print(f"  [{i}/{total}] {rel} ({len(main_rows)} 块)")
            state.update({"embed": {"done": i, "total": total},
                          "chunks": writer.written + len(writer.main_rows),
                          "elapsed": round(time.time() - t0, 1)})
            write_state(state)
    writer.flush()
    if part is not None and writer.written:
        vecstore.upsert_partition_meta(db, slug, blocks=part.count_rows())
        # 已有向量索引会由 _auto_optimize() 增量刷新,不必先全量 replace 再被 optimize 重写一遍
        if vecstore.ensure_vector_index(part, replace=False):
            print(f"  分区索引已创建: {slug}")
    return writer.table, writer.written


def _finalize_removed(db, table, part, slug: str, removed: set[str]) -> None:
    """批量清理已删除文件在主表与当前向量分区中的残留行。"""
    if not removed or table is None:
        return
    removed_list = sorted(removed)
    _delete_files_batch(table, removed_list)
    if part is not None:
        _delete_files_batch(part, removed_list)
        vecstore.upsert_partition_meta(db, slug, blocks=part.count_rows())
        if vecstore.ensure_vector_index(part, replace=False):
            print(f"  分区索引已创建: {slug}")
    print(f"  [移除] {len(removed)} 个已删除的文件")


def _append_history(added: int, removed: int, n_chunks: int, elapsed: float, skipped: list):
    history = {"time": datetime.now().isoformat(timespec="seconds"), "added": added,
               "removed": removed, "chunks": n_chunks, "elapsed": elapsed, "skipped": skipped}
    try:
        # 统一走 data/ 下的持久路径;读取时兼容旧的容器内历史。
        library.append_ingest_history(history)
    except Exception as exc:
        # 历史写入失败不撤销已完成的索引,但必须留下可见警告。
        print(f"  [警告] 索引历史写入失败: {type(exc).__name__}: {exc}", file=sys.stderr)


def _run_plan(db, table, to_index: list, removed: set[str], *, known_files: set[str],
              kind: str, root: str | None) -> None:
    total = len(to_index)
    state = {
        "kind": kind, "phase": "extracting", "total_files": total,
        "extract": {"done": 0, "total": total}, "embed": {"done": 0, "total": 0},
        "chunks": 0, "elapsed": 0.0, "current": "", "errors": [], "skipped": [],
    }
    if not to_index and not removed:
        print(f"无需更新 ({len(known_files)} 个目标文件)")
        write_state({**state, "phase": "done", "current": "无需更新"})
        return

    t0, n_batches = time.time(), [0]
    extracted = _extract_phase(to_index, root, state, t0)
    table, n_chunks = _index_phase(db, table, extracted, state, t0, n_batches,
                                   known_files=known_files)
    slug = vecstore.current_slug()
    part = vecstore.open_partition(db, slug)
    _finalize_removed(db, table, part, slug, removed)
    if table is not None:
        ensure_fts_index(table)
        meta_tbl = vecstore._meta_table(db)
        _auto_optimize([("chunks", table), (slug, part), (vecstore.META_TABLE, meta_tbl)])
        _refresh_entity_snapshot(table)

    elapsed = round(time.time() - t0, 1)
    print(f"完成: 处理 {len(to_index)} 个文件 / {n_chunks} 块,移除 {len(removed)} 个,"
          f"耗时 {elapsed:.1f}s,embedding 请求 {n_batches[0]} 批")
    _append_history(len(to_index), len(removed), n_chunks, elapsed, state["skipped"])
    write_state({**state, "phase": "done", "done": total, "elapsed": elapsed,
                 "current": "", "finished_at": datetime.now().isoformat(timespec="seconds")})


def _run_only(paths: list[str]) -> None:
    """只处理调用方明确选择的文件;不扫描语料,也不推断文件删除。"""
    doc_utils.source_roots()
    selected = {}
    for raw in paths:
        rel = raw.replace("\\", "/")
        if not rel or rel.startswith("/") or ".." in rel.split("/"):
            sys.exit(f"非法的 only 路径: {raw}")
        try:
            full = doc_utils.resolve_source(rel)
        except FileNotFoundError:
            sys.exit(f"文件不存在或路径越界: {raw}")
        if not os.path.isfile(full) or not full.lower().endswith((".pdf",) + doc_utils.MD_SUFFIXES):
            sys.exit(f"文件不存在或格式不支持: {raw}")
        selected[rel] = full
    if len(selected) != len(paths):
        sys.exit("only 路径重复")

    db = lancedb.connect(config.DB_PATH)
    table = db.open_table("chunks") if "chunks" in vecstore.table_names(db) else None
    to_index = [(rel, full, file_md5(full)) for rel, full in selected.items()]
    _run_plan(db, table, to_index, set(), known_files=set(selected),
              kind="selected_files", root=None)


def run_external_sync() -> None:
    """只同步 EXTERNAL_ROOT 命名空间;不触碰 PDF_ROOT 文件或索引行。"""
    doc_utils.source_roots()
    root = config.EXTERNAL_ROOT
    if not os.path.isdir(root):
        os.makedirs(root, exist_ok=True)
    db = lancedb.connect(config.DB_PATH)
    table = db.open_table("chunks") if "chunks" in vecstore.table_names(db) else None
    pairs = library.scan_arrow(table, ["file", "md5"], where="file LIKE 'external/%'").to_pylist() if table else []
    known = {row["file"]: row["md5"] for row in pairs}
    files = {doc_utils.EXTERNAL_FILE_PREFIX + rel: full
             for full, rel in iter_pdfs(root)}
    to_index, removed = _plan_work(files, known, argparse.Namespace(force=None))
    _run_plan(db, table, to_index, removed, known_files=set(known),
              kind="external_sync", root=None)


def _run(args):
    only = getattr(args, "only", None)
    if only is not None:
        if (getattr(args, "rebuild", False) or getattr(args, "rebuild_vectors", None)
                or getattr(args, "rebuild_fts", False) or getattr(args, "drop_old_vectors", False)):
            sys.exit("--only 不能与 rebuild/向量/FTS 重建选项同时使用")
        _run_only(only)
        return

    root = config.PDF_ROOT
    if not os.path.isdir(root):
        sys.exit(f"PDF_ROOT 不存在: {root}")
    try:
        doc_utils.source_roots()
    except ValueError as exc:
        sys.exit(str(exc))

    db = lancedb.connect(config.DB_PATH)
    if getattr(args, "drop_old_vectors", False) and not getattr(args, "rebuild_vectors", None):
        sys.exit("--drop-old-vectors 只能与 --rebuild-vectors 一起用"
                 "(它是「重建这个模型时是否先清空」的开关)")
    if getattr(args, "rebuild_vectors", None):
        _run_rebuild_vectors(db, args)
        return
    if getattr(args, "rebuild_fts", False):
        if "chunks" not in vecstore.table_names(db):
            sys.exit("chunks 主表不存在,请先执行全量入库")
        table = db.open_table("chunks")
        ensure_fts_index(table, replace=True)
        _auto_optimize([("chunks", table)])
        print("完成: 已重建主表全文索引 (base_tokenizer=icu)")
        return

    table, all_known = None, {}
    if "chunks" in vecstore.table_names(db) and not args.rebuild:
        table = db.open_table("chunks")
        pairs = library.scan_columns(table, ["file", "md5"])
        all_known = {r["file"]: r["md5"] for r in pairs}
    if args.rebuild:
        files = source_files()
        known = {}
        db.drop_table("chunks", ignore_missing=True)
        table = None
    else:
        files = {}
        for full, rel in iter_pdfs(root):
            if rel == "external" or rel.startswith("external/"):
                sys.exit(doc_utils.RESERVED_SOURCE_ERROR)
            files[rel] = full
        # Ordinary PDF_ROOT sync owns only its own namespace; external rows are managed
        # by the separate external sync job and must never look deleted here.
        known = {rel: md5 for rel, md5 in all_known.items()
                 if not rel.startswith(doc_utils.EXTERNAL_FILE_PREFIX)}
    if args.force and any(p.replace("\\", "/").startswith(doc_utils.EXTERNAL_FILE_PREFIX)
                          for p in args.force):
        sys.exit("外部文件请使用 --only 或 python -m backend.external_ingest")

    to_index, removed = _plan_work(files, known, args)
    _run_plan(db, table, to_index, removed,
              known_files=set() if args.rebuild else set(known),
              kind="full_sync", root=config.PDF_ROOT if not args.rebuild else None)

if __name__ == "__main__":
    main()
