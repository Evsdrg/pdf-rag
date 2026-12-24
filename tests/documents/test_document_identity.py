"""Grouped documents tests; original test cases and fixtures retained."""
import unittest
from backend.ingest import clean_model, fallback_model, parse_meta
from backend import doc_utils, ingest, retrieval


# model_extraction
# 型号提取:既有约定不变,新命名形态才走补救。
#
# 回归重点是**不误伤**——已能提取的 C 编号约定、单段型号、带后缀料号必须保持原值;
# 补救只作用于原本取不到型号的文件。

def model(rel: str) -> str:
    return parse_meta(rel, "")["model_no"]


class ExistingBehaviourTest(unittest.TestCase):
    """这些是历史已验证的形态,改动后必须逐字不变。"""

    def test_c_id_convention_unchanged(self):
        self.assertEqual(model("C126672_姿态传感器-陀螺仪_LSM6DSLTR_规格书_WJ1523518.PDF"),
                         "LSM6DSLTR")
        self.assertEqual(model("C2925709_电能计量芯片_RN8209G(C)_规格书_WJ358450.PDF"),
                         "RN8209G(C)")
        self.assertEqual(model("C45359728_电能计量芯片_RN8209D(V5)_规格书_用户手册.PDF"),
                         "RN8209D(V5)")

    def test_plain_stem_unchanged(self):
        self.assertEqual(model("BH1750FVI-TR.PDF"), "BH1750FVI-TR")
        self.assertEqual(model("QMC6309_磁力计_规格书.pdf"), "QMC6309")
        self.assertEqual(model("MPU-9250.pdf"), "MPU-9250")

    def test_document_words_still_rejected(self):
        self.assertEqual(model("HTTP_HTTPS用户手册_V6.1.4.pdf"), "")
        self.assertEqual(model("MLCC_电容_规格书_三星.pdf"), "")

    def test_revision_is_not_a_model(self):
        # 文档修订标记应剥离,得到料号本身
        self.assertEqual(parse_meta("XPT2046-Rev2.pdf", "")["model_no"], "XPT2046")
        self.assertEqual(parse_meta("no_model_V6.1.4.pdf", "")["model_no"], "")


class FallbackTest(unittest.TestCase):
    def test_vendor_prefix_and_spaced_revision(self):
        # 型号在第 4 段,后面跟空格版本号
        self.assertEqual(model("02_存储/XTX_SPI_NOR_XT25BF128F-W_Rev 1.1.pdf"), "XT25BF128F-W")
        self.assertEqual(model("XTX_SPI_NOR_XT25W1GB_Rev 1.3.pdf"), "XT25W1GB")

    def test_model_glued_to_chinese_doc_words(self):
        # 多词叠加,需循环剥离
        self.assertEqual(model("09_MCU与SoC/DS_HC32F334系列数据手册_Rev1.10.pdf"), "HC32F334")
        self.assertEqual(model("07_接口与逻辑/FS8025B系列USB的PD和OC快充协议电压诱骗控制器IC.pdf"),
                         "FS8025B")

    def test_vendor_word_then_model_with_spaces(self):
        self.assertEqual(model("Tastek LTE-EC71X OpenCPU 快速开发指导_V1.7.pdf"), "LTE-EC71X")
        self.assertEqual(model("Tastek LTE-EC71X  OpenCPU FS 开发指导_V1.2.pdf"), "LTE-EC71X")

    def test_model_inside_parentheses(self):
        self.assertEqual(model("如般微AT指令使用指南（EC718PM）-V1.0.pdf"), "EC718PM")

    def test_model_after_numeric_prefix(self):
        self.assertEqual(model("1018265944-MSM8916原理图设计指南V1-0-1.pdf"), "MSM8916")

    def test_directory_fallback_only_when_name_has_model(self):
        # 目录名本身是料号
        self.assertEqual(model("03_无线模块/ML307R/HTTP_HTTPS用户手册_V6.1.4.pdf"), "ML307R")
        self.assertEqual(model("10_开发板资料/CH592/EVT/EXAM/I2C/I2C接口使用指南.PDF"), "CH592")
        # 纯中文目录不应凭空造型号
        self.assertEqual(model("08_分立器件与无源/厚膜贴片电阻_规格书.pdf"), "")

    def test_series_names_are_not_models(self):
        self.assertEqual(model("03_无线模块/Quectel_LTE_Standard(A)系列_AT命令手册_V1.2.0.pdf"), "")
        self.assertEqual(model("03_无线模块/Lierda-LTE-Standard-Docs/"
                               "Lierda LTE Standard(L) 系列 AT 指令手册_Rev1.9.md"), "")

    def test_generic_terms_never_become_models(self):
        for rel in ("USB接口说明.pdf", "SPI_时序_Rev1.0.pdf", "README.md",
                    "I2C接口使用指南.PDF", "WCH触摸应用指南.pdf"):
            self.assertEqual(fallback_model(rel), "", rel)


