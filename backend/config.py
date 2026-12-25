"""配置中心。

分两层:
* **环境/路径类**(部署相关,不暴露给前端):密钥(嵌入/OCR)、根目录、索引路径、
  MCP 开关、管理令牌。从项目根 .env 读取,改动需重启。
* **可调参数**(SETTINGS):检索融合、片段、排序、缓存、外部接口、文档提取、
  索引吞吐、OCR 后端。 .env 提供初始值,前端可在运行时覆盖;覆盖持久化到
  data/settings.json。

调用方统一用 get("name") 读取可调参数。常驻服务里的检索参数即时生效;
索引子进程与并发池在任务启动时读取快照,修改后由下一轮索引使用。
"""
import json
import hashlib
import math
import os
import threading
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

from . import fs_compat
from .cpu_capacity import default_extract_workers

ROOT = Path(__file__).resolve().parent.parent
# stdio 客户端凭据只接受启动进程传入的值，不能由服务端 .env 自行授权。
STDIO_MANUAL_TOKEN = os.getenv("PDF_RAG_MANUAL_TOKEN", "")
load_dotenv(ROOT / ".env")

def embedding_headers() -> dict[str, str]:
    """本地兼容服务可不设密钥，避免 HTTP 客户端拒绝空 Bearer 头。"""
    key = EMBED_API_KEY.strip()
    return {"Authorization": f"Bearer {key}"} if key else {}


# ---------- 环境类(部署相关) ----------

# 默认值按**仓库内布局**定位:交付包解压到任意路径都能直接跑,不必先改配置。
# 指向别处(如手册放在别的盘)时在 .env 里给 PDF_ROOT / DB_PATH 覆盖即可。
# 用 `or` 而非 getenv 默认值:.env 里 "PDF_ROOT="(空值)也算留空,须回退包内布局,
# 与 DEPLOY.md「留空即用包内布局」的承诺一致(getenv 只对"变量不存在"生效)。
PDF_ROOT = os.getenv("PDF_ROOT") or str(ROOT / "pdf")
DB_PATH = os.getenv("DB_PATH") or str(ROOT / "index.lance")
# 外部来源文档单独存放,不写入部署中通常只读的 PDF_ROOT。
EXTERNAL_ROOT = os.getenv("EXTERNAL_ROOT") or str(ROOT / "data" / "external")
EXTERNAL_ROOTS_JSON = os.getenv("EXTERNAL_ROOTS_JSON", "{}")
EXTERNAL_MAX_BYTES = int(os.getenv("EXTERNAL_MAX_BYTES", str(64 * 1024 * 1024)))
LCSC_ENABLED = os.getenv("LCSC_ENABLED", "0").strip().lower() in ("1", "true", "yes", "on")

# 嵌入服务密钥始终只从环境读取,绝不入库、不入包、不进前端。
EMBED_API_KEY = os.getenv("EMBED_API_KEY", "")

# OCR 远程服务的密钥同理:只从环境读。OCR 的地址/模型/提示词已进注册表可前端调,
# 但密钥绝不进 —— 与 EMBED_API_KEY 同一条边界。
OCR_API_KEY = os.getenv("OCR_API_KEY", "")

# 管理权限默认令牌模式；可信自用实例可显式启用 trusted_local。
ADMIN_AUTH_MODE = os.getenv("ADMIN_AUTH_MODE", "token").strip().lower()
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "")

# 单份附件的权限独立于管理操作；空模式兼容只配置 ADMIN_TOKEN 的旧部署。
MANUAL_ACCESS = os.getenv("MANUAL_ACCESS", "").lower()
MANUAL_TOKEN = os.getenv("MANUAL_TOKEN", "")
MANUAL_TOKEN_HEADER = os.getenv("MANUAL_TOKEN_HEADER", "")
# 独立 MCP 跨容器运行时，委托给唯一负责落盘、索引的后端。
MCP_MANUAL_BACKEND = os.getenv("MCP_MANUAL_BACKEND", "")

# MCP 是否挂载进后端进程(单容器单进程,省一个 Python
# 进程的内存)。默认开启:后端启动时把 MCP 应用挂在 /mcp 路径,与 HTTP API 同端口(8100)。
# 设 MCP_INPROC=0 则后端不挂 MCP,改为独立进程跑 server.py(旧的 8101 双容器形态)。
MCP_INPROC = os.getenv("MCP_INPROC", "1") not in ("0", "false", "False")
MCP_PATH = os.getenv("MCP_PATH", "/mcp")

