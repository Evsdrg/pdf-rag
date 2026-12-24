import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effectScope, nextTick, reactive } from 'vue'
import { ApiError, parseExactFiles, readPage, searchDocs, searchMessages, searchOptions } from '../src/api.ts'
import { useSearchProfile } from '../src/composables/useSearchProfile.ts'
import { usePageReader } from '../src/composables/usePageReader.ts'

test('automatic and manual searches share a delayed profile probe', async (t) => {
  const pending = Promise.withResolvers<Response>()
  const fetch = t.mock.method(globalThis, 'fetch', () => pending.promise)
  const { canSubmit, ftsOnly } = useSearchProfile()
  const sent: unknown[] = []
  async function submit(signal: AbortSignal) {
    if (await canSubmit(signal)) sent.push(searchOptions('mixed', true, 'policy', false, ftsOnly.value))
  }
  const old = new AbortController()
  const requests = [submit(old.signal), submit(new AbortController().signal), submit(new AbortController().signal)]
  old.abort()
  await flush()
  assert.deepEqual(sent, [])
  pending.resolve(Response.json({ ok: true, index_profile: 'fts_only' }))
  await Promise.all(requests)
  assert.deepEqual(sent, Array(2).fill({ mode: 'fts', rerank: false }))
  assert.equal(fetch.mock.callCount(), 1)
})

test('failed probe defaults to unknown while legacy servers keep full mode', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }))
  const legacy = useSearchProfile()
  await legacy.canSubmit(new AbortController().signal)
  assert.equal(legacy.profile.value, 'full')
  fetch.mock.mockImplementation(async () => { throw new Error('offline') })
  const failed = useSearchProfile()
  await failed.canSubmit(new AbortController().signal)
  assert.equal(failed.ftsOnly.value, true)
})

test('combined degradation notice is not displayed twice with individual warnings', () => {
  const warnings = [{ code: 'A', message: '嵌入失败' }, { code: 'B', message: '重排失败' },
    { code: 'C', message: '型号未确认' }]
  assert.deepEqual(searchMessages({ notice: '嵌入失败; 重排失败', warnings }), ['嵌入失败', '重排失败', '型号未确认'])
  assert.deepEqual(searchMessages({ notice: '其他提示', warnings: [] }), ['其他提示'])
})

const digest = 'a'.repeat(32)
const page = { text: 'first', total_pages: 10, ocr: true, warnings: [{ code: 'ocr', message: 'OCR' }], next_cursor: 'next+1' }
const changed = () => Response.json({ error: { code: 'SOURCE_CHANGED', message: 'changed' } }, { status: 409 })
const flush = () => new Promise<void>((resolve) => setImmediate(resolve))

test('reading without a digest keeps the legacy URL, signal and cache behavior', async (t) => {
  const signal = new AbortController().signal
  const requests: URL[] = []
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    requests.push(new URL(input, 'http://localhost'))
    assert.equal(init.signal, signal)
    assert.equal(init.cache, undefined)
    return Response.json(page)
  })
  await readPage('manual.pdf', 2, signal)
  await readPage('manual.pdf', 2, signal, 'next+1', null)
  assert.equal(requests[0]!.pathname, '/api/v2/page')
  assert.equal(requests[0]!.search, '?file=manual.pdf&page=2')
  assert.equal(requests[1]!.searchParams.get('cursor'), 'next+1')
  assert.equal(requests[1]!.searchParams.has('expected_md5'), false)
})

test('page turns and continuations keep the search digest; a source conflict drops the entire old page', async (t) => {
  const requests: URL[] = []
  const replies = [Response.json(page), Response.json(page), changed()]
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    requests.push(new URL(input, 'http://localhost'))
    assert.equal(init.cache, 'no-store')
    return replies.shift()!
  })
  const scope = effectScope()
  t.after(() => scope.stop())
  const target = reactive({ show: true, file: 'guide+中文.md', page: 3, expectedMd5: digest })
  const reader = scope.run(() => usePageReader(target))!
  await flush()
  assert.equal(reader.content.value?.text, 'first')
  await reader.turn(1)
  assert.equal(reader.warning.value, 'OCR')
  await reader.readMore()
  assert.match(reader.err.value, /源文件已变更.*重新索引.*检索/)
  assert.equal(reader.content.value, null)
  assert.equal(reader.warning.value, undefined)
  await reader.readMore()
  assert.deepEqual(requests.map((url) => url.searchParams.get('page')), ['3', '4', '4'])
  assert.equal(requests[2]!.searchParams.get('cursor'), 'next+1')
  for (const url of requests) {
    assert.equal(url.searchParams.get('file'), target.file)
    assert.equal(url.searchParams.get('expected_md5'), digest)
  }
})

