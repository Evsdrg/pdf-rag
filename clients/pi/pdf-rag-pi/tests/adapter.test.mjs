import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';

async function loadAdapter() {
  const source = await readFile(new URL('../extensions/pdf-rag.ts', import.meta.url), 'utf8');
  const directory = await mkdtemp(join(tmpdir(), 'pdfrag-pi-test-'));
  const file = join(directory, 'adapter.ts');
  const stub = `const Type = new Proxy({}, { get: (_, kind) => (...args) => ({ kind, args }) });`;
  await writeFile(file, source.replace('import { Type } from "typebox";', stub));
  try {
    return (await import(pathToFileURL(file).href)).default;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const adapter = await loadAdapter();
const tools = new Map();
adapter({ registerTool(tool) {
  assert.ok(!tools.has(tool.name), `duplicate tool: ${tool.name}`);
  tools.set(tool.name, tool);
} });

function mockApi(t, payload) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init?.method ?? 'GET', 'GET');
    requests.push(new URL(url));
    return payload instanceof Response ? payload.clone() : Response.json(payload);
  });
  return requests;
}

function fields(name) {
  return tools.get(`pdf_rag_${name}`).parameters.args[0];
}

function optionalArgs(field, kind) {
  assert.equal(field.kind, 'Optional');
  const [schema] = field.args;
  assert.equal(schema.kind, kind);
  return schema.args;
}

test('register exactly sixteen read-only tools with MCP names', () => {
  const names = ['search', 'grep', 'read_page', 'read_pages', 'read_section', 'get_outline', 'render_page',
    'list_files', 'list_categories', 'status', 'provider_search', 'provider_part', 'provider_documents',
    'list_providers', 'resolve_part', 'find_evidence'];
  assert.deepEqual([...tools.keys()].sort(), names.map((name) => `pdf_rag_${name}`).sort());
  for (const tool of tools.values()) assert.equal(tool.annotations.readOnlyHint, true);
});

test('expose optional controls and distinct search and evidence defaults in the host schemas', () => {
  assert.deepEqual(fields('list_providers'), {});
  const resolve = fields('resolve_part');
  assert.equal(resolve.query.kind, 'String');
  optionalArgs(resolve.provider, 'String');
  assert.deepEqual(optionalArgs(resolve.limit, 'Integer')[0], { minimum: 1, maximum: 30 });
  optionalArgs(fields('provider_documents').local_only, 'Boolean');
  const evidence = fields('find_evidence');
  assert.equal(evidence.query.kind, 'String');
  optionalArgs(evidence.model_no, 'String');
  optionalArgs(evidence.category, 'String');
  optionalArgs(evidence.include_context, 'Boolean');
  assert.deepEqual(optionalArgs(evidence.top_k, 'Integer')[0], { minimum: 1, maximum: 5 });
  const search = fields('search');
  const grep = fields('grep');
  for (const schema of [evidence, search, grep]) assert.equal(optionalArgs(schema.files, 'Array')[1].maxItems, 50);
  for (const [schema, mode, rerank] of [[evidence, 'fts', false], [search, 'mixed', true]]) {
    const [choices, options] = optionalArgs(schema.mode, 'Union');
    assert.deepEqual(choices.map((item) => item.args[0]), ['fts', 'mixed', 'vector']);
    assert.equal(options.default, mode);
    assert.equal(optionalArgs(schema.rerank, 'Boolean')[0].default, rerank);
    assert.equal(optionalArgs(schema.structured, 'Boolean')[0].default, false);
  }
  for (const [field, values] of [[search.detail, ['standard', 'compact', 'debug']],
    [grep.match_mode, ['regex', 'literal', 'symbol']]]) {
    const [choices, options] = optionalArgs(field, 'Union');
    assert.deepEqual(choices.map((item) => item.args[0]), values);
    assert.equal(options.default, values[0]);
  }
  for (const name of ['read_page', 'read_pages', 'read_section', 'render_page']) {
    optionalArgs(fields(name).expected_md5, 'String');
  }
});

test('preserve v2 JSON cursor continuation', async (t) => {
  const requests = mockApi(t, { schema_version: 2, files: [], truncated: true, next_cursor: 'next' });
  const result = await tools.get('pdf_rag_list_files').execute('id', { model_no: 'ABC123', limit: 1, cursor: 'old' });
  assert.equal(requests[0].pathname, '/api/v2/files');
  assert.equal(requests[0].searchParams.get('cursor'), 'old');
  assert.equal(requests[0].searchParams.get('model_no'), 'ABC123');
  assert.equal(JSON.parse(result.content[0].text).next_cursor, 'next');
  assert.equal(result.details.schema_version, 2);
});

