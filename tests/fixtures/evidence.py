"""Synthetic conditional table evidence shared by probe/evaluator tests."""

def binding_row():
    text = ("Common conditions: TA=25°C\n\n| Parameter | Unit | Conditions | Min | Typ | Max |\n"
            "|---|---|---|---|---|---|\n| Voltage | V | mode=low | 1 | 2 | 3 |\n"
            "| Voltage | V | mode=high | 4 | 5 | 6 |\n"
            "| Current | mA | I=1mA | - | 2 | - |\n")
    return {"uid": "a", "file": "A.pdf", "page": 0, "md5": "m", "model_no": "ABC123", "text": text}
