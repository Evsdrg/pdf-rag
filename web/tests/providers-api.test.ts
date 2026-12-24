import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { effectScope } from 'vue'
import { useProviderSearch } from '../src/composables/useProviderSearch.ts'
import {
  applyBundle, buildBundle, bundleImportBlocker, bundleWarning, getProviderDocuments, getProviderProduct, getProviders,
  importProviderDocument, providerExternalUrl, searchProvider, syncProviderDocuments,
} from '../src/api.ts'

test('provider API preserves candidates, encodes product IDs, and authorizes writes explicitly', async () => {
  const previous = globalThis.fetch
  const requests: { url: URL; init?: RequestInit }[] = []
  globalThis.fetch = async (input, init) => {
    requests.push({ url: new URL(String(input), 'http://localhost'), init })
    if (/\/import\/[^/]+$/.test(new URL(String(input), 'http://localhost').pathname)) return Response.json(legacyImport())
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
    await getProviderDocuments('lcsc', 'C/123', true)
    assert.equal(requests[3].url.search, '')
    assert.equal(requests[6].url.pathname, '/api/providers/lcsc/products/C%2F123/documents')
    assert.equal(requests[6].url.search, '?local_only=true')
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

test('bundle export and stored manifests flag missing originals without treating the build as failed', async (t) => {
  const missing = ['a.pdf', 'external/lcsc/手册.pdf']
  const warnings = ['2 份手册缺少原件，已跳过：a.pdf, external/lcsc/手册.pdf']
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, '/api/export/bundle?include_docs=true&include_external=true&level=6')
    assert.equal(init.method, 'POST')
    return Response.json({ missing_documents: missing, warnings, bytes: 123, elapsed: 1 })
  })
  const result = await buildBundle(true, 6, true)
  assert.deepEqual(result.missing_documents, missing)
  assert.deepEqual(bundleWarning(result), { title: '缺少 2 份原件', detail: warnings[0] })
  assert.match(bundleWarning({ missing_documents: missing })!.detail, /a\.pdf.*手册\.pdf/)
  assert.equal(bundleWarning({ warnings: ['其他警告'] })!.detail, '其他警告')
  assert.equal(bundleWarning({ missing_documents: [], warnings: [] }), null)
  assert.equal(bundleWarning({}), null)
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
  provider: 'lcsc', product_id: id, attachments: [{ document_id: 'manual', url: 'https://supplier.example/manual.pdf' }],
  local_documents: [
    { document_id: 'indexed', exists: true, indexed: true, file: `${id}.pdf` },
    { document_id: 'pending', exists: true, indexed: false, file: 'pending.pdf' },
  ],
})
const local = (id: string, indexed = false) => ({
  provider: 'lcsc', product_id: id, attachments: [],
  local_documents: [{ provider: 'lcsc', external_id: id, document_id: 'manual', exists: true, indexed, file: `${id}-manual.pdf` }],
})
const localUrl = (id: string) => `/api/providers/lcsc/products/${id}/documents?local_only=true`
const legacyImport = (status: Record<string, unknown> = {}) => ({
  ok: true, file: 'external/lcsc/C1/manual.pdf', indexed: false, ingest_started: false,
  bytes: 123, sha256: 'b'.repeat(64), ...status,
})

function setup(t: TestContext) {
  const requests: string[] = []
  const options: RequestInit[] = []
  const replies: unknown[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    requests.push(url)
    options.push(init)
    const reply = await replies.shift()
    if (reply instanceof Error) throw reply
    return reply instanceof Response ? reply : Response.json(reply)
  })
  const saved: string[] = []
  const messages: string[] = []
  const notify = (type: string) => (text: string) => messages.push(`${type}:${text}`)
  const scope = effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() => useProviderSearch({
    success: notify('success'), warning: notify('warning'), info: notify('info'), error: notify('error'),
  }, ({ filename }) => saved.push(filename)))!
  state.provider.value = 'lcsc'
  async function find() {
    replies.push(matches)
    await state.search(matches.query)
  }
  async function select(index: number, externalUrl?: string) {
    const item = state.candidates.value[index]!
    const docs = documents(item.provider_product_id)
    if (externalUrl !== undefined) Object.assign(docs.attachments[0]!, { url: externalUrl, external: true })
    replies.push(product(item.provider_product_id), docs)
    await state.selectProduct(item)
    return state.selected.value!.documents.attachments[0]!
  }
  return { ...state, requests, options, replies, messages, saved, find, select }
}

