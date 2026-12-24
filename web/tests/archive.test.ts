import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { effectScope } from 'vue'
import {
  archiveDirectories, archiveId, downloadProviderDocument, fileKeywordMatcher, getArchive, getArchiveOptions, getProviders,
  importProviderDocument, manualPolicy, previewProviderDocument, searchDocs, syncProviderDocuments,
  type ArchiveConfig, type FileEntry, type ManualAccess,
} from '../src/api.ts'
import { archiveForm, archiveRules, checkArchiveConfig, newArchiveId } from '../src/archive.ts'
import { useArchiveSettings } from '../src/composables/useArchiveSettings.ts'
import { useProviderArchive, useProviderSearch } from '../src/composables/useProviderSearch.ts'

const config: ArchiveConfig = {
  roots: ['default', 'team'],
  rules: {
    classification: 'preset', second_level: true, by_manufacturer: false, ownership: 'historical', default_location: 'lab',
    locations: [{ id: 'default', root: 'default', path: '' }, { id: 'lab', root: 'team', path: '研发/资料' }],
    categories: [{ id: 'analog-1', primary: '模拟', secondary: '运放', catalog_ids: [12, 34] },
      { id: 'other', primary: '其他', secondary: '', catalog_ids: [] }],
    manufacturers: [{ name: '原厂', aliases: ['旧厂', 'Old, Inc.'], successor: '新厂', acquired_on: '2024-02-29' }],
    overrides: [{ product_id: '', model_no: 'A123', file: '', manufacturer: '', release_date: '2021-01-01' }],
  },
}
const preview = { file: '模拟/运放/A123.pdf', warnings: ['首发日期未知'], reused: true }
const versionedPreview = { schema_version: 2, ...preview }
const token = 'test-only'
const auth = { 'X-Admin-Token': token }
const legacyImport = (status: Record<string, unknown> = {}) => ({
  ok: true, file: preview.file, indexed: false, ingest_started: false, bytes: 123, sha256: 'b'.repeat(64), ...status,
})
const versionedImport = (status: Record<string, unknown> = {}) => ({
  schema_version: 2, ...legacyImport(status), provider: 'lcsc', product_id: 'C1', document_id: 'a', stored: true,
})

function setup(t: TestContext) {
  const requests: { url: string; init: RequestInit }[] = []
  const replies: unknown[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    requests.push({ url, init })
    const data = await replies.shift()
    if (data instanceof Error) throw data
    return data instanceof Response ? data : Response.json(data)
  })
  const scope = effectScope()
  t.after(() => scope.stop())
  return { scope, requests, replies }
}

test('archive draft preserves independent switches, comma aliases, and a date-only override without mutating the loaded rules', () => {
  const draft = archiveForm(config.rules)
  assert.deepEqual(archiveRules(draft, config.roots), config.rules)
  draft.categories[0]!.catalog_ids = '34， 45  45'
  draft.manufacturers[0]!.aliases.push(' 别名 ')
  draft.overrides[0]!.field = 'file'
  draft.overrides[0]!.value = '模拟/手册.pdf'
  draft.locations[1]!.path = '手册'
  const rules = archiveRules(draft, config.roots)
  assert.deepEqual(rules.categories[0]!.catalog_ids, [34, 45])
  assert.deepEqual(rules.manufacturers[0]!.aliases, ['旧厂', 'Old, Inc.', '别名'])
  assert.deepEqual(rules.overrides, [{ file: '模拟/手册.pdf', product_id: '', model_no: '', manufacturer: '', release_date: '2021-01-01' }])
  assert.equal(config.rules.locations[1]!.path, '研发/资料')
  assert.equal(config.rules.manufacturers[0]!.aliases.length, 2)
  for (const id of [newArchiveId('loc'), newArchiveId('cat')]) assert.match(id, archiveId)
})

test('invalid locations, category IDs, nested names, dates and empty corrections cannot be submitted', () => {
  for (const path of ['/abs/path', '../folder', 'a/./b', 'C:\\manual', 'a//b']) {
    const draft = archiveForm(config.rules)
    draft.locations[1]!.path = path
    assert.throws(() => archiveRules(draft, config.roots), /相对路径/)
  }
  const draft = archiveForm(config.rules)
  draft.overrides[0]!.release_date = ''
  assert.throws(() => archiveRules(draft, config.roots), /原厂或首发日期/)
  draft.overrides[0]!.release_date = '2023-02-29'
  assert.throws(() => archiveRules(draft, config.roots), /首发日期/)
  draft.manufacturers[0]!.acquired_on = '2021-3-1'
  assert.throws(() => archiveRules(draft, config.roots), /收购日期/)
  draft.categories[0]!.secondary = 'a/b'
  assert.throws(() => archiveRules(draft, config.roots), /二级分类/)
  draft.categories[0]!.catalog_ids = '1, 3e2'
  assert.throws(() => archiveRules(draft, config.roots), /正整数/)
  draft.locations.shift()
  assert.throws(() => archiveRules(draft, config.roots), /内置位置/)
  assert.throws(() => checkArchiveConfig({ ...config, roots: ['default', '/host/root'] }), /根名/)
})

