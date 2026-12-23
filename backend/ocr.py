"""OCR 后端抽象:本机 Paddle 服务 或 远程视觉模型 API。

两种后端对上层暴露同一个入口 `ocr_image(img_path) -> (text, err)`:
* local  —— 调本机 ocr_service.py 的 `POST /ocr`(PaddleOCR PP-StructureV3),
             入参是图片路径,服务在本机读文件。
* remote —— 调 OpenAI 兼容的 `/chat/completions`,把整页图 base64 塞进消息。
             适用于 PaddleOCR-VL 这类视觉语言模型(如 paddleocr-vl-1.6)。
             图片必须内联(base64),因为远端读不到本地路径。

选哪条由 config.get("ocr_backend") 决定。上层(ingest 的 ocr_page、doc_utils 的
read_page_content)只调本模块,不关心后端差异。
"""
import base64
import re
import time
import unicodedata
from collections import Counter

import httpx

from . import config, index_profile


# 只有固定错误码能穿过进程队列和读页接口。HTTP 异常可能包含 URL、上游正文等。
_ERRORS = {
    "OCR_FAILED": "OCR 调用失败",
    "FTS_ONLY_OCR_REQUIRED": "FTS-only 禁止 OCR，保留原生文字",
    "OCR_TRUNCATED": "OCR 输出被截断",
    "OCR_INVALID_RESPONSE": "OCR 响应异常或未正常结束",
    "OCR_EMPTY": "OCR 未返回可读文本",
    "OCR_LOW_QUALITY": "OCR 输出疑似乱码、重复或噪声",
}


def warning(error: str) -> dict:
    code = error if isinstance(error, str) and error in _ERRORS else "OCR_FAILED"
    return {"code": code, "message": _ERRORS[code] + ",保留可用的原生文本"}


class _Rejected(Exception):
    pass


def _scripts(text: str) -> Counter:
    return Counter(unicodedata.name(c, "").partition(" ")[0] for c in text if c.isalpha())


def _table_drift(text: str) -> bool:
    # 有数值及列分隔的技术表突然变成长段无数字、无列结构的另一种文字，且中间
    # 混入多种无关文字。仅切换语言、少量外文、常规双语手册都不是拒绝依据。
    if len(text) < 1000:
        return False
    first, last = text[:300], text[-500:]
    if (first.count("|") < 4 or sum(c.isdigit() for c in first) < 12
            or "|" in last or sum(c.isdigit() for c in last) > 2):
        return False
    start, end = _scripts(first), _scripts(last)
    if not start or not end:
        return False
    script, count = end.most_common(1)[0]
    return (count >= 150 and count >= .95 * end.total() and not start[script]
            and len(_scripts(text)) >= 4)


def text_issue(text: str) -> str:
    """识别整页级故障，不按语言白名单过滤，也不尝试修补数字或截断残片。"""
    if not isinstance(text, str):
        return "OCR_INVALID_RESPONSE"
    if not text.strip():
        return "OCR_EMPTY"
    if len(text) > 100_000:
        return "OCR_LOW_QUALITY"
    visible = re.sub(r"\s+", "", text)
    size = len(visible)
    bad = sum(c == "\ufffd" or unicodedata.category(c) in {"Cc", "Cs", "Co", "Cn"} for c in visible)
    if (bad >= max(3, size * .05) or (size >= 24 and sum(c.isalnum() for c in visible) < size * .08)
            or re.search(r"[\ud800-\udfff]", text)):
        return "OCR_LOW_QUALITY"
    if size >= 48:
        lines = Counter(s for s in map(str.strip, text.splitlines()) if s)
        if any(n >= 8 and n * len(s) >= .6 * size for s, n in lines.items()):
            return "OCR_LOW_QUALITY"
        # 短周期解码死循环（含无空格的中日韩文本），避免把常规分隔线当成噪声。
        for match in re.finditer(r"(.{1,48}?)\1{11,}", visible):
            if len(match[0]) >= min(256, size * .5) and any(c.isalnum() for c in match[1]):
                return "OCR_LOW_QUALITY"
        if _table_drift(text):
            return "OCR_LOW_QUALITY"
    return ""


def _response_text(data: dict) -> str:
    choices = data.get("choices") if isinstance(data, dict) else None
    if (not isinstance(choices, list) or len(choices) != 1 or not isinstance(choices[0], dict)
            or data.get("error")):
        raise _Rejected("OCR_INVALID_RESPONSE")
    choice = choices[0]
    reason = choice.get("finish_reason")
    if reason in ("length", "max_tokens", "max_output_tokens", "max_length", "token_limit"):
        raise _Rejected("OCR_TRUNCATED")
    message = choice.get("message")
    if (reason != "stop" or choice.get("error") or not isinstance(message, dict)
            or message.get("role", "assistant") != "assistant" or message.get("refusal")
            or message.get("tool_calls") or message.get("function_call")
            or not isinstance(message.get("content"), str)):
        raise _Rejected("OCR_INVALID_RESPONSE")
    return message["content"].strip()