test('exact local lookup needs no online search and adopts the provider’s canonical ID', async (t) => {
  const s = setup(t)
  const binding = local('C123', true)
  s.replies.push({ ...binding, local_documents: binding.local_documents.map(row => ({ ...row, model_no: 'ABC123' })) })
  await s.lookupLocal(' c123 ')
  assert.deepEqual(s.requests, [localUrl('c123')])
  assert.equal(s.selected.value?.item.provider_product_id, 'C123')
  assert.deepEqual(s.localQuery.value, { query: 'ABC123', files: '["C123-manual.pdf"]', local_only: 'true' })
  assert.deepEqual(s.candidates.value, [])
  s.replies.push(local('C456', true))
  await s.lookupLocal('C123')
  assert.equal(s.selected.value, null)
  assert.match(s.messages.at(-1)!, /不一致/)
})

test('a search-only provider does not trigger unsupported product or attachment calls', async (t) => {
  const s = setup(t)
  await s.find()
  s.replies.push(local('C1', true))
  await s.selectProduct(s.candidates.value[0]!, false, ['search'])
  assert.deepEqual(s.requests.slice(1), [localUrl('C1')])
  assert.deepEqual(s.localQuery.value, { query: 'LM358', files: '["C1-manual.pdf"]' })
})

test('a slow direct local lookup does not override a later online search', async (t) => {
  const s = setup(t)
  const deferred = Promise.withResolvers<unknown>()
  s.replies.push(deferred.promise)
  const request = s.lookupLocal('C123')
  await s.find()
  deferred.resolve(local('C123', true))
  await request
  assert.deepEqual(s.candidates.value, matches.candidates)
  assert.equal(s.selected.value, null)
  assert.equal(s.searching.value, false)
})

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
  assert.equal(s.selected.value?.detail?.provider_product_id, 'C2')
  assert.deepEqual(s.selected.value?.warnings, warnings)
  assert.deepEqual(s.localQuery.value, { query: 'LM358', files: '["C2.pdf"]' })
  s.replies.push(product('C1'), documents('C2'))
  await s.selectProduct(s.candidates.value[0]!)
  assert.equal(s.selected.value?.detail?.provider_product_id, 'C1')
  assert.deepEqual(s.selected.value?.documents.attachments, [])
  assert.equal(s.localQuery.value, null)
  assert.match(s.selected.value!.documentsError, /不一致/)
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
  first.resolve(legacyImport({ indexed: true }))
  await a
  assert.equal(s.importing.value, 'manual')
  assert.equal(s.selected.value?.detail?.provider_product_id, 'C2')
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
  [{ indexed: true, ingest_started: true }, /^success:.*已启动定向索引/],
  [{ indexed: true, ingest_started: false, pending_indexing: true }, /^warning:.*待索引/],
  [{ indexed: false, ingest_started: false, pending_indexing: true }, /^warning:.*待索引/],
  [{ indexed: false, ingest_started: false }, /^info:.*尚未确认/],
] as const) {
  test(`import reports actual status and refreshes only its own product: ${JSON.stringify(status)}`, async (t) => {
    const s = setup(t)
    await s.find()
    const attachment = await s.select(0)
    const detail = s.selected.value!.detail
    s.replies.push(legacyImport(status), local('C1', status.indexed))
    await s.importDocument(attachment, 'token')
    assert.equal(s.messages.length, 1)
    assert.match(s.messages[0]!, expected)
    assert.deepEqual(s.requests.slice(3), ['/api/providers/lcsc/products/C1/import/manual', localUrl('C1')])
    assert.equal(s.selected.value?.detail, detail)
    assert.deepEqual(s.selected.value?.documents.attachments, [{ ...attachment, already_imported: true }])
    assert.equal(s.localQuery.value?.files ?? null, status.indexed ? '["C1-manual.pdf"]' : null)
    assert.equal(s.importing.value, '')
  })
}

test('slow or broken attachments never hide a valid product or its price; fallback reads only local bindings', async (t) => {
  const s = setup(t)
  await s.find()
  const price = { stock_quantity: 0, currency: 'CNY', price_tiers: [{ minimum_quantity: 1, unit_price: '0.10' }] }
  const pending = Promise.withResolvers<unknown>()
  s.replies.push({ ...product('C1'), price_stock: price }, pending.promise, local('C1', true))
  const selection = s.selectProduct(s.candidates.value[0]!)
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(s.selected.value?.price_stock, price)
  pending.reject(new Error('upstream offline'))
  await selection
  assert.equal(s.requests.at(-1), localUrl('C1'))
  assert.match(s.selected.value!.documentsError, /附件.*upstream offline/)
  assert.equal(s.selected.value!.detailError, '')
  assert.equal(s.selected.value?.detail?.provider_product_id, 'C1')
  assert.deepEqual(s.selected.value?.price_stock, price)
  assert.equal(s.localQuery.value?.files, '["C1-manual.pdf"]')
})

