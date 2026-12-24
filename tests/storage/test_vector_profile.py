"""在临时 LanceDB 中预建另一服务的向量分区，主表、旧分区、运行参数保持不变。"""
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
import secrets
import tempfile
import unittest
from unittest.mock import patch
import httpx
import lancedb
from backend import config, ingest, library, vecstore, vector_profile
from tests.fixtures import integration


@integration
class ShadowPartitionTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.db_path = self.root / 'db'
        self.enterContext(patch.multiple(config, DB_PATH=str(self.db_path), SETTINGS_FILE=self.root / 'settings.json',
                                         EMBED_API_KEY=secrets.token_hex(), _loaded=False, _overrides={}))
        self.enterContext(patch.object(ingest, 'LOCK_FILE', str(self.root / 'ingest.lock')))
        self.key = secrets.token_hex()
        self.enterContext(patch.dict(os.environ, XFYUN_API_KEY=self.key))
        config.set_many(dict(embed_base_url='https://other.invalid/v1', embed_model='other', embed_dimensions=2,
                             embed_input_type_doc='doc', embed_input_type_query='query', embed_attempts=1))
        self.settings = config.SETTINGS_FILE.read_bytes()
        self.old_key = config.EMBED_API_KEY
        self.db = lancedb.connect(str(self.db_path))
        rows = [dict(file='x.pdf', page=i, uid=str(i), text=f'chunk-{i}', category='test', md5='1' * 32,
                     model_no='ABC', version='', title='', c_id='') for i in range(33)]
        self.table = self.db.create_table('chunks', data=rows, schema=ingest.schema())
        self.old = vecstore.current_slug()
        part = vecstore.ensure_partition(self.db, self.old, 2)
        part.add([{k: row[k] for k in ('file', 'page', 'uid', 'category', 'md5')} | {'vector': [1., 2.]}
                  for row in rows])
        vecstore.upsert_partition_meta(self.db, self.old, blocks=len(rows), files=1)
        self.before = self.identities()
        self.requests = []
        factory = httpx.Client
        self.enterContext(patch.object(httpx, 'Client', side_effect=lambda **kw: factory(
            transport=httpx.MockTransport(self.remote), **kw)))

    def identities(self):
        return [library.table_identity(self.db.open_table(name))
                for name in ('chunks', vecstore.partition_table_name(self.old))]

    def remote(self, request):
        self.assertTrue(Path(ingest.LOCK_FILE).exists())
        self.assertEqual(str(request.url), 'https://maas-api.cn-huabei-1.xf-yun.com/v2/embeddings')
        self.assertTrue(request.headers['Authorization'] == 'Bearer ' + self.key)
        body = json.loads(request.content)
        self.assertEqual((body['model'], body['dimensions']), ('xop3qwen8bembedding', 768))
        self.assertNotIn('input_type', body)
        count = len(body['input'])
        self.requests.append(count)
        return httpx.Response(200, json={'data': [dict(index=i, embedding=[.1] * 768) for i in range(count)]})

    def cli(self, *argv):
        with redirect_stdout(StringIO()) as out, redirect_stderr(StringIO()):
            vector_profile.main(['xfyun', *argv])
        return json.loads(out.getvalue())

    def assert_original(self):
        self.assertEqual(self.identities(), self.before)
        self.assertEqual(config.SETTINGS_FILE.read_bytes(), self.settings)
        self.assertEqual(vecstore.current_slug(), self.old)
        self.assertEqual([m['slug'] for m in vecstore.select_partitions(self.db)], [self.old])
        self.assertTrue(config.EMBED_API_KEY == self.old_key)
        self.assertFalse(Path(ingest.LOCK_FILE).exists())
        self.assertFalse((self.db_path / library.INGEST_REBUILD_DIR).exists())

    def test_offline_preview_build_and_verify(self):
        preview = self.cli()
        self.assertFalse(preview['target_configured'])
        self.assertTrue(preview['source_keys_valid'])
        with self.assertRaises(SystemExit) as missing:
            self.cli('--verify')
        self.assertEqual(missing.exception.code, 1)
        self.assertFalse(self.requests)
        result = self.cli('--build')
        self.assertEqual(self.requests, [16, 16, 1])
        self.assertEqual(self.cli('--verify'), result)
        self.assertTrue(result['ready'])
        self.assertEqual((result['covered'], result['rows']), (33, 33))
        self.assertEqual(result['slug'], 'xop3qwen8bembedding__768__')
        self.assertNotIn(self.key, json.dumps(result))
        with self.assertRaises(SystemExit):
            self.cli('--build')
        self.assertEqual(self.requests, [16, 16, 1])
        self.assert_original()
        # 同名同维但不同来源，或漏行，都不能通过切换前检查。
        vecstore.upsert_partition_meta(self.db, result['slug'], base_url='https://other.invalid/v2')
        self.assertFalse(vector_profile.run('xfyun')['ready'])
        vecstore.upsert_partition_meta(self.db, result['slug'], base_url=result['recommended_settings']['embed_base_url'])
        vecstore.open_partition(self.db, result['slug']).delete("uid = '0'")
        self.assertFalse(vector_profile.run('xfyun')['ready'])

    def test_does_not_send_current_key_or_enable_new_partition_implicitly(self):
        with patch.dict(os.environ, XFYUN_API_KEY=''), self.assertRaises(SystemExit):
            self.cli('--build')
        for values in ({'vector_models_priority': 'xop3qwen8bembedding'},
                       {'vector_models_priority': f"{self.old}, xop3qwen8bembedding__768__"},
                       {'vector_models_priority': '', 'embed_model': 'xop3qwen8bembedding',
                        'embed_dimensions': 768, 'embed_input_type_doc': ''}):
            with self.subTest(values=values), config.local_scope():
                config.override_local(values)
                self.assertTrue(self.cli()['target_configured'])
                with self.assertRaises(SystemExit):
                    self.cli('--build')
        self.assertFalse(self.requests)
        self.assert_original()

    def test_no_abbreviation_can_send_the_corpus(self):
        for options in (['--b'], ['--buil'], ['--build', '--verify']):
            with self.subTest(options=options), self.assertRaises(SystemExit) as exc:
                self.cli(*options)
            self.assertEqual(exc.exception.code, 2)
        self.assertFalse(self.requests)
        self.assert_original()

    def test_invalid_source_keys_stop_before_build(self):
        self.table.update(where="uid = '0'", values={'md5': ''})
        self.assertFalse(self.cli()['source_keys_valid'])
        with self.assertRaises(SystemExit):
            self.cli('--build')
        self.table.update(where="uid = '0'", values={'md5': '1' * 32, 'uid': '1'})
        self.assertFalse(self.cli()['source_keys_valid'])
        with self.assertRaises(SystemExit):
            self.cli('--build')
        self.assertFalse(self.requests)
        self.assertFalse(self.cli()['exists'])

    def test_verify_rejects_inconsistent_or_duplicate_contracts(self):
        slug = self.cli('--build')['slug']
        for name, wrong in [('blocks', 30), ('input_type_doc', 'doc'), ('input_type_query', 'query')]:
            with self.subTest(name=name):
                meta = vecstore.get_partition_meta(self.db, slug)
                vecstore.upsert_partition_meta(self.db, slug, **{name: wrong})
                self.assertFalse(self.cli()['ready'])
                vecstore.upsert_partition_meta(self.db, slug, **{name: meta[name]})
                self.assertTrue(self.cli()['ready'])
        self.db.open_table(vecstore.META_TABLE).add([vecstore.get_partition_meta(self.db, slug)])
        report = self.cli()
        self.assertTrue(report['exists'])
        self.assertFalse(report['contract_matches'])
        self.assertFalse(report['ready'])
        self.assert_original()

    def test_equal_row_counts_with_stale_md5_or_extra_rows_do_not_verify(self):
        slug = self.cli('--build')['slug']
        part = vecstore.open_partition(self.db, slug)
        part.update(where="uid = '0'", values={'md5': '2' * 32})
        report = self.cli()
        self.assertEqual((report['ready'], report['covered']), (False, 32))
        part.update(where="uid = '0'", values={'md5': '1' * 32})
        part.add(part.search().limit(1).to_arrow())
        report = self.cli()
        self.assertEqual((report['ready'], report['covered']), (False, 33))
        self.assert_original()

    def test_bad_coverage_or_upstream_failure_cannot_publish(self):
        with patch.object(vecstore, 'add_rows', side_effect=lambda t, rows: t.add(
                [{**row, 'md5': 'wrong'} for row in rows])), self.assertRaises(SystemExit):
            self.cli('--build')
        self.assertFalse(vector_profile.run('xfyun')['exists'])
        self.assert_original()
        self.requests.clear()
        with patch.object(self, 'remote', return_value=httpx.Response(400)) as request, self.assertRaises(SystemExit):
            self.cli('--build')
        self.assertEqual(request.call_count, 1)
        self.assertFalse(vector_profile.run('xfyun')['exists'])
        self.assert_original()


if __name__ == "__main__":
    unittest.main()
