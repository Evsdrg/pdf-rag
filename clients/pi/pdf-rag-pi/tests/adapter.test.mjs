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

test('register the same eighteen read-only tools without duplicating descriptions in prompts', () => {
  const names = ['search', 'grep', 'read_page', 'read_pages', 'read_section', 'get_outline', 'render_page',
    'list_files', 'list_categories', 'status', 'provider_search', 'provider_part', 'provider_documents',
    'provider_catalogs', 'provider_filter', 'list_providers', 'resolve_part', 'find_evidence'];
  const local = ['grep', 'get_outline', 'render_page', 'list_files', 'list_categories', 'status', 'list_providers'];
  assert.deepEqual([...tools.keys()].sort(), names.map((name) => `pdf_rag_${name}`).sort());
  for (const name of names) {
    const tool = tools.get(`pdf_rag_${name}`);
    assert.equal(tool.annotations.readOnlyHint, true, name);
    assert.equal(tool.annotations.openWorldHint, !local.includes(name), name);
    assert.notEqual(tool.promptSnippet, tool.description);
    assert.ok(!tool.promptGuidelines?.length, name);
  }
});

function range(field, minimum, maximum, value) {
  const [options] = optionalArgs(field, 'Integer');
  assert.equal(options.minimum, minimum);
  assert.equal(options.maximum, maximum);
  assert.equal(options.default, value);
}

function choices(field, values, value) {
  const [items, options] = optionalArgs(field, 'Union');
  assert.deepEqual(items.map((item) => item.args[0]), values);
  assert.equal(options.default, value);
}

test('preserve explicit mode defaults without forcing auto to rerank', () => {
  assert.deepEqual(fields('list_providers'), {});
  const resolve = fields('resolve_part');
  assert.equal(resolve.query.kind, 'String');
  optionalArgs(resolve.provider, 'String');
  range(resolve.limit, 1, 30, 20);
  const evidence = fields('find_evidence');
  const search = fields('search');
  const grep = fields('grep');
  optionalArgs(evidence.model_no, 'String');
  optionalArgs(evidence.category, 'String');
  assert.equal(optionalArgs(evidence.include_context, 'Boolean')[0].default, false);
  range(evidence.top_k, 1, 5, 3);
  range(search.top_k, 1, 20, 5);
  range(search.max_per_doc, 0, 20, 0);
  range(grep.max_hits, 1, 100, 20);
  range(grep.context, 0, 500, 60);
  assert.equal(grep.pattern.args[0].maxLength, 300);
  for (const schema of [evidence, search, grep]) {
    const [path, options] = optionalArgs(schema.files, 'Array');
    assert.equal(path.args[0].maxLength, 1024);
    assert.equal(options.maxItems, 50);
    assert.equal(options.minItems, undefined);
  }
  for (const [schema, mode] of [[evidence, 'fts'], [search, 'mixed']]) {
    assert.equal(schema.query.args[0].maxLength, 200);
    choices(schema.mode, ['fts', 'mixed', 'vector', 'auto'], mode);
    assert.equal(optionalArgs(schema.structured, 'Boolean')[0].default, false);
  }
  const [rerank, options] = optionalArgs(search.rerank, 'Union');
  assert.deepEqual(rerank.map((item) => item.kind), ['Boolean', 'Null']);
  assert.equal(options.default, null);
  assert.equal(optionalArgs(evidence.rerank, 'Boolean')[0].default, false);
  choices(search.detail, ['compact', 'standard', 'debug'], 'standard');
  choices(grep.match_mode, ['regex', 'literal', 'symbol'], 'regex');
});

test('read budgets allow the zero sentinel; digests and clip coordinates match the service', () => {
  for (const name of ['read_page', 'read_pages', 'read_section', 'render_page']) {
    const schema = fields(name);
    const digest = new RegExp(optionalArgs(schema.expected_md5, 'String')[0].pattern);
    assert.ok(digest.test('') && digest.test('a'.repeat(32)) && !digest.test('not-md5'));
    if (name !== 'render_page') {
      const [[zero, budget], options] = optionalArgs(schema.max_chars, 'Union');
      assert.equal(zero.args[0], 0);
      assert.equal(options.default, 0);
      assert.deepEqual(budget.args[0], { minimum: 256, maximum: 12000 });
    }
  }
  const [coordinate, clip] = optionalArgs(fields('render_page').clip, 'Array');
  assert.deepEqual(coordinate.args[0], { minimum: 0, maximum: 1 });
  assert.equal(clip.minItems, 4);
  assert.equal(clip.maxItems, 4);
  range(fields('render_page').max_size, 256, 2400, 1600);
});