test('admin GET is explicit, PUT is unwrapped, failed save keeps draft, and clearing the token discards the config', async t => {
  const { scope, requests, replies } = setup(t)
  const editor = scope.run(useArchiveSettings)!
  editor.token.value = token
  await assert.rejects(getArchive(' '), /ADMIN_TOKEN/)
  assert.equal(requests.length, 0)
  replies.push(config)
  await editor.apply('load')
  assert.equal(editor.dirty.value, false)
  assert.equal(requests[0]!.url, '/api/admin/archive')
  assert.deepEqual(requests[0]!.init.headers, auth)
  assert.equal(requests[0]!.init.method, 'GET')
  assert.equal(requests[0]!.init.body, undefined)
  editor.draft.value!.by_manufacturer = true
  await editor.apply('load')
  assert.equal(requests.length, 1)
  replies.push(Response.json({ detail: '规则冲突' }, { status: 400 }))
  await editor.apply('save')
  assert.equal(editor.error.value, '规则冲突')
  assert.equal(editor.dirty.value, true)
  const rules = { ...config.rules, by_manufacturer: true }
  replies.push({ ...config, rules })
  await editor.apply('save')
  assert.equal(requests[2]!.url, '/api/admin/archive')
  assert.equal(requests[2]!.init.method, 'PUT')
  assert.deepEqual(JSON.parse(String(requests[2]!.init.body)), rules)
  assert.deepEqual(requests[2]!.init.headers, { ...auth, 'Content-Type': 'application/json' })
  for (const { init } of requests) {
    assert.equal(init.redirect, 'error')
    assert.equal(init.cache, 'no-store')
  }
  assert.equal(editor.dirty.value, false)
  editor.close()
  assert.equal(editor.token.value, '')
  assert.equal(editor.draft.value, undefined)
  assert.equal(editor.config.value, undefined)
})

test('archive form shows a readable rule conflict without echoing rejected form data', async t => {
  const { scope, replies } = setup(t)
  const editor = scope.run(useArchiveSettings)!
  editor.token.value = token
  replies.push(config)
  await editor.apply('load')
  editor.draft.value!.by_manufacturer = true
  replies.push(Response.json({ detail: [{ msg: 'Value error, 厂家收购关系不能形成循环', input: config }] }, { status: 422 }))
  await editor.apply('save')
  assert.equal(editor.error.value, '厂家收购关系不能形成循环')
  assert.equal(editor.dirty.value, true)
})

test('directory creation requires explicit saved location, categories and a matching preview', async t => {
  const { scope, requests, replies } = setup(t)
  const editor = scope.run(useArchiveSettings)!
  editor.token.value = token
  replies.push(config)
  await editor.apply('load')
  await assert.rejects(archiveDirectories(token, '', ['other'], true), /请选择/)
  await assert.rejects(archiveDirectories(token, 'lab', [], false), /请选择/)
  await editor.prepare(true)
  editor.location.value = 'lab'
  await editor.prepare(true)
  editor.categoryIds.value = ['other']
  await editor.prepare(false)
  assert.equal(requests.length, 1)
  const late = Promise.withResolvers<unknown>()
  replies.push(late.promise)
  const pending = editor.prepare(true)
  editor.categoryIds.value = ['analog-1']
  late.resolve({ directories: ['其他'], created: 0 })
  await pending
  assert.equal(editor.directories.value, undefined)
  const result = { directories: ['模拟/运放'], created: 0 }
  replies.push(result)
  await editor.prepare(true)
  editor.draft.value!.second_level = false
  assert.equal(editor.directories.value, undefined)
  await editor.prepare(false)
  await editor.prepare(true)
  assert.equal(requests.length, 3)
  editor.revert()
  editor.location.value = 'default'
  editor.categoryIds.value = ['analog-1']
  replies.push(result, { ...result, created: 1 })
  await editor.prepare(true)
  assert.deepEqual(editor.directories.value, result)
  await editor.prepare(false)
  await editor.prepare(false)
  assert.match(editor.notice.value, /1 个目录/)
  assert.equal(requests.length, 5)
  for (const [i, { init, url }] of requests.slice(3).entries()) {
    assert.equal(url, '/api/admin/archive/directories')
    assert.equal(init.method, 'POST')
    assert.deepEqual(init.headers, { ...auth, 'Content-Type': 'application/json' })
    assert.deepEqual(JSON.parse(String(init.body)), { location: 'default', category_ids: ['analog-1'], preview: i === 0 })
  }
})

test('catalog directory preview accepts explicitly chosen LCSC ids and invalidates on change', async t => {
  const { scope, requests, replies } = setup(t)
  const editor = scope.run(useArchiveSettings)!
  editor.token.value = token
  replies.push(config, { directories: ['external/电源管理'], created: 0 })
  await editor.apply('load')
  editor.location.value = 'default'
  editor.catalogIds.value = ['484']
  await editor.prepare(true)
  assert.deepEqual(JSON.parse(String(requests[1]!.init.body)), {
    location: 'default', category_ids: [], catalog_ids: [484], preview: true,
  })
  editor.catalogIds.value = []
  await editor.prepare(false)
  assert.equal(requests.length, 2)
})

