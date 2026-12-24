import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coveragePercentage, ingestFinishedSince, ingestSummary, vectorSummary } from '../src/indexHealth.ts'

test('physical vector partitions are not necessarily selected by the current configuration', () => {
  const part = { table: 'vec_probe', rows: 123, indices: ['vector_idx'] }
  assert.equal(vectorSummary(null), '不可用')
  assert.equal(vectorSummary([part]), '1 个分区 · 索引就绪')
  assert.equal(vectorSummary([{ ...part, selected: false }]), '1 个分区 · 未选中任何分区')
  assert.equal(vectorSummary([{ ...part, selected: true }, { ...part, indices: [], selected: false }]),
    '已选 1 / 2 · 索引就绪')
})

test('small vector partitions intentionally use exact search; missing acceleration stays visible', () => {
  const small = { table: 'vec_small', rows: 209, indices: [], index_state: 'exact' as const }
  assert.equal(vectorSummary([small]), '1 个分区 · 小库精确扫描')
  assert.equal(vectorSummary([small, { ...small, rows: 4096, index_state: 'missing' }]),
    '2 个分区 · 小库精确扫描 / 有待建索引')
  assert.equal(vectorSummary([{ ...small, rows: 0, index_state: 'empty' }]), '1 个分区 · 空分区')
  // FTS-only 按契约没有向量分区，不是“不可用”。
  assert.equal(vectorSummary([], 'fts_only'), '未启用（FTS-only）')
  assert.equal(vectorSummary(null, 'full'), '不可用')
})

test('ingest results distinguish actual writes from finished extraction and embedding attempts', () => {
  const progress = { extract: { done: 5, total: 5 }, embed: { done: 4, total: 4 }, total_files: 5 }
  const partial = ingestSummary({ ...progress, phase: 'partial', done: 2, removed: 1, error_count: 3, errors: ['example'] })
  assert.deepEqual(partial, { type: 'warning', label: '部分成功', running: false, files: '2 / 5', errors: 3 })
  const failed = ingestSummary({ ...progress, phase: 'failed', done: 0, error_count: 0, skipped: ['scan.pdf'] })
  assert.equal(failed.type, 'error')
  assert.equal(failed.files, '0 / 5')
  assert.equal(failed.running, false)
  assert.equal(ingestSummary({ ...progress, phase: 'indexing' }).running, true)
  assert.equal(ingestSummary({ phase: 'done', done: 0, total_files: 0, removed: 1 }).type, 'success')
  assert.notEqual(ingestSummary({ phase: 'done', errors: ['failed'] }).type, 'success')
  assert.notEqual(ingestSummary({ phase: 'done', done: 1, total_files: 2 }).type, 'success')
})

test('history and health use added for successes and never assume missing outcomes mean success', () => {
  const entry = { time: 'now', added: 1, removed: 0, chunks: 3, elapsed: 1, skipped: [] }
  assert.equal(ingestSummary(entry).type, 'default')
  assert.equal(ingestSummary(entry).files, '1 / -')
  assert.equal(ingestSummary({ ...entry, status: 'failed', added: 0, error_count: 1 }).type, 'error')
  const last = ingestSummary({ ...entry, status: 'partial', total_files: 2, error_count: 0,
    skipped: 1, skipped_examples: ['scan.pdf'] })
  assert.equal(last.type, 'warning')
  assert.equal(last.files, '1 / 2')
  assert.equal(last.errors, 0)
  assert.equal(ingestSummary({ ...entry, status: 'done', total_files: 1 }).type, 'success')
})

test('partial source coverage never rounds up to 100 percent', () => {
  assert.equal(coveragePercentage({ source_status: 'ok', source_files: 386, indexed_files: 385 }), 99.7)
  assert.equal(coveragePercentage({ source_status: 'ok', source_files: 2, indexed_files: 2 }), 100)
})

test('unavailable source inventory means unknown coverage rather than 100 percent', () => {
  assert.equal(coveragePercentage({ source_status: 'unavailable', source_files: null, indexed_files: 385 }), null)
  assert.equal(coveragePercentage({ source_status: 'ok', source_files: null, indexed_files: 385 }), null)
})

test('a new ingest completion marker triggers a health refresh, repeat polls do not', () => {
  assert.equal(ingestFinishedSince('2026-11-10T10:00:00', '2026-11-10T10:05:00'), true)
  assert.equal(ingestFinishedSince('2026-11-10T10:05:00', '2026-11-10T10:05:00'), false)
  // 运行中/空状态不写 finished_at,不能当成新入库。
  assert.equal(ingestFinishedSince('2026-11-10T10:00:00', undefined), false)
  // 基线还没有完成记录时,第一次真实完成应当刷新。
  assert.equal(ingestFinishedSince(undefined, '2026-11-10T10:05:00'), true)
})

test('orphaned index entries cannot cover newly added source documents', () => {
  assert.equal(coveragePercentage({
    source_status: 'ok', source_files: 10, indexed_files: 10,
    unindexed_files: 3, missing_source_files: 3,
  }), 70)
  assert.equal(coveragePercentage({ source_status: 'ok', source_files: 0, indexed_files: 0, unindexed_files: 0 }), null)
})

test('recorded running state can be interrupted or preparing based on backend process state', () => {
  const interrupted = ingestSummary({ phase: 'indexing', task_active: false })
  assert.equal(interrupted.running, false)
  assert.equal(interrupted.label, '中断')
  const preparing = ingestSummary({ phase: 'done', done: 3, total_files: 3, task_active: true })
  assert.equal(preparing.running, true)
  assert.equal(preparing.files, '- / -')
})
