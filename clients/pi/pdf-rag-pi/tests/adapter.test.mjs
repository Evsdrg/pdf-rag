import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';

const source = await readFile(new URL('../extensions/pdf-rag.ts', import.meta.url), 'utf8');
const stub = `const Type = new Proxy({}, { get: (_, kind) => (...args) => ({ kind, args }) });`;
const script = stripTypeScriptTypes(source.replace('import { Type } from "typebox";', stub));

async function loadTools(env = {}) {
  // Run in memory with a synthetic environment; never read or modify the host's PDF-RAG settings.
  const body = `const process = { env: ${JSON.stringify(env)} };\n${script}\n//# sourceURL=pi-adapter-test.mjs`;
  const { default: adapter } = await import(`data:text/javascript;base64,${Buffer.from(body).toString('base64')}`);
  const tools = new Map();
  adapter({ registerTool(tool) {
    assert.ok(!tools.has(tool.name), `duplicate tool: ${tool.name}`);
    tools.set(tool.name, tool);
  } });
  return tools;
}

const tools = await loadTools();

function mockApi(t, payload) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init?.method ?? 'GET', 'GET');
    assert.deepEqual([...new Headers(init?.headers)], []);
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

const readTools = ['search', 'grep', 'read_page', 'read_pages', 'read_section', 'get_outline', 'render_page',
  'list_files', 'list_categories', 'status', 'provider_search', 'provider_part', 'provider_documents',
  'provider_catalogs', 'provider_filter', 'list_providers', 'resolve_part', 'find_evidence'];
const manualTools = ['archive_options', 'provider_preview', 'provider_import'];

test('retain all eighteen read tools and make import the only write among 21 tools', () => {
  const names = [...readTools, ...manualTools];
  const local = ['grep', 'get_outline', 'render_page', 'list_files', 'list_categories', 'status', 'list_providers', 'archive_options'];
  assert.deepEqual([...tools.keys()].sort(), names.map((name) => `pdf_rag_${name}`).sort());
  for (const name of names) {
    const tool = tools.get(`pdf_rag_${name}`);
    assert.equal(tool.annotations.readOnlyHint, name !== 'provider_import', name);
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
  const manual_access = { mode: 'trusted', header: null, available: true };
  const requests = mockApi(t, { schema_version: 2, providers, manual_access });
  const result = await tools.get('pdf_rag_list_providers').execute('id', {});
  assert.equal(requests[0].pathname, '/api/providers');
  assert.equal(requests[0].search, '');
  assert.deepEqual(result.details.providers, providers);
  assert.deepEqual(result.details.manual_access, manual_access);
  const docs = tools.get('pdf_rag_provider_documents');
  for (const local_only of [true, false, undefined]) {
    await docs.execute('id', { provider: 'lcsc', product_id: 'C123', local_only });
    assert.equal(requests.at(-1).pathname, '/api/providers/lcsc/products/C123/documents');
    assert.equal(requests.at(-1).search, local_only === undefined ? '' : `?local_only=${local_only}`);
  }
});

const attachment = { provider: 'lcsc', product_id: 'C123', document_id: '0123456789abcdef'.repeat(4) };
const destination = { location: 'docs_1', category: 'cat-01' };
const fakeEnv = { PDF_RAG_URL: 'https://rag.invalid/', PDF_RAG_MANUAL_TOKEN: `TEST_${crypto.randomUUID().replaceAll('-', '').toUpperCase()}` };
const manualFile = 'external/lcsc/C123/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.pdf';
const fixtures = {
  archive_options: {
    schema_version: 2, default_location: 'docs_1', locations: ['docs_1', 'docs_2'],
    categories: [{ id: 'cat-01', primary: '元器件', secondary: '数据手册' }],
    count: 1, total: 2, truncated: true, next_cursor: 's+/=#&extra=true', continuation: { type: 'cursor' },
  },
  provider_preview: { schema_version: 2, file: manualFile, warnings: [], reused: false },
  provider_import: {
    schema_version: 2, ok: true, provider: 'lcsc', product_id: 'C123', document_id: attachment.document_id,
    file: manualFile, stored: true, indexed: false, ingest_started: true, sha256: 'b'.repeat(64), bytes: 123456,
    pages: 12, warnings: [], pending_indexing: false,
  },
};
const manualArgs = name => name === 'archive_options' ? {} : { ...attachment, ...destination };

function mockManual(t, respond = i => Response.json(fixtures[manualTools[i % manualTools.length]])) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url: new URL(url), ...init, headers: Object.fromEntries(new Headers(init.headers)) });
    return respond(requests.length - 1);
  });
  return requests;
}

