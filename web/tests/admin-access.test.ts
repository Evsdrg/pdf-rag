import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adminLifecycle, archiveDirectories, getAdminAccess, getArchive, normalizeAdminAccess, syncProviderDocuments } from '../src/api.ts'

test('trusted self-use discovers explicit deployed policy and never sends admin token', async t => {
  const calls: { url: string, init: RequestInit }[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return Response.json(url.endsWith('/admin/access') ? { mode: 'trusted_local', available: true } : { ok: true })
  })
  const access = await getAdminAccess()
  assert.deepEqual(access, { mode: 'trusted_local', available: true })
  await getArchive('', undefined, access)
  await archiveDirectories('', 'default', ['fixture'], true, [], undefined, access)
  await syncProviderDocuments('lcsc', '', access)
  await adminLifecycle('restart', '', access)
  // A stale token from an earlier token-mode page must not be sent.
  await adminLifecycle('shutdown', 'stale-credential', access)
  assert.equal(calls.length, 6)
  for (const call of calls) {
    assert.equal(new Headers(call.init.headers).has('X-Admin-Token'), false)
    assert.equal(call.init.cache, 'no-store')
    assert.equal(call.init.mode, 'same-origin')
    assert.equal(call.init.redirect, 'error')
  }
})

test('invalid mode fails closed, old endpoint preserves token behavior', async t => {
  assert.deepEqual(normalizeAdminAccess({ mode: 'unknown', available: true }), { mode: 'unavailable', available: false })
  const calls: RequestInit[] = []
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    calls.push(init)
    return calls.length === 1 ? new Response('', { status: 404 }) : Response.json({ ok: true })
  })
  const legacy = await getAdminAccess()
  assert.deepEqual(legacy, { mode: 'token', available: true })
  await assert.rejects(adminLifecycle('restart', '', legacy), /ADMIN_TOKEN/)
  await assert.rejects(getArchive('secret', undefined, { mode: 'unavailable', available: false }), /管理功能不可用/)
  await adminLifecycle('shutdown', 'fixture-token', legacy)
  assert.equal(calls.length, 2)
  assert.equal(new Headers(calls[1]!.headers).get('X-Admin-Token'), 'fixture-token')
})
