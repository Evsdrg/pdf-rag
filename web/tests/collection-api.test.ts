import assert from 'node:assert/strict'
import { test } from 'node:test'
import { locatorLabel, queryParams, readCollectionBlock, searchCollection } from '../src/collectionApi.ts'
import type { BooksHit, BooksLocator } from '../src/collectionApi.ts'

const semantic: BooksLocator = {
  format: 'epub', page_basis: 'spine', spine_index: 4, block_index: 3,
  member: 'chapter.xhtml', fragment: 'section1', normalized_start: 0, normalized_end: 10,
  text_sha256: 't', source_sha256: 's',
}
test('query filters preserve category segment identity and explicit unclassified', () => {
  const q = new URLSearchParams(queryParams({ source: 'local', category: ['A/B', '中 文'], root_id: undefined }))
  assert.deepEqual(q.getAll('category'), ['A/B', '中 文'])
  assert.equal(q.has('root_id'), false)
  assert.deepEqual(new URLSearchParams(queryParams({ category: [] })).getAll('category'), [''])
})
test('PDF only physical page, EPUB/HTML/TXT/Markdown semantic locator', () => {
  assert.equal(locatorLabel({ ...semantic, format: 'pdf', page_basis: 'physical', physical_page: 7 }), 'PDF 物理第 7 页 · 块 3')
  assert.match(locatorLabel(semantic), /EPUB 阅读顺序 4/)
  assert.doesNotMatch(locatorLabel(semantic), /页/)
  assert.match(locatorLabel({ ...semantic, format: 'txt' }), /文本段 4/)
})

const sample = {
  collection: 'book', doc_id: 'd', block_id: 'b', version_id: 'v',
  source_sha256: 's', locator: semantic,
} as BooksHit

test('explicit quantity constraint goes to backend, without a path or model parameter', async () => {
  const oldFetch = globalThis.fetch
  try {
    globalThis.fetch = async (url, init) => {
      const page = new URL(String(url), 'http://localhost')
      assert.equal(page.pathname, '/api/collections/book/search')
      assert.equal(page.searchParams.get('value'), '3.30')
      assert.equal(page.searchParams.get('unit'), 'mV')
      assert.equal(page.searchParams.get('mode'), 'quantity')
      assert.equal(page.searchParams.has('registry'), false)
      assert.equal(page.searchParams.has('rerank'), false)
      assert.equal(init?.redirect, 'error')
      return Response.json({ schema_version: 1, matches: [], unknown: [] })
    }
    await searchCollection('book', { query: 'voltage', mode: 'quantity', quantity: {
      concept: 'voltage', op: 'eq', value: '3.30', unit: 'mV',
    } })
  } finally {
    globalThis.fetch = oldFetch
  }
})
test('version-pinned read rejects mismatched and unverified responses', async () => {
  const oldFetch = globalThis.fetch
  try {
    globalThis.fetch = async url => {
      const page = new URL(String(url), 'http://localhost')
      assert.equal(page.searchParams.get('expected_version'), 'v')
      assert.equal(page.searchParams.get('doc_id'), 'd')
      assert.equal(page.searchParams.get('block_id'), 'b')
      return Response.json({ schema_version: 1, ...sample, source_status: 'stat_match_unverified' })
    }
    await assert.rejects(readCollectionBlock('book', sample), /证据回读身份不一致/)
    globalThis.fetch = async () => Response.json({
      schema_version: 1, ...sample, version_id: 'new', source_status: 'locator_verified',
    })
    await assert.rejects(readCollectionBlock('book', sample), /证据回读身份不一致/)
    globalThis.fetch = async () => Response.json({
      schema_version: 1, ...sample, source_status: 'locator_verified', text: 'evidence',
    })
    assert.equal((await readCollectionBlock('book', sample)).text, 'evidence')
  } finally {
    globalThis.fetch = oldFetch
  }
})
