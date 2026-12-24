"""原生 REST 和 MCP 共用查询契约;从型号查到有版本的证据,全程断网。"""
import asyncio
import hashlib
import json
from pathlib import Path
import socket
import tempfile
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from fastmcp import Client
import lancedb
import pyarrow as pa
import pymupdf
from backend import (
    agent_api,
    agent_documents,
    config,
    ingest,
    library,
    main,
    provider_bindings,
    provider_service,
    retrieval,
)
from tests.fixtures import override_config
import server
from tests.fixtures import integration


@integration
class QueryExperienceTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.root = root
        self.enterContext(patch.multiple(config, PDF_ROOT=str(root / 'src'), EXTERNAL_ROOT=str(root / 'ext'),
                                         DB_PATH=str(root / 'index'), SETTINGS_FILE=root / 'settings.json',
                                         LCSC_ENABLED=False))
        for reset in (library.reset_table, retrieval.reset_cache, provider_service.reset):
            reset()
            self.addCleanup(reset)
        self.name = 'MCU/WCH/ABC123.md'
        rows = []
        for i, (name, model, value) in enumerate(((self.name, 'ABC123', '2.7 V'),
                                                  ('archive/' + self.name, 'ABC123B', '5 V'))):
            path = Path(config.PDF_ROOT) / name
            path.parent.mkdir(parents=True, exist_ok=True)
            text = f'# {model}\nVDD_IO supply voltage {value}. AT+MODE\n# Limits\nMaximum current.'
            path.write_text(text, encoding='utf-8')
            rows.append(dict(uid=str(i), file=name, category=name.split('/')[0], page=0,
                             md5=hashlib.md5(path.read_bytes()).hexdigest(), model_no=model,
                             version='', title=model, c_id=f'C10{i}', text=text.split('# Limits')[0]))
        self.digest = rows[0]['md5']
        self.table = lancedb.connect(config.DB_PATH).create_table('chunks', data=pa.Table.from_pylist(rows, schema=ingest.schema()))
        ingest.ensure_fts_index(self.table)
        self.enterContext(patch.object(socket.socket, 'connect', side_effect=AssertionError('network forbidden')))
        self.client = self.enterContext(TestClient(main.app))

    def get(self, resource, **params):
        r = self.client.get('/api/v2/' + resource, params=params)
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def mcp(self, name, **params):
        async def run():
            async with Client(server.mcp) as client:
                response = await client.call_tool('pdf_rag_' + name, params, raise_on_error=False)
                return response.is_error, json.loads(response.content[0].text)
        return asyncio.run(run())

    def test_local_fts_choices_compact_and_grep_scope(self):
        args = dict(query='supply voltage', mode='fts', rerank=False, files=[self.name])
        with patch.object(retrieval, '_post_retry', side_effect=AssertionError('must stay local')) as http:
            standard = self.get('search', **args)
            compact = self.get('search', **args, detail='compact')
            is_error, remote = self.mcp('search', **args, detail='compact')
            http.assert_not_called()
        self.assertFalse(is_error, remote)
        self.assertEqual(remote, compact)
        self.assertNotIn('timings_ms', compact)
        self.assertIn('timings_ms', standard)
        self.assertEqual(compact['results'][0]['snippet_ref']['index_md5'], self.digest)
        self.assertLess(len(json.dumps(compact)), len(json.dumps(standard)))
        self.assertEqual(self.get('search', **args, detail='debug')['debug']['mode'], 'fts')
        for mode, pattern in [('literal', 'AT+MODE'), ('symbol', 'VDD IO')]:
            args = dict(pattern=pattern, match_mode=mode, files=[self.name])
            hits = self.get('grep', **args)
            self.assertEqual(hits['total'], 1)
            self.assertEqual(hits['results'][0]['index_md5'], self.digest)
            self.assertEqual(self.mcp('grep', **args), (False, hits))
        self.assertEqual(self.get('grep', pattern='VDD', files='')['total'], 0)
        self.assertEqual(self.mcp('grep', pattern='VDD', files=[])[1]['total'], 0)

    def test_auto_is_opt_in_and_explains_real_mode_across_transports(self):
        lookup = dict(query='VDD_IO', mode='auto', files=[self.name])
        with patch.object(retrieval, '_post_retry', side_effect=AssertionError('local lookup')) as post:
            data = self.get('search', **lookup, detail='compact')
            self.assertEqual(data['strategy'], dict(intent='lookup', mode='fts', rerank=False))
            self.assertEqual(self.mcp('search', **lookup, detail='compact'), (False, data))
            scoped = self.get('evidence', query='supply voltage', files=[self.name], mode='auto')
            self.assertEqual(scoped['strategy'], dict(intent='parameter', mode='fts', rerank=False))
            self.assertTrue(scoped['evidence'][0]['source_verified'])
            self.assertEqual(self.mcp('find_evidence', query='supply voltage', files=[self.name], mode='auto'),
                             (False, scoped))
            self.assertNotIn('strategy', self.get('evidence', query='supply voltage', files=[self.name]))
            debug = self.get('search', **lookup, detail='debug')
            self.assertEqual(debug['debug']['requested_mode'], 'auto')
            self.assertEqual(debug['debug']['mode'], 'fts')
            self.assertTrue(debug['cached'])
            post.assert_not_called()

    def test_part_resolution_does_not_promote_a_similar_model(self):
        with patch.object(provider_service, 'search', side_effect=AssertionError('no provider selected')):
            part = self.get('resolve-part', query='abc123')
            self.assertEqual(part['resolution'], 'exact')
            self.assertEqual(part['total'], 1)
            self.assertEqual(part['candidates'][0]['files'], [self.name])
            self.assertEqual(self.mcp('resolve_part', query='C100')[1]['candidates'][0]['model'], 'ABC123')
            self.assertEqual(self.get('resolve-part', query='ABC12')['resolution'], 'ambiguous')
            self.assertEqual(self.get('resolve-part', query='none')['resolution'], 'not_found')
            self.assertEqual(self.get('resolve-part', query='ABC12', limit=1)['resolution'], 'ambiguous')
        items = [{'provider_product_id': 'C100', 'manufacturer_part_number': 'ABC123'},
                 {'provider_product_id': 'C909', 'manufacturer_part_number': 'ABC123'}]
        with patch.object(provider_service, 'search', return_value={'candidates': items}):
            part = self.get('resolve-part', query='ABC123', provider='lcsc')
            self.assertEqual(part['resolution'], 'ambiguous')
            self.assertEqual(len(part['candidates']), 2)
            self.assertEqual(part['candidates'][1]['files'], [])

    def test_exact_id_uses_verified_indexed_bindings_without_online_lookup(self):
        name = 'MCU/shared.pdf'
        path = Path(config.PDF_ROOT) / name
        with pymupdf.open() as pdf:
            pdf.new_page().insert_text((50, 50), 'VDD supply voltage 2.7 V')
            pdf.save(path)
        md5, sha256, size = provider_bindings.document_hashes(path)
        provider_bindings.bind_document(provider='lcsc', external_id='C901', document_id='a' * 64,
                                        file=name, model_no='Z901', md5=md5, sha256=sha256, size=size)
        with patch.object(provider_service, 'attachments', side_effect=AssertionError('offline only')):
            self.assertEqual(self.get('resolve-part', query='C901')['resolution'], 'not_found')
            self.table.add([dict(uid='bound', file=name, category='MCU', page=0, md5=md5,
                                 model_no='shared', version='', title='', c_id='', text='VDD supply voltage 2.7 V')])
            result = self.get('resolve-part', query='c901')
            self.assertEqual(result['resolution'], 'exact')
            item = result['candidates'][0]
            self.assertEqual((item['model'], item['files']), ('Z901', [name]))
            self.assertEqual(self.mcp('resolve_part', query='c901'), (False, result))
            path.write_bytes(b'changed')
            self.assertEqual(self.get('resolve-part', query='C901')['resolution'], 'not_found')

    def test_resolution_bounds_long_paths_without_hiding_other_exact_candidates(self):
        rows = [{'file': f'{i}/' + '文' * 750 + '.pdf', 'c_id': 'C1', 'model_no': 'ABC123'}
                for i in range(70)]
        rows.append({'file': 'second.pdf', 'c_id': 'C2', 'model_no': 'ABC123'})
        with patch.object(library, 'files_index', return_value=rows):
            result = self.get('resolve-part', query='ABC123')
        self.assertEqual(result['resolution'], 'ambiguous')
        self.assertEqual(result['continuation']['type'], 'refine_query')
        first, second = result['candidates']
        self.assertEqual(len(first['files']) + first['files_omitted'], 70)
        self.assertEqual(second['files'], ['second.pdf'])
        self.assertLessEqual(len(json.dumps(result, ensure_ascii=False).encode()), 32000)

    def test_matching_id_with_conflicting_model_is_not_an_association(self):
        items = [{'provider_product_id': 'C100', 'manufacturer_part_number': 'ABC123B'}]
        with patch.object(provider_service, 'search', return_value={'candidates': items}):
            part = self.get('resolve-part', query='C100', provider='lcsc')
        self.assertEqual(part['resolution'], 'ambiguous')
        self.assertEqual(part['candidates'][0]['files'], [])
        self.assertEqual(part['warnings'][0]['code'], 'MODEL_MISMATCH')

    def test_excerpt_aligns_with_hit_instead_of_repeating_page_start(self):
        path = Path(config.PDF_ROOT) / self.name
        text = '# ABC123\n' + 'intro ' * 180 + 'supply voltage 2.7 V' + ' note' * 150
        path.write_text(text, encoding='utf-8')
        hit = {'file': self.name, 'page': 1, 'model_no': 'ABC123', 'snippet': 'supply voltage 2.7 V',
               'snippet_ref': {'index_md5': hashlib.md5(path.read_bytes()).hexdigest()}}
        with patch.object(retrieval, 'search', return_value=[hit]):
            result = self.get('evidence', query='supply', include_context=True)
        excerpt = result['evidence'][0]['context'][0]
        self.assertIn(hit['snippet'], excerpt['text'])
        self.assertLessEqual(len(excerpt['text']), 500)
        self.assertTrue(excerpt['truncated'])
        self.assertEqual((result['evidence'][0]['snippet_match'], excerpt['basis']), ('exact', 'snippet'))

    def test_source_digest_alone_does_not_verify_historical_ocr(self):
        name = 'MCU/scanned.pdf'
        path = Path(config.PDF_ROOT) / name
        with pymupdf.open() as pdf:
            pdf.new_page()
            pdf.save(path)
        digest = hashlib.md5(path.read_bytes()).hexdigest()
        self.table.add([dict(uid='scan', file=name, category='MCU', page=0, md5=digest,
                             model_no='scan', version='', title='', c_id='', text='Historical OCR: Vdrop 9.9 V')])
        args = dict(query='Vdrop', files=[name])
        with patch.object(agent_documents.Reader, 'page', side_effect=AssertionError('no implicit page read')):
            hit = self.get('evidence', **args)['evidence'][0]
        self.assertTrue(hit['source_verified'])
        self.assertEqual(hit['snippet_match'], 'not_checked')
        self.assertNotIn('context', hit)
        with override_config(ocr_min_chars=0), patch('backend.ocr.ocr_image') as ocr:
            result = self.get('evidence', **args, include_context=True)
            self.assertEqual(self.mcp('find_evidence', **args, include_context=True), (False, result))
            page = self.get('page', file=name, page=1, expected_md5=digest)
            ocr.assert_not_called()
        hit = result['evidence'][0]
        self.assertTrue(hit['source_verified'])
        self.assertEqual(hit['snippet_match'], 'no_text')
        self.assertEqual(hit['context'][0]['text'], '')
        self.assertEqual(page['warnings'][0]['code'], 'PAGE_TEXT_EMPTY')
        self.assertEqual(hit['context'][0]['warnings'], page['warnings'])
        self.assertIn(('PAGE_TEXT_EMPTY', name, 1),
                      [(w['code'], w.get('file'), w.get('page')) for w in result['warnings']])

    def test_page_anchor_must_be_a_unique_query_line_not_just_a_shared_header(self):
        row = '| Supply Voltage | VDD | 2.5 | 3.3 | 3.6 | V |'
        header = 'Device manual: electrical characteristics'
        path = Path(config.PDF_ROOT) / self.name
        for excerpt, expected, basis in [(row, 'anchor_only', 'anchor'),
                                         (row.replace('3.3', '3.35'), 'not_matched', 'start'),
                                         (row + '\n' + row, 'not_matched', 'start'),
                                         (row + ' extra', 'not_matched', 'start')]:
            with self.subTest(excerpt=excerpt):
                text = '# ABC123\n' + header + '\n' + 'intro ' * 190 + '\n[表格1]\n' + excerpt + '\n' + 'note ' * 160
                path.write_text(text, encoding='utf-8')
                hit = {'file': self.name, 'page': 1, 'model_no': 'ABC123', 'snippet': f'{header}\n[表格]\n{row}',
                       'snippet_ref': {'index_md5': hashlib.md5(path.read_bytes()).hexdigest()}}
                with patch.object(retrieval, 'search', return_value=[hit]):
                    result = self.get('evidence', query='Supply Voltage VDD', include_context=True)
                item = result['evidence'][0]
                self.assertEqual(item['snippet_match'], expected)
                context = item['context'][0]
                self.assertEqual(context['basis'], basis)
                self.assertEqual(row in context['text'], basis == 'anchor')
                if basis == 'start':
                    self.assertIn('SNIPPET_NOT_MATCHED', [w['code'] for w in result['warnings']])

    def test_evidence_scope_and_recall_use_one_table_per_request(self):
        args = dict(query='supply', model_no='ABC123')
        with patch.object(agent_api, 'require_table', wraps=agent_api.require_table) as lookup, \
                patch.object(retrieval, 'search', wraps=retrieval.search) as recall:
            result = self.get('evidence', **args)
            self.assertEqual(result['manual_resolution'], 'unique')
            self.assertEqual(lookup.call_count, 1)
            self.assertEqual(recall.call_count, 1)
            self.assertEqual(self.mcp('find_evidence', **args), (False, result))
            self.assertEqual(lookup.call_count, 2)
            self.assertEqual(recall.call_count, 2)

    def test_evidence_invalidation_during_scope_never_runs_recall_or_returns_stale_choices(self):
        original = library.files_index(self.table)
        rows = original
        def swap(_table):
            retrieval.reset_cache()
            return rows

        with patch.object(library, 'files_index', side_effect=swap), \
                patch.object(retrieval, 'search', side_effect=AssertionError('stale scope')), \
                patch.object(agent_documents, 'Reader', side_effect=AssertionError('no OCR')):
            ambiguous = [*original, {**original[0], 'file': 'other.md', 'model_no': 'ABC123'}]
            for model, rows in [('ABC123', original), ('missing', original), ('ABC123', ambiguous)]:
                args = dict(query='supply', model_no=model)
                response = self.client.get('/api/v2/evidence', params=args)
                self.assertEqual(response.status_code, 409)
                self.assertEqual(response.json()['error']['code'], 'SEARCH_INVALIDATED')
                self.assertEqual(self.mcp('find_evidence', **args), (True, response.json()))

    def test_replaced_manifest_after_scope_does_not_mix_generations(self):
        identity = 'before'
        original = library.files_index
        def replace(table):
            nonlocal identity
            rows = original(table)
            identity = 'after'
            return rows

        with patch.object(library, 'table_identity', side_effect=lambda table: identity), \
                patch.object(library, 'files_index', side_effect=replace), \
                patch.object(retrieval, 'search', return_value=[]) as recall:
            response = self.client.get('/api/v2/evidence', params=dict(query='supply', model_no='ABC123'))
            self.assertEqual(response.status_code, 409)
            self.assertEqual(response.json()['error']['code'], 'SEARCH_INVALIDATED')
            recall.assert_not_called()

    def test_model_changed_while_searching_requires_a_retry(self):
        args = dict(query='supply', model_no='ABC123')
        payload = self.get('search', query='supply', mode='fts', rerank=False, files=[self.name])
        payload['results'][0]['model_no'] = 'ABC123B'
        with patch.object(agent_api, 'search', return_value=payload):
            response = self.client.get('/api/v2/evidence', params=args)
            self.assertEqual(response.status_code, 409)
            self.assertEqual(response.json()['error']['code'], 'SEARCH_INVALIDATED')
            self.assertEqual(self.mcp('find_evidence', **args), (True, response.json()))

    def test_evidence_verifies_sources_and_never_broadens_empty_scopes(self):
        args = dict(query='supply voltage', model_no='ABC123', include_context=True)
        result = self.get('evidence', **args)
        self.assertEqual(result['count'], 1)
        item = result['evidence'][0]
        self.assertTrue(item['source_verified'])
        self.assertEqual(item['file'], self.name)
        self.assertIn('2.7 V', item['text'])
        self.assertEqual([p['page'] for p in item['context']], [1, 2])
        self.assertEqual(self.mcp('find_evidence', **args), (False, result))
        self.assertEqual(self.get('evidence', **args, files='archive/' + self.name)['count'], 0)
        self.assertEqual(self.get('evidence', query='supply', model_no='ABC12')['count'], 0)
        self.assertEqual(self.mcp('find_evidence', query='supply', files=[])[1]['count'], 0)
        (Path(config.PDF_ROOT) / self.name).write_text('# ABC123\nNew 1.2 V', encoding='utf-8')
        changed = self.get('evidence', **args)
        self.assertEqual(changed['count'], 0)
        self.assertIn('SOURCE_CHANGED', [w['code'] for w in changed['warnings']])
        self.assertNotIn('1.2 V', json.dumps(changed))
        for name, extra in [('read_page', {'page': 1}), ('read_pages', {'pages': '1,2'})]:
            err, data = self.mcp(name, file=self.name, expected_md5=self.digest, **extra)
            self.assertTrue(err)
            self.assertEqual(data['error']['code'], 'SOURCE_CHANGED')

    def test_provider_discovery_and_offline_access(self):
        err, providers = self.mcp('list_providers')
        self.assertFalse(err)
        self.assertEqual(providers, self.client.get('/api/providers').json())
        self.assertIn('import', providers['providers'][0]['capabilities'])
        args = {'provider': 'lcsc', 'product_id': 'C100', 'local_only': True}
        err, docs = self.mcp('provider_documents', **args)
        self.assertFalse(err, docs)
        self.assertEqual(docs['local_documents'], [])
        self.assertEqual(self.client.get('/api/providers/lcsc/products/C100/documents?local_only=true').json(), docs)

    def test_pinned_render_and_continuation(self):
        src = Path(config.PDF_ROOT) / 'chart.pdf'
        with pymupdf.open() as doc:
            doc.new_page()
            doc.save(src)
        args = dict(file='chart.pdf', page=1, max_size=256, expected_md5=hashlib.md5(src.read_bytes()).hexdigest())
        r = self.client.get('/api/v2/render', params=args)
        self.assertEqual(r.headers['content-type'], 'image/jpeg')
        self.assertEqual(json.loads(r.headers['X-PDF-RAG-Metadata'])['source_md5'], args['expected_md5'])
        args['expected_md5'] = 'f' * 32
        self.assertEqual(self.client.get('/api/v2/render', params=args).status_code, 409)
        self.assertEqual(self.mcp('render_page', **args)[1]['error']['code'], 'SOURCE_CHANGED')
        self.assertEqual(self.get('files', limit=1)['continuation']['type'], 'cursor')
        hits = [dict(file=self.name, page=p, model_no='ABC123', snippet='页' * 900) for p in range(1, 21)]
        with patch.object(retrieval, 'search', return_value=hits):
            result = agent_api.search('ABC123', top_k=20)
            self.assertTrue(result['truncated'])
            self.assertEqual(result['continuation']['type'], 'refine_query')
            self.assertNotIn('next_cursor', result)


if __name__ == "__main__":
    unittest.main()