class CleanModelTest(unittest.TestCase):
    """文件名不含下划线时 stem 是一整段,旧逻辑会把整段当型号。"""

    def test_doc_id_and_revision_prefix_are_stripped(self):
        self.assertEqual(model("DS-00526-GD25Q256E-Rev1.3.pdf"), "GD25Q256E")
        self.assertEqual(model("DS-00658-GD25B256E-Rev1.1.pdf"), "GD25B256E")

    def test_vendor_prefix_is_stripped(self):
        self.assertEqual(model("Renergy-RN8209D.pdf"), "RN8209D")
        self.assertEqual(model("InvenSense-ICM-20948.pdf"), "ICM-20948")
        self.assertEqual(model("ILITEK-ILI9341.pdf"), "ILI9341")

    def test_metadata_only_name_becomes_empty(self):
        self.assertEqual(model("LTE-CAT1-Module-Docs-README.md"), "")

    def test_readme_never_borrows_directory_model(self):
        # 同目录其它文件是具体型号,但 README 是目录说明
        self.assertEqual(model("09_MCU与SoC/乐鑫ESP32/README.md"), "")
        self.assertEqual(model("09_MCU与SoC/乐鑫ESP32/数据手册/esp32-c3_datasheet_cn.pdf"),
                         "esp32-c3")

    def test_part_number_internal_version_survives(self):
        # V6 / V27 / v003 是料号的一部分,不是文档修订
        self.assertEqual(model("WS2812B-MINI-V6.pdf"), "WS2812B-MINI-V6")
        self.assertEqual(model("HPM67006400UMV27.pdf"), "HPM67006400UMV27")
        self.assertEqual(model("ch32v003_datasheet_cn.pdf"), "ch32v003")

    def test_repeated_segment_is_not_collapsed(self):
        self.assertEqual(model("pm8916-pm8916-1_device_spec.pdf"), "pm8916-pm8916-1")

    def test_clean_model_is_noop_when_unsure(self):
        for raw in ("BH1750FVI-TR", "MP2331H", "ICM-42605-HXY", "RTL8125BG-CG-Realtek"):
            self.assertEqual(clean_model(raw), raw, raw)


class VersionSegmentTest(unittest.TestCase):
    def test_version_with_trailing_space_is_not_a_model(self):
        # 实测生产数据:文件名 `..._V1.1 .pdf` 的分段是 "V1.1 "(带尾空格),
        # `$` 不匹配尾随空格,版本号曾被当成型号写进索引。
        self.assertEqual(model("Tastek LTE-EC71X OpenCPU FTP 开发指导_V1.1 .pdf"), "LTE-EC71X")
        self.assertEqual(model("Tastek LTE-EC71X OpenCPU API文档_Rev1.7 .pdf"), "LTE-EC71X")


class RealWorldNamesTest(unittest.TestCase):
    """真实手册库里的命名形态(2026-11 批次),每一条都对应一次实测失败。"""

    def test_doc_number_and_revision_prefix(self):
        self.assertEqual(model("01-AN0005-EC-CAT1-ECM_RNDIS_PPP-Application-Note_V1.2.pdf"),
                         "EC-CAT1")
        self.assertEqual(model("996598660-MSM8916-PROTO-EMCP-V1-2.pdf"), "MSM8916")

    def test_description_words_after_model(self):
        self.assertEqual(model("W25Q256JV SPI RevR 05042026 Plus.pdf"), "W25Q256JV")
        self.assertEqual(model("GD32F103xx Datasheet_Rev3.3.pdf"), "GD32F103xx")
        self.assertEqual(model("CH592EVT Evaluation Board Manual.pdf"), "CH592")

    def test_attached_errata_version(self):
        self.assertEqual(model("HPM67006400ErrataV24.pdf"), "HPM67006400")

    def test_vendor_suffix_is_stripped_but_model_suffix_kept(self):
        self.assertEqual(model("RTL8125BG-CG-Realtek.pdf"), "RTL8125BG-CG")
        self.assertEqual(model("ILITEK-ILI9341.pdf"), "ILI9341")

    def test_branch_name_in_filename(self):
        self.assertEqual(model("esp-hardware-design-guidelines-zh_CN-master-esp32c3.pdf"),
                         "esp32c3")

    def test_part_suffixes_are_not_stripped(self):
        # 这些是料号的一部分,历史上被误剥过
        for src, expected in (
            ("G5Q-14-DC12", "G5Q-14-DC12"),
            ("JQC-3FF-12VDC-1ZS(551)", "JQC-3FF-12VDC-1ZS(551)"),
            ("LT8350SAV#PBF", "LT8350SAV#PBF"),
            ("WS2812B-MINI-V6", "WS2812B-MINI-V6"),
            ("HPM67006400UMV27", "HPM67006400UMV27"),
            ("FS-MCore-E800xG", "FS-MCore-E800xG"),
            ("pm8916-pm8916-1", "pm8916-pm8916-1"),
            ("IPT012N08N5(TOKMAS)", "IPT012N08N5(TOKMAS)"),
        ):
            self.assertEqual(clean_model(src), src, src)

    def test_multiple_models_joined_by_ampersand(self):
        # 并列型号整段保留,切分会丢型号(实测被截成 EC200S / M65)
        for src in ("EC200S&EC600S&EC600N", "M65&M08-R", "MC65&M65&M95-R"):
            self.assertEqual(clean_model(src), src, src)