test('list providers without parameters and keep provider routes separate from local-only document queries', async (t) => {
  const providers = [{ name: 'lcsc', enabled: false }];
  const requests = mockApi(t, { schema_version: 2, providers });
  const result = await tools.get('pdf_rag_list_providers').execute('id', {});
  assert.equal(requests[0].pathname, '/api/providers');
  assert.equal(requests[0].search, '');
  assert.deepEqual(result.details.providers, providers);
  const docs = tools.get('pdf_rag_provider_documents');
  for (const local_only of [true, false, undefined]) {
    await docs.execute('id', { provider: 'lcsc', product_id: 'C123', local_only });
    assert.equal(requests.at(-1).pathname, '/api/providers/lcsc/products/C123/documents');
    assert.equal(requests.at(-1).search, local_only === undefined ? '' : `?local_only=${local_only}`);
  }
});

test('resolve locally by default, forward explicit provider on v2, preserve all candidates on both routes', async (t) => {
  const candidates = [{ provider_product_id: 'C123' }, { provider_product_id: 'C456' }];
  const requests = mockApi(t, { schema_version: 2, candidates });
  const resolve = tools.get('pdf_rag_resolve_part');
  await resolve.execute('id', { query: 'LM358' });
  assert.equal(requests[0].pathname, '/api/v2/resolve-part');
  assert.equal(requests[0].search, '?query=LM358');
  const params = { provider: 'lcsc', query: 'LM358', limit: 30 };
  const result = await resolve.execute('id', params);
  assert.equal(requests[1].pathname, '/api/v2/resolve-part');
  assert.deepEqual(Object.fromEntries(requests[1].searchParams), { provider: 'lcsc', query: 'LM358', limit: '30' });
  assert.deepEqual(JSON.parse(result.content[0].text).candidates, candidates);
  const online = await tools.get('pdf_rag_provider_search').execute('id', params);
  assert.equal(requests[2].pathname, '/api/providers/lcsc/search');
  assert.deepEqual(Object.fromEntries(requests[2].searchParams), { query: 'LM358', limit: '30' });
  assert.deepEqual(online.details.candidates, candidates);
});

const files = ['external/lcsc/C1.pdf', '内部/QMC + A.pdf'];
const index_md5 = '0123456789abcdef0123456789abcdef';

for (const [name, params] of [['search', { query: 'voltage' }], ['find_evidence', { query: 'voltage' }],
  ['grep', { pattern: 'VDD' }]]) {
  test(`${name} distinguishes exact file sets, explicit empty scope and omitted scope`, async (t) => {
    const requests = mockApi(t, { schema_version: 2, results: [] });
    const tool = tools.get(`pdf_rag_${name}`);
    await tool.execute('id', { ...params, files });
    assert.deepEqual(requests[0].searchParams.getAll('files'), files);
    await tool.execute('id', { ...params, files: [] });
    assert.deepEqual(requests[1].searchParams.getAll('files'), ['']);
    await tool.execute('id', params);
    assert.deepEqual(Object.fromEntries(requests[2].searchParams), params);
  });
}

test('find_evidence forwards scope, context and retrieval switches and returns the original JSON', async (t) => {
  const payload = { schema_version: 2, results: [{ file: files[0], page: 1, snippet_ref: { index_md5 } }] };
  const requests = mockApi(t, payload);
  const result = await tools.get('pdf_rag_find_evidence').execute('id', {
    query: '供电电压', model_no: 'QMC6309', category: '传感器', top_k: 5, include_context: false,
    mode: 'vector', rerank: true, structured: false, files: [files[0]],
  });
  assert.equal(requests[0].pathname, '/api/v2/evidence');
  assert.deepEqual(Object.fromEntries(requests[0].searchParams), {
    query: '供电电压', model_no: 'QMC6309', category: '传感器', top_k: '5', include_context: 'false',
    mode: 'vector', rerank: 'true', structured: 'false', files: files[0],
  });
  assert.deepEqual(result.details, payload);
  assert.deepEqual(JSON.parse(result.content[0].text), payload);
});

