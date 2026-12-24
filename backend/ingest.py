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
from itertools import batched
from pathlib import Path

import pymupdf as fitz
import httpx
import lancedb
import pyarrow as pa

from . import fs_compat, config
from . import doc_utils
from . import ingest_lock
from . import ingest_recovery
from . import library
from . import model_limits, model_outputs
from . import index_profile
from . import ocr_policy
from . import ocr_queue
from . import provider_bindings
from . import vecstore
from .doc_utils import iter_pdfs

# 分块与 OCR 阈值统一由 config 提供,便于前端调整(见 config.SPECS「文档提取」组)
C_ID_RE = re.compile(r"^C\d+")
# 文档类型词:文件名不含 C 编号约定时,若 model_no 命中这些词则视为无效型号
DOC_TYPE_WORDS = ("规格书", "手册", "指南", "说明书", "原理图", "参考", "用户", "快速", "使用")

MB = 1024 * 1024


# ---------- 文件扫描 ----------

def source_files(*, internal=True, external=True, indexed=()) -> dict[str, str]:
    """全量重建和分来源增量共用路径映射，不合并不同存储根下的同名文件。"""
    files = {}
    for root, prefix in doc_utils.source_directories(internal=internal, external=external, indexed=indexed):
        before = len(files)
        for full, rel in iter_pdfs(root):
            files[prefix + rel] = full
        # 漏挂时挂载点本身可能仍是可读空目录；不能让其它根的文件掩盖整根消失。
        if (prefix.startswith(doc_utils.NAMED_ROOT_PREFIX) and len(files) == before
                and any(rel.replace("\\", "/").startswith(prefix) for rel in indexed)):
            raise ValueError(f"命名存储根 {prefix} 扫描为空，请检查挂载，保留现有索引")
    return files


def source_root(rel: str) -> str:
    if rel.replace("\\", "/").startswith(doc_utils.EXTERNAL_FILE_PREFIX):
        key, _ = doc_utils.external_parts(rel)
        return doc_utils.external_roots()[key]
    return os.path.realpath(config.PDF_ROOT)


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
    except Exception:
        return "", "OCR_FAILED"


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
        self.incomplete_native: list[int] = []

    def harvest(self, page, number: int, ocr_dir: str, policy=None, pending=None) -> str:
        """返回该页最终文本(含表格 markdown)。"""
        if policy is None:
            policy = ocr_policy.DocumentPolicy(page.parent)
        text = policy.texts[number - 1]
        decision = policy.decide(number - 1)
        self.decisions[decision.reason] = self.decisions.get(decision.reason, 0) + 1
        if index_profile.is_fts_only():
            issue = doc_utils.lexical_page_issue(page, text, decision.needs_ocr)
            if issue:
                self.warnings.append(f"p{number} {issue['code']}: {issue['message']}")
                if issue["code"] == "FTS_ONLY_OCR_REQUIRED":
                    self.incomplete_native.append(number)
            return self._append_tables(page, number, text)
        if decision.needs_ocr and config.get("ocr_min_chars") > 0:
            producer = ocr_queue.producer()
            if producer is not None and pending is not None:
                self.ocr_calls += 1
                try:
                    task = producer.submit(lambda: render_ocr_page(page, ocr_dir))
                except Exception:
                    self._use_ocr(number, text, "", "OCR_FAILED")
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
            from . import ocr as ocr_mod
            self.ocr_failed += 1
            issue = ocr_mod.warning(err)
            self.warnings.append(f"p{number} {issue['code']}: {issue['message']}")
        elif len(ocr.strip()) > len(text.strip()):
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
        issues = []
        text = doc_utils.page_text_with_tables(page, text, issues, numbered=False)
        self.warnings.extend(f"p{number} {issue['code']}: {issue['message']}" for issue in issues)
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
        raw = f.read()
    fm, _ = doc_utils.split_md_frontmatter(raw)
    pages = doc_utils.md_pages_from_text(raw)
    # 标题和正文必须来自同一次读取。
    outline = doc_utils.md_headings(pages)
    h1 = next((o["title"] for o in outline if o["level"] == 1), "")
    meta["title"] = fm.get("title") or h1 or meta.get("model_no", "")
    if not meta.get("version") and fm.get("version"):
        meta["version"] = fm["version"]
    if not meta.get("category") and fm.get("category"):
        meta["category"] = fm["category"]
    chunks: list[tuple[str, int]] = []
    for number, page in enumerate(pages):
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