test('preview and import are ID-only, skip empty headers and never affect download', async t => {
  const { requests, replies } = setup(t)
  const args = ['lcsc', 'C/1', 'doc/1', token] as const
  replies.push(preview, legacyImport(), new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } }))
  await previewProviderDocument(...args, { location: '', category: 'analog-1' })
  await importProviderDocument(...args, { location: 'lab', category: '' })
  await downloadProviderDocument(...args)
  await assert.rejects(previewProviderDocument(...args, { location: 'root/path' }), /ID/)
  await assert.rejects(importProviderDocument(...args, { category: 'a'.repeat(49) }), /ID/)
  assert.equal(requests.length, 3)
  assert.deepEqual(requests[0]!.init.headers, { ...auth, 'X-Archive-Category': 'analog-1' })
  assert.deepEqual(requests[1]!.init.headers, { ...auth, 'X-Archive-Location': 'lab' })
  assert.deepEqual(requests[2]!.init.headers, auth)
  for (const [i, { url, init }] of requests.entries()) {
    assert.equal(url, `/api/providers/lcsc/products/C%2F1/${['archive', 'import', 'download'][i]}/doc%2F1`)
    assert.equal(init.method, i === 0 ? 'GET' : 'POST')
    assert.equal(init.body, undefined)
    assert.equal(init.redirect, 'error')
    assert.equal(init.cache, 'no-store')
  }
})

function productSetup(t: TestContext) {
  const { scope, requests, replies } = setup(t)
  const messages: string[] = []
  const notify = (text: string) => messages.push(text)
  const message = { info: notify, success: notify, warning: notify, error: notify }
  const saved: string[] = []
  const search = scope.run(() => useProviderSearch(message, ({ filename }) => saved.push(filename)))!
  search.provider.value = 'lcsc'
  const archive = scope.run(() => useProviderArchive(search, message, () => search.provider.value === 'lcsc'))!
  async function select(id: string) {
    const item = { provider: 'lcsc', provider_product_id: id }
    replies.push({ candidates: [item] }, { ...item, product_id: id, local_documents: [], attachments: [{ document_id: 'a' }] })
    await search.search(id)
    await search.selectProduct(search.candidates.value[0]!, false, ['attachments', 'import'])
    return search.selected.value!.documents.attachments[0]!
  }
  archive.manualToken.value = token
  return { archive, search, requests, replies, messages, select, saved, scope }
}

test('only a confirmed preview imports with the same selection; default preview needs no admin config request', async t => {
  const { archive, requests, replies, select } = productSetup(t)
  const item = await select('C1')
  replies.push(preview)
  await archive.previewDocument(item)
  assert.equal(requests[2]!.url, '/api/providers/lcsc/products/C1/archive/a')
  assert.deepEqual(requests[2]!.init.headers, auth)
  replies.push(config)
  await archive.loadChoices()
  assert.equal(requests[3]!.url, '/api/admin/archive')
  assert.deepEqual(requests[3]!.init.headers, auth)
  assert.equal(archive.choices.value?.defaultLabel, 'team · 研发/资料（默认）')
  assert.equal(archive.preview.value, undefined)
  archive.location.value = 'lab'
  archive.category.value = 'analog-1'
  replies.push(preview)
  await archive.previewDocument(item)
  assert.deepEqual(archive.preview.value?.warnings, preview.warnings)
  assert.equal(archive.preview.value?.reused, true)
  assert.equal(archive.preview.value?.file, preview.file)
  await archive.confirmPreview({ ...item })
  assert.equal(requests.length, 5)
  replies.push(legacyImport({ indexed: true }), { provider: 'lcsc', product_id: 'C1', local_documents: [] })
  await archive.confirmPreview(item)
  await archive.confirmPreview(item)
  assert.equal(requests.length, 7)
  assert.equal(requests[5]!.url, '/api/providers/lcsc/products/C1/import/a')
  assert.deepEqual(requests[5]!.init.headers, { ...auth, 'X-Archive-Location': 'lab', 'X-Archive-Category': 'analog-1' })
  assert.deepEqual(requests[4]!.init.headers, requests[5]!.init.headers)
  assert.equal(requests[6]!.init.headers, undefined)
})

