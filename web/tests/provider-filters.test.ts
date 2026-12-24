import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effectScope } from 'vue'
import { downloadProviderDocument, filterProvider, getProviderDocuments, getProviderProduct } from '../src/api.ts'
import { newProviderFilter, providerConditions, useProviderCatalogs } from '../src/composables/useProviderFilters.ts'
import { useProviderSearch } from '../src/composables/useProviderSearch.ts'

test('filter snapshots preserve the commas in footprints and multi-value expressions', async (t) => {
  const form = newProviderFilter()
  Object.assign(form, { catalog: '922', brands: ['74', '34'], packages: ['SMD,4x4mm', 'DIP'],
    params: ['精度<=±0.5℃', '电压=3V,5V'], minPrice: '0.1', maxPrice: '9', arrange: '托盘' })
  const conditions = providerConditions(form)
  form.packages.splice(0)
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    const url = new URL(input, 'https://example.invalid')
    const p = url.searchParams
    assert.equal(url.pathname, '/api/providers/lcsc/filter')
    assert.deepEqual(p.getAll('brands'), ['74', '34'])
    assert.deepEqual(p.getAll('packages'), ['SMD,4x4mm', 'DIP'])
    assert.deepEqual(p.getAll('params'), ['精度<=±0.5℃', '电压=3V,5V'])
    assert.deepEqual(['catalog_id', 'arrange', 'sort', 'preorder', 'page', 'facets', 'min_price', 'max_price']
      .map(k => p.get(k)), ['922', '托盘', '8', 'false', '2', 'true', '0.1', '9'])
    return Response.json({ candidates: [] })
  })
  await filterProvider('lcsc', { ...conditions, sort: 8, page: 2 })
  assert.throws(() => providerConditions({ ...form, maxPrice: '0' }), /最低价/)
  assert.throws(() => providerConditions({ ...form, catalog: '-1' }), /正整数/)
  assert.throws(() => providerConditions({ ...form, brands: Array(31).fill('74') }), /30/)
})

test('catalog results and cursor cannot leak into a changed filter', async (t) => {
  const scope = effectScope()
  t.after(() => scope.stop())
  const form = scope.run(() => useProviderCatalogs(() => 'lcsc'))!
  const pending: Array<(r: Response) => void> = []
  t.mock.method(globalThis, 'fetch', () => new Promise<Response>(resolve => pending.push(resolve)))
  const old = form.load()
  form.match.value = 'MCU'
  const current = form.load()
  pending[1](Response.json({ catalogs: [{ name: 'MCU', catalog_id: 1 }], total: 1, truncated: false }))
  await current
  pending[0](Response.json({ catalogs: [{ name: '旧', catalog_id: 2 }], total: 50, truncated: true, next_cursor: 'old' }))
  await old
  assert.equal(form.cursor.value, '')
  assert.deepEqual(form.options.value, [{ label: 'MCU · 1', value: '1' }])
})

test('filtered pages keep the submitted conditions and stop at has_more=false', async (t) => {
  const scope = effectScope()
  t.after(() => scope.stop())
  const noop = () => {}
  const app = scope.run(() => useProviderSearch({ info: noop, success: noop, warning: noop, error: assert.fail }))!
  app.provider.value = 'lcsc'
  const pages: string[] = []
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    const params = new URL(input, 'https://example.invalid').searchParams
    pages.push(`${params.get('catalog_id')}:${params.get('page')}`)
    return Response.json({ candidates: [], has_more: pages.length === 1 })
  })
  await app.search('', { filter: { catalog_id: 922 } })
  await app.turnPage(1)
  await app.turnPage(1)
  assert.deepEqual(pages, ['922:1', '922:2'])
})

test('keyword pages respect explicit has_more for both short and full pages', async (t) => {
  const scope = effectScope()
  t.after(() => scope.stop())
  const noop = () => {}
  const app = scope.run(() => useProviderSearch({ info: noop, success: noop, warning: noop, error: assert.fail }))!
  app.provider.value = 'lcsc'
  const pages: string[] = []
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    const params = new URL(input, 'https://example.invalid').searchParams
    pages.push(params.get('page') ?? '1')
    return Response.json({ candidates: pages.length === 1 ? [{}] : [{}, {}], has_more: pages.length === 1, capped: true })
  })
  await app.search('AHT', { limit: 2 })
  assert.equal(app.hasMore.value, true)
  await app.turnPage(1)
  assert.equal(app.hasMore.value, false)
  await app.turnPage(1)
  assert.deepEqual(pages, ['1', '2'])
})

test('typed documents, parameter-only detail and download never give the server a path or URL', async (t) => {
  const requests: string[] = []
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    requests.push(input)
    if (init.method !== 'POST') return Response.json({})
    assert.equal(init.redirect, 'error')
    assert.equal(init.body, undefined)
    assert.equal(new Headers(init.headers).get('X-Admin-Token'), 'test-only')
    return new Response('%PDF-1.6', { headers: { 'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent('../芯片.pdf')}` } })
  })
  await getProviderProduct('lcsc', 'C1', false)
  await getProviderDocuments('lcsc', 'C1', false, 'cert')
  const file = await downloadProviderDocument('lcsc', 'C1', 'a'.repeat(64), 'test-only')
  assert.equal(file.filename, '芯片.pdf')
  assert.match(requests[0], /include_price=false$/)
  assert.match(requests[1], /documents\?kind=cert$/)
  assert.match(requests[2], /\/download\/a{64}$/)
  await assert.rejects(downloadProviderDocument('lcsc', 'C1', 'a'.repeat(64), ''), /ADMIN_TOKEN/)
  assert.equal(requests.length, 3)
})
