export interface RagSeries {
  label: string
  color: string
  values: readonly (number | null)[]
}
export function chartValues(values: readonly (number | null)[], count: number): (number | null)[] {
  return Array.from({length: count}, (_, i) => {
    const v = values[i]
    return v != null && Number.isFinite(v) && v >= 0 ? v : null
  })
}
export function metricBucketsText(start: number, seconds: number, detailed = false): string {
  if (!Number.isFinite(start)) return '未知'
  return new Intl.DateTimeFormat('zh-CN', {
    month:'numeric', day:'numeric', ...(seconds < 86400 || detailed ? { hour:'2-digit', minute:'2-digit' } : {}), hour12:false
  }).format(new Date(start * 1000))
}
export function categoryTop(items: readonly {name:string;chunks:number}[], limit=12) {
  const rows = items.filter(x=>Number.isFinite(x.chunks)&&x.chunks>=0).slice().sort((a,b)=>b.chunks-a.chunks||a.name.localeCompare(b.name,'zh-CN'))
  const total = rows.reduce((sum,r)=>sum+r.chunks,0)
  const top = rows.slice(0,limit)
  const rest = rows.slice(limit)
  const out = top.map(x=>({...x,key:'cat:'+x.name}))
  if(rest.length) out.push({name:`其余 ${rest.length} 类`,chunks:rest.reduce((sum,r)=>sum+r.chunks,0),key:'rest'})
  return {rows:out,total,valid:rows.length}
}

/** The business chart contract excludes renderer choice, network requests and
 * ECharts instance lifecycle. The adapter maps to this engine at one boundary. */
export interface RagChartSpec {
  categories: string[]
  series: RagSeries[]
  kind?: 'line'|'bar'|'horizontal-bar'
  stacked?: boolean
  unit?: string
  description: string
  incompleteLast?: boolean
  showLegend?: boolean
}
export function buildChartOption(spec: RagChartSpec, palette: Record<string,string> = {}) {
  const colorOf = (value:string) => value.startsWith('var(') ? palette[value.slice(4,-1)] || '#89b4fa' : value
  const horizontal = spec.kind === 'horizontal-bar'
  const legend = spec.showLegend !== false
  const muted = palette['--rag-muted'] || '#acb2c4'
  const surface = palette['--rag-surface'] || '#1e1e2c'
  const border = palette['--rag-border'] || '#38394b'
  const text = palette['--rag-text'] || '#e2e6f1'
  const fmt = (v:unknown) => typeof v === 'number' && Number.isFinite(v)
    ? v.toLocaleString('zh-CN',{maximumFractionDigits:2})+(spec.unit||'') : '未知'
  const categories=spec.categories.map((s,i)=>spec.incompleteLast&&i===spec.categories.length-1?s+'（进行中）':s)
  const categoryAxis={type:'category' as const,data:categories,axisLabel:{hideOverlap:true,color:muted,overflow:'truncate' as const,width:horizontal?90:undefined},inverse:horizontal}
  const numericAxis={type:'value' as const,min:0,minInterval:spec.unit?undefined:1,axisLabel:{color:muted,formatter:(v:number)=>fmt(v)},splitLine:{lineStyle:{color:border,type:'dashed' as const}}}
  return {
    animation:false,aria:{enabled:true,label:{description:spec.description}},color:spec.series.map(s=>colorOf(s.color)),
    tooltip:{trigger:'axis' as const, renderMode:'richText' as const, confine:true, backgroundColor:surface, borderColor:border, textStyle:{color:text}, valueFormatter:fmt},
    legend:{show:legend,top:0,textStyle:{color:muted}},
    grid:{left:8,right:10,top:legend?36:14,bottom:10,containLabel:true},
    xAxis:horizontal?numericAxis:categoryAxis,yAxis:horizontal?categoryAxis:numericAxis,
    series:spec.series.map(s=>{
      const common={id:s.label,name:s.label,data:chartValues(s.values,spec.categories.length),itemStyle:{color:colorOf(s.color)}}
      return !spec.kind||spec.kind==='line'
        ? {...common,type:'line' as const,showSymbol:true,connectNulls:false}
        : {...common,type:'bar' as const,stack:spec.stacked?'total':undefined,barMaxWidth:20}
    })
  }
}
