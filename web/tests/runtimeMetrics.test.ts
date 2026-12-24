import assert from 'node:assert/strict'
import test from 'node:test'
import { chartCeiling, milliseconds, numberLabel, seriesGeometry } from '../src/runtimeApi.ts'

test('null buckets break lines and never invent a zero', () => {
  const series = seriesGeometry([1, 3, null, 2, null], 4, 100, 40)
  assert.equal(series.paths.length, 2)
  assert.equal(series.points.length, 3)
  assert.deepEqual(series.points.map(p => p.i), [0, 1, 3])
  assert.equal(series.paths[1], 'M75.00 20.00')
  assert.deepEqual(seriesGeometry([null, null], 1, 100, 40).points, [])
})
test('zero is a real observation; unknown numbers remain visibly missing', () => {
  assert.equal(seriesGeometry([0], 1, 100, 40).points[0]?.y, 40)
  assert.equal(chartCeiling([[null, 0], [null]]), 1)
  assert.equal(chartCeiling([[null, 3.2], [9.9]]), 10)
  assert.equal(numberLabel(null), '—')
  assert.equal(milliseconds(null), '—')
  assert.equal(milliseconds(0), '0 ms')
})