test('archive schemas only expose pagination or attachment IDs and optional destination IDs', () => {
  for (const name of manualTools) assert.equal(tools.get(`pdf_rag_${name}`).parameters.args[1].additionalProperties, false);
  const options = fields('archive_options');
  assert.deepEqual(Object.keys(options), ['limit', 'cursor']);
  range(options.limit, 1, 100, 50);
  assert.equal(optionalArgs(options.cursor, 'String')[0].default, '');
  for (const name of ['provider_preview', 'provider_import']) {
    const schema = fields(name);
    assert.deepEqual(Object.keys(schema), ['provider', 'product_id', 'document_id', 'location', 'category']);
    for (const key of Object.keys(attachment)) assert.equal(schema[key].kind, 'String');
    const digest = new RegExp(schema.document_id.args[0].pattern);
    assert.ok(digest.test(attachment.document_id) && !digest.test('A'.repeat(64)) && !digest.test('0'.repeat(63)));
    for (const key of ['location', 'category']) {
      const [options] = optionalArgs(schema[key], 'String');
      const id = new RegExp(options.pattern);
      assert.ok(id.test('') && id.test('A-0_'.repeat(12)) && !id.test('a'.repeat(49)) && !id.test('some/path'));
    }
  }
});

test('archive options page categories only and keep repeated location metadata and opaque cursors', async (t) => {
  const cursor = 's+/=#&extra=true';
  const pages = [0, 1].map(i => ({ ...fixtures.archive_options,
    categories: [{ id: `cat-${i}`, primary: '元器件', secondary: `分类${i}` }],
    truncated: !i, next_cursor: i ? null : cursor, continuation: i ? null : { type: 'cursor' },
  }));
  const requests = mockManual(t, i => Response.json(pages[i] ?? { ...pages[1], count: 0, categories: [] }));
  for (const [i, args] of [{ limit: 1 }, { limit: 1, cursor }].entries()) {
    const result = await tools.get('pdf_rag_archive_options').execute('id', args);
    const req = requests[i];
    assert.equal(req.method, 'GET');
    assert.equal(req.url.pathname, '/api/providers/archive-options');
    assert.deepEqual([...req.url.searchParams], [...new URLSearchParams(args)]);
    assert.deepEqual(req.headers, {});
    assert.deepEqual(result.details, pages[i]);
    assert.deepEqual(JSON.parse(result.content[0].text), pages[i]);
  }
  await tools.get('pdf_rag_archive_options').execute('id', {});
  assert.equal(requests.at(-1).url.search, '?limit=50');
});

test('trusted preview and import share a destination but only import sends a bodyless POST', async (t) => {
  let payload;
  const requests = mockManual(t, () => Response.json(payload));
  for (const [name, action, method] of [['provider_preview', 'archive', 'GET'], ['provider_import', 'import', 'POST']]) {
    payload = fixtures[name];
    for (const choice of [{}, { location: '', category: '' }, destination]) {
      const args = Object.freeze({ ...attachment, ...choice });
      const result = await tools.get(`pdf_rag_${name}`).execute('id', args);
      const req = requests.at(-1);
      assert.equal(req.url.href, `http://127.0.0.1:8100/api/providers/lcsc/products/C123/${action}/${attachment.document_id}`);
      assert.equal(req.method, method);
      assert.equal(req.body, undefined);
      assert.equal(req.redirect, 'error');
      assert.deepEqual(req.headers, choice === destination ? { 'x-archive-location': 'docs_1', 'x-archive-category': 'cat-01' } : {});
      assert.deepEqual(result.details, payload);
      assert.deepEqual(result.content, [{ type: 'text', text: JSON.stringify(payload) }]);
    }
  }
  assert.equal(requests.length, 6);
});

test('manual credentials use only the configured header and never follow redirects', async (t) => {
  const requests = mockManual(t);
  for (const header of [undefined, 'X-Admin-Token', 'x-App2-Key', `X-${'a'.repeat(62)}`]) {
    const client = await loadTools({ ...fakeEnv, PDF_RAG_MANUAL_TOKEN_HEADER: header });
    for (const name of manualTools) {
      const options = name === 'archive_options';
      const args = options ? {} : { ...attachment, ...destination };
      const result = await client.get(`pdf_rag_${name}`).execute('id', args);
      const req = requests.at(-1);
      assert.equal(req.redirect, 'error');
      assert.equal(req.url.origin, 'https://rag.invalid');
      assert.equal(req.url.href.includes(fakeEnv.PDF_RAG_MANUAL_TOKEN), false);
      assert.equal(req.body, undefined);
      assert.deepEqual(req.headers, {
        [(header ?? 'X-Manual-Token').toLowerCase()]: fakeEnv.PDF_RAG_MANUAL_TOKEN,
        ...options ? {} : { 'x-archive-location': 'docs_1', 'x-archive-category': 'cat-01' },
      });
      assert.equal(JSON.stringify(result).includes(fakeEnv.PDF_RAG_MANUAL_TOKEN), false);
    }
  }
  assert.equal(requests.length, 12);
});

