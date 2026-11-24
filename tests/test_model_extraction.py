"""型号提取:既有约定不变,新命名形态才走补救。

回归重点是**不误伤**——已能提取的 C 编号约定、单段型号、带后缀料号必须保持原值;
补救只作用于原本取不到型号的文件。
"""
import unittest

from backend.ingest import fallback_model, parse_meta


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
        self.assertEqual(parse_meta("XPT2046-Rev2.pdf", "")["model_no"], "XPT2046-Rev2")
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


if __name__ == "__main__":
    unittest.main()