test('changed options, new product or token drop stale previews and selections, including late HTTP responses', async t => {
  const { archive, requests, replies, select, messages } = productSetup(t)
  const first = await select('C1')
  replies.push(config, preview)
  await archive.loadChoices()
  archive.category.value = 'other'
  await archive.previewDocument(first)
  archive.location.value = 'lab'
  await archive.confirmPreview(first)
  assert.equal(requests.length, 4)
  const pending = Promise.withResolvers<unknown>()
  replies.push(pending.promise)
  const old = archive.previewDocument(first)
  const next = await select('C2')
  assert.equal(requests[4]!.init.signal?.aborted, true)
  assert.equal(archive.category.value, null)
  pending.resolve(preview)
  await old
  await archive.previewDocument(first)
  assert.equal(requests.length, 7)
  assert.equal(archive.preview.value, undefined)
  replies.push({ ...preview, file: '/host/manual.pdf' })
  await archive.previewDocument(next)
  assert.equal(archive.preview.value, undefined)
  assert.match(messages.at(-1)!, /相对路径/)
  assert.doesNotMatch(messages.at(-1)!, /host/)
  const load = Promise.withResolvers<unknown>()
  replies.push(load.promise)
  const loading = archive.loadChoices()
  archive.manualToken.value = 'new-test-token'
  load.resolve(config)
  await loading
  assert.equal(archive.choices.value, undefined)
  assert.equal(archive.location.value, null)
  assert.equal(archive.loading.value, false)
})

const optionsUrl = '/api/providers/archive-options?limit=100'
const firstPage = {
  schema_version: 2, default_location: 'lab', locations: ['default', 'lab'],
  categories: [{ id: 'other', primary: '其他', secondary: '' }], count: 1, total: 2, truncated: true, next_cursor: 'b+/=&',
}
const lastPage = {
  ...firstPage, categories: [{ id: 'analog-1', primary: '模拟', secondary: '运放' }], truncated: false, next_cursor: null,
}
const trusted = { mode: 'trusted', header: null, available: true } as const
const gated = (header: string) => ({ mode: 'token', header, available: true } as const)

for (const access of [trusted, gated('X-Manual-Token'), gated('x-Team-42'), gated('X-Admin-Token')]) {
  test(`manual access ${access.header ?? 'trusted'}: paged options, selected PDF, confirmed import and local retry stay separate from admin`, async t => {
    const { archive, search, requests, replies, select, saved } = productSetup(t)
    replies.push({ providers: [], manual_access: access })
    archive.manualAccess.value = (await getProviders()).manual_access
    assert.equal(archive.manualToken.value, '')
    assert.equal(archive.manualReady.value, access.mode === 'trusted')
    const item = await select('C1')
    if (access.mode === 'token') {
      archive.manualToken.value = '   '
      await archive.loadChoices()
      await archive.previewDocument(item)
      await search.downloadDocument(item, archive.manualAuth.value)
      await search.importDocument(item, archive.manualAuth.value)
      assert.equal(requests.length, 3)
    }
    // 即使内存中有内容，可信模式也不得发出任何令牌。
    archive.manualToken.value = 'manual-fixture'
    assert.equal(archive.manualReady.value, true)
    const headers = access.header ? { [access.header]: 'manual-fixture' } : {}
    const choice = { 'X-Archive-Location': 'lab', 'X-Archive-Category': 'analog-1' }
    replies.push(firstPage, lastPage)
    await archive.loadChoices()
    assert.equal(archive.choices.value?.defaultLabel, 'lab（默认）')
    assert.deepEqual(archive.choices.value?.locations.map(row => row.value), ['default', 'lab'])
    assert.deepEqual(archive.choices.value?.categories, [
      { label: '其他', value: 'other' }, { label: '模拟 / 运放', value: 'analog-1' },
    ])
    archive.location.value = 'lab'
    archive.category.value = 'analog-1'
    replies.push(versionedPreview, new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } }))
    await archive.previewDocument(item)
    await search.downloadDocument(item, archive.manualAuth.value)
    assert.deepEqual(saved, ['document.pdf'])
    assert.equal(archive.preview.value?.item, item)
    const local = { provider: 'lcsc', product_id: 'C1', local_documents: [{ document_id: 'a', exists: true, indexed: false }] }
    replies.push(versionedImport({ pending_indexing: true }), local, versionedImport({ indexed: true }), local)
    await archive.confirmPreview(item)
    const pending = search.selected.value!.documents.local_documents[0]!
    await search.importDocument(pending, archive.manualAuth.value, { location: 'lab' })
    const root = '/api/providers/lcsc/products/C1'
    assert.deepEqual(requests.slice(3).map(r => r.url), [
      optionsUrl, optionsUrl + '&cursor=b%2B%2F%3D%26', `${root}/archive/a`, `${root}/download/a`, `${root}/import/a`,
      `${root}/documents?local_only=true`, `${root}/import/a`, `${root}/documents?local_only=true`,
    ])
    assert.deepEqual(requests.slice(3).map(r => r.init.headers), [
      headers, headers, { ...headers, ...choice }, headers, { ...headers, ...choice }, undefined, headers, undefined,
    ])
    for (const { init, url } of requests) {
      assert.doesNotMatch(url, /manual-fixture/)
      assert.equal(init.body, undefined)
      if (!init.method) assert.equal(init.headers, undefined)
      else {
        assert.equal(init.method, /\/(download|import)\//.test(url) ? 'POST' : 'GET')
        assert.equal(init.mode, 'same-origin')
        assert.equal(init.redirect, 'error')
        assert.equal(init.cache, 'no-store')
      }
    }
    await assert.rejects(syncProviderDocuments('lcsc', ' '), /ADMIN_TOKEN/)
    await assert.rejects(getArchive(''), /ADMIN_TOKEN/)
    replies.push({ ok: true, started: true }, config)
    await syncProviderDocuments('lcsc', token)
    await getArchive(token)
    assert.deepEqual(requests.slice(11).map(r => r.url), ['/api/providers/lcsc/sync', '/api/admin/archive'])
    for (const { init } of requests.slice(11)) {
      assert.deepEqual(init.headers, auth)
      assert.equal(init.redirect, 'error')
      assert.equal(init.mode, 'same-origin')
    }
  })
}