test('a mismatched price does not replace a valid product or its documents', async (t) => {
  const s = setup(t)
  await s.find()
  s.replies.push({ ...product('C1'), price_stock: { ...candidate('C2'), stock_quantity: 3, price_tiers: [] } }, documents('C1'))
  await s.selectProduct(s.candidates.value[0]!)
  assert.equal(s.selected.value?.detail?.provider_product_id, 'C1')
  assert.equal(s.selected.value?.price_stock, null)
  assert.equal(s.selected.value?.warnings[0]?.code, 'PRICE_MISMATCH')
  assert.equal(s.localQuery.value?.files, '["C1.pdf"]')
})

test('product and attachment failures are independent, including when both fail', async (t) => {
  const s = setup(t)
  await s.find()
  s.replies.push(new Error('no product'), documents('C1'))
  await s.selectProduct(s.candidates.value[0]!)
  assert.match(s.selected.value!.detailError, /详情.*no product/)
  assert.equal(s.selected.value!.documentsError, '')
  assert.equal(s.selected.value?.documents.attachments[0]?.document_id, 'manual')
  assert.equal(s.localQuery.value?.files, '["C1.pdf"]')
  s.replies.push(new Error('no product'), new Error('no attachments'), new Error('no bindings'))
  await s.selectProduct(s.candidates.value[1]!)
  assert.match(s.selected.value!.detailError, /no product/)
  assert.match(s.selected.value!.documentsError, /no attachments/)
  assert.match(s.selected.value!.localError, /no bindings/)
  assert.equal(s.localQuery.value, null)
})

test('a confirmed candidate can be viewed locally without any product or upstream attachment request', async (t) => {
  const s = setup(t)
  await s.find()
  const item = s.candidates.value[0]!
  await s.selectProduct({ ...item }, true)
  assert.equal(s.requests.length, 1)
  s.replies.push(local('C1', true))
  await s.selectProduct(item, true)
  assert.deepEqual(s.requests.slice(1), [localUrl('C1')])
  assert.equal(s.selected.value?.detail, null)
  assert.equal(s.localQuery.value?.local_only, 'true')
  assert.equal(s.localQuery.value?.files, '["C1-manual.pdf"]')
  const attachment = await s.select(0)
  const detail = s.selected.value!.detail
  s.replies.push(documents('C1'))
  await s.selectProduct(item, true)
  assert.equal(s.requests.at(-1), localUrl('C1'))
  assert.equal(s.selected.value!.detail, detail)
  assert.equal(s.selected.value!.documents.attachments[0], attachment)
})

test('local refresh requires a confirmed selection and rejects mismatched and stale results', async (t) => {
  const s = setup(t)
  await s.find()
  await s.selectProduct({ ...s.candidates.value[0]! })
  await s.refreshLocalDocuments()
  assert.equal(s.requests.length, 1)
  await s.select(0)
  s.replies.push(local('C2', true))
  await s.refreshLocalDocuments()
  assert.match(s.selected.value!.localError, /不一致/)
  assert.equal(s.localQuery.value?.files, '["C1.pdf"]')
  const old = Promise.withResolvers<unknown>()
  s.replies.push(old.promise)
  const first = s.refreshLocalDocuments()
  await s.select(1)
  const current = Promise.withResolvers<unknown>()
  s.replies.push(current.promise)
  const second = s.refreshLocalDocuments()
  old.resolve(local('C1', true))
  await first
  assert.equal(s.refreshing.value, true)
  assert.equal(s.localQuery.value?.files, '["C2.pdf"]')
  current.resolve(local('C2', true))
  await second
  assert.equal(s.refreshing.value, false)
  assert.equal(s.localQuery.value?.files, '["C2-manual.pdf"]')
})