SKIP_DIRS = {".venv", ".git", "__pycache__", ".uv"}
SETTINGS_FILE = ROOT / "data" / "settings.json"

# 同一数据卷上的所有进程必须遵守相同预算；不随数据包、网页设置或单次任务改变。
MODEL_MAX_CONCURRENCY = int(os.getenv("MODEL_MAX_CONCURRENCY") or 0)
MODEL_QUEUE_TIMEOUT = float(os.getenv("MODEL_QUEUE_TIMEOUT") or 180)
if not 0 <= MODEL_MAX_CONCURRENCY <= 256 or not 0 < MODEL_QUEUE_TIMEOUT <= 3600:
    raise ValueError("MODEL_MAX_CONCURRENCY 应为 0–256，MODEL_QUEUE_TIMEOUT 应在 (0, 3600] 秒内")


# ---------- 可调参数注册表 ----------

_UNSET = object()


class Spec:
    """一个可调项:类型、默认值、取值范围与说明。kind 决定前端控件类型。

    label 是面向人的中文名(前端默认显示它);name 是机器标识符
    (settings.json 的键、API 参数),永不显示给用户除非开"显示变量名"。
    """

    __slots__ = ("name", "label", "kind", "_default", "group", "desc", "env_key", "lo", "hi")

    def __init__(self, name, label, kind, default, group, desc, env_key=None, lo=None, hi=None):
        self.name = name
        self.label = label
        self.kind = kind
        self._default = default
        self.group = group
        self.desc = desc
        self.env_key = env_key
        self.lo = lo
        self.hi = hi

    def coerce(self, raw):
        """把外部输入转成正确类型并校验范围。"""
        if self.kind == "bool":
            if isinstance(raw, bool):
                return raw
            return str(raw).strip().lower() in ("1", "true", "yes", "on")
        if self.kind == "int":
            val = int(raw)
        elif self.kind == "float":
            val = float(raw)
        else:
            return str(raw)
        if self.lo is not None and val < self.lo:
            raise ValueError(f"「{self.label}」不能小于 {self.lo}")
        if self.hi is not None and val > self.hi:
            raise ValueError(f"「{self.label}」不能大于 {self.hi}")
        return val

    @property
    def default(self):
        return self._default() if callable(self._default) else self._default

    def initial(self, default=_UNSET):
        """初始值:优先 .env,其次内置默认值。"""
        if self.env_key and os.getenv(self.env_key) is not None:
            raw = os.getenv(self.env_key)
            if self.name != "extract_workers" or raw.strip().lower() not in ("", "auto"):
                return self.coerce(raw)
        return self.default if default is _UNSET else default