test('invalid and unavailable manual policies fail closed without affecting product or local queries', async t => {
  const { archive, search, requests, select, replies } = productSetup(t)
  const item = await select('C1')
  for (const access of [null, {}, { mode: 'other', available: true }, { ...trusted, available: false },
    { ...trusted, header: 'X-Manual-Token' }, { ...gated('X-Manual-Token'), available: false },
    { ...gated('X-Manual-Token'), available: 'true' }, { ...gated('X-Manual-Token'), header: null }]) {
    archive.manualAccess.value = access as ManualAccess
    archive.manualToken.value = 'manual-fixture'
    assert.equal(archive.manualReady.value, false)
    assert.equal(archive.policy.value.mode, 'unavailable')
    await archive.loadChoices()
    await archive.previewDocument(item)
    await search.downloadDocument(item, archive.manualAuth.value)
    await search.importDocument(item, archive.manualAuth.value)
  }
  assert.equal(requests.length, 2)
  archive.manualAccess.value = gated('X-Manual-Token')
  archive.manualToken.value = 'bad,token'
  assert.equal(archive.manualReady.value, false)
  await archive.loadChoices()
  await archive.previewDocument(item)
  await search.importDocument(item, archive.manualAuth.value)
  assert.equal(requests.length, 2)
  replies.push({ provider: 'lcsc', product_id: 'C1', local_documents: [], attachments: [] })
  await search.lookupLocal('C1')
  assert.equal(requests.length, 3)
  assert.equal(requests[2]!.init.headers, undefined)
})

test('custom manual headers require ASCII X- segments, respect 64 characters and exclude reserved protocol names', async t => {
  const { requests } = setup(t)
  const valid = `X-${'a'.repeat(62)}`
  assert.equal(manualPolicy(gated(valid)).header, valid)
  for (const header of ['', valid + 'a', 'Authorization', 'X-', 'X--A', 'X-A--B', 'X-A-', 'X-A B', 'X-A_B', 'X-手册',
    'X-Key\n', 'X-Key\r\nOther: value', 'x-AdMin-ToKeN', 'X-Archive-Location', 'x-ARCHIVE-Anything', 'X-Forwarded-For',
    'X-Original-URL', 'x-Http-Method-Override', 'X-Mcp-Session-Id', 'X-Real-IP', 'X-Request-ID', 'X-Rewrite-URL',
    'X-Method-Override', 'X-Requested-With']) {
    const invalid = { ...gated(header), token: 'manual-fixture' }
    assert.equal(manualPolicy(invalid).mode, 'unavailable', header)
    await assert.rejects(getArchiveOptions(invalid), /配置错误/)
    await assert.rejects(importProviderDocument('lcsc', 'C1', 'a', invalid), /配置错误/)
  }
  await assert.rejects(getArchiveOptions({ ...gated(valid), token: 'bad\r\nvalue' }), /令牌格式/)
  assert.equal(requests.length, 0)
})

test('failed, inconsistent or cancelled option pages never publish partial choices or retry the admin endpoint', async t => {
  const { archive, requests, replies, messages, scope } = productSetup(t)
  archive.manualAccess.value = gated('X-Admin-Token')
  archive.manualToken.value = 'manual-fixture'
  for (const second of [Response.json({ detail: '不可用' }, { status: 404 }), { ...firstPage, total: 3 },
    { ...lastPage, total: 3 }, { ...lastPage, locations: ['/absolute'] }]) {
    replies.push(firstPage, second)
    await archive.loadChoices()
    assert.equal(archive.choices.value, undefined)
    assert.equal(archive.loading.value, false)
    assert.match(messages.at(-1)!, /加载归档选项失败/)
  }
  const late = Promise.withResolvers<unknown>()
  replies.push(late.promise)
  const loading = archive.loadChoices()
  const count = requests.length
  archive.manualToken.value = 'new-fixture'
  assert.equal(requests.at(-1)!.init.signal?.aborted, true)
  late.resolve(firstPage)
  await loading
  assert.equal(requests.length, count)
  assert.equal(messages.length, 4)
  assert.ok(requests.every(({ url }) => url.startsWith(optionsUrl)))
  scope.stop()
  assert.equal(archive.manualToken.value, '')
})