def extract_chunks(path: str, rel: str, category_dir: str, ocr_dir: str, identity: dict | None = None):
    if doc_utils.is_markdown(path):
        return _extract_md(path, rel, category_dir)
    meta = parse_meta(rel, category_dir)
    if identity is not None:
        # 仅显式落盘的分类可覆盖目录推断；旧绑定通常只有型号和商品号。
        meta.update({k: identity[k] for k in ("model_no", "c_id", "category") if k in identity})
    tracker = _PageText()
    chunks: list[tuple[str, int]] = []
    doc = doc_utils.open_pdf(path)
    try:
        # 文档标题:优先 PDF 元数据标题,否则型号,否则留空(由调用方兜底)
        meta["title"] = (doc.metadata or {}).get("title", "").strip() or meta.get("model_no", "")
        n_pages = len(doc)                     # 必须在此取值:doc.close() 后不可再访问
        policy = (ocr_policy.DocumentPolicy(doc, threshold=max(200, config.get("ocr_min_chars")))
                  if index_profile.is_fts_only() else ocr_policy.DocumentPolicy(doc))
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

    if tracker.incomplete_native:
        # 单页封面/插图不等于整本扫描件：按全文件判别，只有需要 OCR 的页
        # 占多数才拒绝整文件。少数页仍按原生文字入库并保留 FTS_ONLY_OCR_REQUIRED
        # 告警；多数页需要 OCR 时整文件不发布替代结果，明确失败/partial、待补重试，
        # 保留旧版索引，避免把扫描/低文本的新版本当成完整索引覆盖旧原文。
        if len(tracker.incomplete_native) * 2 > n_pages:
            chunks = []
    tracker.check_document(chunks, n_pages)
    meta["ocr"] = {"calls": tracker.ocr_calls, "failed": tracker.ocr_failed,
                   "decisions": tracker.decisions, "document": policy.summary()}
    meta["warnings"] = tracker.warnings
    return meta, chunks


# ---------- embedding ----------

def _new_client() -> httpx.Client:
    index_profile.require_models("嵌入请求")
    return httpx.Client(timeout=180, headers=config.embedding_headers())


def embed_batch(client: httpx.Client, texts: list[str], *, profile: dict | None = None) -> list[list[float]]:
    index_profile.require_models("嵌入请求")
    # 预建分区只读显式契约，不在进程中替换当前配置或密钥。
    get = config.get if profile is None else profile.__getitem__
    url = f"{str(get('embed_base_url')).rstrip('/')}/embeddings"
    payload = {"model": get("embed_model"), "input": texts}
    input_type = get("embed_input_type_doc")
    if input_type:                 # Cohere 系需要;留空则不发送(OpenAI 兼容模型)
        payload["input_type"] = input_type
    dim = get("embed_dimensions")
    if dim:                        # 显式声明维度,与查询侧保持一致
        payload["dimensions"] = dim
    last_err = None
    attempts = config.get("embed_attempts")
    for attempt in range(attempts):
        wait = 2 * (attempt + 1)
        try:
            with model_limits.slot():
                r = client.post(url, json=payload)
        except httpx.TransportError as exc:
            last_err = type(exc).__name__
        else:
            if r.status_code in _THROTTLE_STATUS:
                wait = _retry_after(r) or 5 * (2 ** attempt)
            elif 200 <= r.status_code < 300:
                return model_outputs.embeddings(r.json(), len(texts), dim)
            elif r.status_code not in (408, 500, 502, 503, 504):
                raise RuntimeError(f"embedding HTTP {r.status_code}")
            last_err = f"HTTP {r.status_code}"
        if attempt + 1 < attempts:
            print(f"  embedding {last_err}，等待 {wait:.1f}s 后重试 ({attempt + 1}/{attempts})",
                  file=sys.stderr, flush=True)
            time.sleep(wait)
    raise RuntimeError(f"embedding 失败({attempts}次尝试): {last_err}")


_THROTTLE_STATUS = (403, 429)


def _retry_after(r) -> float | None:
    """服务商给的 Retry-After(秒);没有或不是数字则返回 None。"""
    try:
        delay = float(r.headers.get("Retry-After", ""))
        return delay if 0 < delay <= 600 else None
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
            if len(vecs) != len(batch):
                raise ValueError(f"向量数量不匹配: 需要 {len(batch)},收到 {len(vecs)}")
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
    total, _ = library.index_disk_usage(path)
    return round(total / 1048576, 1)


def write_state(state: dict):
    state["db_size_mb"] = dir_size_mb(config.DB_PATH)
    try:
        tmp = STATE_FILE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False)
        fs_compat.replace(tmp, STATE_FILE)
    except Exception:
        pass