# versions
# 版本解析与同文档合并:多版本去重的核心,历史上出过 296 对误合并。

class VersionKeyTest(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(doc_utils.version_key(""), (0,))

    def test_numeric_versions_compare_numerically(self):
        # 字符串比较会把 V9 排在 V10 后面;必须按数字比较
        self.assertGreater(doc_utils.version_key("1.10"), doc_utils.version_key("1.9"))
        self.assertGreater(doc_utils.version_key("9"), doc_utils.version_key("1.2.3"))

    def test_letter_revision(self):
        self.assertGreater(doc_utils.version_key("RevD"), doc_utils.version_key(""))
        self.assertEqual(doc_utils.version_key("B")[0], 2)


class ParseVersionTest(unittest.TestCase):
    def test_v_forms(self):
        self.assertEqual(ingest.parse_version("W25Q32_V1.9_手册"), "1.9")
        self.assertEqual(ingest.parse_version("manual_V1.2.0"), "1.2.0")

    def test_rev_form(self):
        self.assertEqual(ingest.parse_version("规格书_RevD"), "D")
        self.assertEqual(ingest.parse_version("规格书 Rev. C"), "C")

    def test_missing(self):
        self.assertEqual(ingest.parse_version("无版本号手册"), "")


def row(file="a.pdf", md5="", model_no="", title="", text="x", version="", page=0):
    return {"file": file, "md5": md5, "model_no": model_no, "title": title,
            "text": text, "version": version, "page": page}


class SameDocumentTest(unittest.TestCase):
    def test_same_md5_same_document_even_if_model_differs(self):
        # 一份手册覆盖整个料号族:md5 相同必须合并,否则结果全是同一份手册
        self.assertTrue(retrieval._same_document([row(md5="m1")], [row(md5="m1", model_no="X")]))

    def test_different_model_never_merges(self):
        # 仅凭标题指纹会把不同型号并成一组(实测三份手册标题同为"主要特点")
        self.assertFalse(retrieval._same_document(
            [row(model_no="A", title="主要特点")],
            [row(model_no="B", title="主要特点")]))

    def test_same_model_title_or_text_does_not_prove_same_source(self):
        self.assertFalse(retrieval._same_document(
            [row(md5="supplier-a", model_no="A", title="手册 V1.0", text="same text")],
            [row(md5="supplier-b", model_no="A", title="手册 V2.0", text="same text")]))

    def test_no_model_no_merge(self):
        self.assertFalse(retrieval._same_document([row(title="x")], [row(title="x")]))


class PickLatestTest(unittest.TestCase):
    def test_distinct_bytes_keep_both_versions_and_sources(self):
        cands = [(("a.pdf", 0), 0.05), (("a_v2.pdf", 0), 0.04), (("b.pdf", 0), 0.03)]
        rows_by_key = {
            ("a.pdf", 0): row("a.pdf", md5="first", model_no="M", title="手册", text="t", version="1.0"),
            ("a_v2.pdf", 0): row("a_v2.pdf", md5="second", model_no="M", title="手册", text="t", version="2.0"),
            ("b.pdf", 0): row("b.pdf", model_no="N", title="其它", text="t"),
        }
        kept = retrieval._pick_latest(cands, rows_by_key, dict(cands))
        self.assertEqual(kept, cands)

    def test_same_bytes_dedup_is_page_local_and_prefers_requested_identity(self):
        cands = [(("family.pdf", 0), 0.05), (("part.pdf", 0), 0.01), (("family.pdf", 1), 0.02)]
        rows = {key: row(key[0], md5="same", model_no="MX25R3235FM2IH0" if key[0] == "part.pdf" else "MX25R3235F",
                         page=key[1]) for key, _ in cands}
        aliases = {}
        kept = retrieval._pick_latest(cands, rows, dict(cands), "MX25R3235FM2IH0", aliases)
        self.assertEqual([key for key, _ in kept], [("part.pdf", 0), ("family.pdf", 1)])
        self.assertEqual(aliases[("part.pdf", 0)]["items"][0]["file"], "family.pdf")
        self.assertEqual(aliases[("part.pdf", 0)]["items"][0]["scope"], "same_bytes")

    def test_source_aliases_are_bounded(self):
        cands = [((f"{i}.pdf", 0), 1 / (i + 1)) for i in range(8)]
        rows = {key: row(key[0], md5="same") for key, _ in cands}
        aliases = {}
        kept = retrieval._pick_latest(cands, rows, dict(cands), aliases=aliases)
        self.assertEqual(len(kept), 1)
        self.assertEqual(len(aliases[kept[0][0]]["items"]), 4)
        self.assertEqual(aliases[kept[0][0]]["omitted"], 3)


if __name__ == "__main__":
    unittest.main()
