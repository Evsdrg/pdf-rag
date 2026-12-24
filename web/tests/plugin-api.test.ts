import assert from 'node:assert/strict'
import { test } from 'node:test'
import { capabilityLabel, getPluginCatalog, safePluginWebsite } from '../src/pluginApi.ts'

test('plugin catalog uses only the same-origin metadata endpoint and no live probe', async () => {
  const oldFetch = globalThis.fetch
  const controller = new AbortController()
  const calls: string[] = []
  try {
    globalThis.fetch = async (url, init) => {
      calls.push(String(url))
      assert.equal(init?.cache, 'no-store')
      assert.equal(init?.redirect, 'error')
      assert.equal(init?.signal, controller.signal)
      assert.equal(init?.headers, undefined)
      return Response.json({ schema_version: 2, plugins: [{
        name: 'example', display_name: 'Example', enabled: false, capabilities: ['search'],
        website: 'https://example.invalid/', description: null, enabled_setting: null, budgets: [],
      }] })
    }
    const catalog = await getPluginCatalog(controller.signal)
    assert.equal(catalog.plugins.length, 1)
    assert.equal(catalog.plugins[0]?.name, 'example')
    assert.equal(catalog.plugins[0]?.enabled, false)
    assert.deepEqual(calls, ['/api/providers/plugins'])
  } finally {
    globalThis.fetch = oldFetch
  }
})

test('catalog rejects old schema and reports HTTP failure', async () => {
  const oldFetch = globalThis.fetch
  try {
    globalThis.fetch = async () => Response.json({ schema_version: 1, plugins: [] })
    await assert.rejects(getPluginCatalog(), /版本/)
    globalThis.fetch = async () => Response.json({ detail: 'error' }, { status: 503 })
    await assert.rejects(getPluginCatalog(), /503/)
  } finally {
    globalThis.fetch = oldFetch
  }
})

test('capabilities and website are based on metadata, not predetermined LCSC cards or unsafe URLs', () => {
  assert.equal(capabilityLabel('archive'), '手册归档')
  assert.equal(capabilityLabel('future_capability'), 'future_capability')
  assert.equal(capabilityLabel('constructor'), 'constructor')
  assert.equal(safePluginWebsite('https://example.invalid/path'), 'https://example.invalid/path')
  assert.equal(safePluginWebsite('javascript:alert(1)'), null)
  assert.equal(safePluginWebsite('https://user:secret@example.invalid/'), null)
  assert.equal(safePluginWebsite('https://example.invalid/?token=secret'), null)
  assert.equal(safePluginWebsite(null), null)
})