_SPECS = [
    # ---- 嵌入服务 ----
    # 与向量强绑定:换模型会使已有向量与新查询向量不在同一空间,检索静默变差。
    # 因此这几项随数据包一起导出导入,让数据自带"解释自己所需的模型"。
    # **密钥不在此列** —— 密钥只从环境读取,绝不写入配置文件或数据包。
    Spec("embed_base_url", "嵌入服务地址", "str", "https://api.siliconflow.cn/v1", "嵌入服务",
         "嵌入/重排接口的服务地址。随数据包导出,导入时可一并应用",
         "EMBED_BASE_URL"),
    Spec("embed_model", "嵌入模型", "str", "Qwen/Qwen3-Embedding-8B", "嵌入服务",
         "嵌入模型名。换模型会使已有向量不可比,导入前按此校验", "EMBED_MODEL"),
    Spec("reranker_model", "重排模型", "str", "qwen3-reranker-8b", "嵌入服务",
         "重排模型名。不影响向量可比性,只影响结果排序", "RERANKER_MODEL"),
    # Cohere 系嵌入模型要求区分"建库"与"查询"两种输入类型,且两者产生的向量不同空间,
    # 必须配对使用。留空则不发送该字段(OpenAI 兼容模型如 qwen3 系不需要)。
    # 这两项属于嵌入契约的一部分,因此随数据包一起导出导入。
    Spec("embed_input_type_doc", "建库输入类型", "str", "", "嵌入服务",
         "建索引时的 input_type,如 search_document。留空则不发送(仅 Cohere 系模型需要)",
         "EMBED_INPUT_TYPE_DOC"),
    Spec("embed_input_type_query", "查询输入类型", "str", "", "嵌入服务",
         "检索时的 input_type,如 search_query。留空则不发送", "EMBED_INPUT_TYPE_QUERY"),
    # 显式声明输出维度,不依赖服务商默认值。上游默认值是可变的(Qwen3-8B 原生 4096,
    # 实测某服务商默认返回 768),一旦默认值变化,查询向量就会与索引维度不符;
    # 高维查低维索引时 lance 会静默截断,不会报错。
    # 0 = 不发送该字段(仅用于兼容不支持 dimensions 的服务商)。
    Spec("embed_dimensions", "向量维度", "int", 768, "嵌入服务",
         "嵌入输出维度,必须与索引一致。0 = 不发送该参数,由服务商决定(不推荐)",
         "EMBED_DIMENSIONS", 0, 4096),

    # ---- 向量分区 ----
    # 一个块可以同时存有多个模型的向量(用户先后用不同模型索引过)。检索时每个块
    # 只用一个模型的向量 —— 不同模型的向量空间不可比,混在一次距离计算里没有意义。
    # 这两项决定"用哪个模型、不用哪个",格式为逗号分隔的分区 slug 或模型名。
    Spec("vector_models_priority", "向量模型优先级", "str", "", "向量分区",
         "逗号分隔的优先顺序(分区 slug 或模型名)。一个块有多个模型的向量时用列表中"
         "第一个命中的;留空 = 只用当前配置的模型", "VECTOR_MODELS_PRIORITY"),
    Spec("vector_models_exclude", "排除的向量模型", "str", "", "向量分区",
         "逗号分隔、不参与检索的分区 slug 或模型名。与优先级冲突时以排除为准。"
         "被排除模型的块仍可被全文/子串通道召回", "VECTOR_MODELS_EXCLUDE"),
    Spec("vector_coverage_min", "向量覆盖率下限", "float", 1.0, "向量分区",
         "分区覆盖率低于此值时向量通道标记降级(部分块没有该模型的向量,候选池缩水)。"
         "1.0 = 必须全覆盖才算可信;0 = 不检查", "VECTOR_COVERAGE_MIN", 0.0, 1.0),

    # ---- 检索融合 ----
    Spec("page_peak_per_channel", "每通道同页只取最高分", "bool", False, "检索融合",
         "实验选项：同一页的多个命中块只贡献本通道最高分，跨通道仍累加；保留全部块用于选取证据。",
         "PAGE_PEAK_PER_CHANNEL"),
    Spec("rrf_k", "融合平滑常数", "int", 60, "检索融合",
         "RRF 融合常数:第 r 名的贡献为 1/(rrf_k+r),越大则名次差异越平缓",
         "RRF_K", 1, 1000),
    Spec("substring_bonus_rank", "型号召回名次", "int", 5, "检索融合",
         "精确子串(型号)召回折算成的名次,越小权重越高",
         "SUBSTRING_BONUS_RANK", 0, 60),
    Spec("cand_mult", "候选放大倍数", "int", 8, "检索融合",
         "每通道候选数 = top_k × 该倍数(不按类别过滤时)", "CAND_MULT", 1, 50),
    Spec("cand_mult_category", "类别候选倍数", "int", 10, "检索融合",
         "每通道候选数 = top_k × 该倍数(按类别过滤时)", "CAND_MULT_CATEGORY", 1, 50),
    Spec("cand_floor", "候选数下限", "int", 80, "检索融合",
         "每通道候选数下限。过浅会让答案页进不了重排池(实测大手册如 MSM8916 的"
         "答案页单通道第 6 名但融合后进不了前 40,提到 80 后 snippet@5 +14pp)",
         "CAND_FLOOR", 5, 500),
    Spec("rerank_pool_mult", "重排池倍数", "int", 4, "检索融合",
         "重排候选数取 top_k × 倍数与重排池下限中的较大值，精确文件过滤另有上限", "RERANK_POOL_MULT", 1, 50),
    Spec("rerank_pool_floor", "重排池下限", "int", 24, "检索融合",
         "进入重排的候选数下限", "RERANK_POOL_FLOOR", 5, 300),
    Spec("rerank_rank_weight", "旧重排名次权重（已停用）", "float", 0.0, "检索融合",
         "兼容保留；当前排序不使用此权重。仅为读取旧配置，调整不会改变排序。",
         "RERANK_RANK_WEIGHT", 0.0, 10.0),
    Spec("rerank_tie_tolerance", "重排平局阈值", "float", 0.0, "检索融合",
         "相邻两页重排分差小于该值视为平局,平局时查询型号与文件身份匹配者在前。"
         "背景:同族手册两页的重排分差(实测 0.006)低于重排自身抖动(0.004-0.008)。"
         "实测(55 条评测)0.02-0.05 无净收益(查询不含型号时无从裁决);"
         "换用含型号的查询方式后可重测。0 = 禁用", "RERANK_TIE_TOLERANCE", 0.0, 0.5),

    # ---- 片段 ----
    # 宽度 900 是实测结果:表格页的答案值常在页文本 1300-2000 字符处,600 宽的窗口
    # 框不住(55 条评测 snippet@1 58%→62%、snippet@5 73%→91%)。
    Spec("snippet_width", "片段宽度", "int", 900, "片段",
         "返回片段的目标宽度(字符)。片段取查询感知窗口而非块首", "SNIPPET_WIDTH", 120, 3000),
    Spec("display_top_width", "前两条证据展示宽度", "int", 0, "片段",
         "仅扩展最终返回的前两条证据，不改变重排输入或排名；0 或不大于片段宽度时不扩展。",
         "DISPLAY_TOP_WIDTH", 0, 3000),
    Spec("window_stride_div", "滑窗精细度", "int", 4, "片段",
         "滑窗步长 = 片段宽度 ÷ 该值,越小越精细也越慢", "WINDOW_STRIDE_DIV", 1, 16),
    Spec("num_unit_bonus", "参数值加分", "float", 1.5, "片段",
         "窗口含「数字+单位」时的加分:参数值几乎总以这种形式出现",
         "NUM_UNIT_BONUS", 0.0, 10.0),
    Spec("toc_scan_chars", "目录页扫描字数", "int", 900, "片段",
         "判定封面/目录/修订史页时扫描的页首字符数", "TOC_SCAN_CHARS", 100, 5000),

    # ---- 排序 ----
    Spec("penalty_cover", "封面惩罚系数", "float", 0.90, "排序",
         "有封面内容特征且无参数证据/强相关性的首页才惩罚,1.0 表示不惩罚", "PENALTY_COVER", 0.1, 1.0),
    Spec("penalty_toc_rev", "目录页惩罚系数", "float", 0.75, "排序",
         "目录/修订史页的排序惩罚系数", "PENALTY_TOC_REV", 0.1, 1.0),
    Spec("block_sim_threshold", "旧同文档阈值（已停用）", "float", 0.4, "排序",
         "兼容保留;当前只按同 MD5 内容去重,不同字节不再按相似度合并",
         "BLOCK_SIM_THRESHOLD", 0.0, 1.0),
    Spec("max_per_doc", "单文件条数上限", "int", 0, "排序",
         "同一文件最多返回几条。0 = 不限。实测收紧会挤掉正确文件的名额",
         "MAX_PER_DOC", 0, 50),
    Spec("rerank_on_window", "窗口送重排", "bool", True, "排序",
         "只把最相关窗口送重排(而非整块):提升答案命中并大幅降低重排载荷",
         "RERANK_ON_WINDOW"),
    Spec("rerank_meta", "重排带身份行", "bool", True, "排序",
         "送重排时前置一行文档身份(文件名/型号/类别),用于区分同族文档",
         "RERANK_META"),

    # ---- 缓存 ----
    Spec("query_cache_ttl", "结果缓存时长", "float", 600.0, "缓存",
         "相同查询的结果缓存秒数。0 = 关闭", "QUERY_CACHE_TTL", 0.0, 86400.0),
    Spec("query_cache_size", "结果缓存条数", "int", 256, "缓存",
         "结果缓存条数上限", "QUERY_CACHE_SIZE", 0, 100000),
    Spec("embed_cache_size", "查询向量缓存条数", "int", 512, "缓存",
         "查询向量本地缓存条数。命中后不再请求嵌入接口。0 = 关闭", "EMBED_CACHE_SIZE", 0, 100000),

    # ---- 外部接口 ----
    Spec("http_timeout", "接口总超时", "float", 180.0, "外部接口",
         "调用嵌入/重排接口的总超时(秒)", "HTTP_TIMEOUT", 5.0, 600.0),
    Spec("http_connect_timeout", "连接超时", "float", 15.0, "外部接口",
         "建立连接的超时(秒)", "HTTP_CONNECT_TIMEOUT", 1.0, 120.0),
    Spec("retry_attempts", "失败重试次数", "int", 4, "外部接口",
         "接口失败重试次数。服务商密集请求下会返回 403/429", "RETRY_ATTEMPTS", 1, 10),
    Spec("retry_base_delay", "重试退避基数", "float", 1.0, "外部接口",
         "重试基础退避时长(秒),按 2^i 递增", "RETRY_BASE_DELAY", 0.0, 30.0),
    Spec("embed_attempts", "嵌入重试次数", "int", 5, "外部接口",
         "建索引时每批嵌入的重试次数。限流(403/429)按分钟计,退避比普通失败长得多",
         "EMBED_ATTEMPTS", 1, 12),
    Spec("http_keepalive", "连接池保活数", "int", 16, "外部接口",
         "连接池保活连接数。复用连接可省掉每次 TLS 握手", "HTTP_KEEPALIVE", 0, 128),
    Spec("http_max_conn", "连接池上限", "int", 32, "外部接口",
         "连接池最大连接数", "HTTP_MAX_CONN", 1, 256),

    # ---- 文档提取 ----
    Spec("chunk_max_chars", "分块最大字数", "int", 3000, "文档提取",
         "分块最大字符数", "CHUNK_MAX_CHARS", 200, 20000),
    Spec("chunk_overlap_chars", "分块重叠字数", "int", 150, "文档提取",
         "相邻块的重叠字符数,缓解边界信息断裂", "CHUNK_OVERLAP_CHARS", 0, 2000),
    Spec("ocr_min_chars", "OCR 触发字数", "int", 200, "文档提取",
         "单页原生文本低于该值时成为 OCR 候选;内容筛选可免除完整的稀疏页", "OCR_MIN_CHARS", 0, 5000),
    Spec("ocr_smart_filter", "OCR 内容筛选", "bool", True, "文档提取",
         "结合文档低文本分布、图片与矢量判断。关闭则恢复仅按字数触发 OCR",
         "OCR_SMART_FILTER"),
    Spec("min_chars_per_page", "每页字数告警线", "int", 100, "文档提取",
         "整份文档平均每页字符低于该值时告警(说明提取与 OCR 都没成功)",
         "MIN_CHARS_PER_PAGE", 0, 5000),
    Spec("ocr_dpi", "OCR 渲染精度", "int", 200, "文档提取",
         "渲染扫描页送 OCR 的 DPI", "OCR_DPI", 72, 600),
    Spec("ocr_timeout", "OCR 调用超时", "float", 300.0, "文档提取",
         "调用本地 OCR 服务的超时(秒)", "OCR_TIMEOUT", 10.0, 1800.0),
    Spec("page_max_chars", "读页默认预算", "int", 8000, "文档提取",
         "单页/多页/章节的默认文本预算;实际不超过12000字符,超出可用游标续读", "PAGE_MAX_CHARS", 500, 200000),
    Spec("table_regions", "原生表格坐标校验", "bool", False, "文档提取",
         "实验选项：使用 PDF 原生词坐标核对表头与数值列，不会为此自动发送页图", "TABLE_REGIONS"),
    Spec("table_min_ratio", "表格有效率下限", "float", 0.10, "文档提取",
         "表格有效内容率低于该值视为误检并丢弃", "TABLE_MIN_RATIO", 0.0, 1.0),

    # ---- 索引吞吐 ----
    Spec("embed_batch", "嵌入批量大小", "int", 64, "索引吞吐",
         "每批送嵌入接口的文本块数。服务商限流时调小", "EMBED_BATCH", 1, 512),
    Spec("embed_workers", "嵌入并发数", "int", 8, "索引吞吐",
         "嵌入并发线程数。限流(403/429)严重时调小", "EMBED_WORKERS", 1, 32),
    Spec("extract_workers", "本地解析进程数", "int", default_extract_workers, "索引吞吐",
         "同时解析不同文档的进程数;默认按可用逻辑 CPU 和 Linux CPU quota（向下取整，1–32），可手动调节。与 OCR 请求并发独立，下一轮索引生效",
         "EXTRACT_WORKERS", 1, 32),
    Spec("ocr_workers", "索引 OCR 并发数", "int", 4, "索引吞吐",
         "整轮索引共用的 OCR 请求通路数,同一 PDF 的多页也可并发,不是每个解析进程各开一组。受服务商限流或本地 OCR 算力约束,下一轮索引生效",
         "OCR_WORKERS", 1, 32),

    # ---- OCR 后端 ----
    # 密钥(OCR_API_KEY)与 EMBED_API_KEY 同理:只从环境读,绝不进本注册表。
    Spec("ocr_backend", "OCR 后端类型", "str", "local", "OCR 后端",
         "扫描页兜底来源:local=本机 PaddleOCR 服务,remote=OpenAI 兼容视觉模型 API",
         "OCR_BACKEND"),
    Spec("ocr_url", "本机 OCR 地址", "str", "http://127.0.0.1:8900", "OCR 后端",
         "local 后端的服务地址(/ocr 与 /health)", "OCR_URL"),
    Spec("ocr_api_base", "远程 OCR 地址", "str", "", "OCR 后端",
         "remote 后端的 API 根地址,如 https://api.example.com/v1", "OCR_API_BASE"),
    Spec("ocr_model", "远程 OCR 模型", "str", "paddleocr-vl-1.6", "OCR 后端",
         "remote 后端的模型名。实测:OCR_PROMPT=OCR 时 hunyuan-ocr 输出 markdown(标题+表格)、paddleocr-vl 走版面解析",
         "OCR_MODEL"),
    Spec("ocr_prompt", "OCR 提示词", "str", "OCR", "OCR 后端",
         '普通页面提示词，默认 "OCR"。表格区域识别使用独立任务词，不在此切换；勿用要求总结或改写的提示词',
         "OCR_PROMPT"),
]