test('manual_access is discovery metadata; the original 18 GET tools receive no credentials', async (t) => {
  const manual_access = { mode: 'token', header: 'X-Admin-Token', available: false };
  const requests = mockApi(t, { schema_version: 2, manual_access });
  const client = await loadTools(fakeEnv);
  const { provider, product_id } = attachment;
  const file = 'guide.pdf';
  const query = 'test';
  const args = {
    search: { query }, grep: { pattern: query }, read_page: { file, page: 1 }, read_pages: { file, pages: '1-2' },
    read_section: { file, section_id: 's' }, get_outline: { file }, render_page: { file, page: 1 },
    provider_search: { provider, query }, provider_part: { provider, product_id }, provider_documents: { provider, product_id },
    provider_catalogs: { provider }, provider_filter: { provider, query }, resolve_part: { query }, find_evidence: { query },
  };
  for (const name of readTools) {
    const result = await client.get(`pdf_rag_${name}`).execute('id', args[name] ?? {});
    if (name === 'list_providers') assert.deepEqual(result.details.manual_access, manual_access);
    assert.equal(requests.at(-1).href.includes(fakeEnv.PDF_RAG_MANUAL_TOKEN), false);
  }
  assert.equal(requests.length, 18);
});

test('manual responses must match the operation schema instead of accepting any 200 JSON', async (t) => {
  const cases = [
    ['archive_options', {}], ['archive_options', []], ['archive_options', { ...fixtures.archive_options, schema_version: 1 }],
    ['archive_options', { ...fixtures.archive_options, total: 2001 }],
    ['archive_options', { ...fixtures.archive_options, locations: 'docs_1' }],
    ['archive_options', { ...fixtures.archive_options, locations: ['unrelated'] }],
    ['archive_options', { ...fixtures.archive_options, next_cursor: null }],
    ['archive_options', { ...fixtures.archive_options, count: 2, categories: Array(2).fill(fixtures.archive_options.categories[0]) }],
    ['archive_options', { ...fixtures.archive_options, categories: [{ id: 'cat-01', primary: 1, secondary: null }] }],
    ['archive_options', { ...fixtures.archive_options, count: 2 }],
    ['archive_options', { ...fixtures.archive_options, count: 1.5 }],
    ['archive_options', { ...fixtures.archive_options, truncated: 'true' }],
    ['archive_options', { ...fixtures.archive_options, next_cursor: 12 }],
    ['archive_options', { ...fixtures.archive_options, continuation: { type: 'refine_query' } }],
    ['archive_options', { ...fixtures.archive_options, locations: Array(101).fill('docs_1') }],
    ['archive_options', { ...fixtures.archive_options, categories: Array(101).fill(fixtures.archive_options.categories[0]), count: 101 }],
    ['provider_preview', { ...fixtures.provider_preview, file: null }],
    ['provider_preview', { ...fixtures.provider_preview, file: '/host/other.pdf' }],
    ['provider_preview', { ...fixtures.provider_preview, error: { code: 'OTHER' } }],
    ['provider_preview', { ...fixtures.provider_preview, warnings: 'warning' }],
    ['provider_preview', { ...fixtures.provider_preview, warnings: [1] }],
    ['provider_preview', { ...fixtures.provider_preview, reused: 0 }],
    ['provider_preview', { schema_version: 2 }], ['provider_preview', 'ok'],
    ['provider_import', { ...fixtures.provider_import, ok: false }],
    ['provider_import', { ...fixtures.provider_import, provider: 'other' }],
    ['provider_import', { ...fixtures.provider_import, product_id: 'C999' }],
    ['provider_import', { ...fixtures.provider_import, document_id: '0'.repeat(64) }],
    ['provider_import', { ...fixtures.provider_import, stored: 'true' }],
    ['provider_import', { ...fixtures.provider_import, indexed: null }],
    ['provider_import', { ...fixtures.provider_import, pending_indexing: true }],
    ['provider_import', { ...fixtures.provider_import, sha256: 'xyz' }],
    ['provider_import', { ...fixtures.provider_import, bytes: -1 }],
    ['provider_import', { ...fixtures.provider_import, bytes: 0 }],
    ['provider_import', { ...fixtures.provider_import, pages: 0 }],
    ['provider_import', { ...fixtures.provider_import, file: 'docs/../wrong.pdf' }],
    ['provider_import', { ...fixtures.provider_import, pages: 1.5 }],
    ['provider_import', { ...fixtures.provider_import, warnings: [false] }],
    ['provider_import', { ...fixtures.provider_import, pending_indexing: 'false' }],
    ['provider_import', { schema_version: 2, ok: true }],
  ];
  const requests = mockManual(t, i => Response.json(cases[i][1]));
  for (const [name, payload] of cases) {
    await assert.rejects(() => tools.get(`pdf_rag_${name}`).execute('id', manualArgs(name)),
      /响应无效/, `${name}: ${JSON.stringify(payload)}`);
  }
  assert.equal(requests.length, cases.length);
});

