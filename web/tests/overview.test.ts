import assert from 'node:assert/strict'
import test from 'node:test'
import { formatBytes, formatCount, getOverview, percentage, formatPercent, documentMix, coveragePercent, storageComparison } from '../src/overviewApi.ts'

test('overview formats unknown/partial and zero without conflating them', () => {
  assert.equal(formatCount(null), '未知')
  assert.equal(formatCount(0), '0')
  assert.equal(formatCount(20, 'partial'), '≥ 20')
  assert.equal(formatCount(0, 'unavailable'), '未知')
  assert.equal(formatBytes(null), '未知')
  assert.equal(formatBytes(0), '0 B')
  assert.equal(formatBytes(1024), '1 KiB')
})

test('overview only requests local fixed endpoint and supports abort, rejects wrong schema', async () => {
  const original = globalThis.fetch
  const ctl = new AbortController()
  try {
    globalThis.fetch = (async (url, options) => {
      assert.equal(url, '/api/overview')
      assert.equal(options?.signal, ctl.signal)
      assert.equal(options?.cache, 'no-store')
      return new Response(JSON.stringify({ schema_version: 99 }))
    }) as typeof fetch
    await assert.rejects(getOverview(ctl.signal), /不支持/)
  } finally {
    globalThis.fetch = original
  }
})

test('overview charts use complete counts, never partial/unknown totals', () => {
  const source = { status: 'complete' as const, files: 100, pdf: 80, markdown: 20 }
  assert.equal(documentMix(source), 80)
  assert.equal(documentMix({ ...source, status: 'partial' }), null)
  assert.equal(documentMix({ ...source, markdown: 19 }), null)
  assert.equal(documentMix({ status: 'complete', files: 0, pdf: 0, markdown: 0 }), null)
  assert.equal(percentage(0, 100), 0)
  assert.equal(percentage(10, 0), null)
  assert.equal(percentage(11, 10), null)
  assert.equal(percentage(null, 10), null)
  assert.equal(formatPercent(99.999), '>99.9%')
  assert.equal(formatPercent(100), '100%')
  const snapshot = { source, indexed: { ...source, files: 104 }, unindexed_files: 3 } as Parameters<typeof coveragePercent>[0]
  assert.equal(coveragePercent(snapshot), 97)
  assert.equal(coveragePercent({ ...snapshot, unindexed_files: null }), null)
  assert.equal(coveragePercent({ ...snapshot, indexed: { ...snapshot.indexed, status: 'partial' } }), null)
})

test('logical storage bars share a scale, do not add volumes or misrepresent lower bounds', () => {
  const storage = { source: { status: 'complete' as const, logical_bytes: 200 }, index: { status: 'complete' as const, logical_bytes: 100 }, volumes: [], volumes_complete: true }
  assert.deepEqual(storageComparison(storage), { source: 100, index: 50 })
  assert.equal(storageComparison({ ...storage, index: { ...storage.index, status: 'partial' } }), null)
  assert.equal(storageComparison({ ...storage, source: { ...storage.source, logical_bytes: null } }), null)
  assert.equal(storageComparison({ ...storage, source: { ...storage.source, logical_bytes: 0 }, index: { ...storage.index, logical_bytes: 0 } }), null)
})