SPECS: dict[str, Spec] = {s.name: s for s in _SPECS}
GROUPS: list[str] = list(dict.fromkeys(s.group for s in _SPECS))

# This metadata describes the actual behavior, not just the control's type.
# Remains additive to the legacy 59-item configuration contract.
_DEPRECATED = frozenset({"block_sim_threshold", "rerank_rank_weight"})
_CHOICES = {"ocr_backend": (("local", "本地 OCR 服务"), ("remote", "远程视觉模型"))}
_REQUIRES = {
    "ocr_url": {"ocr_backend": "local"},
    **{name: {"ocr_backend": "remote"} for name in ("ocr_api_base", "ocr_model", "ocr_prompt")},
}
_EXTERNAL_ADDRESS = frozenset({"embed_base_url", "ocr_url", "ocr_api_base"})
_MODEL_CONTRACT = frozenset({"embed_model", "embed_dimensions", "embed_input_type_doc",
                             "embed_input_type_query", "vector_models_priority", "vector_models_exclude"})
_INDEX_CONTRACT = frozenset({"chunk_max_chars", "chunk_overlap_chars"})
_NEXT_INGEST = frozenset(
    {s.name for s in _SPECS if s.group in ("索引吞吐", "文档提取", "OCR 后端")}
    - {"page_max_chars"} | {"embed_attempts"})