test('accept complete options pages, pending imports and normalized LCSC product identity', async (t) => {
  const client = await loadTools(fakeEnv);
  const requests = mockManual(t, () => Response.json(fixtures.archive_options));
  const result = await client.get('pdf_rag_archive_options').execute('id', {});
  assert.deepEqual(result.details, fixtures.archive_options);
  const { warnings: _warnings, pages: _pages, ...reused } = fixtures.provider_import;
  for (const payload of [
    { ...reused, stored: false, indexed: true, ingest_started: false },
    { ...fixtures.provider_import, stored: true, indexed: false, ingest_started: false, pending_indexing: true },
    { ...fixtures.provider_import, indexed: true, pending_indexing: true, ingest_started: false },
    { ...fixtures.provider_import, product_id: 'c123', indexed: true },
    { ...fixtures.provider_import, ingest_started: false, indexed: true, pending_indexing: false },
  ]) {
    const writes = mockManual(t, () => Response.json(payload));
    const imported = await client.get('pdf_rag_provider_import').execute('id', { ...attachment, product_id: 'c123' });
    assert.deepEqual(imported.details, payload);
    assert.equal(writes.length, 1);
  }
});

test('credential checks ignore fixed field names and their fragments but reject echoed values and unknown fields', async (t) => {
  for (const [name, token] of [['archive_options', 'file'], ['provider_import', 'pending'], ['provider_preview', 'schema']]) {
    const client = await loadTools({ ...fakeEnv, PDF_RAG_MANUAL_TOKEN: token });
    mockManual(t, () => Response.json(fixtures[name]));
    const result = await client.get(`pdf_rag_${name}`).execute('id', manualArgs(name));
    assert.deepEqual(result.details, fixtures[name]);
    mockManual(t, () => Response.json({ ...fixtures[name], unexpected: `echo ${token}` }));
    await assert.rejects(() => client.get(`pdf_rag_${name}`).execute('id', manualArgs(name)), /响应无效/);
  }
});

test('invalid inputs never reach fetch, even when called directly without schema validation', async (t) => {
  const requests = mockManual(t);
  const client = await loadTools(fakeEnv);
  const options = client.get('pdf_rag_archive_options');
  for (const args of [{ limit: 0 }, { limit: 101 }, { limit: 1.2 }, { limit: '10' }, { cursor: null },
    { cursor: 'a'.repeat(4097) }, { category: 'x' }, { url: 'https://elsewhere.invalid' }]) {
    await assert.rejects(() => options.execute('id', args), /参数/);
  }
  for (const name of ['provider_preview', 'provider_import']) {
    const tool = client.get(`pdf_rag_${name}`);
    const invalid = {
      document_id: [undefined, '0'.repeat(63), '0'.repeat(65), 'A'.repeat(64), 'g'.repeat(64), [attachment.document_id]],
      provider: ['', null, '..', '.', '../other', 'a/b', '\\path', 'a%2Fb', 'https://elsewhere.invalid', 'a?x', 'a#x', 'a\n'],
      location: [null, 42, 'a'.repeat(49), 'a/b', 'a.b', '名', 'tag\r\nInjected: 1'],
    };
    invalid.product_id = invalid.provider;
    invalid.category = invalid.location;
    for (const key of ['url', 'file', 'headers', 'token', 'limit', 'method', 'body', 'download_only']) invalid[key] = ['x'];
    for (const [key, values] of Object.entries(invalid)) {
      for (const value of values) await assert.rejects(() => tool.execute('id', { ...attachment, [key]: value }), /参数/);
    }
  }
  assert.equal(requests.length, 0);
});

