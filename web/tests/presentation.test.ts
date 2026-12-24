import test from 'node:test'
import assert from 'node:assert/strict'
import { categoryTop, chartValues, metricBucketsText } from '../src/components/ui/chartModel.ts'
import { stableHistoryRows } from '../src/components/ui/presentation.ts'

test('chart values preserve measured zero and unknown gaps, never invent negative or nonfinite data',()=>{
  assert.deepEqual(chartValues([0,2,null,-1,Infinity],7),[0,2,null,null,null,null,null])
  assert.deepEqual(chartValues([1,2,3],2),[1,2])
})
test('category chart ranks by actual chunks and includes the exact remainder',()=>{
  const rows=[{name:'small',chunks:1},{name:'big',chunks:10},{name:'middle',chunks:5}]
  const result=categoryTop(rows,2)
  assert.deepEqual(result.rows.map(r=>[r.name,r.chunks]),[['big',10],['middle',5],['其余 1 类',1]])
  assert.equal(result.total,16)
  assert.equal(result.valid,3)
  assert.equal(rows[0]?.name,'small')
  assert.equal(categoryTop([{name:'empty',chunks:0}]).total,0)
})
test('recent history has unique row identities even on repeated time and duplicated records',()=>{
  const old={time:'2026-12-24 10:00:00',added:1}, recent={time:'2026-12-24 10:00:00',added:2}
  const a=stableHistoryRows([old,old,recent])
  assert.equal(new Set(a.map(x=>x.rowKey)).size,3)
  assert.deepEqual(a.map(x=>x.added),[2,1,1])
  assert.equal(stableHistoryRows([old,old,recent,{...recent,added:3}])[1]?.rowKey,a[0]?.rowKey)
})
test('bucket time uses full local date and supports a separate daily label',()=>{
  assert.match(metricBucketsText(1766563200,3600,true),/\d+[:：]\d+/)
  assert.doesNotMatch(metricBucketsText(1766563200,86400),/[:：]/)
})