def extract_one(args):
    rel, full, md5, root, *identity = args
    if root is None:
        root = source_root(rel)
    ocr_dir = tempfile.mkdtemp(prefix="pdfrag_ocr_")
    try:
        category_dir = category_from_dir(full, root)
        # 存储位置名（如 lab42）也不能成为 fallback_model 的候选料号。
        physical = os.path.relpath(full, root).replace(os.sep, "/")
        meta, chunks = extract_chunks(full, physical, category_dir, ocr_dir, *identity)
        if index_profile.is_fts_only() and file_md5(full) != md5:
            raise ValueError("SOURCE_CHANGED: 提取期间原件变化，保留旧索引并等待重试")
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
# 整理时按版本创建时间保留短窗口，而不是删除全部历史版本。只在下次整理时回收。
AUTO_OPTIMIZE_KEEP_MINUTES = 10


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


def _auto_optimize(tables: list[tuple[str, object]], *,
                   keep_minutes: float = AUTO_OPTIMIZE_KEEP_MINUTES) -> None:
    """合并小碎片并增量刷新索引。按创建时间回收较早的版本，不立即清空读者所用的历史。"""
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


def _prepare_rebuild_vectors(db, want: str, profile):
    """校验 --rebuild-vectors 参数并准备主表行与目标向量分区。"""
    cur = profile["embed_model"]
    if want != cur:
        sys.exit(f"--rebuild-vectors {want} 与当前 EMBED_MODEL({cur}) 不一致。\n"
                 f"分区标识由 模型+维度+建库 input_type 决定,必须先把 embed_model 设成 {want}"
                 f"(以及配套的 EMBED_DIMENSIONS / EMBED_INPUT_TYPE_DOC),否则算出的向量"
                 f"会落到错误的分区")
    if "chunks" not in vecstore.table_names(db):
        sys.exit("主表不存在,先跑一次普通索引")
    table = db.open_table("chunks")
    dim = profile["embed_dimensions"]
    if not dim:
        sys.exit("EMBED_DIMENSIONS 未设置;分区表需要明确维度")
    slug = vecstore.model_slug(cur, dim, profile["embed_input_type_doc"])
    rows = library.scan_columns(table, ["uid", "file", "page", "category", "md5", "text"])
    return table, slug, dim, rows


def _write_vectors(part, rows, dim, profile, client):
    """对主表块并发重算，校验每批响应后再合并写入尚未发布的分区。"""
    batch, workers = profile["embed_batch"], profile["embed_workers"]
    pending_rows = []
    done = 0

    def work(chunk):
        texts = [row["text"] for row in chunk]
        vectors = embed_batch(client, texts, profile=profile)
        if len(vectors) != len(chunk) or any(len(vector) != dim for vector in vectors):
            raise ValueError("向量数量或维度与请求不符")
        return chunk, vectors

    # 3.13 的 Executor.map 会一次提交全部批次。只预取一轮，故障后不再把整库发往上游。
    def completed(pool):
        for group in batched(batched(rows, batch), workers):
            yield from pool.map(work, group)

    with ThreadPoolExecutor(workers) as pool:
        for chunk, vectors in completed(pool):
            for row, vector in zip(chunk, vectors):
                pending_rows.append({"uid": row["uid"], "file": row["file"], "page": int(row["page"]),
                                     "category": row["category"], "md5": row["md5"], "vector": vector})
            if len(pending_rows) >= WRITE_FLUSH_CHUNKS:
                vecstore.add_rows(part, pending_rows)
                pending_rows.clear()
            prev_pct = done * 100 // len(rows)
            done += len(chunk)
            pct = done * 100 // len(rows)
            if pct > prev_pct or done == len(rows):
                print(f"  {done}/{len(rows)} ({pct}%)", flush=True)
    if pending_rows:
        vecstore.add_rows(part, pending_rows)


