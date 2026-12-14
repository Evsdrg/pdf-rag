"""模型返回的编号是输入位置，不是排序名次。校验整批后才能回填缓存和索引。"""
import math


# LanceDB 的列是 IEEE 754 binary32。小于半个最小非零值（含恰好一半）舍入为零。
_FLOAT32_MAX = float.fromhex('0x1.fffffep+127')
_FLOAT32_ZERO = 2.0 ** -150


class DimensionMismatch(ValueError):
    pass


def _ordered(payload, field: str, count: int, *, single_without_index=False) -> list[dict]:
    items = payload.get(field) if isinstance(payload, dict) and not payload.get('error') else None
    if not isinstance(items, list) or len(items) != count or not all(isinstance(x, dict) for x in items):
        raise ValueError(f"模型响应 {field} 的数量或格式与请求不符")
    if single_without_index and count == 1 and "index" not in items[0]:
        return items
    ordered = [None] * count
    for item in items:
        pos = item.get("index")
        if type(pos) is not int or not 0 <= pos < count or ordered[pos] is not None:
            raise ValueError(f"模型响应 {field} 的序号缺失、重复或越界")
        ordered[pos] = item
    return ordered


def rerank_scores(payload, count: int) -> list[float]:
    scores = []
    for item in _ordered(payload, "results", count):
        score = item.get("relevance_score")
        # 兼容返回 logits 的后端，不要求是 [0,1] 概率。
        if type(score) not in (int, float) or not -math.inf < score < math.inf:
            raise ValueError("重排分数必须是有限数值")
        try:
            scores.append(float(score))
        except OverflowError:
            raise ValueError("重排分数超出浮点范围") from None
    return scores


def embeddings(payload, count: int, dim: int) -> list[list[float]]:
    vectors = []
    for item in _ordered(payload, "data", count, single_without_index=True):
        vector = item.get("embedding")
        if not isinstance(vector, list) or not vector or (dim and len(vector) != dim):
            raise DimensionMismatch("嵌入向量为空或维度与请求不符")
        # LanceDB 用 float32 存储；拒绝溢出、非数值及转换后全零的向量。
        peak = 0.0
        for value in vector:
            if type(value) not in (float, int) or not -_FLOAT32_MAX <= value <= _FLOAT32_MAX:
                raise ValueError("嵌入向量含无效的 float32 分量")
            if abs(value) > peak:
                peak = abs(value)
        if peak <= _FLOAT32_ZERO:
            raise ValueError("零向量不能用于相似度计算")
        vectors.append(vector)
    return vectors
