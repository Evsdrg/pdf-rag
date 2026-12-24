import{A as e,Bt as t,C as n,Ft as r,O as i,Pt as a,Rt as o,S as s,T as c,Wt as l,dn as u,dt as d,ln as f,nn as p,ut as m,w as h}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{c as g}from"./Popover-CLf0UyIH.js";import{i as _}from"./index-DPDOUZEf.js";var v={success:u(n,null),error:u(c,null),warning:u(s,null),info:u(h,null)},y=f({name:`ProgressCircle`,props:{clsPrefix:{type:String,required:!0},status:{type:String,required:!0},strokeWidth:{type:Number,required:!0},fillColor:[String,Object],railColor:String,railStyle:[String,Object],percentage:{type:Number,default:0},offsetDegree:{type:Number,default:0},showIndicator:{type:Boolean,required:!0},indicatorTextColor:String,unit:String,viewBoxWidth:{type:Number,required:!0},gapDegree:{type:Number,required:!0},gapOffsetDegree:{type:Number,default:0}},setup(e,{slots:t}){let n=p(()=>{let t=`gradient`,{fillColor:n}=e;return typeof n==`object`?`${t}-${l(JSON.stringify(n))}`:t});function r(t,r,i,a){let{gapDegree:o,viewBoxWidth:s,strokeWidth:c}=e,l=50+c/2,u=`M ${l},${l} m 0,50
      a 50,50 0 1 1 0,-100
      a 50,50 0 1 1 0,100`,d=Math.PI*2*50;return{pathString:u,pathStyle:{stroke:a===`rail`?i:typeof e.fillColor==`object`?`url(#${n.value})`:i,strokeDasharray:`${Math.min(t,100)/100*(d-o)}px ${s*8}px`,strokeDashoffset:`-${o/2}px`,transformOrigin:r?`center`:void 0,transform:r?`rotate(${r}deg)`:void 0}}}let a=()=>{let t=typeof e.fillColor==`object`,r=t?e.fillColor.stops[0]:``,i=t?e.fillColor.stops[1]:``;return t&&u(`defs`,null,u(`linearGradient`,{id:n.value,x1:`0%`,y1:`100%`,x2:`100%`,y2:`0%`},u(`stop`,{offset:`0%`,"stop-color":r}),u(`stop`,{offset:`100%`,"stop-color":i})))};return()=>{let{fillColor:n,railColor:o,strokeWidth:s,offsetDegree:c,status:l,percentage:d,showIndicator:f,indicatorTextColor:p,unit:m,gapOffsetDegree:h,clsPrefix:g}=e,{pathString:_,pathStyle:y}=r(100,0,o,`rail`),{pathString:b,pathStyle:x}=r(d,c,n,`fill`),S=100+s;return u(`div`,{class:`${g}-progress-content`,role:`none`},u(`div`,{class:`${g}-progress-graph`,"aria-hidden":!0},u(`div`,{class:`${g}-progress-graph-circle`,style:{transform:h?`rotate(${h}deg)`:void 0}},u(`svg`,{viewBox:`0 0 ${S} ${S}`},a(),u(`g`,null,u(`path`,{class:`${g}-progress-graph-circle-rail`,d:_,"stroke-width":s,"stroke-linecap":`round`,fill:`none`,style:y})),u(`g`,null,u(`path`,{class:[`${g}-progress-graph-circle-fill`,d===0&&`${g}-progress-graph-circle-fill--empty`],d:b,"stroke-width":s,"stroke-linecap":`round`,fill:`none`,style:x}))))),f?u(`div`,null,t.default?u(`div`,{class:`${g}-progress-custom-content`,role:`none`},t.default()):l==="default"?u(`div`,{class:`${g}-progress-text`,style:{color:p},role:`none`},u(`span`,{class:`${g}-progress-text__percentage`},d),u(`span`,{class:`${g}-progress-text__unit`},m)):u(`div`,{class:`${g}-progress-icon`,"aria-hidden":!0},u(i,{clsPrefix:g},{default:()=>v[l]}))):null)}}}),b={success:u(n,null),error:u(c,null),warning:u(s,null),info:u(h,null)},x=f({name:`ProgressLine`,props:{clsPrefix:{type:String,required:!0},percentage:{type:Number,default:0},railColor:String,railStyle:[String,Object],fillColor:[String,Object],status:{type:String,required:!0},indicatorPlacement:{type:String,required:!0},indicatorTextColor:String,unit:{type:String,default:`%`},processing:{type:Boolean,required:!0},showIndicator:{type:Boolean,required:!0},height:[String,Number],railBorderRadius:[String,Number],fillBorderRadius:[String,Number]},setup(e,{slots:t}){let n=p(()=>g(e.height)),r=p(()=>typeof e.fillColor==`object`?`linear-gradient(to right, ${e.fillColor?.stops[0]} , ${e.fillColor?.stops[1]})`:e.fillColor),a=p(()=>e.railBorderRadius===void 0?e.height===void 0?``:g(e.height,{c:.5}):g(e.railBorderRadius)),o=p(()=>e.fillBorderRadius===void 0?e.railBorderRadius===void 0?e.height===void 0?``:g(e.height,{c:.5}):g(e.railBorderRadius):g(e.fillBorderRadius));return()=>{let{indicatorPlacement:s,railColor:c,railStyle:l,percentage:d,unit:f,indicatorTextColor:p,status:m,showIndicator:h,processing:g,clsPrefix:_}=e;return u(`div`,{class:`${_}-progress-content`,role:`none`},u(`div`,{class:`${_}-progress-graph`,"aria-hidden":!0},u(`div`,{class:[`${_}-progress-graph-line`,{[`${_}-progress-graph-line--indicator-${s}`]:!0}]},u(`div`,{class:`${_}-progress-graph-line-rail`,style:[{backgroundColor:c,height:n.value,borderRadius:a.value},l]},u(`div`,{class:[`${_}-progress-graph-line-fill`,g&&`${_}-progress-graph-line-fill--processing`],style:{maxWidth:`${e.percentage}%`,background:r.value,height:n.value,lineHeight:n.value,borderRadius:o.value}},s===`inside`?u(`div`,{class:`${_}-progress-graph-line-indicator`,style:{color:p}},t.default?t.default():`${d}${f}`):null)))),h&&s===`outside`?u(`div`,null,t.default?u(`div`,{class:`${_}-progress-custom-content`,style:{color:p},role:`none`},t.default()):m==="default"?u(`div`,{role:`none`,class:`${_}-progress-icon ${_}-progress-icon--as-text`,style:{color:p}},d,f):u(`div`,{class:`${_}-progress-icon`,"aria-hidden":!0},u(i,{clsPrefix:_},{default:()=>b[m]}))):null)}}});function S(e,t,n=100){return`m ${n/2} ${n/2-e} a ${e} ${e} 0 1 1 0 ${2*e} a ${e} ${e} 0 1 1 0 -${2*e}`}var C=f({name:`ProgressMultipleCircle`,props:{clsPrefix:{type:String,required:!0},viewBoxWidth:{type:Number,required:!0},percentage:{type:Array,default:[0]},strokeWidth:{type:Number,required:!0},circleGap:{type:Number,required:!0},showIndicator:{type:Boolean,required:!0},fillColor:{type:Array,default:()=>[]},railColor:{type:Array,default:()=>[]},railStyle:{type:Array,default:()=>[]}},setup(e,{slots:t}){let n=p(()=>e.percentage.map((t,n)=>`${Math.PI*t/100*(e.viewBoxWidth/2-e.strokeWidth/2*(1+2*n)-e.circleGap*n)*2}, ${e.viewBoxWidth*8}`)),r=(t,n)=>{let r=e.fillColor[n],i=typeof r==`object`?r.stops[0]:``,a=typeof r==`object`?r.stops[1]:``;return typeof e.fillColor[n]==`object`&&u(`linearGradient`,{id:`gradient-${n}`,x1:`100%`,y1:`0%`,x2:`0%`,y2:`100%`},u(`stop`,{offset:`0%`,"stop-color":i}),u(`stop`,{offset:`100%`,"stop-color":a}))};return()=>{let{viewBoxWidth:i,strokeWidth:a,circleGap:o,showIndicator:s,fillColor:c,railColor:l,railStyle:d,percentage:f,clsPrefix:p}=e;return u(`div`,{class:`${p}-progress-content`,role:`none`},u(`div`,{class:`${p}-progress-graph`,"aria-hidden":!0},u(`div`,{class:`${p}-progress-graph-circle`},u(`svg`,{viewBox:`0 0 ${i} ${i}`},u(`defs`,null,f.map((e,t)=>r(e,t))),f.map((e,t)=>u(`g`,{key:t},u(`path`,{class:`${p}-progress-graph-circle-rail`,d:S(i/2-a/2*(1+2*t)-o*t,a,i),"stroke-width":a,"stroke-linecap":`round`,fill:`none`,style:[{strokeDashoffset:0,stroke:l[t]},d[t]]}),u(`path`,{class:[`${p}-progress-graph-circle-fill`,e===0&&`${p}-progress-graph-circle-fill--empty`],d:S(i/2-a/2*(1+2*t)-o*t,a,i),"stroke-width":a,"stroke-linecap":`round`,fill:`none`,style:{strokeDasharray:n.value[t],strokeDashoffset:0,stroke:typeof c[t]==`object`?`url(#gradient-${t})`:c[t]}})))))),s&&t.default?u(`div`,null,u(`div`,{class:`${p}-progress-text`},t.default())):null)}}}),w=a([r(`progress`,{display:`inline-block`},[r(`progress-icon`,`
 color: var(--n-icon-color);
 transition: color .3s var(--n-bezier);
 `),o(`line`,`
 width: 100%;
 display: block;
 `,[r(`progress-content`,`
 display: flex;
 align-items: center;
 `,[r(`progress-graph`,{flex:1})]),r(`progress-custom-content`,{marginLeft:`14px`}),r(`progress-icon`,`
 width: 30px;
 padding-left: 14px;
 height: var(--n-icon-size-line);
 line-height: var(--n-icon-size-line);
 font-size: var(--n-icon-size-line);
 `,[o(`as-text`,`
 color: var(--n-text-color-line-outer);
 text-align: center;
 width: 40px;
 font-size: var(--n-font-size);
 padding-left: 4px;
 transition: color .3s var(--n-bezier);
 `)])]),o(`circle, dashboard`,{width:`120px`},[r(`progress-custom-content`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 justify-content: center;
 `),r(`progress-text`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 color: inherit;
 font-size: var(--n-font-size-circle);
 color: var(--n-text-color-circle);
 font-weight: var(--n-font-weight-circle);
 transition: color .3s var(--n-bezier);
 white-space: nowrap;
 `),r(`progress-icon`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 color: var(--n-icon-color);
 font-size: var(--n-icon-size-circle);
 `)]),o(`multiple-circle`,`
 width: 200px;
 color: inherit;
 `,[r(`progress-text`,`
 font-weight: var(--n-font-weight-circle);
 color: var(--n-text-color-circle);
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 justify-content: center;
 transition: color .3s var(--n-bezier);
 `)]),r(`progress-content`,{position:`relative`}),r(`progress-graph`,{position:`relative`},[r(`progress-graph-circle`,[a(`svg`,{verticalAlign:`bottom`}),r(`progress-graph-circle-fill`,`
 stroke: var(--n-fill-color);
 transition:
 opacity .3s var(--n-bezier),
 stroke .3s var(--n-bezier),
 stroke-dasharray .3s var(--n-bezier);
 `,[o(`empty`,{opacity:0})]),r(`progress-graph-circle-rail`,`
 transition: stroke .3s var(--n-bezier);
 overflow: hidden;
 stroke: var(--n-rail-color);
 `)]),r(`progress-graph-line`,[o(`indicator-inside`,[r(`progress-graph-line-rail`,`
 height: 16px;
 line-height: 16px;
 border-radius: 10px;
 `,[r(`progress-graph-line-fill`,`
 height: inherit;
 border-radius: 10px;
 `),r(`progress-graph-line-indicator`,`
 background: #0000;
 white-space: nowrap;
 text-align: right;
 margin-left: 14px;
 margin-right: 14px;
 height: inherit;
 font-size: 12px;
 color: var(--n-text-color-line-inner);
 transition: color .3s var(--n-bezier);
 `)])]),o(`indicator-inside-label`,`
 height: 16px;
 display: flex;
 align-items: center;
 `,[r(`progress-graph-line-rail`,`
 flex: 1;
 transition: background-color .3s var(--n-bezier);
 `),r(`progress-graph-line-indicator`,`
 background: var(--n-fill-color);
 font-size: 12px;
 transform: translateZ(0);
 display: flex;
 vertical-align: middle;
 height: 16px;
 line-height: 16px;
 padding: 0 10px;
 border-radius: 10px;
 position: absolute;
 white-space: nowrap;
 color: var(--n-text-color-line-inner);
 transition:
 right .2s var(--n-bezier),
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `)]),r(`progress-graph-line-rail`,`
 position: relative;
 overflow: hidden;
 height: var(--n-rail-height);
 border-radius: 5px;
 background-color: var(--n-rail-color);
 transition: background-color .3s var(--n-bezier);
 `,[r(`progress-graph-line-fill`,`
 background: var(--n-fill-color);
 position: relative;
 border-radius: 5px;
 height: inherit;
 width: 100%;
 max-width: 0%;
 transition:
 background-color .3s var(--n-bezier),
 max-width .2s var(--n-bezier);
 `,[o(`processing`,[a(`&::after`,`
 content: "";
 background-image: var(--n-line-bg-processing);
 animation: progress-processing-animation 2s var(--n-bezier) infinite;
 `)])])])])])]),a(`@keyframes progress-processing-animation`,`
 0% {
 position: absolute;
 left: 0;
 top: 0;
 bottom: 0;
 right: 100%;
 opacity: 1;
 }
 66% {
 position: absolute;
 left: 0;
 top: 0;
 bottom: 0;
 right: 0;
 opacity: 0;
 }
 100% {
 position: absolute;
 left: 0;
 top: 0;
 bottom: 0;
 right: 0;
 opacity: 0;
 }
 `)]),T=Object.assign(Object.assign({},e.props),{processing:Boolean,type:{type:String,default:`line`},gapDegree:Number,gapOffsetDegree:Number,status:{type:String,default:`default`},railColor:[String,Array],railStyle:[String,Array],color:[String,Array,Object],viewBoxWidth:{type:Number,default:100},strokeWidth:{type:Number,default:7},percentage:[Number,Array],unit:{type:String,default:`%`},showIndicator:{type:Boolean,default:!0},indicatorPosition:{type:String,default:`outside`},indicatorPlacement:{type:String,default:`outside`},indicatorTextColor:String,circleGap:{type:Number,default:1},height:Number,borderRadius:[String,Number],fillBorderRadius:[String,Number],offsetDegree:Number}),E=f({name:`Progress`,props:T,setup(n){let r=p(()=>n.indicatorPlacement||n.indicatorPosition),i=p(()=>{if(n.gapDegree||n.gapDegree===0)return n.gapDegree;if(n.type===`dashboard`)return 75}),{mergedClsPrefixRef:a,inlineThemeDisabled:o}=d(n),s=e(`Progress`,`-progress`,w,_,n,a),c=p(()=>{let{status:e}=n,{common:{cubicBezierEaseInOut:r},self:{fontSize:i,fontSizeCircle:a,railColor:o,railHeight:c,iconSizeCircle:l,iconSizeLine:u,textColorCircle:d,textColorLineInner:f,textColorLineOuter:p,lineBgProcessing:m,fontWeightCircle:h,[t(`iconColor`,e)]:g,[t(`fillColor`,e)]:_}}=s.value;return{"--n-bezier":r,"--n-fill-color":_,"--n-font-size":i,"--n-font-size-circle":a,"--n-font-weight-circle":h,"--n-icon-color":g,"--n-icon-size-circle":l,"--n-icon-size-line":u,"--n-line-bg-processing":m,"--n-rail-color":o,"--n-rail-height":c,"--n-text-color-circle":d,"--n-text-color-line-inner":f,"--n-text-color-line-outer":p}}),l=o?m(`progress`,p(()=>n.status[0]),c,n):void 0;return{mergedClsPrefix:a,mergedIndicatorPlacement:r,gapDeg:i,cssVars:o?void 0:c,themeClass:l?.themeClass,onRender:l?.onRender}},render(){let{type:e,cssVars:t,indicatorTextColor:n,showIndicator:r,status:i,railColor:a,railStyle:o,color:s,percentage:c,viewBoxWidth:l,strokeWidth:d,mergedIndicatorPlacement:f,unit:p,borderRadius:m,fillBorderRadius:h,height:g,processing:_,circleGap:v,mergedClsPrefix:b,gapDeg:S,gapOffsetDegree:w,themeClass:T,$slots:E,onRender:D}=this;return D?.(),u(`div`,{class:[T,`${b}-progress`,`${b}-progress--${e}`,`${b}-progress--${i}`],style:t,"aria-valuemax":100,"aria-valuemin":0,"aria-valuenow":c,role:e===`circle`||e===`line`||e===`dashboard`?`progressbar`:`none`},e===`circle`||e===`dashboard`?u(y,{clsPrefix:b,status:i,showIndicator:r,indicatorTextColor:n,railColor:a,fillColor:s,railStyle:o,offsetDegree:this.offsetDegree,percentage:c,viewBoxWidth:l,strokeWidth:d,gapDegree:S===void 0?e===`dashboard`?75:0:S,gapOffsetDegree:w,unit:p},E):e===`line`?u(x,{clsPrefix:b,status:i,showIndicator:r,indicatorTextColor:n,railColor:a,fillColor:s,railStyle:o,percentage:c,processing:_,indicatorPlacement:f,unit:p,fillBorderRadius:h,railBorderRadius:m,height:g},E):e===`multiple-circle`?u(C,{clsPrefix:b,strokeWidth:d,railColor:a,fillColor:s,railStyle:o,viewBoxWidth:l,percentage:c,showIndicator:r,circleGap:v},E):null)}}),D={done:{type:`success`,label:`完成`},partial:{type:`warning`,label:`部分成功`},failed:{type:`error`,label:`失败`},running:{type:`info`,label:`运行中`},unknown:{type:`default`,label:`未记录`},abnormal:{type:`warning`,label:`有异常`}};function O(e){let t=`added`in e,n=t?e.status:e.phase,r=t?e.added:e.done,i=e.error_count??(t?void 0:e.errors?.length),a=typeof e.skipped==`number`?e.skipped:e.skipped?.length,o=n===`extracting`||n===`indexing`,s=t?void 0:e.task_active,c=s===!0||s!==!1&&o,l=s===!1&&o,u=i||a||!t&&e.errors?.length||r!=null&&e.total_files!=null&&r<e.total_files,d;return d=c?D.running:l?{type:`warning`,label:`中断`}:n===`partial`||n===`failed`?D[n]:u?D.abnormal:n===`done`?D.done:D.unknown,{...d,running:c,files:s===!0&&!o?`- / -`:`${r??`-`} / ${e.total_files??`-`}`,errors:i??`-`}}function k(e,t){if(t===`fts_only`)return`未启用（FTS-only）`;if(!e?.length)return`不可用`;let n=e.filter(e=>e.selected!==!1);if(!n.length)return`${e.length} 个分区 · 未选中任何分区`;let r=n.length<e.length?`已选 ${n.length} / ${e.length}`:`${n.length} 个分区`,i=new Set(n.map(e=>e.index_state??(e.indices.length?`indexed`:`missing`))),a={indexed:`索引就绪`,exact:`小库精确扫描`,missing:`有待建索引`,empty:`空分区`};return`${r} · ${[...i].map(e=>a[e]).join(` / `)}`}function A(e){return!e||e.source_status!==`ok`||e.source_files===null||e.unindexed_files===null?null:e.unindexed_files===void 0?e.missing_source_files===null?null:Math.min(e.source_files,Math.max(0,e.indexed_files-(e.missing_source_files??0))):Math.max(0,e.source_files-e.unindexed_files)}function j(e){let t=A(e);if(!e?.source_files||t===null)return null;let n=t/e.source_files*100;return n>=100?100:Math.min(99.9,Math.floor(n*10)/10)}function M(e,t){return!!t&&t!==e}export{k as a,A as i,M as n,E as o,O as r,j as t};