def rebuild_vectors(db, model: str, *, client: httpx.Client, profile: dict, drop_old_vectors: bool = False):
    """调用方持有入库锁，提供与目标契约配套的客户端。只发布目标分区和契约表。"""
    table, slug, dim, rows = _prepare_rebuild_vectors(db, model, profile)
    if not rows:
        print("主表为空,无需重建")
        return
    uids = {row["uid"] for row in rows}
    if len(uids) != len(rows) or not all(uids):
        raise ValueError("主表存在重复或缺失的 uid，未重建向量")
    print(f"对模型 {model} 重算 {len(rows)} 块的向量 → 分区 {slug}", flush=True)
    t0 = time.time()
    previous = None if drop_old_vectors else vecstore.open_partition(db, slug)
    max_rows = len(rows) + (previous.count_rows() if previous is not None else 0)
    with ingest_recovery.rebuild_stage(db, max_rows * (4 * dim + 256), include_meta=True) as stage:
        part = vecstore.ensure_partition(stage, slug, dim)
        extra = ingest_recovery.copy_orphans(previous, part, uids)
        _write_vectors(part, rows, dim, profile, client)
        if part.count_rows() != len(rows) + extra:
            raise RuntimeError("暂存分区行数与预期不符,未替换现有分区")
        if vecstore.coverage(stage, table, slug, part=part)["blocks_covered"] != len(rows):
            raise RuntimeError("暂存分区与主表的 UID/MD5 不匹配，未替换现有分区")
        meta = vecstore.upsert_partition_meta(
            stage, slug, blocks=part.count_rows(), files=len(_table_files(part)),
            model=model, dim=dim, input_type_doc=profile["embed_input_type_doc"],
            input_type_query=profile["embed_input_type_query"], base_url=profile["embed_base_url"])
        if vecstore.ensure_vector_index(part, replace=True):
            print(f"  分区索引已重建: {slug}")
        _auto_optimize([(slug, part), (vecstore.META_TABLE, vecstore._meta_table(stage))])
    print(f"完成: 分区 {slug} 现有 {meta['blocks']} 行 ({meta['files']} 个文件),"
          f"耗时 {time.time()-t0:.0f}s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fts-only", action="store_true",
                    help="为独立空库启用纯全文索引；禁嵌入、重排与 OCR。可用 INDEX_PROFILE=fts_only 持续部署")
    ap.add_argument("--rebuild", action="store_true",
                    help="同盘暂存并重建主表和当前分区,复用未变化的向量,不改动其他模型分区")
    ap.add_argument("--only", nargs="+", default=None,
                    help="仅重处理指定的库内路径,不扫描其它文件或清理删除项")
    ap.add_argument("--force", nargs="*", default=None,
                    help="强制重处理 PDF_ROOT 文件(相对路径),不带参数则扫描该根下全部文件")
    ap.add_argument("--rebuild-vectors", metavar="MODEL", default=None,
                    help="对指定模型重算**全部块**的向量(需先把它设为当前 embed_model)。"
                         "默认保留该模型原有分区数据(按 uid 覆盖写入)")
    ap.add_argument("--drop-old-vectors", action="store_true",
                    help="配合 --rebuild-vectors:仅在成功发布后清理**目标模型自己的**孤立向量"
                         "(默认关闭)。名字里的 old 指该分区的旧数据,**不影响其他模型"
                         "的分区** —— 要清理某个模型的分区,只能把它设为当前模型后再重建")
    ap.add_argument("--rebuild-fts", action="store_true",
                    help="仅重建主表全文索引(切换/升级分词器时使用,不重提 PDF、不重算向量)")
    args = ap.parse_args()
    if args.fts_only:
        os.environ["INDEX_PROFILE"] = "fts_only"

    acquire_lock()
    try:
        _run(args)
    finally:
        release_lock()


def _plan_work(files: dict, known: dict, args, state: dict, retry: set[str]) -> list:
    """完整扫描后再比较哈希。不可读文件仍在源清单里,绝不能落入删除集合。"""
    force_all = args.rebuild or args.only is not None or args.force == []
    forced = {f.replace("\\", "/") for f in (args.force or [])} | retry
    # 父进程一次读取，不把整份关联或配置路径发给各个提取子进程。
    bindings = provider_bindings.external_bindings(files)
    todo = []
    for rel, full in files.items():
        identity = None
        try:
            if rel in bindings:
                if os.path.realpath(full) != doc_utils.resolve_source(rel):
                    raise ValueError("外部手册路径与绑定不一致")
                md5, sha256, _ = provider_bindings.document_hashes(full)
                identity = provider_bindings.external_identity(rel, bindings[rel], md5, sha256)
            else:
                md5 = file_md5(full)
        except Exception as exc:
            state["errors"].append(f"{rel}: {type(exc).__name__}: {exc}")
            state["total_files"] += 1
            continue
        previous = known.get(rel)
        if (not force_all and rel not in forced and previous and previous["md5"] == md5
                and (identity is None or all(previous.get(key) == value for key, value in identity.items()))):
            continue
        todo.append((rel, full, md5, identity))
    state["total_files"] += len(todo)
    return todo


def _init_fts_worker(values):
    # 子进程即使只知道持久 marker，也不能因配置/工作路径变化落入 OCR。
    os.environ["INDEX_PROFILE"] = "fts_only"
    config.override_local(values)