_QUERY_AND_INGEST = frozenset({"embed_base_url", "embed_model", "embed_dimensions",
                               "embed_input_type_doc", "embed_input_type_query"})
PAGE_READ_CAP = 12000

_lock = threading.Lock()
_overrides: dict = {}
_loaded = False


def _read_overrides() -> dict:
    try:
        values = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return values if isinstance(values, dict) else {}


def _load():
    global _overrides, _loaded
    if _loaded:
        return
    with _lock:
        if not _loaded:
            _overrides = _read_overrides()
            _loaded = True


def reload():
    """在锁内整体换入外部更新的覆盖值，读取期间仍保留旧快照。"""
    global _overrides, _loaded
    with _lock:
        _overrides = _read_overrides()
        _loaded = True


def get(name: str):
    """读取可调参数:运行时覆盖 > .env > 默认值。"""
    _load()
    spec = SPECS.get(name)
    if spec is None:
        raise KeyError(f"未知配置项: {name}")
    return _effective(spec, _overrides)


def _effective(spec: Spec, overrides: dict, default=_UNSET):
    value, _ = _effective_with_source(spec, overrides, default)
    return value


def _effective_with_source(spec: Spec, overrides: dict, default=_UNSET):
    """Return the effective value and its origin without exposing raw env values."""
    value = _UNSET
    if spec.name in overrides:
        try:
            value = spec.coerce(overrides[spec.name])
        except (TypeError, ValueError):
            pass                      # 覆盖值损坏时回退,不让坏配置拖垮检索
    if value is _UNSET:
        value = spec.initial(default)
        raw = os.getenv(spec.env_key) if spec.env_key else None
        source = "environment" if raw is not None else "default"
        if spec.name == "extract_workers" and (raw or "").strip().lower() in ("", "auto"):
            source = "environment" if raw is not None else "default"
    else:
        source = "override"
    # Legacy files/exports may contain values above the real response limit.
    # Preserve readability while always reporting/using the actual budget.
    if spec.name == "page_max_chars":
        value = min(value, PAGE_READ_CAP)
    return value, source


