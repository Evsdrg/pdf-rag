"""Synthetic upstream product payloads, shared by provider tests."""
from __future__ import annotations

def _success(result: object) -> dict[str, object]:
    return {"code": 200, "msg": "success", "result": result}

def _search_product(
    *,
    item_id: int = 101,
    sign: str = "sign-ABC-1",
    code: str = "C123456",
    model: str = "ABC-1",
    catalog: int = 544,
    **extra: object,
) -> dict[str, object]:
    return {
        "id": item_id,
        "productSignId": sign,
        "code": code,
        "model": model,
        "name": "Test component",
        "brandName": "Acme",
        "standard": "SOT-23",
        "catalogId": catalog,
        "catalogName": "Semiconductors",
        **extra,
    }

def _detail(code: str = "C123456") -> dict[str, object]:
    return {
        "code": code,
        "model": "ABC-1",
        "name": "Test component",
        "brandName": "Acme",
        "standard": "SOT-23",
        "catalogId": 544,
        "catalogName": "Semiconductors",
        "image": "/image.jpg",
        "pdfUrl": "/datasheets/ABC-1.pdf",
        "param": {"Voltage": "5 V"},
        "totalStockNumber": 25,
        "stockUnit": "个",
        "priceList": [{"startNumber": 1, "endNumber": -1, "price": 0.42}],
        "minBuyNumber": 1,
        "maxBuyNumber": 10000,
        "packageUnit": "盘",
        "packageNumber": 1000,
        "splitRatio": 1,
        "minWholeNumber": 1,
    }

def _annex_result(**overrides: object) -> dict[str, object]:
    return {
        "fileList": [
            {
                "annexType": "pdf",
                "annexRealName": "ABC-1-datasheet.pdf",
                "annexUrl": "/files/ABC-1.pdf",
                "urlSign": "?sign=abc",
                "productCode": "C123456",
            }
        ],
        "fileTypeVOList": [
            {
                "fileType": "pdf_property",
                "detailVOList": [
                    {"fileName": "fallback.pdf", "fileUrl": "/fallback.pdf", "urlSign": "?sig=f"}
                ],
            },
            {
                "fileType": "cert",
                "detailVOList": [
                    {"fileName": "rohs.pdf", "fileUrl": "/rohs.pdf", "urlSign": "?sig=r"}
                ],
            },
        ],
        "pdfLink": "https://vendor.example/datasheet.pdf",
        **overrides,
    }