def _extract_phase(to_index: list, root: str, state: dict, t0: float) -> list:
    """本地多文档进程池与整轮共用的 OCR 线程通路。"""
    total = len(to_index)
    parse_workers = min(config.get("extract_workers"), max(1, total))
    lexical = index_profile.is_fts_only()
    workers = 0 if lexical else config.get("ocr_workers")
    state.update({"phase": "extracting", "extract": {"done": 0, "total": total},
                  "concurrency": {"extract_workers": parse_workers, "ocr_workers": workers}})
    write_state(state)
    extracted = []
    values = {name: item["value"] for name, item in config.snapshot().items()}
    context = multiprocessing.get_context("spawn")
    from contextlib import nullcontext
    with (nullcontext() if lexical else ocr_queue.OCRPool(context, parse_workers, workers)) as pool:
        initializer = _init_fts_worker if lexical else ocr_queue.initialize_worker
        initargs = (values,) if lexical else (values, pool.channels)
        with ProcessPoolExecutor(parse_workers, mp_context=context,
                                 initializer=initializer, initargs=initargs) as ex:
            futures = {ex.submit(extract_one, (rel, full, md5, root or source_root(rel), *identity)): rel
                       for rel, full, md5, *identity in to_index}
            for done, fut in enumerate(as_completed(futures), 1):
                try:
                    rel, full, md5, meta, chunks = fut.result()
                except Exception as exc:
                    rel = futures[fut]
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


def _rows_from_embedding(emb: list, rel: str, md5: str, meta: dict,
                         *, lexical: bool = False) -> tuple[list[dict], list[dict]]:
    """把嵌入结果拆成 (主表行, 分区行)。

    主表行含文本与元数据(无向量),分区行只含 uid + 过滤列 + 向量。两侧按 uid 对应。
    块序按页内出现顺序编号 —— uid 依赖它保证唯一(同页可能有逐字相同的块)。
    """
    main_rows, vec_rows = [], []
    uids = ingest_recovery.chunk_uids(rel, (int(e["page"]) for e in emb))
    for uid, e in zip(uids, emb):
        page = int(e["page"])
        main_rows.append({
            "text": e["text"], "file": rel, "page": page,
            "category": meta["category"], "model_no": meta["model_no"],
            "c_id": meta["c_id"], "version": meta["version"],
            "title": meta.get("title", ""), "md5": md5, "uid": uid,
        })
        if not lexical:
            vec_rows.append({
                "uid": uid, "file": rel, "page": page,
                "category": meta["category"], "md5": md5, "vector": e["vector"],
            })
    return main_rows, vec_rows


class _BatchWriter:
    """按 WRITE_FLUSH_CHUNKS 缓冲批量写入主表与向量分区,仅为已有文件发起删除。"""

    def __init__(self, db, table, part, existing: set[str], state: dict,
                 pending: ingest_recovery.Pending | None = None):
        self.db = db
        self.pending = pending
        self.table = table
        self.part = part
        self.existing = existing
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
        # 主表与现役分区任一侧可能存在旧行,两侧都按文件整体覆盖。
        overwrite = [f for f in self.files if f in self.existing]
        try:
            if self.pending is not None:
                # 在改主表前持久化。下一批开始时上一批双写已成功,不必保留整轮清单。
                self.pending.save((self.pending.files - self.pending.written).union(self.files))
            if self.table is None:
                self.table = self.db.create_table("chunks", data=self.main_rows, schema=schema())
            else:
                if index_profile.is_fts_only() and overwrite:
                    # 一个事务替换本批文件:失败不先删除现役原文;与模型双写旧契约无关。
                    where = "file IN (" + ",".join(f"'{esc_file(f)}'" for f in overwrite) + ")"
                    merge = self.table.merge_insert("uid").when_matched_update_all()
                    merge.when_not_matched_insert_all().when_not_matched_by_source_delete(where).execute(self.main_rows)
                else:
                    if overwrite:
                        _delete_files_batch(self.table, overwrite)
                    self.table.add(self.main_rows)
            if self.part is not None and self.vec_rows:
                if overwrite:
                    _delete_files_batch(self.part, overwrite)
                vecstore.add_rows(self.part, self.vec_rows)
            self.written += count
            if self.pending is not None:
                self.pending.written.update(self.files)
                self.state.update(done=len(self.pending.written), chunks=self.written)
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
                 known_files: set[str] | None = None, *, pending=None, reuse=None):
    """阶段二:并发 embedding,主线程批量写库。返回 (table, 已写入块数)。"""
    total = len(extracted)
    lexical = index_profile.is_fts_only()
    state.update({"phase": "indexing", "done": 0, "embed": {"done": 0, "total": 0 if lexical else total}})
    if lexical:
        state["native_index"] = {"done": 0, "total": total}
    slug = index_profile.LEXICAL_PENDING_SLUG if lexical else vecstore.current_slug()
    dim = 0 if lexical else config.get("embed_dimensions")
    part = vecstore.ensure_partition(db, slug, dim) if dim else None
    existing = known_files if known_files is not None else _table_files(table) | _table_files(part)
    writer = _BatchWriter(db, table, part, existing, state, pending)

    def work(rel, chunks, full, md5):
        if lexical:
            if file_md5(full) != md5:
                raise ValueError("SOURCE_CHANGED: 索引前原件变化，保留待补状态")
            return [{"text": text, "page": page, "vector": None} for text, page in chunks]
        if reuse and rel in reuse:
            return [{"text": text, "page": page, "vector": None} for text, page in chunks]
        result = embed_file(rel, chunks, n_batches)
        if len(result) != len(chunks) or dim and any(len(row["vector"]) != dim for row in result):
            raise ValueError("向量数量或维度与请求不符")
        return result

    with ThreadPoolExecutor(config.get("embed_workers")) as ex:
        futures = {ex.submit(work, rel, chunks, full, md5): (rel, md5, meta)
                   for rel, full, md5, meta, chunks in extracted}
        for i, fut in enumerate(as_completed(futures), 1):
            rel, md5, meta = futures.pop(fut)
            state.update({"native_index" if lexical else "embed": {"done": i, "total": total},
                          "current": rel, "elapsed": round(time.time() - t0, 1)})
            try:
                main_rows, vec_rows = _rows_from_embedding(fut.result(), rel, md5, meta, lexical=lexical)
            except Exception as e:
                print(f"  [失败] {rel}: {e}")
                state["errors"].append(f"{rel}: {e}")
            else:
                writer.add(rel, main_rows, [] if reuse and rel in reuse else vec_rows)
                print(f"  [{i}/{total}] {rel} ({len(main_rows)} 块)")
            write_state(state)
    writer.flush()
    return writer.table, writer.written