def current_overrides() -> dict:
    _load()
    return _overrides.copy()


def validate_overrides(values: dict) -> dict:
    if not isinstance(values, dict):
        raise ValueError("配置必须是键值对象")
    result = {}
    for name, raw in values.items():
        if name not in SPECS:
            raise KeyError(f"未知配置项: {name}")
        spec = SPECS[name]
        # 新写入必须明确。保留 .env 和旧配置的加载兼容性，避免把拼错的布尔值当成关闭。
        if spec.kind == "bool" and str(raw).strip().lower() not in (
                "1", "true", "yes", "on", "0", "false", "no", "off"):
            raise ValueError(f"「{spec.label}」需要布尔值")
        if spec.kind in ("int", "float") and isinstance(raw, bool):
            raise ValueError(f"「{spec.label}」需要数字")
        if spec.kind == "int" and isinstance(raw, float) and not raw.is_integer():
            raise ValueError(f"「{spec.label}」需要整数")
        if spec.kind == "str" and not isinstance(raw, str):
            raise ValueError(f"「{spec.label}」需要字符串")
        value = spec.coerce(raw)
        if spec.kind == "float" and not math.isfinite(value):
            raise ValueError(f"「{spec.label}」需要有限数值")
        if name in _CHOICES:
            value = value.strip().lower()
            if value not in {choice for choice, _ in _CHOICES[name]}:
                raise ValueError(f"「{spec.label}」不支持该选项")
        if name == "page_max_chars":
            # Accept historical values (old upper bound 200000) but normalize
            # to the effective budget. New UI advertises only the real cap.
            value = min(value, PAGE_READ_CAP)
        result[name] = value
    return result


