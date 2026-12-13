import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { effectScope } from 'vue'
import { useProviderSearch } from '../src/composables/useProviderSearch.ts'
import {
  applyBundle, bundleImportBlocker, getProviderDocuments, getProviderProduct, getProviders,
  importProviderDocument, searchProvider, syncProviderDocuments,
} from '../src/api.ts'

test('provider API preserves candidates, encodes product IDs, and authorizes writes explicitly', async () => {
  const previous = globalThis.fetch
  const requests: { url: URL; init?: RequestInit }[] = []
  globalThis.fetch = async (input, init) => {
    requests.push({ url: new URL(String(input), 'http://localhost'), init })
    return new Response(JSON.stringify({ schema_version: 2, providers: [], candidates: [], detail: {},
      price_stock: null, attachments: [], local_documents: [], ok: true, started: true }))
  }
  try {
    await getProviders()
    await searchProvider('lcsc', 'LM358', 10)
    await getProviderProduct('lcsc', 'C/123')
    await getProviderDocuments('lcsc', 'C123')
    await syncProviderDocuments('lcsc', 'secret')
    await importProviderDocument('lcsc', 'C123', 'a'.repeat(64), 'secret')
    assert.equal(requests[0].url.pathname, '/api/providers')
    assert.equal(requests[1].url.pathname, '/api/providers/lcsc/search')
    assert.equal(requests[1].url.searchParams.get('query'), 'LM358')
    assert.equal(requests[2].url.pathname, '/api/providers/lcsc/products/C%2F123')
    assert.equal(requests[3].url.pathname, '/api/providers/lcsc/products/C123/documents')
    assert.equal(requests[4].url.pathname, '/api/providers/lcsc/sync')
    assert.equal(requests[4].init?.headers && (requests[4].init?.headers as Record<string, string>)['X-Admin-Token'], 'secret')
    assert.equal(requests[5].url.pathname, `/api/providers/lcsc/products/C123/import/${'a'.repeat(64)}`)
    assert.equal(requests[5].init?.headers && (requests[5].init?.headers as Record<string, string>)['X-Admin-Token'], 'secret')
  } finally {
    globalThis.fetch = previous
  }
})

test('document-only restore ignores vector mismatch but keeps bundle checks and the local provider', async (t) => {
  const mismatch = { blocking_if_apply: '', blocking_if_keep: '向量模型不匹配' }
  const invalid = { blocking_if_apply: '格式错误', blocking_if_keep: '格式错误' }
  assert.equal(bundleImportBlocker(mismatch, true, false, false), '')
  assert.equal(bundleImportBlocker(mismatch, true, true, false), '向量模型不匹配')
  assert.equal(bundleImportBlocker(mismatch, true, true, true), '')
  assert.equal(bundleImportBlocker(invalid, true, false, false), '格式错误')
  assert.equal(bundleImportBlocker(mismatch, false, false, false), '未指定要恢复的内容')
  const bodies: unknown[] = []
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)))
    return Response.json({ ok: true })
  })
  await applyBundle('fixture', true, false, true)
  await applyBundle('fixture', true, true, true)
  assert.deepEqual(bodies, [
    { name: 'fixture', restore_docs: true, replace_index: false, apply_provider: false },
    { name: 'fixture', restore_docs: true, replace_index: true, apply_provider: true },
  ])
})

const candidate = (id: string) => ({ provider: 'lcsc', provider_product_id: id })
const matches = { query: 'LM358', candidates: [candidate('C1'), candidate('C2')] }
const product = (id: string) => ({ detail: { ...candidate(id), attributes: {} }, price_stock: null })
const documents = (id: string) => ({
  provider: 'lcsc', product_id: id, attachments: [{ document_id: 'manual' }],
  local_documents: [{ indexed: true, file: `${id}.pdf` }, { indexed: false, file: 'pending.pdf' }],
})

function setup(t: TestContext) {
  const requests: string[] = []
  const replies: unknown[] = []
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url)
    return Response.json(await replies.shift())
  })
  const messages: string[] = []
  const notify = (type: string) => (text: string) => messages.push(`${type}:${text}`)
  const scope = effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() => useProviderSearch({
    success: notify('success'), warning: notify('warning'), info: notify('info'), error: notify('error'),
  }))!
  async function find() {
    replies.push(matches)
    await state.search(matches.query)
  }
  async function select(index: number) {
    const item = state.candidates.value[index]!
    replies.push(product(item.provider_product_id), documents(item.provider_product_id))
    await state.selectProduct(item)
    return state.selected.value!.documents.attachments[0]!
  }
  return { ...state, requests, replies, messages, find, select }
}