def _finish_tables(db, table, slug: str, removed: set[str], state: dict, *, optimize: bool = True):
    """即使主表已无该文件,仍需清理上次中断遗留的现役分区行。"""
    lexical = index_profile.is_fts_only()
    part = None if lexical else vecstore.open_partition(db, slug)
    if removed:
        for target in (table, part):
            if target is not None:
                _delete_files_batch(target, sorted(removed))
        state["removed"] = len(removed)
    if part is not None:
        vecstore.upsert_partition_meta(db, slug, blocks=part.count_rows(), files=len(_table_files(part)))
        if vecstore.ensure_vector_index(part, replace=False):
            print(f"  分区索引已创建: {slug}")
    if table is not None:
        ensure_fts_index(table)
    if optimize:
        tables = [("chunks", table)]
        if not lexical:
            tables += [(slug, part), (vecstore.META_TABLE, vecstore._meta_table(db))]
        _auto_optimize(tables)


def _append_history(added: int, removed: int, n_chunks: int, elapsed: float, skipped: list,
                    *, status="done", total_files=None, error_count=0):
    history = {"time": datetime.now().isoformat(timespec="seconds"), "added": added,
               "removed": removed, "chunks": n_chunks, "elapsed": elapsed, "skipped": skipped,
               "status": status, "total_files": added if total_files is None else total_files,
               "error_count": error_count}
    try:
        # 统一走 data/ 下的持久路径;读取时兼容旧的容器内历史。
        library.append_ingest_history(history)
    except Exception as exc:
        # 历史写入失败不撤销已完成的索引,但必须留下可见警告。
        print(f"  [警告] 索引历史写入失败: {type(exc).__name__}: {exc}", file=sys.stderr)


def _finish_job(state, t0):
    elapsed = round(time.time() - t0, 1)
    status = "done"
    if state["errors"] or state["skipped"]:
        status = "partial" if state["done"] or state["removed"] else "failed"
    state.update(phase=status, elapsed=elapsed, error_count=len(state["errors"]),
                 finished_at=datetime.now().isoformat(timespec="seconds"))
    if state["total_files"] or state["removed"] or status != "done":
        state["current"] = ""
        _append_history(state["done"], state["removed"], state["chunks"], elapsed, state["skipped"],
                        status=status, total_files=state["total_files"], error_count=state["error_count"])
    else:
        state["current"] = "无需更新"
    write_state(state)
    print(f"{status}: 成功 {state['done']}/{state['total_files']} 个文件 / {state['chunks']} 块,"
          f"移除 {state['removed']} 个,耗时 {elapsed:.1f}s")


def _rebuild_documents(db, extracted, removed, state, t0, pending, n_batches):
    lexical = index_profile.is_fts_only()
    slug = index_profile.LEXICAL_PENDING_SLUG if lexical else vecstore.current_slug()
    dim = 0 if lexical else config.get("embed_dimensions")
    estimated = sum(len(text.encode()) + 4 * dim + 256
                    for *_, chunks in extracted for text, _ in chunks)
    with ingest_recovery.rebuild_stage(db, estimated, include_meta=bool(dim)) as stage:
        reuse = set()
        if dim:
            part = vecstore.ensure_partition(stage, slug, dim)
            reuse = ingest_recovery.copy_reusable(db, part, extracted, slug, pending.files)
        fresh, count = _index_phase(stage, None, extracted, state, t0, n_batches,
                                    known_files=set(), reuse=reuse)
        if (state["errors"] or fresh is None or count != sum(len(item[-1]) for item in extracted)
                or fresh.count_rows() != count
                or dim and vecstore.open_partition(stage, slug).count_rows() != count):
            raise RuntimeError("暂存表写入不完整,未替换现有索引")
        _finish_tables(stage, fresh, slug, set(), state)
    # 暂存阶段的进度不是已发布的成功数。切换完成后才计入历史和刷新快照。
    state.update(done=len(extracted), chunks=count, removed=len(removed))
    pending.save(set())
    _refresh_entity_snapshot(db.open_table("chunks"))