def _validate_combination(values: dict, changed) -> None:
    if {"chunk_max_chars", "chunk_overlap_chars"}.intersection(changed):
        maximum = _effective(SPECS["chunk_max_chars"], values)
        overlap = _effective(SPECS["chunk_overlap_chars"], values)
        if overlap >= maximum:
            raise ValueError("分块重叠字数必须小于分块最大字数")


def _preview_value(name: str, value):
    # Model/remote URLs may contain a credential or private path. A preview
    # needs only the destination host, never raw userinfo/query/path.
    if name not in _EXTERNAL_ADDRESS or not value:
        return value
    try:
        parsed = urlsplit(value)
        if parsed.hostname:
            host = parsed.hostname
            if ":" in host:
                host = f"[{host}]"
            port = f":{parsed.port}" if parsed.port is not None else ""
            return f"{parsed.scheme}://{host}{port}/…"
    except (ValueError, TypeError):
        pass
    return "（地址已隐藏）"


def preview_overrides(values: dict) -> dict:
    """Read-only import plan for exactly the same validation as set_many."""
    previous = current_overrides()
    normalized = validate_overrides(values)
    merged = {**previous, **normalized}
    _validate_combination(merged, normalized)
    metadata = snapshot()
    current = {name: _effective(SPECS[name], previous) for name in normalized}
    revision = hashlib.sha256(json.dumps(
        [previous, current, normalized], sort_keys=True, ensure_ascii=False,
        separators=(",", ":"), allow_nan=False).encode("utf-8")).hexdigest()
    changes = []
    for name, value in normalized.items():
        if name in previous and previous[name] == value:
            continue
        spec = metadata[name]
        changes.append({
            "name": name, "label": spec["label"], "current": _preview_value(name, current[name]),
            "value": _preview_value(name, value), "risk": spec["risk"], "effect": spec["effect"],
            # Applying a previously env/default-backed value creates an override
            # even if the effective numeric value happens to be identical.
            "creates_override": name not in previous,
        })
    warnings = []
    if any(item["risk"] == "external_address" for item in changes):
        warnings.append("服务地址预览仅显示目标主机，路径及凭据已隐藏；确认服务可信后再应用。")
    if any(item["creates_override"] for item in changes):
        warnings.append("导入会创建运行时覆盖值，即使当前有效值相同，也可能改变之后的环境默认行为。")
    if any(item["risk"] in ("model_contract", "index_contract") for item in changes):
        warnings.append("模型/索引契约可能改变；不会自动重建索引。")
    return {"ok": True, "changes": changes, "revision": revision, "warnings": warnings}