def _local_ocr(img_path: str, timeout: float, client=None) -> str:
    post = client.post if client is not None else httpx.post
    r = post(f"{config.get('ocr_url').rstrip('/')}/ocr", json={"image": img_path}, timeout=timeout)
    r.raise_for_status()
    return r.json().get("text", "")


def _remote_ocr(img_path: str, timeout: float, client=None, *, table=False) -> str:
    """视觉模型 OCR:整页图 base64 内联到 chat 消息。

    提示词由 config.get("ocr_prompt") 给出(默认 "OCR")。实测要点:
    * paddleocr-vl:提示词是白名单任务词(ocr/formula/table/chart/seal/spotting),
      自由文本会触发幻觉;markdown 由其 PaddleX 服务端后处理生成,裸模型拿不到。
    * hunyuan-ocr:"OCR" 即输出 markdown("##" 标题 + "|" 表格),稳定;
      官方任务词 "doc_parse" 是"理解+总结",会改写原文(关键词漂移),检索勿用。

    返回内容即页文本;不再做 markdown 剥离——表格的 markdown 结构对检索有价值,
    且纯文本模型(paddle)给的本就是纯文本。
    """
    with open(img_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    ext = img_path.rsplit(".", 1)[-1].lower()
    mime = "image/jpeg" if ext in ("jpg", "jpeg") else "image/png"
    payload = {
        "model": config.get("ocr_model"),
        "messages": [{
            "role": "user",
            "content": [
                {"type": "image_url",
                 "image_url": {"url": f"data:{mime};base64,{b64}"}},
                {"type": "text", "text": "Table Recognition:" if table else config.get("ocr_prompt")},
            ],
        }],
    }
    from . import model_limits
    post = client.post if client is not None else httpx.post
    key = config.OCR_API_KEY.strip()
    headers = {"Authorization": f"Bearer {key}"} if key else {}
    with model_limits.slot():
        r = post(f"{config.get('ocr_api_base').rstrip('/')}/chat/completions",
                 headers=headers, json=payload, timeout=timeout)
    r.raise_for_status()
    try:
        return _response_text(r.json())
    except ValueError:
        raise _Rejected("OCR_INVALID_RESPONSE") from None


def table_ocr_enabled() -> bool:
    """表格专用提示词仅供显式单区域识别，不在入库进程额外请求模型。"""
    from . import ocr_queue
    return (config.get("table_regions") and config.get("ocr_min_chars") > 0
            and config.get("ocr_backend") == "remote" and ocr_queue.producer() is None)


def ocr_image(img_path: str, timeout: float | None = None, *, client=None,
              table: bool = False) -> tuple[str, str]:
    """识别一张图片,返回 (文本, 错误信息);成功时错误为空。

    顺带把本次真实调用的结果记进进程内状态(见 status),供前端展示——
    **不额外发任何探测请求**:状态完全由真实使用推导。
    """
    if index_profile.is_fts_only():
        return "", "FTS_ONLY_OCR_REQUIRED"
    if table and not table_ocr_enabled():
        return "", "TABLE_REGION_DISABLED"
    timeout = timeout or config.get("ocr_timeout")
    backend = str(config.get("ocr_backend")).strip().lower()
    t0 = time.time()
    try:
        if backend == "remote":
            text = _remote_ocr(img_path, timeout, client, table=table)
        else:
            text = _local_ocr(img_path, timeout, client)
        issue = text_issue(text)
        if issue:
            raise _Rejected(issue)
        _record(backend, ok=True, elapsed=time.time() - t0)
        return text, ""
    except _Rejected as exc:
        error = str(exc)
    except Exception:
        error = "OCR_FAILED"
    _record(backend, ok=False, elapsed=time.time() - t0, error=error)
    return "", error


# 最近一次真实调用结果。进程内、不持久化:重启后回到"尚无调用记录"。
_last: dict = {}


def _record(backend: str, ok: bool, elapsed: float, error: str = "") -> None:
    _last.update({
        "ok": ok,
        "at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "elapsed_s": round(elapsed, 2),
        "error": error,
    })


def status() -> dict:
    """当前 OCR 配置 + 最近一次真实调用的结果。

    **刻意不做任何网络探测**:定时/主动探活会给上游服务带来无意义负载,
    且 OCR 后端可用性并不会在几秒内变化。需要验证后端是否可用时,
    让真实业务跑一次(读一个扫描页/重跑索引)即可。
    """
    backend = str(config.get("ocr_backend")).strip().lower()
    info: dict = {"backend": backend}
    if backend == "remote":
        info.update({"url": config.get("ocr_api_base"), "model": config.get("ocr_model")})
    else:
        info.update({"url": config.get("ocr_url")})
    info["last_call"] = dict(_last) if _last else None
    return info
