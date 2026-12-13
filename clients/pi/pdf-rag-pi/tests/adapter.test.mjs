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
  const stub = `const Type = new Proxy({}, { get: () => (...args) => ({ args }) });`;
  await writeFile(file, source.replace('import { Type } from "typebox";', stub));
  try {
    return (await import(pathToFileURL(file).href)).default;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('register thirteen read-only tools and preserve v2 JSON continuation', async () => {
  const adapter = await loadAdapter();
  const tools = new Map();
  adapter({ registerTool: (tool) => tools.set(tool.name, tool) });
  assert.equal(tools.size, 13);
  for (const tool of tools.values()) assert.equal(tool.annotations.readOnlyHint, true);
  assert.ok(tools.has('pdf_rag_provider_search'));
  assert.ok(tools.has('pdf_rag_provider_part'));
  assert.ok(tools.has('pdf_rag_provider_documents'));
  const previous = globalThis.fetch;
  let requested;
  globalThis.fetch = async (url) => {
    requested = new URL(url);
    return new Response(JSON.stringify({ schema_version: 2, files: [], truncated: true, next_cursor: 'next' }));
  };
  try {
    const result = await tools.get('pdf_rag_list_files').execute('id', { model_no: 'ABC123', limit: 1, cursor: 'old' });
    assert.equal(requested.pathname, '/api/v2/files');
    assert.equal(requested.searchParams.get('cursor'), 'old');
    assert.equal(requested.searchParams.get('model_no'), 'ABC123');
    assert.equal(JSON.parse(result.content[0].text).next_cursor, 'next');
    assert.equal(result.details.schema_version, 2);
  } finally {
    globalThis.fetch = previous;
  }
});

test('provider tools use the management REST namespace and preserve full candidate responses', async () => {
  const adapter = await loadAdapter();
  const tools = new Map();
  adapter({ registerTool: (tool) => tools.set(tool.name, tool) });
  const previous = globalThis.fetch;
  const candidate = { provider_product_id: 'C123', manufacturer_part_number: 'LM358', manufacturer: 'Vendor A' };
  let requested;
  globalThis.fetch = async (url) => {
    requested = new URL(url);
    return new Response(JSON.stringify({ schema_version: 2, candidates: [candidate] }));
  };
  try {
    const result = await tools.get('pdf_rag_provider_search').execute('id',
      { provider: 'lcsc', query: 'LM358', limit: 10 });
    assert.equal(requested.pathname, '/api/providers/lcsc/search');
    assert.equal(requested.searchParams.get('query'), 'LM358');
    assert.equal(result.details.candidates[0].provider_product_id, 'C123');
  } finally {
    globalThis.fetch = previous;
  }
});

test('search forwards the optional structured bridge flag and exact file set', async () => {
  const adapter = await loadAdapter();
  const tools = new Map();
  adapter({ registerTool: (tool) => tools.set(tool.name, tool) });
  const previous = globalThis.fetch;
  let requested;
  const hit = { file: 'part.pdf', page: 2, evidence_refs: [{ chunk_id: 'c', start_offset: 1 }],
    retrieval_trace: { kind: 'entity_expansion', seed_chunk_id: 's', scope: 'retrieval_only' },
    structured_facts: [{ parameter: 'Current', unit: 'mA', conditions: 'mode=low', values: { typ: '0.45' } }] };
  globalThis.fetch = async (url) => {
    requested = new URL(url);
    return new Response(JSON.stringify({ schema_version: 2, results: [hit], structured: { enabled: true, status: 'used' } }));
  };
  try {
    const result = await tools.get('pdf_rag_search').execute('id', {
      query: 'QMC6309 voltage', structured: true, files: ['external/lcsc/C1.pdf', 'internal/QMC.pdf'],
    });
    assert.deepEqual(result.details.results[0], hit);
    assert.deepEqual(JSON.parse(result.content[0].text).results[0], hit);
    assert.equal(requested.pathname, '/api/v2/search');
    assert.equal(requested.searchParams.get('structured'), 'true');
    assert.deepEqual(requested.searchParams.getAll('files'), ['external/lcsc/C1.pdf', 'internal/QMC.pdf']);
    await tools.get('pdf_rag_search').execute('id', { query: 'voltage', files: [] });
    assert.deepEqual(requested.searchParams.getAll('files'), ['']);
    await tools.get('pdf_rag_search').execute('id', { query: 'voltage' });
    assert.equal(requested.searchParams.has('files'), false);
  } finally {
    globalThis.fetch = previous;
  }
});

test('render returns image content rather than base64 text', async () => {
  const adapter = await loadAdapter();
  const tools = new Map();
  adapter({ registerTool: (tool) => tools.set(tool.name, tool) });
  const previous = globalThis.fetch;
  let requested;
  globalThis.fetch = async (url) => {
    requested = new URL(url);
    return new Response(new Uint8Array([1, 2, 3]), { headers: { 'X-PDF-RAG-Metadata': '{"page":1}' } });
  };
  try {
    const result = await tools.get('pdf_rag_render_page').execute('id', { file: 'sample.pdf', page: 1, clip: [0, 0, 1, 1] });
    assert.equal(requested.pathname, '/api/v2/render');
    assert.equal(requested.searchParams.get('clip'), '[0,0,1,1]');
    assert.deepEqual(result.content.map((item) => item.type), ['text', 'image']);
    assert.equal(result.content[1].data, 'AQID');
    assert.equal(result.content[1].mimeType, 'image/jpeg');
    assert.equal(result.content[0].text, '{"page":1}');
  } finally {
    globalThis.fetch = previous;
  }
});

test('structured errors are not mistaken for document text', async () => {
  const adapter = await loadAdapter();
  const tools = new Map();
  adapter({ registerTool: (tool) => tools.set(tool.name, tool) });
  const previous = globalThis.fetch;
  globalThis.fetch = async () => new Response('{"error":{"code":"STALE_CURSOR"}}', { status: 400 });
  try {
    await assert.rejects(() => tools.get('pdf_rag_read_page').execute('id', { file: 'sample.pdf', page: 1 }), /STALE_CURSOR/);
  } finally {
    globalThis.fetch = previous;
  }
});