test('failed search clears candidates, details and linked files before waiting for the response', async (t) => {
  const s = setup(t)
  await s.find()
  await s.select(0)
  assert.deepEqual(s.localQuery.value, { query: 'LM358', files: '["C1.pdf"]' })
  const failed = Promise.withResolvers<unknown>()
  s.replies.push(failed.promise)
  const search = s.search('new')
  assert.deepEqual(s.candidates.value, [])
  assert.equal(s.selected.value, null)
  assert.equal(s.localQuery.value, null)
  failed.reject(new Error('offline'))
  await search
  assert.equal(s.searching.value, false)
  assert.deepEqual(s.candidates.value, [])
  assert.deepEqual(s.messages, ['error:查询失败:offline'])
})

test('overlapping searches and provider changes invalidate stale results, errors and loading flags', async (t) => {
  const s = setup(t)
  const first = Promise.withResolvers<unknown>()
  const second = Promise.withResolvers<unknown>()
  s.replies.push(first.promise, second.promise)
  const a = s.search('first')
  const b = s.search('second')
  first.reject(new Error('stale'))
  await a
  assert.equal(s.searching.value, true)
  s.provider.value = 'other'
  s.provider.value = 'lcsc'
  assert.equal(s.searching.value, false)
  second.resolve(matches)
  await b
  assert.deepEqual(s.candidates.value, [])
  assert.deepEqual(s.messages, [])
})

test('only the latest selection publishes details, documents, warnings and indexed paths', async (t) => {
  const s = setup(t)
  await s.find()
  await s.select(0)
  const slow = Promise.withResolvers<unknown>()
  s.replies.push(product('C1'), slow.promise)
  const a = s.selectProduct(s.candidates.value[0]!)
  assert.equal(s.localQuery.value, null)
  const warnings = [{ code: 'PRICE', message: '价格不可用' }, { code: 'BINDING', message: '部分绑定不可用' }]
  s.replies.push({ ...product('C2'), warnings: [warnings[0]] }, { ...documents('C2'), warnings: [warnings[1]] })
  await s.selectProduct(s.candidates.value[1]!)
  slow.resolve(documents('C1'))
  await a
  assert.equal(s.selected.value?.detail.provider_product_id, 'C2')
  assert.deepEqual(s.selected.value?.warnings, warnings)
  assert.deepEqual(s.localQuery.value, { query: 'LM358', files: '["C2.pdf"]' })
  s.replies.push(product('C1'), documents('C2'))
  await s.selectProduct(s.candidates.value[0]!)
  assert.equal(s.selected.value, null)
  assert.equal(s.localQuery.value, null)
  assert.match(s.messages[0]!, /不一致/)
})

test('changing selection invalidates old attachments and prevents a late import from refreshing a different product', async (t) => {
  const s = setup(t)
  await s.find()
  const oldAttachment = await s.select(0)
  const first = Promise.withResolvers<unknown>()
  s.replies.push(first.promise)
  const a = s.importDocument(oldAttachment, 'token')
  assert.equal(s.requests.at(-1), '/api/providers/lcsc/products/C1/import/manual')
  const currentAttachment = await s.select(1)
  const count = s.requests.length
  await s.importDocument(oldAttachment, 'token')
  assert.equal(s.requests.length, count)
  const second = Promise.withResolvers<unknown>()
  s.replies.push(second.promise)
  const b = s.importDocument(currentAttachment, 'token')
  assert.equal(s.requests.at(-1), '/api/providers/lcsc/products/C2/import/manual')
  first.resolve({ ok: true, indexed: true })
  await a
  assert.equal(s.importing.value, 'manual')
  assert.equal(s.selected.value?.detail.provider_product_id, 'C2')
  s.provider.value = 'other'
  assert.deepEqual(s.candidates.value, [])
  assert.equal(s.selected.value, null)
  assert.equal(s.importing.value, '')
  second.reject(new Error('stale'))
  await b
  assert.equal(s.requests.length, count + 1)
  assert.deepEqual(s.messages, [])
})

for (const [status, expected] of [
  [{ indexed: true, ingest_started: false }, /^success:.*已索引/],
  [{ indexed: false, ingest_started: true }, /^success:.*已启动定向索引/],
  [{ indexed: false, ingest_started: false, pending_indexing: true }, /^warning:.*待索引/],
  [{ indexed: false, ingest_started: false }, /^info:.*尚未确认/],
] as const) {
  test(`import reports actual status and refreshes only its own product: ${JSON.stringify(status)}`, async (t) => {
    const s = setup(t)
    await s.find()
    const attachment = await s.select(0)
    s.replies.push({ ok: true, ...status }, product('C1'), { ...documents('C1'), attachments: [] })
    await s.importDocument(attachment, 'token')
    assert.equal(s.messages.length, 1)
    assert.match(s.messages[0]!, expected)
    assert.deepEqual(s.selected.value?.documents.attachments, [])
    assert.equal(s.importing.value, '')
  })
}