def _commit(values: dict) -> None:
    """调用方持锁。先落盘再整体发布,校验和写盘失败都不改变当前配置。"""
    global _overrides
    if values:
        SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)
        tmp = SETTINGS_FILE.with_suffix(".json.tmp")
        try:
            tmp.write_text(json.dumps(values, ensure_ascii=False, indent=1, allow_nan=False), encoding="utf-8")
            fs_compat.replace(tmp, SETTINGS_FILE)
        finally:
            tmp.unlink(missing_ok=True)
    else:
        SETTINGS_FILE.unlink(missing_ok=True)
    _overrides = values


def replace_overrides(values: dict) -> dict:
    _load()
    with _lock:
        normalized = validate_overrides(values)
        _validate_combination(normalized, normalized)
        _commit(normalized)
    return snapshot()


def set_many(values: dict) -> dict:
    """批量写入覆盖值并持久化,返回生效后的完整快照。"""
    _load()
    with _lock:
        merged = {**_overrides, **validate_overrides(values)}
        _validate_combination(merged, values)
        _commit(merged)
    return snapshot()


def override_local(values: dict) -> None:
    """**只在本进程生效**的覆盖:改内存,不写 data/settings.json。

    给"绕开缓存做测量"这类脚本用。用 set_many 会把评测/调参的临时值持久化 ——
    评测跑完用户的服务配置就被改了(实测过一次:评测把 query_cache_ttl 设为 0,
    结果是线上查询缓存被永久关掉,而这一切没有任何提示)。
    进程退出即失效,所以不需要还原。
    """
    global _overrides
    _load()
    with _lock:
        _overrides = {**_overrides, **validate_overrides(values)}


@contextmanager
def local_scope():
    """供单独运行的评测脚本暂时调用 override_local；退出时恢复原覆盖（含未设置项）。

    这是进程级设置，供同一评测的召回线程共享，不用于在线请求或并发配置写入。
    """
    global _overrides
    previous = current_overrides()
    try:
        yield
    finally:
        with _lock:
            _overrides = previous


def reset(names: list[str] | None = None) -> dict:
    """清除覆盖值(全部或指定项),回到 .env/默认值。"""
    if names is not None and (not isinstance(names, list) or not names or any(
            not isinstance(name, str) or name not in SPECS for name in names)):
        raise ValueError("names 需为非空的有效配置项名称数组")
    _load()
    with _lock:
        remaining = {k: v for k, v in _overrides.items() if names is not None and k not in names}
        if names is not None:
            _validate_combination(remaining, names)
        _commit(remaining)
    return snapshot()


def snapshot() -> dict:
    """当前全部可调参数 + 元数据,供前端渲染配置面板。"""
    _load()
    overrides = _overrides  # 写入总是整体换字典；整份快照使用同一代值和标记。
    result = {}
    for name, spec in SPECS.items():
        default = spec.default
        value, source = _effective_with_source(spec, overrides, default)
        effect = ("inactive" if name in _DEPRECATED else "query_and_ingest" if name in _QUERY_AND_INGEST
                  else "next_ingest" if name in _NEXT_INGEST else "immediate")
        risk = ("external_address" if name in _EXTERNAL_ADDRESS else "model_contract" if name in _MODEL_CONTRACT
                else "index_contract" if name in _INDEX_CONTRACT else "normal")
        result[name] = {
            "label": spec.label,
            "value": value, "default": default, "kind": spec.kind,
            "group": spec.group, "desc": spec.desc, "env_key": spec.env_key or "",
            "lo": spec.lo, "hi": PAGE_READ_CAP if name == "page_max_chars" else spec.hi,
            "overridden": name in overrides,
            "source": source, "effect": effect, "risk": risk, "deprecated": name in _DEPRECATED,
        }
        if name in _CHOICES:
            result[name]["choices"] = [{"value": v, "label": label} for v, label in _CHOICES[name]]
        if name in _REQUIRES:
            result[name]["requires"] = dict(_REQUIRES[name])
        if name == "extract_workers":
            env = os.getenv(spec.env_key, "").strip().lower()
            result[name]["automatic_on_reset"] = env in ("", "auto")
            result[name]["automatic"] = source != "override" and result[name]["automatic_on_reset"]
            result[name]["automatic_workers"] = default
    return result