test('search forwards controls and preserves structured evidence and refine_query without inventing a cursor', async (t) => {
  const hit = { file: 'part.pdf', page: 2, snippet_ref: { index_md5 }, evidence_refs: [{ chunk_id: 'c', start_offset: 1 }],
    retrieval_trace: { kind: 'entity_expansion', seed_chunk_id: 's', scope: 'retrieval_only' },
    structured_facts: [{ parameter: 'Current', unit: 'mA', conditions: 'mode=low', values: { typ: '0.45' } }] };
  const payload = { schema_version: 2, results: [hit], structured: { enabled: true, status: 'used' },
    truncated: true, continuation: { type: 'refine_query' } };
  const requests = mockApi(t, payload);
  const result = await tools.get('pdf_rag_search').execute('id', {
    query: 'QMC6309 voltage', structured: true, mode: 'fts', rerank: false, detail: 'compact',
  });
  assert.equal(requests[0].pathname, '/api/v2/search');
  assert.deepEqual(Object.fromEntries(requests[0].searchParams), {
    query: 'QMC6309 voltage', structured: 'true', mode: 'fts', rerank: 'false', detail: 'compact',
  });
  assert.deepEqual(result.details, payload);
  assert.deepEqual(JSON.parse(result.content[0].text), payload);
});

test('grep sends literal, symbol and legacy regex parameters unchanged and preserves the page digest', async (t) => {
  const requests = mockApi(t, { schema_version: 2, results: [{ page: 3, index_md5 }] });
  const grep = tools.get('pdf_rag_grep');
  for (const params of [{ pattern: '2.4MHz (typ.)', match_mode: 'literal' },
    { pattern: 'VDD_APC', match_mode: 'symbol' }, { pattern: 'VDD_.*', flex_separator: false, cursor: 'next' }]) {
    const result = await grep.execute('id', params);
    assert.equal(requests.at(-1).pathname, '/api/v2/grep');
    assert.deepEqual([...requests.at(-1).searchParams], [...new URLSearchParams(params)]);
    assert.equal(result.details.results[0].index_md5, index_md5);
  }
});

test('read tools pass the expected digest with the page, range or section and continuation', async (t) => {
  const requests = mockApi(t, { schema_version: 2, source_md5: index_md5 });
  for (const [path, selector] of [['page', { page: 1 }], ['pages', { pages: '1-3' }], ['section', { section_id: 's' }]]) {
    const params = { file: 'sample.pdf', ...selector, expected_md5: index_md5, cursor: 'next' };
    const result = await tools.get(`pdf_rag_read_${path}`).execute('id', params);
    assert.equal(requests.at(-1).pathname, `/api/v2/${path}`);
    assert.deepEqual([...requests.at(-1).searchParams], [...new URLSearchParams(params)]);
    assert.equal(result.details.source_md5, index_md5);
  }
});

test('render passes the digest and returns image content rather than base64 text', async (t) => {
  const requests = mockApi(t, new Response(new Uint8Array([1, 2, 3]), { headers: { 'X-PDF-RAG-Metadata': '{"page":1}' } }));
  const result = await tools.get('pdf_rag_render_page').execute('id', {
    file: 'sample.pdf', page: 1, clip: [0, 0, 1, 1], expected_md5: index_md5,
  });
  assert.equal(requests[0].pathname, '/api/v2/render');
  assert.equal(requests[0].searchParams.get('clip'), '[0,0,1,1]');
  assert.equal(requests[0].searchParams.get('expected_md5'), index_md5);
  assert.deepEqual(result.content.map((item) => item.type), ['text', 'image']);
  assert.equal(result.content[1].data, 'AQID');
  assert.equal(result.content[1].mimeType, 'image/jpeg');
  assert.equal(result.content[0].text, '{"page":1}');
});

test('409 SOURCE_CHANGED prompts reindexing without retrying unverified text or images', async (t) => {
  const requests = mockApi(t, Response.json({ error: { code: 'SOURCE_CHANGED' } }, { status: 409 }));
  for (const name of ['read_page', 'render_page']) {
    const params = { file: 'sample.pdf', page: 1, expected_md5: index_md5 };
    await assert.rejects(() => tools.get(`pdf_rag_${name}`).execute('id', params), /409.*SOURCE_CHANGED.*重索引.*混引/);
  }
  assert.equal(requests.length, 2);
});

test('structured errors are not mistaken for document text', async (t) => {
  mockApi(t, Response.json({ error: { code: 'STALE_CURSOR' } }, { status: 400 }));
  await assert.rejects(() => tools.get('pdf_rag_read_page').execute('id', { file: 'sample.pdf', page: 1 }), /STALE_CURSOR/);
});