test('local unavailable warnings replace each other, preserve bindings and recover without stale unknown state', async (t) => {
  const s = setup(t)
  await s.find()
  const attachment = await s.select(0)
  const target = s.selected.value!
  const originalRows = target.documents.local_documents
  const marketplace = { code: 'PROVIDER_HTTP_ERROR', message: '商城暂不可用，保留本地关联' }
  target.documents.warnings = [marketplace]
  const unavailable = (code: string) => ({ ...local('C1'), local_documents: [], warnings: [{ code, message: `${code} 详情` }] })
  for (const code of ['BINDINGS_UNAVAILABLE', 'PENDING_UNAVAILABLE']) {
    s.replies.push(unavailable(code))
    await s.refreshLocalDocuments()
    assert.deepEqual(target.warnings, [marketplace, { code, message: `${code} 详情` }])
    assert.equal(target.localStateUnknown, true)
    assert.equal(target.documents.local_documents, originalRows)
    const count = s.requests.length
    await s.importDocument(target.documents.local_documents[1]!, 'token')
    assert.equal(s.requests.length, count, `${code} must not trigger a blind indexing retry`)
  }
  s.replies.push(local('C1', true))
  await s.refreshLocalDocuments()
  assert.deepEqual(target.warnings, [marketplace])
  assert.equal(target.localStateUnknown, false)
  assert.deepEqual(s.localQuery.value?.files, '["C1-manual.pdf"]')
  s.replies.push(unavailable('PENDING_UNAVAILABLE'), local('C1', true))
  await s.refreshLocalDocuments()
  await s.refreshLocalDocuments()
  assert.deepEqual(target.warnings, [marketplace])
  assert.equal(target.localStateUnknown, false)
  assert.equal(attachment.document_id, 'manual')
})

test('local refresh failures do not turn a successful import into a failure or erase data', async (t) => {
  const s = setup(t)
  await s.find()
  const attachment = await s.select(0)
  const original = s.selected.value!.documents
  s.replies.push(legacyImport({ indexed: true }), new Error('offline'))
  await s.importDocument(attachment, 'token')
  assert.equal(s.messages.length, 1)
  assert.match(s.messages[0]!, /^success:/)
  assert.match(s.selected.value!.localError, /offline/)
  assert.equal(s.selected.value!.documents, original)
  const warning = { code: 'BINDINGS_UNAVAILABLE', message: '绑定暂不可读' }
  s.replies.push({ ...local('C1'), local_documents: [], warnings: [warning] })
  await s.refreshLocalDocuments()
  assert.deepEqual(s.selected.value!.warnings, [warning])
  assert.equal(s.localQuery.value?.files, '["C1.pdf"]')
  s.replies.push(local('C1', true))
  await s.refreshLocalDocuments()
  assert.equal(s.selected.value!.localError, '')
  assert.deepEqual(s.selected.value!.warnings, [])
  assert.equal(s.localQuery.value?.files, '["C1-manual.pdf"]')
})

test('pending bindings can retry indexing and refresh without reloading the product', async (t) => {
  const s = setup(t)
  await s.find()
  const attachment = await s.select(0)
  s.replies.push(legacyImport({ pending_indexing: true }), local('C1'))
  await s.importDocument(attachment, 'token')
  const pending = s.selected.value!.documents.local_documents[0]!
  assert.equal(s.localQuery.value, null)
  s.replies.push(legacyImport({ ingest_started: true }), local('C1'))
  await s.importDocument(pending, 'token')
  assert.deepEqual(s.requests.slice(-2), ['/api/providers/lcsc/products/C1/import/manual', localUrl('C1')])
  s.replies.push(local('C1', true))
  await s.refreshLocalDocuments()
  assert.deepEqual(s.localQuery.value, { query: 'LM358', files: '["C1-manual.pdf"]' })
  const count = s.requests.length
  await s.importDocument(pending, 'token')
  await s.importDocument(s.selected.value!.documents.attachments[0]!, 'token')
  assert.equal(s.requests.length, count)
})

const vendorUrl = 'https://vendor.example/spec?v=2#page=1'
const pdf = () => new Response('%PDF-1.7', { headers: {
  'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="manual.pdf"',
} })

