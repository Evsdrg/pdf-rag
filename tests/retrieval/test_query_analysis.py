"""Grouped retrieval tests; original test cases and fixtures retained."""
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
import unittest
from unittest.mock import patch
from backend import config, query_intent, retrieval
from tests.fixtures import override_config
import random
import re
import pyarrow as pa
from backend import agent_api, entity, query_lex
from tests.fixtures import integration


# query_intent
# 基于意图的检索只决定一次请求，不能改下一次请求的模式和召回预算。

class QueryIntentTest(unittest.TestCase):
    def test_routing(self):
        for query, scoped, intent, channel, rerank in (
            ('LM1117-3.3V', False, 'lookup', 'fts', False),
            ('VDD IO', False, 'lookup', 'fts', False),
            ('Device_ID', True, 'lookup', 'fts', False),
            ('AT+MODE', False, 'lookup', 'fts', False),
            ('MODE', True, 'lookup', 'fts', False),
            ('FB', True, 'lookup', 'fts', False),
            ('PS/SYNC', False, 'lookup', 'fts', False),
            ('power save mode', True, 'semantic', 'mixed', True),
            ('单节锂电供电，3.8V 输出，要求高效率和开关控制', False, 'semantic', 'mixed', True),
            ('TMP102 的 I2C 地址是什么', False, 'parameter', 'fts', True),
            ('供电电压范围', True, 'parameter', 'fts', True),
            ('QMC6309 VDD=3.0V VDD=4.5V VOH 对比', False, 'comparison', 'mixed', True),
            ('LM1117 和 TLV1117 输出电压', False, 'comparison', 'mixed', True),
            ('哪些器件支持长期低功耗待机？', False, 'semantic', 'mixed', True),
            ('如何确保时钟同步', True, 'semantic', 'mixed', True),
            ('3.3V', False, 'semantic', 'mixed', True),
        ):
            with self.subTest(query=query):
                resolved = query_intent.resolve(query, 'auto', None, scoped=scoped)
                self.assertEqual((resolved.intent, resolved.mode, resolved.rerank), (intent, channel, rerank))
                for forced in (True, False):
                    self.assertIs(query_intent.resolve(query, 'auto', forced, scoped=scoped).rerank, forced)
                for mode in ('fts', 'mixed', 'vector'):
                    self.assertEqual(query_intent.resolve(query, mode, None, scoped=scoped),
                                     query_intent.Strategy(mode, True))

    def test_auto_no_rerank_uses_hybrid_unless_scoped(self):
        q = 'TMP102 CR1 CR0 默认频率'
        self.assertEqual(query_intent.resolve(q, 'auto', False, scoped=False).mode, 'mixed')
        self.assertEqual(query_intent.resolve(q, 'auto', True, scoped=False).intent, 'parameter')
        self.assertEqual(query_intent.resolve(q, 'auto', False, scoped=True).mode, 'fts')

    def test_substring_honors_request_rank_not_global_rank(self):
        with override_config(substring_bonus_rank=5), patch.object(retrieval, '_substring_recall', return_value=[
                dict(file='one.pdf', page=0), dict(file='one.pdf', page=1)]):
            cands = retrieval._Candidates(60, 0)
            retrieval._channel_substring(None, 'ABC123', 10, None, None, cands, [])
            self.assertEqual(list(cands.scores.values()), [1/60, 1/61])

    def test_no_rerank_preserves_model_weight_and_display_setting_even_on_zero_hits(self):
        with override_config(substring_bonus_rank=5, display_top_width=0, page_peak_per_channel=False), \
                patch.object(retrieval, '_recall_channels'):
            diag = {}
            self.assertEqual(retrieval.search(SimpleNamespace(version=1), 'ABC123 VDD', mode='auto',
                                              rerank=False, files=['a.pdf'], diagnostics=diag), [])
        self.assertTrue(diag['tuning']['page_peak_per_channel'])
        self.assertEqual(diag['tuning']['substring_bonus_rank'], 5)
        self.assertEqual(diag['tuning']['display_top_width'], 0)
        self.assertEqual(diag['tuning']['rerank_pool'], 0)

    def test_parallel_explicit_and_auto_have_independent_cache_keys(self):
        table = SimpleNamespace(version=123)
        self.addCleanup(retrieval.reset_cache)
        retrieval.reset_cache()
        self.enterContext(override_config(query_cache_ttl=60, query_cache_size=16,
                                         rerank_pool_mult=4, rerank_pool_floor=24,
                                         page_peak_per_channel=False, substring_bonus_rank=5))
        original = config.current_overrides()

        def recall(table, query, limit, category, file, cands, degraded):
            for i in range(40):
                cands.add(dict(uid=str(i), file='QA.pdf', page=i, model_no='QA123', c_id='',
                               category='qa', md5='a' * 32, version='', text=f'QA123 VDD {i} V'), i)

        def search(mode):
            diag = {}
            retrieval.search(table, 'QA123 VDD', mode=mode, diagnostics=diag)
            return diag

        with patch.object(retrieval, '_channel_fts', side_effect=recall), \
                patch.object(retrieval, '_channel_substring'), patch.object(retrieval, '_vector_partitions') as vec, \
                patch.object(retrieval, '_call_reranker', side_effect=lambda q, docs: [1.] * len(docs)) as rank:
            with ThreadPoolExecutor(max_workers=4) as pool:
                auto, explicit, *_ = pool.map(search, ['auto', 'fts'] * 2)
            self.assertEqual(auto['strategy'], {'mode': 'fts', 'rerank': True, 'intent': 'parameter'})
            self.assertIs(auto['tuning']['page_peak_per_channel'], False)
            self.assertEqual(auto['tuning']['rerank_pool'], 16)
            self.assertNotIn('strategy', explicit)
            cached = search('auto')
            self.assertTrue(cached['cached'])
            self.assertEqual(cached['tuning'], auto['tuning'])
            self.assertTrue(search('fts')['cached'])
            self.assertEqual(sorted(len(c.args[1]) for c in rank.call_args_list), [16, 24])
            vec.assert_not_called()
        self.assertEqual(config.current_overrides(), original)

    def test_empty_exact_scope_has_no_upstream_or_vector_access(self):
        diag = {}
        with patch.object(retrieval, '_vector_partitions') as parts, patch.object(retrieval, '_post_retry') as http:
            self.assertEqual(retrieval.search(None, '自然语言问题', mode='auto', files=[], diagnostics=diag), [])
            parts.assert_not_called()
            http.assert_not_called()
        self.assertEqual(diag['counts']['returned'], 0)
        self.assertEqual(diag['strategy']['mode'], 'mixed')