def _selected_files(paths: list[str]) -> dict:
    """只处理调用方明确选择的文件;不扫描语料,也不推断文件删除。"""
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

    return selected


def _connect():
    db = lancedb.connect(config.DB_PATH)
    index_profile.prepare_write(db)
    ingest_recovery.recover(db)
    return db


def _existing_files(table, part, files: list[str]) -> set[str]:
    """窄条件查询指定路径是否已存在于主表或现役向量分区,避免对全新文件执行无效 delete。"""
    unique = list(dict.fromkeys(files))
    found: set[str] = set()
    for start in range(0, len(unique), _DELETE_BATCH_FILES):
        chunk = unique[start:start + _DELETE_BATCH_FILES]
        quoted = ",".join(f"'{esc_file(rel)}'" for rel in chunk)
        where = f"file IN ({quoted})"
        for target in (table, part):
            if target is not None:
                found.update(library.scan_arrow(target, ["file"], where=where).column("file").to_pylist())
    return found


def _sync_inventory(db, table, args, pending, state):
    """扫描有所有权的命名空间。普通增量只额外读取明确待补的外部文件。"""
    if args.only is not None:
        files = _selected_files(args.only)
        part = None if index_profile.is_fts_only() else vecstore.open_partition(db, vecstore.current_slug())
        existing = _existing_files(table, part, list(files))
        return files, {}, existing, set()

    external = state["kind"] == "external_sync"
    prefix = doc_utils.EXTERNAL_FILE_PREFIX
    if any(p.replace("\\", "/").startswith(prefix) for p in (args.force or [])):
        sys.exit("外部文件请使用 --only 或 python -m backend.external_ingest")

    # 旧 Windows 索引可能保留反斜杠；普通增量也不能清掉这样的外部记录。
    outside = r"(file LIKE 'external/%' OR file LIKE 'external\\%')"
    where = None if args.rebuild else (outside if external else "NOT " + outside)
    # external_sync 还要识别新增/冲突绑定，不能只因文件内容未变就跳过旧的型号。
    columns = ["file", "md5", "model_no", "c_id", "category"] if external else ["file", "md5"]
    pairs = library.scan_arrow(table, columns, where=where).to_pylist() if table is not None else []
    known = {row["file"]: row for row in pairs}
    part = None if index_profile.is_fts_only() else vecstore.open_partition(db, vecstore.current_slug())
    existing = set(known)
    if part is not None:
        existing.update(library.scan_arrow(part, ["file"], where=where).column("file").to_pylist())
    # 主表、向量孤行、待补清单中的外部根都须确认可用，之后才能计算删除或销账。
    files = source_files(internal=not external, external=external or args.rebuild,
                         indexed=existing | pending.files)
    if args.rebuild:
        if not files:
            raise ValueError("没有可重建的源文件,保留现有索引")
        if any(rel.startswith(prefix) and rel not in files
               for rel in (name.replace("\\", "/") for name in existing | pending.files)):
            raise ValueError("有外部文档缺失,请先检查外部存储根或显式同步外部来源")
        return files, known, set(known), set(known) - set(files)

    # 中断可能早于首次主表写入:源和两张表都没有的项只销账,不虚报移除数。
    stale = {rel for rel in pending.files if rel.replace("\\", "/").startswith(prefix) == external
             and rel not in files and rel not in existing}
    if stale:
        pending.save(pending.files - stale)
    removed = existing - set(files)
    if not external:
        for rel in pending.files:
            if not rel.replace("\\", "/").startswith(prefix):
                continue
            try:
                full = doc_utils.resolve_source(rel)
            except FileNotFoundError:
                full = ""
            if not os.path.isfile(full) or not full.lower().endswith((".pdf",) + doc_utils.MD_SUFFIXES):
                state["errors"].append(f"待补外部文档缺失: {rel}")
                state["total_files"] += 1
                continue
            files[rel] = full
            existing.add(rel)
    return files, known, existing, removed