test('changing manual policy or provider cancels previews even without a trusted-mode token', async t => {
  const { archive, search, requests, replies, select } = productSetup(t)
  archive.manualAccess.value = gated('X-Manual-Token')
  archive.manualToken.value = 'manual-fixture'
  const item = await select('C1')
  const late = Promise.withResolvers<unknown>()
  replies.push(late.promise)
  const old = archive.previewDocument(item)
  archive.manualAccess.value = trusted
  assert.equal(archive.manualToken.value, '')
  assert.equal(requests.at(-1)!.init.signal?.aborted, true)
  late.resolve(preview)
  await old
  await archive.confirmPreview(item)
  assert.equal(requests.length, 3)
  replies.push(firstPage, lastPage, versionedPreview)
  await archive.loadChoices()
  await archive.previewDocument(item)
  archive.cancelPreview()
  await archive.confirmPreview(item)
  assert.equal(requests.length, 6)
  search.provider.value = 'other'
  assert.equal(archive.choices.value, undefined)
})

test('option pages reject conflicting metadata, duplicate IDs, invalid bounds and oversized cursors', async (t) => {
  const { requests, replies } = setup(t)
  const auth = { ...gated('X-Manual-Token'), token: 'manual-fixture' }
  const category = { id: 'other', primary: '其他', secondary: '' }
  const base = { ...firstPage, categories: [category] }
  const cases: unknown[] = [
    null, [], { ...base, schema_version: 1 }, { ...base, default_location: 'missing' },
    { ...base, locations: ['lab', 'lab'] }, { ...base, locations: [] }, { ...base, locations: Array.from({ length: 101 }, (_, i) => `loc-${i}`) },
    { ...base, categories: [category, category] }, { ...base, count: 2 }, { ...base, count: 101 },
    { ...base, total: 2001 }, { ...base, total: 1.5 }, { ...base, truncated: 'true' },
    { ...base, next_cursor: 'a'.repeat(4097) }, { ...base, next_cursor: '' }, { ...base, truncated: false, next_cursor: 'next' },
    { ...base, continuation: { type: 'refine_query' } },
    { ...base, total: 1, truncated: false, next_cursor: null, continuation: { type: 'cursor' } },
  ]
  for (const page of cases) {
    replies.push(page)
    await assert.rejects(getArchiveOptions(auth), /归档选项/)
  }
  const changing = [
    { ...lastPage, default_location: 'default' }, { ...lastPage, locations: ['lab', 'default'] },
    { ...lastPage, total: 3 }, { ...lastPage, categories: [category] },
  ]
  for (const page of changing) {
    replies.push(firstPage, page)
    await assert.rejects(getArchiveOptions(auth), /归档选项/)
  }
  const oversized = { ...firstPage, categories: Array.from({ length: 100 }, (_, i) => ({ ...category, id: `cat-${i}` })), count: 100, total: 101 }
  const overflow = { ...oversized, categories: [...oversized.categories, { ...category, id: 'extra' }], count: 101 }
  replies.push(overflow)
  await assert.rejects(getArchiveOptions(auth), /归档选项/)
  assert.equal(requests.length, cases.length + changing.length * 2 + 1)
})

test('manual tokens use pi printable ASCII rules and never appear in errors or echoed responses', async (t) => {
  const { requests } = setup(t)
  const secret = `Manual-${crypto.randomUUID()}`
  for (const value of ['', ' ', ' leading', 'trailing ', 'a,b', '中文', 'a\tb', 'a\nb', 'a\u007fb', 'a\u0000b']) {
    const auth = { ...gated('X-Manual-Token'), token: value }
    await assert.rejects(getArchiveOptions(auth), /令牌/)
    await assert.rejects(importProviderDocument('lcsc', 'C1', 'a', auth), /令牌/)
  }
  for (const value of [secret, 'schema', 'locations', 'printable !#$%&\'()*+-./:;<=>?@[\\]^_`{|}~']) {
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ schema_version: 2, default_location: 'lab', locations: ['lab'],
      categories: [], count: 0, total: 0, truncated: false, next_cursor: null }))
    await getArchiveOptions({ ...gated('X-Manual-Token'), token: value })
    assert.equal(new Headers(mock.mock.calls[0]!.arguments[1]?.headers).get('X-Manual-Token'), value)
    mock.mock.restore()
  }
  const auth = { ...gated('X-Manual-Token'), token: secret }
  for (const response of [
    Response.json({ detail: `bad ${secret}` }, { status: 403 }),
    Response.json({ error: { code: 'BAD', message: secret } }, { status: 400 }),
    new Response(secret, { status: 502 }),
  ]) {
    const mock = t.mock.method(globalThis, 'fetch', async () => response)
    await assert.rejects(getArchiveOptions(auth), (error: Error) => !error.message.includes(secret))
    mock.mock.restore()
  }
  for (const response of [
    Response.json({ ...lastPage, total: 1, [secret]: 'unexpected' }),
    Response.json({ ...lastPage, total: 1, echoed: secret }),
    new Response(JSON.stringify({ ...lastPage, total: 1,
      categories: [{ id: 'other', primary: `echo ${secret}`, secondary: '' }] })
      .replace(secret, `\\u${secret.charCodeAt(0).toString(16).padStart(4, '0')}${secret.slice(1)}`)),
  ]) {
    const mock = t.mock.method(globalThis, 'fetch', async () => response)
    await assert.rejects(getArchiveOptions(auth), (error: Error) => !error.message.includes(secret))
    mock.mock.restore()
  }
  assert.equal(requests.length, 0)
})

