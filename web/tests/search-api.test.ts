import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseExactFiles, searchDocs } from '../src/api.ts'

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
