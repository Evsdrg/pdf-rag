import assert from 'node:assert/strict'
import test from 'node:test'
import { milliseconds, numberLabel } from '../src/runtimeApi.ts'
import { buildChartOption } from '../src/components/ui/chartModel.ts'

test('null buckets break lines and never invent a zero', () => {
  const option = buildChartOption({categories:['1','2','3','4','5'],series:[{label:'测试',color:'#123456',values:[1,3,null,2,null]}],description:'测试'})
  assert.deepEqual(option.series[0]?.data,[1,3,null,2,null])
  assert.equal(option.series[0]?.type,'line')
  assert.equal(option.series[0]?.connectNulls,false)
  const allNull=buildChartOption({categories:['1','2'],series:[{label:'测试',color:'#123456',values:[null,null]}],description:'测试'})
  assert.deepEqual(allNull.series[0]?.data,[null,null])
})
test('zero is a real observation; unknown numbers remain visibly missing', () => {
  const option = buildChartOption({categories:['1'],series:[{label:'测试',color:'#123456',values:[0]}],description:'测试',incompleteLast:true})
  assert.deepEqual(option.series[0]?.data,[0])
  assert.deepEqual(option.xAxis.data,['1（进行中）'])
  assert.equal(option.yAxis.min,0)
  assert.equal(numberLabel(null), '—')
  assert.equal(milliseconds(null), '—')
  assert.equal(milliseconds(0), '0 ms')
  assert.equal(option.tooltip.valueFormatter(null),'未知')
  assert.equal(option.tooltip.valueFormatter(0),'0')
})