test('provider discovery exposes paging, sort, attachments and bounded facet arrays', () => {
  const search = fields('provider_search');
  const filter = fields('provider_filter');
  const catalogs = fields('provider_catalogs');
  const docs = fields('provider_documents');
  for (const schema of [search, filter]) {
    range(schema.page, 1, 150, 1);
    choices(schema.sort, [0, 1, 2, 6, 8, 9], 0);
  }
  range(search.limit, 1, 30, 30);
  range(filter.limit, 1, 30, 10);
  range(catalogs.limit, 1, 100, 30);
  for (const field of [search.stock, filter.preorder, filter.facets, catalogs.leaf, docs.local_only]) {
    assert.equal(optionalArgs(field, 'Boolean')[0].default, false);
  }
  assert.equal(optionalArgs(fields('provider_part').include_price, 'Boolean')[0].default, true);
  choices(docs.kind, ['all', 'spec', 'cert'], 'all');
  assert.equal(optionalArgs(catalogs.match, 'String')[0].maxLength, 200);
  assert.equal(optionalArgs(filter.query, 'String')[0].maxLength, 200);
  assert.equal(optionalArgs(filter.catalog_id, 'Integer')[0].minimum, 1);
  assert.equal(optionalArgs(filter.catalog_id, 'Integer')[0].maximum, 2147483647);
  for (const key of ['min_price', 'max_price']) {
    const [field] = optionalArgs(filter[key], 'String');
    assert.equal(field.maxLength, 32);
    const price = new RegExp(field.pattern);
    assert.ok(price.test('') && price.test('0.0050') && !price.test('3e4') && !price.test('-2'));
  }
  for (const key of ['brands', 'packages', 'params']) {
    const [item, options] = optionalArgs(filter[key], 'Array');
    assert.equal(options.maxItems, 30);
    assert.equal(item.kind, key === 'brands' ? 'Integer' : 'String');
  }
});

test('local discovery and outline use only the corresponding v2 GET endpoints', async (t) => {
  const requests = mockApi(t, { schema_version: 2 });
  for (const [name, path, args] of [
    ['list_categories', 'categories', {}], ['status', 'status', {}],
    ['get_outline', 'outline', { file: 'guide.md', cursor: 'signed', max_level: 6, limit: 25 }],
  ]) {
    const result = await tools.get(`pdf_rag_${name}`).execute('id', args);
    assert.equal(requests.at(-1).pathname, `/api/v2/${path}`);
    assert.deepEqual([...requests.at(-1).searchParams], [...new URLSearchParams(args)]);
    assert.deepEqual(result.content, [{ type: 'text', text: '{"schema_version":2}' }]);
  }
});