# query_lex
# 查询词法在实体、子串、片段与身份提示之间必须一致。

@integration
class QueryLexTest(unittest.TestCase):
    def test_full_part_number_suffixes_are_neither_models_nor_values(self):
        for part in ("SSP1117-3.3V", "AMS1117-3.3S", "ICM-42605-HXY", "74LVC1G04GW"):
            with self.subTest(part=part):
                self.assertEqual(query_lex.model_tokens(part), [part])
                self.assertEqual(set(entity.extract_entities(part, query=True)), {"model:" + part.casefold()})
                terms, models = retrieval._query_terms(part)
                self.assertEqual(terms, [])
                self.assertEqual(models, {part.casefold()})
                with override_config(num_unit_bonus=1.5):
                    self.assertEqual(retrieval._score_window(part, [], set()), 0)
        self.assertEqual(query_lex.model_tokens("MSM8216-MSM8616-MSM8916"), ["MSM8216", "MSM8616", "MSM8916"])

    def test_units_symbols_versions_and_interfaces_are_not_models(self):
        text = "I2C UART3 V1.2 0x6A SA0 VDD_APC Vdif1 Vdif2 SOT-89-3L 100MHz 3.3V 1mA 1MA"
        self.assertEqual(query_lex.model_tokens(text), [])
        keys = query_lex.extract_entities(text, query=True)
        self.assertTrue({"symbol:sa0", "symbol:vddapc", "value:1mA", "value:1MA"}.issubset(keys))
        self.assertFalse(any(key.startswith("model:") for key in keys))

    def test_prefix_candidate_is_not_an_identity_confirmation(self):
        hits = [{"file": "cat/LSM6DS3TR-C.pdf", "model_no": "LSM6DS3TR-C"}]
        identities, warnings = agent_api._identity("LSM6DS3TR", hits)
        self.assertEqual(identities[0]["status"], "unconfirmed")
        self.assertEqual(warnings[0]["code"], "MODEL_IDENTITY_UNCONFIRMED")
        self.assertEqual(agent_api._identity("LSM6DS3TR-C", hits)[0][0]["status"], "matched")

    def test_parameter_condition_slots_are_bounded_and_diversify_evidence(self):
        query = "QMC6309 input voltage address"
        slots = query_lex.evidence_slots(query)
        self.assertEqual({slot.signal for slot in slots}, {"parameter:input_voltage", "parameter:address"})
        cands = retrieval._Candidates(60, 5)
        for i in range(5):
            cands.add({"file": "a.pdf", "page": i, "uid": str(i), "model_no": "QMC6309",
                       "text": "input voltage 3.3 V"}, i)
        cands.add({"file": "a.pdf", "page": 8, "uid": "address", "model_no": "QMC6309",
                   "text": "I2C address 0x6a"}, 30)
        picked = retrieval._cover_evidence(cands.top(20), cands, query)
        self.assertIn(("a.pdf", 8), [key for key, _ in picked[:2]])
        self.assertEqual(len(picked), len(cands.scores))
        conditions = query_lex.evidence_slots("QMC6309 VCC=3.0V VCC=4.5V VOH")
        self.assertEqual(len(conditions), 2)
        self.assertEqual({slot.conditions[0] for slot in conditions}, {"vcc=3.0V", "vcc=4.5V"})
        unit_slot = query_lex.EvidenceSlot("", "parameter:current", ("iout=1mA",))
        self.assertEqual(query_lex.slot_score(unit_slot, {"parameter:current"}, "IOUT=1MA"), 1)
        scoped = retrieval._Candidates(60, 5)
        for page, text in enumerate(("VOH VCC=3.0V", "VOH VCC=4.5V")):
            scoped.add({"file": "a.pdf", "page": page, "text": text, "model_no": "QMC6309"}, page)
        covered = retrieval._cover_evidence(scoped.top(5), scoped, "QMC6309 VCC=3.0V VCC=4.5V VOH")
        self.assertEqual(len(covered[:2]), 2)
        self.assertEqual({key[1] for key, _ in covered[:2]}, {0, 1})

    def test_factored_signal_regex_preserves_overlap_and_unicode_boundaries(self):
        interface = re.compile(r"(?<![a-z0-9_])(?P<name>i[2²]c|i[2²]s|qspi|spi|usart|uart|gpio|usb|can|sdio|pwm)\d*(?![a-z0-9_])", re.I)
        symbol = re.compile(r"(?<![a-z0-9_])(?:vdif[12]|vdd(?:[ _\t]*(?:apc|core|mem|ioq|io|rf))?|vin|vout|vbat|vled|vcc|vgs|vds|idd(?:[ _\t]*(?:hp|lp|pd|standby))?|ibias|iout|sda|scl|sa0|cs|n?reset|en|cbst|r[ _\t]*(?:in|out)|ftype)(?![a-z0-9_])", re.I)
        rng = random.Random(20261101)
        tokens = ["VDD", "VDD_IOQ", "VDD IO", "IDD HP", "SDA", "SA0", "CS", "r in", "EN", "CBST", "I2C", "I²S", "CAN", "can", "SPI", "UART3", "ſpi", "İ2C", "ı2c"]
        separators = ["", " ", "_", "x", "\t", "\n", "中", "é", "-", "."]
        texts = ["VDD" + " " * 20000 + "X"]
        texts += ["".join(rng.choice(separators) + rng.choice(tokens) for _ in range(8)) for _ in range(300)]
        for text in texts:
            expected_interfaces = [(m.span(), m.group(), m["name"]) for m in interface.finditer(text)]
            expected_symbols = [(m.span(), m.group()) for m in symbol.finditer(text)]
            matches = list(query_lex._SIGNAL_RE.finditer(text))
            self.assertEqual([(m.span(), m.group(), m["name"]) for m in matches if m["interface"] is not None], expected_interfaces)
            self.assertEqual([(m.span(), m.group()) for m in matches if m["symbol"] is not None], expected_symbols)

    def test_possessive_quantity_regex_keeps_values_and_rejects_long_near_misses(self):
        reference = re.compile(query_lex.VALUE_RE.pattern.replace("++", "+").replace("*+", "*"))
        for text in ("1.2.3V -0.3 V +3.3V 3.3Vx 10ms", "1 mA 1 MA 500 mΩ 500 MΩ", "١٢ mA 1\u2003mA",
                     "9" * 20000 + "X", "9" + " " * 20000 + "X", "SSP1117-3.3V 74LVC1G04GW"):
            self.assertEqual([(m.span(), m.group()) for m in query_lex.VALUE_RE.finditer(text)],
                             [(m.span(), m.group()) for m in reference.finditer(text)])

    def test_alias_word_prefilter_preserves_hyphens_parentheses_and_embedded_words(self):
        for text in ("rds(on) rds (on)", "pull-up pull up", "supply\tvoltage output\ndata rate", "pinout pin", "xdropout dropoutx", "静态偏置电流 陀螺仪量程"):
            keys = set(query_lex.extract_entities(text))
            folded = text.casefold()
            expected = {"parameter:" + name for name, _, pattern, chinese in query_lex._PARAMETERS
                        if any(alias in folded for alias in chinese) or pattern.search(folded)}
            self.assertEqual({key for key in keys if key.startswith("parameter:")}, expected)

    def test_coverage_reuses_text_only_within_one_query(self):
        cands = retrieval._Candidates(60, 5)
        text = "input voltage 3.3 V and I2C address"
        for page in range(2):
            cands.add({"file": "a.pdf", "page": page, "uid": str(page), "model_no": "QMC6309", "text": text}, page)
        query = "QMC6309 input voltage address"
        coverage = retrieval._EvidenceCoverage(query)
        with patch.object(query_lex, "extract_entities", wraps=query_lex.extract_entities) as parse:
            first = retrieval._cover_evidence(cands.top(5), cands, query, coverage)
            second = retrieval._cover_evidence(list(reversed(first)), cands, query, coverage)
        self.assertEqual(sum(call.args == (text,) for call in parse.call_args_list), 1)
        self.assertEqual({key for key, _ in first}, {key for key, _ in second})
        cands.chunks[("a.pdf", 0)][0] = {**cands.rows[("a.pdf", 0)], "text": "input voltage only"}
        fresh = retrieval._EvidenceCoverage(query)
        self.assertNotIn("parameter:address", fresh.page(("a.pdf", 0), cands)[0])

    def test_substring_filters_before_limit_and_uses_parameter_relevance(self):
        rows = [{"uid": str(i), "file": "other/A.pdf", "page": i, "category": "other", "text": "ICM-42605-HXY voltage"}
                for i in range(5)]
        rows += [{"uid": "header", "file": "cat/Z_100%.pdf", "page": 0, "category": "cat", "text": "ICM-42605-HXY header"},
                 {"uid": "answer", "file": "cat/Z_100%.pdf", "page": 6, "category": "cat", "text": "supply voltage 3.3 V"}]
        rows = [{**row, "model_no": "ICM-42605-HXY"} for row in rows]
        with patch.object(retrieval, "_proj_table", return_value=pa.Table.from_pylist(rows)):
            found = retrieval._substring_recall(SimpleNamespace(), "icm-42605-hxy", 1,
                                                query="ICM-42605-HXY supply voltage", category="cat", file="Z_100%")
        self.assertEqual([row["uid"] for row in found], ["answer"])

    def test_chinese_particle_splitting_and_icu_fts_recall(self):
        import tempfile
        import lancedb
        from backend import ingest

        terms, models = query_lex.query_terms("CH592的功耗")
        self.assertEqual(models, {"ch592"})
        self.assertEqual(terms, ["功耗"])

        terms, _ = query_lex.query_terms("CH592的低功耗模式")
        self.assertEqual(terms, ["低功", "功耗", "耗模", "模式"])

        terms, _ = query_lex.query_terms("输入电压的范围")
        self.assertEqual(terms, ["输入", "入电", "电压", "范围"])

        terms, _ = query_lex.query_terms("LED灯")
        self.assertEqual(terms, ["LED", "灯"])

        docs = [
            {"uid": "1", "file": "wch/CH592.pdf", "page": 1, "category": "mcu",
             "model_no": "CH592", "c_id": "", "version": "", "title": "", "md5": "a",
             "text": "CH592 支持低功耗睡眠模式和蓝牙 BLE 5.3 通信，供电电压范围 1.7V 至 3.6V。"},
            {"uid": "2", "file": "esp/ESP32-C3.pdf", "page": 2, "category": "mcu",
             "model_no": "ESP32-C3", "c_id": "", "version": "", "title": "", "md5": "b",
             "text": "ESP32-C3 GPIO 中断配置与外部唤醒源说明，支持下降沿触发。"},
        ]
        with tempfile.TemporaryDirectory() as tmpdir:
            db = lancedb.connect(tmpdir)
            tbl = db.create_table("chunks", docs, schema=ingest.schema())
            ingest.ensure_fts_index(tbl)
            for q, expected_uid in [("低功耗模式", "1"), ("CH592的低功耗模式", "1"), ("GPIO中断配置", "2")]:
                res = tbl.search(q, query_type="fts").limit(2).to_list()
                self.assertTrue(res and res[0]["uid"] == expected_uid, f"query={q!r} got {res}")


if __name__ == "__main__":
    unittest.main()