test('manual failures show recognized codes and local guidance without remote text', async t => {
  const { replies, requests } = setup(t)
  const args = ['lcsc', 'C1', 'a', trusted] as const
  const message = 'remote-only detail'
  for (const [status, code, expected] of [
    [409, 'INGEST_BUSY', /HTTP 409: INGEST_BUSY/],
    [422, 'DOCUMENT_IMPORT_FAILED', /原厂链接/],
    [503, 'DOCUMENT_IMPORT_FAILED', /HTTP 503: DOCUMENT_IMPORT_FAILED，数据源繁忙/],
    [503, 'PROVIDER_RATE_LIMITED', /HTTP 503: PROVIDER_RATE_LIMITED，数据源限流/],
    [503, 'ARCHIVE_RULES_UNAVAILABLE', /ARCHIVE_RULES_UNAVAILABLE/],
    [400, 'OTHER_SERVER_TEXT', /^HTTP 400$/],
  ] as const) {
    replies.push(Response.json({ schema_version: 2, detail: message, error: { code, message } }, { status }))
    await assert.rejects(importProviderDocument(...args), (err: Error) => expected.test(err.message) && !err.message.includes(message))
  }
  assert.equal(requests.length, 6)
})

test('reused LCSC imports allow normalized product numbers without optional pages or warnings', async t => {
  const { replies } = setup(t)
  const reused = versionedImport({ indexed: true })
  replies.push({ ...reused, stored: false })
  assert.equal((await importProviderDocument('lcsc', 'c1', 'a', trusted)).stored, false)
})

test('new-service previews and imports require complete versioned identities and consistent status', async (t) => {
  const { requests, replies } = setup(t)
  const args = ['lcsc', 'C/1', 'a'.repeat(64)] as const
  const auth = { ...gated('X-Manual-Token'), token: 'manual-fixture' }
  const validImport = {
    schema_version: 2, ok: true, provider: 'lcsc', product_id: 'C/1', document_id: 'a'.repeat(64),
    file: '模拟/运放/C1.pdf', stored: true, indexed: false, ingest_started: true,
    sha256: 'b'.repeat(64), bytes: 123, pages: 2, warnings: [],
  }
  replies.push({ schema_version: 2, file: '模拟/运放/C1.pdf', warnings: [], reused: false }, validImport,
    { ...validImport, stored: false, indexed: true, ingest_started: false, pending_indexing: true })
  const preview = await previewProviderDocument(...args, auth)
  assert.equal(preview.schema_version, 2)
  assert.equal((await importProviderDocument(...args, auth)).stored, true)
  assert.equal((await importProviderDocument(...args, auth)).indexed, true)
  const invalidPreviews = [null, {}, { file: 'a.pdf', warnings: [], reused: false },
    { schema_version: 1, file: 'a.pdf', warnings: [], reused: false },
    { schema_version: 2, file: '../other.pdf', warnings: [], reused: false },
    { schema_version: 2, file: 'not-a-pdf.txt', warnings: [], reused: false },
    { schema_version: 2, file: '', warnings: [], reused: false }, { schema_version: 2, file: 'a.pdf', warnings: [1], reused: false },
    { schema_version: 2, file: 'a.pdf', warnings: [], reused: 'false' }, { schema_version: 2, error: { code: 'BAD' }, file: 'a.pdf', warnings: [], reused: false }]
  for (const value of invalidPreviews) {
    replies.push(value)
    await assert.rejects(previewProviderDocument(...args, auth), /预览响应无效/)
  }
  const invalidImports = [null, {}, { ...validImport, ok: false }, { ...validImport, schema_version: 1 },
    { ...validImport, provider: 'other' }, { ...validImport, product_id: 'C2' }, { ...validImport, document_id: 'b'.repeat(64) },
    { ...validImport, stored: undefined }, { ...validImport, indexed: 'false' }, { ...validImport, ingest_started: 1 },
    { ...validImport, file: '/host/file.pdf' }, { ...validImport, bytes: 0 },
    { ...validImport, sha256: 'B'.repeat(64) }, { ...validImport, bytes: 1.5 }, { ...validImport, bytes: -1 },
    { ...validImport, pages: 0 }, { ...validImport, warnings: [1] }, { ...validImport, pending_indexing: true },
    { schema_version: 2, error: { code: 'BAD' }, ...validImport },
  ]
  for (const value of invalidImports) {
    replies.push(value)
    await assert.rejects(importProviderDocument(...args, auth), /导入响应无效/)
  }
  // 旧服务仅在 manual_access 缺省时接受原先的无 schema_version/身份响应。
  replies.push({ file: '模拟/运放/C1.pdf', warnings: [], reused: false },
    { ok: true, file: '模拟/运放/C1.pdf', indexed: false, ingest_started: false, bytes: 123, sha256: 'b'.repeat(64) })
  assert.equal((await previewProviderDocument(...args, token)).file, '模拟/运放/C1.pdf')
  assert.equal((await importProviderDocument(...args, token)).indexed, false)
  assert.equal(requests.length, 3 + invalidPreviews.length + invalidImports.length + 2)
  assert.ok(requests.every(({ init }) => init.method === 'GET' || init.method === 'POST'))
})