test('forward an exact manufacturer separately from the local query and omit the empty default', async (t) => {
  const manufacturer = '芯片 & A+B';
  const metadata = { manufacturer, current_manufacturer: '新厂', manufacturer_aliases: [manufacturer, '新厂'] };
  const requests = mockApi(t, { schema_version: 2, files: [{ file: 'guide.md', ...metadata }] });
  for (const [name, path, args] of [
    ['list_files', 'files', { model_no: 'ABC' }], ['grep', 'grep', { pattern: 'VDD' }],
    ['search', 'search', { query: 'supply' }], ['find_evidence', 'evidence', { query: 'supply', model_no: 'ABC123' }],
  ]) {
    assert.equal(optionalArgs(fields(name).manufacturer, 'String')[0].default, '');
    const tool = tools.get(`pdf_rag_${name}`);
    const result = await tool.execute('id', { ...args, manufacturer });
    assert.equal(requests.at(-1).pathname, `/api/v2/${path}`);
    assert.deepEqual(Object.fromEntries(requests.at(-1).searchParams), { ...args, manufacturer });
    if (name === 'list_files') assert.deepEqual(result.details.files[0], { file: 'guide.md', ...metadata });
    await tool.execute('id', { ...args, manufacturer: '' });
    assert.deepEqual(Object.fromEntries(requests.at(-1).searchParams), args);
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

test('forward search paging, explicit false, product options and encoded path segments', async (t) => {
  const requests = mockApi(t, { schema_version: 2 });
  await tools.get('pdf_rag_provider_search').execute('id', {
    provider: 'lcsc', query: 'LM358', page: 2, sort: 0, stock: false,
  });
  assert.equal(requests[0].pathname, '/api/providers/lcsc/search');
  assert.deepEqual(Object.fromEntries(requests[0].searchParams), { query: 'LM358', page: '2', sort: '0', stock: 'false' });
  const product = { provider: 'example +1', product_id: 'C12/3?#' };
  await tools.get('pdf_rag_provider_part').execute('id', { ...product, include_price: false });
  assert.equal(requests[1].pathname, '/api/providers/example%20%2B1/products/C12%2F3%3F%23');
  assert.equal(requests[1].search, '?include_price=false');
  await tools.get('pdf_rag_provider_documents').execute('id', { ...product, kind: 'spec', local_only: true });
  assert.equal(requests[2].pathname, `${requests[1].pathname}/documents`);
  assert.equal(requests[2].search, '?kind=spec&local_only=true');
  assert.deepEqual(product, { provider: 'example +1', product_id: 'C12/3?#' });
});

test('catalog cursor is opaque; facet arrays repeat keys and prices keep their precision', async (t) => {
  const requests = mockApi(t, { schema_version: 2, facets: { brands: [3, 7] } });
  await tools.get('pdf_rag_provider_catalogs').execute('id', {
    provider: 'lcsc', match: '贴片电阻', leaf: true, limit: 20, cursor: 's+/=#',
  });
  assert.equal(requests[0].pathname, '/api/providers/lcsc/catalogs');
  assert.deepEqual(Object.fromEntries(requests[0].searchParams), {
    match: '贴片电阻', leaf: 'true', limit: '20', cursor: 's+/=#',
  });
  const args = {
    provider: 'lcsc', catalog_id: 9, query: '10 kΩ + 1%', limit: 10, page: 3, sort: 8, preorder: false,
    brands: [3, 7], packages: ['0402', 'QFN-32,5x5'], arrange: '编带', params: ['精度=±5%', '功率>=100mW'],
    min_price: '0.0010', max_price: '2.50', facets: true,
  };
  const tool = tools.get('pdf_rag_provider_filter');
  const result = await tool.execute('id', args);
  assert.deepEqual(result.details.facets.brands, args.brands);
  assert.equal(requests[1].pathname, '/api/providers/lcsc/filter');
  const { searchParams } = requests[1];
  assert.equal(searchParams.has('provider'), false);
  for (const [name, value] of Object.entries(args)) {
    if (name !== 'provider') assert.deepEqual(searchParams.getAll(name), [value].flat().map(String));
  }
  await tool.execute('id', { provider: 'lcsc', catalog_id: 5, params: [], brands: [], packages: [] });
  assert.equal(requests[2].search, '?catalog_id=5');
  await tool.execute('id', { provider: 'lcsc', query: 'LM358' });
  assert.equal(requests[3].search, '?query=LM358');
});

test('auto keeps omitted and explicit rerank distinct and passes strategy through once', async (t) => {
  const strategy = { intent: 'parameter', mode: 'mixed', rerank: false };
  const payload = { schema_version: 2, strategy, results: [{ snippet: '原始文本'.repeat(500) }] };
  const requests = mockApi(t, payload);
  for (const [name, path] of [['search', 'search'], ['find_evidence', 'evidence']]) {
    const tool = tools.get(`pdf_rag_${name}`);
    for (const rerank of name === 'search' ? [undefined, null, true, false] : [undefined, true, false]) {
      const result = await tool.execute('id', { query: '供电电压', mode: 'auto', rerank });
      const url = requests.at(-1);
      assert.equal(url.pathname, `/api/v2/${path}`);
      assert.equal(url.searchParams.get('mode'), 'auto');
      assert.equal(url.searchParams.get('rerank'), rerank == null ? null : String(rerank));
      assert.equal(result.content.length, 1);
      assert.equal(result.content[0].text, JSON.stringify(payload));
      assert.deepEqual(result.details.strategy, strategy);
    }
  }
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
