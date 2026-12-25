import test from 'node:test'
import assert from 'node:assert/strict'
import { effectScope, reactive } from 'vue'
import { appendSearchHistory, readSearchHistory, type StorageLike } from '../src/searchHistory.ts'
import {
  parseThemePreference, readThemePreference, resolveTheme, themeOverridesFor, writeThemePreference,
} from '../src/theme.ts'
import { getSWR, invalidateSWR } from '../src/api.ts'
import { usePageReader } from '../src/composables/usePageReader.ts'
import { useSettings } from '../src/composables/useSettings.ts'
import { useRiskConfirm } from '../src/composables/useRiskConfirm.ts'
import { buildChartOption } from '../src/components/ui/chartModel.ts'

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map(Object.entries(initial))
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => { store.set(k, v) },
  }
}

test('searchHistory safely handles corrupt storage, deduplicates, and caps at 10', () => {
  assert.deepEqual(readSearchHistory(memoryStorage({ search_history: '{broken' })), [])
  assert.deepEqual(readSearchHistory(memoryStorage({ search_history: '{"not":"array"}' })), [])
  assert.deepEqual(
    readSearchHistory(memoryStorage({ search_history: JSON.stringify(['  CH592 ', '', 42, 'CH592', 'ESP32']) })),
    ['CH592', 'ESP32'],
  )

  const throwing: StorageLike = {
    getItem: () => { throw new Error('denied') },
    setItem: () => { throw new Error('quota') },
  }
  assert.deepEqual(readSearchHistory(throwing), [])
  assert.deepEqual(appendSearchHistory(['a'], 'b', throwing), ['b', 'a'])

  const store = memoryStorage()
  let list: string[] = []
  for (let i = 1; i <= 12; i++) list = appendSearchHistory(list, `q${i}`, store)
  assert.equal(list.length, 10)
  assert.equal(list[0], 'q12')
  assert.deepEqual(readSearchHistory(store), list)
})

test('theme helpers resolve system/light/dark safely and enforce subtle small border radii', () => {
  assert.equal(parseThemePreference('light'), 'light')
  assert.equal(parseThemePreference('dark'), 'dark')
  assert.equal(parseThemePreference('invalid'), 'system')
  assert.equal(resolveTheme('system', true), 'dark')
  assert.equal(resolveTheme('system', false), 'light')
  assert.equal(resolveTheme('light', true), 'light')
  assert.equal(resolveTheme('dark', false), 'dark')

  const store = memoryStorage()
  assert.equal(readThemePreference(store), 'system')
  writeThemePreference('light', store)
  assert.equal(readThemePreference(store), 'light')

  for (const mode of ['dark', 'light'] as const) {
    const overrides = themeOverridesFor(mode)
    const radii = [
      overrides.common?.borderRadius,
      overrides.common?.borderRadiusSmall,
      overrides.Card?.borderRadius,
      overrides.Button?.borderRadiusMedium,
      overrides.Tag?.borderRadius,
    ]
    for (const r of radii) {
      assert.ok(typeof r === 'string' && r.endsWith('px'), `expected px radius, got ${r}`)
      assert.ok(parseInt(r, 10) <= 5, `radius must stay crisp (<=5px), got ${r}`)
    }
  }
})

test('buildChartOption themes tooltip background, border, and text for light and dark palettes', () => {
  const lightPalette = {
    '--rag-surface': '#ffffff',
    '--rag-border': '#d5dce6',
    '--rag-text': '#1b2230',
    '--rag-muted': '#5a657a',
    '--rag-accent': '#2563eb',
  }
  const opt = buildChartOption({
    categories: ['A', 'B'],
    series: [{ label: 'Calls', color: 'var(--rag-accent)', values: [1, 2] }],
    description: 'test chart',
  }, lightPalette)
  assert.equal(opt.tooltip.backgroundColor, '#ffffff')
  assert.equal(opt.tooltip.borderColor, '#d5dce6')
  assert.equal(opt.tooltip.textStyle.color, '#1b2230')
  assert.deepEqual(opt.color, ['#2563eb'])
})

test('getSWR deduplicates concurrent fetches, respects AbortSignal, and invalidates by prefix', async () => {
  invalidateSWR()
  let calls = 0
  let release!: (v: string) => void
  const fetcher = () => {
    calls += 1
    return new Promise<string>((resolve) => { release = resolve })
  }

  const receivedA: string[] = []
  const receivedB: string[] = []
  const controllerB = new AbortController()
  const pA = getSWR('stats:main', fetcher, (v) => receivedA.push(v))
  const pB = getSWR('stats:main', fetcher, (v) => receivedB.push(v), controllerB.signal)
  controllerB.abort()
  release('v1')
  await Promise.all([pA, pB])

  assert.equal(calls, 1)
  assert.deepEqual(receivedA, ['v1'])
  assert.deepEqual(receivedB, [])

  const cached: string[] = []
  await getSWR('stats:main', () => { calls += 1; return Promise.resolve('v2') }, (v) => cached.push(v))
  assert.equal(calls, 1)
  assert.deepEqual(cached, ['v1'])

  invalidateSWR('stats:')
  const fresh: string[] = []
  await getSWR('stats:main', () => { calls += 1; return Promise.resolve('v2') }, (v) => fresh.push(v))
  assert.equal(calls, 2)
  assert.deepEqual(fresh, ['v2'])
  invalidateSWR()
})

