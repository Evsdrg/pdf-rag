"""The fast character classifier must preserve the existing v1 index contract."""
import random
import unittest
from unittest.mock import patch

from backend import books


def legacy_cjk(ch):
    return any(lo <= ord(ch) <= hi for lo, hi in books._CJK_RANGES)


class TokenizerParityTests(unittest.TestCase):
    def test_every_unicode_codepoint(self):
        # Includes unassigned values and surrogate codepoints; classifier only,
        # no attempt to write invalid Unicode to a source or SQLite.
        for cp in range(0x110000):
            ch = chr(cp)
            if books._cjk(ch) != legacy_cjk(ch):
                self.fail(f"v1 CJK classification changed at U+{cp:04X}")

    def test_mixed_text_identical_query_and_index_tokens(self):
        fixed = [
            "输入Voltage电压 3.3Ｖ USB-C TPS55289-Q1 100µF 100μF",
            "賈寶玉与林黛玉、𠀀𰻞、ひらがな カタカナ 한국어",
            "Café cafe\u0301 CAFÉ; １２３ＦＯＯ; Straße STRASSE",
            "A_B A-B A.B A⁻¹; Ω ω; 𝑥 = 𝟛",
            "中" * 300, "word" * 100, "", "中中中",
        ]
        rng = random.Random(143)
        for _ in range(200):
            fixed.append("".join(rng.choice(fixed[0]+fixed[1]+fixed[2]+fixed[3])
                                 for _ in range(rng.randrange(1, 100))))
        for sample in fixed:
            for query in (False, True):
                actual = list(books.tokens(sample, query=query))
                with patch.object(books, "_cjk", legacy_cjk):
                    expected = list(books.tokens(sample, query=query))
                self.assertEqual(actual, expected)
