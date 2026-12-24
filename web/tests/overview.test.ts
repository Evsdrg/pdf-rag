import assert from 'node:assert/strict'
import test from 'node:test'
import { formatBytes, formatCount, getOverview } from '../src/overviewApi.ts'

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