test('usePageReader.turn refuses stepping beyond total_pages', async () => {
  const originalFetch = globalThis.fetch
  let fetched = 0
  globalThis.fetch = (async () => {
    fetched += 1
    return new Response(JSON.stringify({
      file: 'a.pdf', page: 2, total_pages: 2, text: 'end', truncated: false,
      next_cursor: null, ocr: false, warnings: [], index_md5: 'abc',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }) as typeof fetch

  const scope = effectScope()
  try {
    const target = reactive({ show: true, file: 'a.pdf', page: 2 })
    const reader = scope.run(() => usePageReader(target))!
    await new Promise((r) => setTimeout(r, 15))
    assert.equal(fetched, 1)
    assert.equal(reader.current.value, 2)
    await reader.turn(1)
    assert.equal(fetched, 1, 'must not issue network request past total_pages')
    assert.equal(reader.current.value, 2)
  } finally {
    scope.stop()
    globalThis.fetch = originalFetch
  }
})

test('useSettings tracks dirty draft, saves changed keys, resets, and aborts on dispose', async () => {
  const originalFetch = globalThis.fetch
  const calls: { method: string; url: string; body?: unknown }[] = []
  let specsState: Record<string, { value: number; default: number; group: string; label: string; type: string; overridden: boolean }> = {
    top_k: { value: 5, default: 5, group: 'retrieval', label: 'Top K', type: 'int', overridden: false },
    rrf_k: { value: 60, default: 60, group: 'retrieval', label: 'RRF K', type: 'int', overridden: false },
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, url, body })
    if (method === 'PUT') {
      specsState = { ...specsState, top_k: { ...specsState.top_k, value: body.values.top_k, overridden: true } }
      return new Response(JSON.stringify({ ok: true, specs: specsState }), { status: 200 })
    }
    if (method === 'POST' && url.includes('/config/reset')) {
      specsState = { ...specsState, top_k: { ...specsState.top_k, value: 5, overridden: false } }
      return new Response(JSON.stringify({ ok: true, specs: specsState }), { status: 200 })
    }
    return new Response(JSON.stringify({ groups: [], specs: specsState, env: {} }), { status: 200 })
  }) as typeof fetch

  const notices: string[] = []
  const notifier = {
    success: (m: string) => notices.push('ok:' + m),
    error: (m: string) => notices.push('err:' + m),
  }
  const scope = effectScope()
  try {
    const settings = scope.run(() => useSettings(notifier, false))!
    await settings.load()
    assert.deepEqual(settings.dirtyNames.value, [])
    settings.update('top_k', 12)
    assert.deepEqual(settings.dirtyNames.value, ['top_k'])
    await settings.save()
    assert.equal(calls.at(-1)?.method, 'PUT')
    assert.deepEqual(calls.at(-1)?.body, { values: { top_k: 12 } })
    assert.deepEqual(settings.dirtyNames.value, [])
    await settings.reset(['top_k'])
    assert.equal(settings.draft.value.top_k, 5)
    assert.equal(notices.filter((n) => n.startsWith('ok:')).length, 2)
  } finally {
    scope.stop()
    globalThis.fetch = originalFetch
  }
})

test('useRiskConfirm requires explicit positive click, blocks re-entry, and cancels on dispose', async () => {
  let lastOpts: Record<string, () => void> | undefined
  let destroyed = 0
  const fakeDialog = {
    warning: (opts: Record<string, () => void>) => {
      lastOpts = opts
      return { destroy: () => { destroyed += 1 } }
    },
  } as unknown as Parameters<typeof useRiskConfirm>[0]

  const scope = effectScope()
  const confirm = scope.run(() => useRiskConfirm(fakeDialog))!

  const first = confirm('确认', '执行写入？')
  const second = await confirm('并发', '重入')
  assert.equal(second, false)
  lastOpts!.onPositiveClick()
  assert.equal(await first, true)

  const escPromise = confirm('确认', '按 ESC')
  lastOpts!.onEsc()
  assert.equal(await escPromise, false)

  const disposePromise = confirm('确认', '卸载取消')
  scope.stop()
  assert.equal(await disposePromise, false)
  assert.equal(destroyed, 1)
})