test('reject unexpected service URLs and invalid or reserved token headers before fetch', async (t) => {
  const requests = mockManual(t);
  const badHeaders = ['Authorization', 'X-', 'x--a', 'X-a-', 'X-Key_Name', 'X-中文', `X-${'a'.repeat(63)}`,
    'X-Key\r\nX-Other', 'x-ArChive-Location', 'X-Archive-Other', 'X-Forwarded-For', 'X-Original-URL', 'X-Http-Method',
    'X-MCP-Session', 'x-real-ip', 'X-Request-Id', 'X-Rewrite-URL', 'X-Method-Override', 'X-Requested-With'];
  for (const header of badHeaders) {
    const client = await loadTools({ ...fakeEnv, PDF_RAG_MANUAL_TOKEN_HEADER: header });
    await assert.rejects(() => client.get('pdf_rag_provider_import').execute('id', attachment),
      { message: 'PDF_RAG_MANUAL_TOKEN_HEADER 配置无效' });
  }
  for (const token of ['test\r\nX-Other: 1', 'test\u0000value', ' test ', 'first,second']) {
    const client = await loadTools({ ...fakeEnv, PDF_RAG_MANUAL_TOKEN: token });
    await assert.rejects(() => client.get('pdf_rag_archive_options').execute('id', {}), { message: 'PDF_RAG_MANUAL_TOKEN 配置无效' });
  }
  for (const url of ['file:///tmp', 'https://name@rag.invalid', 'https://rag.invalid/path', 'https://rag.invalid?u=', 'https://rag.invalid#f']) {
    const client = await loadTools({ ...fakeEnv, PDF_RAG_URL: url });
    await assert.rejects(() => client.get('pdf_rag_provider_preview').execute('id', attachment), /服务地址/);
  }
  assert.equal(requests.length, 0);
});

test('manual errors keep only status and safe codes; do not leak headers, raw bodies or exceptions or retry writes', async (t) => {
  const client = await loadTools(fakeEnv);
  const secret = fakeEnv.PDF_RAG_MANUAL_TOKEN;
  const untrusted = `untrusted ${secret} ${destination.location}`;
  const cases = [
    [() => Response.json({ error: { code: 'INGEST_BUSY', message: untrusted } }, { status: 409 }), 'PDF-RAG HTTP 409: INGEST_BUSY'],
    [() => Response.json({ error: { code: 'ARCHIVE_RULES_UNAVAILABLE' } }, { status: 503 }), 'PDF-RAG HTTP 503: ARCHIVE_RULES_UNAVAILABLE'],
    [() => Response.json({ error: { code: 'DOCUMENT_IMPORT_FAILED' } }, { status: 422 }), 'PDF-RAG HTTP 422: DOCUMENT_IMPORT_FAILED'],
    [() => Response.json({ error: { code: 'PROVIDER_RATE_LIMITED', details: { retry_after: 20 } } }, { status: 503 }),
      'PDF-RAG HTTP 503: PROVIDER_RATE_LIMITED'],
    [() => Response.json({ detail: untrusted, error: { code: 'DOCUMENT_CHANGED', message: untrusted, details: { secret } } }, { status: 409 }), 'PDF-RAG HTTP 409'],
    [() => Response.json({ detail: untrusted }, { status: 403 }), 'PDF-RAG HTTP 403'],
    [() => Response.json({ error: { code: secret } }, { status: 400 }), 'PDF-RAG HTTP 400'],
    [() => new Response(untrusted, { status: 502 }), 'PDF-RAG HTTP 502'],
    [() => Response.redirect('https://elsewhere.invalid', 307), 'PDF-RAG HTTP 307'],
    [() => { throw new Error(untrusted); }, 'PDF-RAG 归档请求失败；如已发起导入，请先核对本地绑定，不要自动重试。'],
    [() => new Response(untrusted), 'PDF-RAG 归档响应无效'],
    [() => Response.json({ ...fixtures.provider_import, echoed: secret }), 'PDF-RAG 归档响应无效'],
    [() => new Response(JSON.stringify({ ...fixtures.provider_import, unexpected: secret })
      .replace(secret, `\\u0054${secret.slice(1)}`)), 'PDF-RAG 归档响应无效'],
    [() => Response.json({ ...fixtures.provider_import, unexpected: `echo ${secret}` }), 'PDF-RAG 归档响应无效'],
  ];
  const requests = mockManual(t, i => cases[i][0]());
  for (const [, message] of cases) {
    await assert.rejects(() => client.get('pdf_rag_provider_import').execute('id', { ...attachment, ...destination }), { message });
  }
  assert.equal(requests.length, cases.length);
  assert.ok(requests.every(req => req.redirect === 'error' && req.url.origin === 'https://rag.invalid'));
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