test('external attachments keep their link and use ID-only download and import requests', async (t) => {
  const s = setup(t)
  await s.find()
  const link = await s.select(0, vendorUrl)
  assert.equal(providerExternalUrl(link), vendorUrl)
  await s.downloadDocument(link, '')
  await s.importDocument(link, '  ')
  assert.equal(s.requests.length, 3)
  assert.match(s.messages[0]!, /ADMIN_TOKEN/)
  assert.match(s.messages[1]!, /ADMIN_TOKEN/)

  s.replies.push(pdf())
  await s.downloadDocument(link, 'token')
  assert.deepEqual(s.saved, ['manual.pdf'])
  assert.deepEqual(s.requests.slice(3), ['/api/providers/lcsc/products/C1/download/manual'])
  assert.equal(s.selected.value!.documents.attachments[0], link)

  s.replies.push(legacyImport({ pending_indexing: true }), local('C1'))
  await s.importDocument(link, 'token')
  assert.deepEqual(s.requests.slice(4), ['/api/providers/lcsc/products/C1/import/manual', localUrl('C1')])
  for (const init of s.options.slice(3, 5)) {
    assert.equal(init.method, 'POST')
    assert.deepEqual(init.headers, { 'X-Admin-Token': 'token' })
    assert.equal(init.body, undefined)
    assert.equal(init.redirect, 'error')
  }
  assert.equal(s.options[5]!.headers, undefined)
  const bound = s.selected.value!.documents.attachments[0]!
  assert.equal(providerExternalUrl(bound), vendorUrl)
  assert.equal(bound.already_imported, true)
  s.replies.push(legacyImport({ indexed: true }), local('C1', true))
  await s.importDocument(s.selected.value!.documents.local_documents[0]!, 'token')
  await s.importDocument(bound, 'token')
  assert.deepEqual(s.requests.slice(6), ['/api/providers/lcsc/products/C1/import/manual', localUrl('C1')])
  assert.equal(s.localQuery.value?.files, '["C1-manual.pdf"]')
})

test('failed external actions leave the original HTTP link available without saving or refreshing', async (t) => {
  const s = setup(t)
  await s.find()
  const url = 'http://vendor.example/manual.pdf'
  const link = await s.select(0, url)
  s.replies.push(new Response('not PDF', { headers: { 'Content-Type': 'application/pdf' } }),
    Response.json({ detail: '上游拒绝' }, { status: 403 }))
  await s.downloadDocument(link, 'token')
  await s.importDocument(link, 'token')
  assert.match(s.messages[0]!, /^error:下载失败.*PDF/)
  assert.match(s.messages[1]!, /^error:导入失败.*HTTP 403/)
  assert.equal(s.downloading.value, '')
  assert.equal(s.importing.value, '')
  assert.deepEqual(s.saved, [])
  assert.equal(s.requests.length, 5)
  assert.equal(providerExternalUrl(s.selected.value!.documents.attachments[0]!), url)
})

test('invalid external links cannot be opened, downloaded or imported even from the current list', async (t) => {
  const s = setup(t)
  await s.find()
  for (const url of ['', 'javascript:void(0)', '/relative', '//vendor.example', 'ftp://vendor.example/spec',
    'https:vendor.example', 'https:///vendor.example', 'https://user:pass@vendor.example/', 'https://vendor.example/\nspec']) {
    const link = await s.select(0, url)
    assert.equal(providerExternalUrl(link), undefined, url)
    const count = s.requests.length
    await s.downloadDocument(link, 'token')
    await s.importDocument(link, 'token')
    assert.equal(s.requests.length, count, url)
  }
})

test('stale external downloads cannot affect the next selection; local-only blocks both actions', async (t) => {
  const s = setup(t)
  await s.find()
  const old = await s.select(0, vendorUrl)
  const first = Promise.withResolvers<Response>()
  s.replies.push(first.promise)
  const a = s.downloadDocument(old, 'token')
  const signal = s.options.at(-1)!.signal
  const link = await s.select(1, vendorUrl)
  assert.equal(signal?.aborted, true)
  const count = s.requests.length
  await s.downloadDocument(old, 'token')
  await s.importDocument(old, 'token')
  assert.equal(s.requests.length, count)
  const second = Promise.withResolvers<Response>()
  s.replies.push(second.promise)
  const b = s.downloadDocument(link, 'token')
  first.resolve(pdf())
  await a
  assert.equal(s.downloading.value, 'manual')
  assert.deepEqual(s.saved, [])
  assert.deepEqual(s.messages, [])
  second.resolve(pdf())
  await b
  assert.deepEqual(s.saved, ['manual.pdf'])

  s.replies.push(documents('C2'))
  await s.selectProduct(s.candidates.value[1]!, true)
  assert.equal(s.selected.value!.documents.attachments[0], link)
  await s.downloadDocument(link, 'token')
  await s.importDocument(link, 'token')
  assert.deepEqual(s.requests.slice(count), ['/api/providers/lcsc/products/C2/download/manual', localUrl('C2')])
})