test('switching versions of one hit ignores late errors and closing discards late text', async (t) => {
  const old = Promise.withResolvers<Response>()
  const pending = Promise.withResolvers<Response>()
  const replies = [old.promise, Response.json({ ...page, text: 'new' }), pending.promise]
  const signals: AbortSignal[] = []
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    signals.push(init.signal!)
    return replies.shift()!
  })
  const scope = effectScope()
  t.after(() => scope.stop())
  const target = reactive({ show: true, file: 'same.pdf', page: 1, expectedMd5: digest })
  const reader = scope.run(() => usePageReader(target))!
  target.expectedMd5 = 'b'.repeat(32)
  await flush()
  assert.equal(signals[0]!.aborted, true)
  old.resolve(changed())
  await flush()
  assert.equal(reader.err.value, '')
  assert.equal(reader.content.value?.text, 'new')
  const turn = reader.turn(1)
  target.show = false
  await nextTick()
  pending.resolve(Response.json(page))
  await turn
  assert.equal(signals[2]!.aborted, true)
  assert.equal(reader.content.value, null)
  assert.equal(reader.loading.value, false)
})

test('page errors retain HTTP status and code, and mismatched response digests are rejected', async (t) => {
  const replies = [changed(), Response.json({ error: { code: 'OTHER', message: 'busy' } }, { status: 409 }),
    Response.json({ ...page, source_md5: 'b'.repeat(32) })]
  t.mock.method(globalThis, 'fetch', async () => replies.shift()!)
  await assert.rejects(readPage('x', 1), (e) => e instanceof ApiError && e.code === 'SOURCE_CHANGED' && e.status === 409)
  await assert.rejects(readPage('x', 1), { code: 'OTHER', message: 'busy' })
  await assert.rejects(readPage('x', 1, undefined, '', digest), { code: 'SOURCE_CHANGED' })
})

test('only an omitted files parameter leaves a search unrestricted', () => {
  assert.equal(parseExactFiles(undefined), undefined)
  for (const value of [null, '', '   ', [], [null], '[]', '[""]', 'null', '{}', '[1]']) {
    assert.deepEqual(parseExactFiles(value), [])
  }
  const files = ['external/lcsc/C123/manual.pdf', 'family/ABC+_%中文.pdf']
  assert.deepEqual(parseExactFiles(files[0]), [files[0]])
  assert.deepEqual(parseExactFiles(files), files)
  assert.deepEqual(parseExactFiles(JSON.stringify(files)), files)
})

test('only auto may delegate reranking; explicit overrides and actual strategy survive the round trip', async (t) => {
  const sent: (string | null)[][] = []
  const strategy = { intent: 'model', mode: 'fts', rerank: false }
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const params = new URL(url, 'http://localhost').searchParams
    sent.push([params.get('mode'), params.get('rerank')])
    return Response.json({ results: [], strategy })
  })
  await searchDocs('LM358')
  for (const choice of ['policy', 'on', 'off'] as const) {
    const options = searchOptions('auto', choice === 'off', choice, false)
    const response = await searchDocs('LM358', undefined, 8, options.mode, options.rerank)
    assert.deepEqual(response.strategy, strategy)
  }
  assert.deepEqual(sent, [['mixed', 'true'], ['auto', null], ['auto', 'true'], ['auto', 'false']])
  assert.deepEqual(searchOptions('vector', false, 'on', false), { mode: 'vector', rerank: false })
  for (const mode of ['auto', 'mixed', 'vector', 'fts']) {
    assert.deepEqual(searchOptions(mode, true, 'on', true), { mode: 'fts', rerank: false })
    assert.deepEqual(searchOptions(mode, true, 'on', false, true), { mode: 'fts', rerank: false })
  }
})

test('search defaults structured expansion off and explicitly forwards opt-in', async () => {
  const previous = globalThis.fetch
  const requests: URL[] = []
  const signal = new AbortController().signal
  globalThis.fetch = async (input, init) => {
    requests.push(new URL(String(input), 'http://localhost'))
    assert.equal(init?.signal, signal)
    return new Response(JSON.stringify({
      results: [], structured: { enabled: false, status: 'disabled' },
      timings_ms: { total: 2.7, fts: 0.8 },
      upstream: { embedding_cache_hits: 0, embedding_cache_misses: 0 }, cached: false,
    }))
  }
  try {
    const defaultResponse = await searchDocs('QMC6309', undefined, 5, 'fts', false, undefined, 0, signal)
    await searchDocs('QMC6309', 'sensors', 5, 'fts', false, 'A_1%', 0, signal, true,
      ['external/lcsc/C123/manual.pdf', 'family/C123.pdf'])
    await searchDocs('QMC6309', undefined, 5, 'fts', false, 'A_1%', 0, signal, false, [])
    assert.equal(requests[0].searchParams.has('files'), false)
    assert.deepEqual(requests[2].searchParams.getAll('files'), [''])
    assert.equal(requests[2].searchParams.get('file'), 'A_1%')
    assert.equal(requests[0].searchParams.get('structured'), 'false')
    assert.equal(requests[1].searchParams.get('structured'), 'true')
    assert.equal(requests[1].pathname, '/api/v2/search')
    assert.equal(requests[1].searchParams.get('file'), 'A_1%')
    assert.equal(requests[1].searchParams.get('category'), 'sensors')
    assert.deepEqual(requests[1].searchParams.getAll('files'), [
      'external/lcsc/C123/manual.pdf', 'family/C123.pdf',
    ])
    assert.deepEqual(defaultResponse.timings_ms, { total: 2.7, fts: 0.8 })
    assert.equal(defaultResponse.upstream.embedding_cache_misses, 0)
    assert.equal(defaultResponse.cached, false)
  } finally {
    globalThis.fetch = previous
  }
})