def _run_plan(db, table, to_index, removed, *, known_files, state, t0, pending, rebuild, only=False):
    n_batches = [0]
    extracted = []
    lexical = index_profile.is_fts_only()
    if lexical and to_index and not rebuild:
        # 增量/only 可能写入部分文件，尝试前登记以便同 hash 也重试；
        # 全量重建在 staging 原子切换，失败不得增加未改变旧文件的 pending。
        pending.save(pending.files | {entry[0] for entry in to_index})
    if to_index and not (rebuild and state["errors"]):
        extracted = _extract_phase(to_index, None, state, t0)
    if rebuild:
        if not state["errors"] and not state["skipped"]:
            if len(extracted) != len(to_index):
                raise RuntimeError("提取结果不完整,未替换现有索引")
            _rebuild_documents(db, extracted, removed, state, t0, pending, n_batches)
    else:
        if extracted:
            table, _ = _index_phase(db, table, extracted, state, t0, n_batches,
                                    known_files=known_files, pending=pending)
        if pending.written or removed:
            should_optimize = lexical or bool(removed) or not only or len(pending.written) >= 5
            slug = index_profile.LEXICAL_PENDING_SLUG if lexical else vecstore.current_slug()
            _finish_tables(db, table, slug, removed, state, optimize=should_optimize)
            pending.save(pending.files - pending.written - removed)
            _refresh_entity_snapshot(table)
    if n_batches[0]:
        print(f"embedding 请求 {n_batches[0]} 批")
    _finish_job(state, t0)


def _run_documents(kind, *, only=None, force=None, rebuild=False):
    state = {
        "kind": kind, "phase": "extracting", "total_files": 0, "done": 0, "removed": 0,
        "extract": {"done": 0, "total": 0}, "embed": {"done": 0, "total": 0},
        "chunks": 0, "elapsed": 0.0, "current": "", "errors": [], "skipped": [],
    }
    t0 = time.time()
    try:
        doc_utils.source_roots()
        db = _connect()
        table = db.open_table("chunks") if "chunks" in vecstore.table_names(db) else None
        lexical = index_profile.is_fts_only()
        if lexical:
            state["index_profile"] = "fts_only"
        slug = index_profile.LEXICAL_PENDING_SLUG if lexical else vecstore.current_slug()
        pending = ingest_recovery.Pending(db, slug)
        args = argparse.Namespace(only=only, force=force, rebuild=rebuild)
        files, known, existing, removed = _sync_inventory(db, table, args, pending, state)
        todo = _plan_work(files, known, args, state, pending.files)
        _run_plan(db, table, todo, removed, known_files=existing, state=state,
                  t0=t0, pending=pending, rebuild=rebuild, only=only is not None)
    except (Exception, SystemExit) as exc:
        state["errors"].append(f"{type(exc).__name__}: {exc}")
        _finish_job(state, t0)
        raise
    if state["phase"] in ("partial", "failed"):
        sys.exit(f"入库未全部完成: {state['phase']},错误 {state['error_count']} 个,跳过 {len(state['skipped'])} 个")


def _run_only(paths: list[str]) -> None:
    _run_documents("selected_files", only=paths)


def run_external_sync() -> None:
    """同步默认和命名外部根，不触碰 PDF_ROOT 文件或索引行。"""
    _run_documents("external_sync")


def _run(args):
    only = getattr(args, "only", None)
    if only is not None:
        if (getattr(args, "rebuild", False) or getattr(args, "rebuild_vectors", None)
                or getattr(args, "rebuild_fts", False) or getattr(args, "drop_old_vectors", False)):
            sys.exit("--only 不能与 rebuild/向量/FTS 重建选项同时使用")
        _run_only(only)
        return

    if getattr(args, "drop_old_vectors", False) and not getattr(args, "rebuild_vectors", None):
        sys.exit("--drop-old-vectors 只能与 --rebuild-vectors 一起用"
                 "(它是「是否保留该模型的孤立向量」的开关)")
    if getattr(args, "rebuild_vectors", None):
        index_profile.require_models("向量重建")
        profile = {name: spec["value"] for name, spec in config.snapshot().items() if name.startswith("embed_")}
        with _new_client() as client:
            rebuild_vectors(_connect(), args.rebuild_vectors, client=client, profile=profile,
                            drop_old_vectors=args.drop_old_vectors)
        return
    if getattr(args, "rebuild_fts", False):
        db = _connect()
        if "chunks" not in vecstore.table_names(db):
            sys.exit("chunks 主表不存在,请先执行全量入库")
        table = db.open_table("chunks")
        ensure_fts_index(table, replace=True)
        _auto_optimize([("chunks", table)])
        print("完成: 已重建主表全文索引 (base_tokenizer=icu)")
        return

    _run_documents("full_sync", force=args.force, rebuild=args.rebuild)

if __name__ == "__main__":
    main()