test('malformed 200 import responses are not reported as success or automatically retried', async (t) => {
  const { archive, search, requests, replies, messages, select } = productSetup(t)
  const item = await select('C1')
  const count = requests.length
  replies.push({ schema_version: 2, ok: true, provider: 'lcsc', product_id: 'C2', document_id: 'a', file: 'wrong.pdf',
    stored: true, indexed: false, ingest_started: false, sha256: 'b'.repeat(64), bytes: 1 })
  await search.importDocument(item, archive.manualAuth.value)
  assert.equal(requests.length, count + 1)
  assert.equal(search.selected.value?.documents.attachments[0]?.already_imported, undefined)
  assert.match(messages.at(-1)!, /导入失败/)
  assert.ok(messages.every(text => !text.includes('manual-fixture')))
  replies.push({ schema_version: 2, file: 'a.pdf', warnings: [], reused: false })
  await archive.previewDocument(item)
  assert.equal(archive.preview.value?.file, 'a.pdf')
})

test('manufacturer filter keeps exact files and special characters; file keywords support old and current names and aliases', async t => {
  const { requests, replies } = setup(t)
  const entry: FileEntry = { file: 'docs/F.pdf', model_no: 'LM358', c_id: 'C1', category: 'amp', pages: 1, chunks: 2 }
  assert.equal(fileKeywordMatcher(' old ')(entry), false)
  Object.assign(entry, { manufacturer: '原厂', current_manufacturer: '新厂', manufacturer_aliases: ['Old, Inc.', 'AbC'] })
  for (const word of ['原厂', '新厂', 'old, INc.', 'abc', ' F.PDF ', 'lm358', 'c1', ' ']) assert.ok(fileKeywordMatcher(word)(entry), word)
  replies.push({}, {})
  for (const term of ['  厂家+A & B  ', '  ']) {
    await searchDocs('q', 'amp', 5, 'fts', false, 'F', 0, undefined, false, [entry.file], term)
  }
  const [one, two] = requests.map(({ url }) => new URL(url, 'https://example.invalid'))
  assert.equal(one!.pathname, '/api/v2/search')
  assert.equal(one!.searchParams.get('manufacturer'), '厂家+A & B')
  assert.deepEqual(one!.searchParams.getAll('files'), [entry.file])
  assert.equal(two!.searchParams.has('manufacturer'), false)
})


test('non-LCSC archive is driven by its declared capability, not source name', async t => {
  const { scope, requests, replies } = setup(t)
  const noop = () => {}
  const messages = { info: noop, success: noop, warning: noop, error: assert.fail }
  const search = scope.run(() => useProviderSearch(messages))!
  assert.equal(search.provider.value, '')
  search.provider.value = 'oem'
  let allowed = false
  const archive = scope.run(() => useProviderArchive(search, messages, () => allowed))!
  archive.manualToken.value = token
  await archive.loadChoices()
  assert.equal(requests.length, 0)
  allowed = true
  replies.push(config)
  await archive.loadChoices()
  assert.equal(requests.length, 1)
  assert.ok(archive.choices.value?.locations.length)
})

test('explicit source namespaces survive archive draft roundtrip', () => {
  const scoped = structuredClone(config)
  scoped.rules.categories[0]!.catalog_provider = 'oem'
  scoped.rules.overrides[0]!.provider = 'oem'
  scoped.rules.overrides[0]!.product_id = 'CaseSensitive'
  scoped.rules.overrides[0]!.model_no = ''
  assert.deepEqual(archiveRules(archiveForm(scoped.rules), scoped.roots), scoped.rules)
})

test('import correlation uses server canonicalization for opaque other-source IDs', async t => {
  const { requests, replies } = setup(t)
  const auth = { ...gated('X-Manual-Token'), token: 'manual-fixture' }
  replies.push({ ...versionedImport(), provider: 'oem', product_id: 'Canonical', requested_product_id: ' raw ' })
  // The request is not a case-insensitive comparison: the backend explicitly
  // confirms it normalized this exact ID.
  const result = await importProviderDocument('oem', ' raw ', 'a', auth)
  assert.equal(result.product_id, 'Canonical')
  replies.push({ ...versionedImport(), provider: 'oem', product_id: 'canonical', requested_product_id: 'other' })
  await assert.rejects(importProviderDocument('oem', ' raw ', 'a', auth), /导入响应无效/)
  assert.equal(requests.length, 2)
})
