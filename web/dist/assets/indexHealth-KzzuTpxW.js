import{B as e,D as t,Kt as n,Yt as r,Zt as i,bn as a,dn as o,en as s,k as c,nt as l,qt as u,vn as d,z as f}from"./_plugin-vue_export-helper-De7gl354.js";import{A as p,M as m,N as h,i as g,j as _}from"./index-qZKioM-I.js";var v={success:a(_,null),error:a(h,null),warning:a(p,null),info:a(m,null)},y=d({name:`ProgressCircle`,props:{clsPrefix:{type:String,required:!0},status:{type:String,required:!0},strokeWidth:{type:Number,required:!0},fillColor:[String,Object],railColor:String,railStyle:[String,Object],percentage:{type:Number,default:0},offsetDegree:{type:Number,default:0},showIndicator:{type:Boolean,required:!0},indicatorTextColor:String,unit:String,viewBoxWidth:{type:Number,required:!0},gapDegree:{type:Number,required:!0},gapOffsetDegree:{type:Number,default:0}},setup(e,{slots:n}){let r=o(()=>{let t=`gradient`,{fillColor:n}=e;return typeof n==`object`?`${t}-${s(JSON.stringify(n))}`:t});function i(t,n,i,a){let{gapDegree:o,viewBoxWidth:s,strokeWidth:c}=e,l=50+c/2,u=`M ${l},${l} m 0,50
      a 50,50 0 1 1 0,-100
      a 50,50 0 1 1 0,100`,d=Math.PI*2*50;return{pathString:u,pathStyle:{stroke:a===`rail`?i:typeof e.fillColor==`object`?`url(#${r.value})`:i,strokeDasharray:`${Math.min(t,100)/100*(d-o)}px ${s*8}px`,strokeDashoffset:`-${o/2}px`,transformOrigin:n?`center`:void 0,transform:n?`rotate(${n}deg)`:void 0}}}let c=()=>{let t=typeof e.fillColor==`object`,n=t?e.fillColor.stops[0]:``,i=t?e.fillColor.stops[1]:``;return t&&a(`defs`,null,a(`linearGradient`,{id:r.value,x1:`0%`,y1:`100%`,x2:`100%`,y2:`0%`},a(`stop`,{offset:`0%`,"stop-color":n}),a(`stop`,{offset:`100%`,"stop-color":i})))};return()=>{let{fillColor:r,railColor:o,strokeWidth:s,offsetDegree:l,status:u,percentage:d,showIndicator:f,indicatorTextColor:p,unit:m,gapOffsetDegree:h,clsPrefix:g}=e,{pathString:_,pathStyle:y}=i(100,0,o,`rail`),{pathString:b,pathStyle:x}=i(d,l,r,`fill`),S=100+s;return a(`div`,{class:`${g}-progress-content`,role:`none`},a(`div`,{class:`${g}-progress-graph`,"aria-hidden":!0},a(`div`,{class:`${g}-progress-graph-circle`,style:{transform:h?`rotate(${h}deg)`:void 0}},a(`svg`,{viewBox:`0 0 ${S} ${S}`},c(),a(`g`,null,a(`path`,{class:`${g}-progress-graph-circle-rail`,d:_,"stroke-width":s,"stroke-linecap":`round`,fill:`none`,style:y})),a(`g`,null,a(`path`,{class:[`${g}-progress-graph-circle-fill`,d===0&&`${g}-progress-graph-circle-fill--empty`],d:b,"stroke-width":s,"stroke-linecap":`round`,fill:`none`,style:x}))))),f?a(`div`,null,n.default?a(`div`,{class:`${g}-progress-custom-content`,role:`none`},n.default()):u==="default"?a(`div`,{class:`${g}-progress-text`,style:{color:p},role:`none`},a(`span`,{class:`${g}-progress-text__percentage`},d),a(`span`,{class:`${g}-progress-text__unit`},m)):a(`div`,{class:`${g}-progress-icon`,"aria-hidden":!0},a(t,{clsPrefix:g},{default:()=>v[u]}))):null)}}}),b={success:a(_,null),error:a(h,null),warning:a(p,null),info:a(m,null)},x=d({name:`ProgressLine`,props:{clsPrefix:{type:String,required:!0},percentage:{type:Number,default:0},railColor:String,railStyle:[String,Object],fillColor:[String,Object],status:{type:String,required:!0},indicatorPlacement:{type:String,required:!0},indicatorTextColor:String,unit:{type:String,default:`%`},processing:{type:Boolean,required:!0},showIndicator:{type:Boolean,required:!0},height:[String,Number],railBorderRadius:[String,Number],fillBorderRadius:[String,Number]},setup(e,{slots:n}){let r=o(()=>l(e.height)),i=o(()=>typeof e.fillColor==`object`?`linear-gradient(to right, ${e.fillColor?.stops[0]} , ${e.fillColor?.stops[1]})`:e.fillColor),s=o(()=>e.railBorderRadius===void 0?e.height===void 0?``:l(e.height,{c:.5}):l(e.railBorderRadius)),c=o(()=>e.fillBorderRadius===void 0?e.railBorderRadius===void 0?e.height===void 0?``:l(e.height,{c:.5}):l(e.railBorderRadius):l(e.fillBorderRadius));return()=>{let{indicatorPlacement:o,railColor:l,railStyle:u,percentage:d,unit:f,indicatorTextColor:p,status:m,showIndicator:h,processing:g,clsPrefix:_}=e;return a(`div`,{class:`${_}-progress-content`,role:`none`},a(`div`,{class:`${_}-progress-graph`,"aria-hidden":!0},a(`div`,{class:[`${_}-progress-graph-line`,{[`${_}-progress-graph-line--indicator-${o}`]:!0}]},a(`div`,{class:`${_}-progress-graph-line-rail`,style:[{backgroundColor:l,height:r.value,borderRadius:s.value},u]},a(`div`,{class:[`${_}-progress-graph-line-fill`,g&&`${_}-progress-graph-line-fill--processing`],style:{maxWidth:`${e.percentage}%`,background:i.value,height:r.value,lineHeight:r.value,borderRadius:c.value}},o===`inside`?a(`div`,{class:`${_}-progress-graph-line-indicator`,style:{color:p}},n.default?n.default():`${d}${f}`):null)))),h&&o===`outside`?a(`div`,null,n.default?a(`div`,{class:`${_}-progress-custom-content`,style:{color:p},role:`none`},n.default()):m==="default"?a(`div`,{role:`none`,class:`${_}-progress-icon ${_}-progress-icon--as-text`,style:{color:p}},d,f):a(`div`,{class:`${_}-progress-icon`,"aria-hidden":!0},a(t,{clsPrefix:_},{default:()=>b[m]}))):null)}}});function S(e,t,n=100){return`m ${n/2} ${n/2-e} a ${e} ${e} 0 1 1 0 ${2*e} a ${e} ${e} 0 1 1 0 -${2*e}`}var C=d({name:`ProgressMultipleCircle`,props:{clsPrefix:{type:String,required:!0},viewBoxWidth:{type:Number,required:!0},percentage:{type:Array,default:[0]},strokeWidth:{type:Number,required:!0},circleGap:{type:Number,required:!0},showIndicator:{type:Boolean,required:!0},fillColor:{type:Array,default:()=>[]},railColor:{type:Array,default:()=>[]},railStyle:{type:Array,default:()=>[]}},setup(e,{slots:t}){let n=o(()=>e.percentage.map((t,n)=>`${Math.PI*t/100*(e.viewBoxWidth/2-e.strokeWidth/2*(1+2*n)-e.circleGap*n)*2}, ${e.viewBoxWidth*8}`)),r=(t,n)=>{let r=e.fillColor[n],i=typeof r==`object`?r.stops[0]:``,o=typeof r==`object`?r.stops[1]:``;return typeof e.fillColor[n]==`object`&&a(`linearGradient`,{id:`gradient-${n}`,x1:`100%`,y1:`0%`,x2:`0%`,y2:`100%`},a(`stop`,{offset:`0%`,"stop-color":i}),a(`stop`,{offset:`100%`,"stop-color":o}))};return()=>{let{viewBoxWidth:i,strokeWidth:o,circleGap:s,showIndicator:c,fillColor:l,railColor:u,railStyle:d,percentage:f,clsPrefix:p}=e;return a(`div`,{class:`${p}-progress-content`,role:`none`},a(`div`,{class:`${p}-progress-graph`,"aria-hidden":!0},a(`div`,{class:`${p}-progress-graph-circle`},a(`svg`,{viewBox:`0 0 ${i} ${i}`},a(`defs`,null,f.map((e,t)=>r(e,t))),f.map((e,t)=>a(`g`,{key:t},a(`path`,{class:`${p}-progress-graph-circle-rail`,d:S(i/2-o/2*(1+2*t)-s*t,o,i),"stroke-width":o,"stroke-linecap":`round`,fill:`none`,style:[{strokeDashoffset:0,stroke:u[t]},d[t]]}),a(`path`,{class:[`${p}-progress-graph-circle-fill`,e===0&&`${p}-progress-graph-circle-fill--empty`],d:S(i/2-o/2*(1+2*t)-s*t,o,i),"stroke-width":o,"stroke-linecap":`round`,fill:`none`,style:{strokeDasharray:n.value[t],strokeDashoffset:0,stroke:typeof l[t]==`object`?`url(#gradient-${t})`:l[t]}})))))),c&&t.default?a(`div`,null,a(`div`,{class:`${p}-progress-text`},t.default())):null)}}}),w=n([u(`progress`,{display:`inline-block`},[u(`progress-icon`,`
 color: var(--n-icon-color);
 transition: color .3s var(--n-bezier);
 `),r(`line`,`
 width: 100%;
 display: block;
 `,[u(`progress-content`,`
 display: flex;
 align-items: center;
 `,[u(`progress-graph`,{flex:1})]),u(`progress-custom-content`,{marginLeft:`14px`}),u(`progress-icon`,`
 width: 30px;
 padding-left: 14px;
 height: var(--n-icon-size-line);
 line-height: var(--n-icon-size-line);
 font-size: var(--n-icon-size-line);
 `,[r(`as-text`,`
 color: var(--n-text-color-line-outer);
 text-align: center;
 width: 40px;
 font-size: var(--n-font-size);
 padding-left: 4px;
 transition: color .3s var(--n-bezier);
 `)])]),r(`circle, dashboard`,{width:`120px`},[u(`progress-custom-content`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 justify-content: center;
 `),u(`progress-text`,`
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
 `),u(`progress-icon`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 color: var(--n-icon-color);
 font-size: var(--n-icon-size-circle);
 `)]),r(`multiple-circle`,`
 width: 200px;
 color: inherit;
 `,[u(`progress-text`,`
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
 `)]),u(`progress-content`,{position:`relative`}),u(`progress-graph`,{position:`relative`},[u(`progress-graph-circle`,[n(`svg`,{verticalAlign:`bottom`}),u(`progress-graph-circle-fill`,`
 stroke: var(--n-fill-color);
 transition:
 opacity .3s var(--n-bezier),
 stroke .3s var(--n-bezier),
 stroke-dasharray .3s var(--n-bezier);
 `,[r(`empty`,{opacity:0})]),u(`progress-graph-circle-rail`,`
 transition: stroke .3s var(--n-bezier);
 overflow: hidden;
 stroke: var(--n-rail-color);
 `)]),u(`progress-graph-line`,[r(`indicator-inside`,[u(`progress-graph-line-rail`,`
 height: 16px;
 line-height: 16px;
 border-radius: 10px;
 `,[u(`progress-graph-line-fill`,`
 height: inherit;
 border-radius: 10px;
 `),u(`progress-graph-line-indicator`,`
 background: #0000;
 white-space: nowrap;
 text-align: right;
 margin-left: 14px;
 margin-right: 14px;
 height: inherit;
 font-size: 12px;
 color: var(--n-text-color-line-inner);
 transition: color .3s var(--n-bezier);
 `)])]),r(`indicator-inside-label`,`
 height: 16px;
 display: flex;
 align-items: center;
 `,[u(`progress-graph-line-rail`,`
 flex: 1;
 transition: background-color .3s var(--n-bezier);
 `),u(`progress-graph-line-indicator`,`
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
 `)]),u(`progress-graph-line-rail`,`
 position: relative;
 overflow: hidden;
 height: var(--n-rail-height);
 border-radius: 5px;
 background-color: var(--n-rail-color);
 transition: background-color .3s var(--n-bezier);
 `,[u(`progress-graph-line-fill`,`
 background: var(--n-fill-color);
 position: relative;
 border-radius: 5px;
 height: inherit;
 width: 100%;
 max-width: 0%;
 transition:
 background-color .3s var(--n-bezier),
 max-width .2s var(--n-bezier);
 `,[r(`processing`,[n(`&::after`,`
 content: "";
 background-image: var(--n-line-bg-processing);
 animation: progress-processing-animation 2s var(--n-bezier) infinite;
 `)])])])])])]),n(`@keyframes progress-processing-animation`,`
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
 `)]),T=Object.assign(Object.assign({},c.props),{processing:Boolean,type:{type:String,default:`line`},gapDegree:Number,gapOffsetDegree:Number,status:{type:String,default:`default`},railColor:[String,Array],railStyle:[String,Array],color:[String,Array,Object],viewBoxWidth:{type:Number,default:100},strokeWidth:{type:Number,default:7},percentage:[Number,Array],unit:{type:String,default:`%`},showIndicator:{type:Boolean,default:!0},indicatorPosition:{type:String,default:`outside`},indicatorPlacement:{type:String,default:`outside`},indicatorTextColor:String,circleGap:{type:Number,default:1},height:Number,borderRadius:[String,Number],fillBorderRadius:[String,Number],offsetDegree:Number}),E=d({name:`Progress`,props:T,setup(t){let n=o(()=>t.indicatorPlacement||t.indicatorPosition),r=o(()=>{if(t.gapDegree||t.gapDegree===0)return t.gapDegree;if(t.type===`dashboard`)return 75}),{mergedClsPrefixRef:a,inlineThemeDisabled:s}=e(t),l=c(`Progress`,`-progress`,w,g,t,a),u=o(()=>{let{status:e}=t,{common:{cubicBezierEaseInOut:n},self:{fontSize:r,fontSizeCircle:a,railColor:o,railHeight:s,iconSizeCircle:c,iconSizeLine:u,textColorCircle:d,textColorLineInner:f,textColorLineOuter:p,lineBgProcessing:m,fontWeightCircle:h,[i(`iconColor`,e)]:g,[i(`fillColor`,e)]:_}}=l.value;return{"--n-bezier":n,"--n-fill-color":_,"--n-font-size":r,"--n-font-size-circle":a,"--n-font-weight-circle":h,"--n-icon-color":g,"--n-icon-size-circle":c,"--n-icon-size-line":u,"--n-line-bg-processing":m,"--n-rail-color":o,"--n-rail-height":s,"--n-text-color-circle":d,"--n-text-color-line-inner":f,"--n-text-color-line-outer":p}}),d=s?f(`progress`,o(()=>t.status[0]),u,t):void 0;return{mergedClsPrefix:a,mergedIndicatorPlacement:n,gapDeg:r,cssVars:s?void 0:u,themeClass:d?.themeClass,onRender:d?.onRender}},render(){let{type:e,cssVars:t,indicatorTextColor:n,showIndicator:r,status:i,railColor:o,railStyle:s,color:c,percentage:l,viewBoxWidth:u,strokeWidth:d,mergedIndicatorPlacement:f,unit:p,borderRadius:m,fillBorderRadius:h,height:g,processing:_,circleGap:v,mergedClsPrefix:b,gapDeg:S,gapOffsetDegree:w,themeClass:T,$slots:E,onRender:D}=this;return D?.(),a(`div`,{class:[T,`${b}-progress`,`${b}-progress--${e}`,`${b}-progress--${i}`],style:t,"aria-valuemax":100,"aria-valuemin":0,"aria-valuenow":l,role:e===`circle`||e===`line`||e===`dashboard`?`progressbar`:`none`},e===`circle`||e===`dashboard`?a(y,{clsPrefix:b,status:i,showIndicator:r,indicatorTextColor:n,railColor:o,fillColor:c,railStyle:s,offsetDegree:this.offsetDegree,percentage:l,viewBoxWidth:u,strokeWidth:d,gapDegree:S===void 0?e===`dashboard`?75:0:S,gapOffsetDegree:w,unit:p},E):e===`line`?a(x,{clsPrefix:b,status:i,showIndicator:r,indicatorTextColor:n,railColor:o,fillColor:c,railStyle:s,percentage:l,processing:_,indicatorPlacement:f,unit:p,fillBorderRadius:h,railBorderRadius:m,height:g},E):e===`multiple-circle`?a(C,{clsPrefix:b,strokeWidth:d,railColor:o,fillColor:c,railStyle:s,viewBoxWidth:u,percentage:l,showIndicator:r,circleGap:v},E):null)}}),D={done:{type:`success`,label:`完成`},partial:{type:`warning`,label:`部分成功`},failed:{type:`error`,label:`失败`},running:{type:`info`,label:`运行中`},unknown:{type:`default`,label:`未记录`},abnormal:{type:`warning`,label:`有异常`}};function O(e){let t=`added`in e,n=t?e.status:e.phase,r=t?e.added:e.done,i=e.error_count??(t?void 0:e.errors?.length),a=typeof e.skipped==`number`?e.skipped:e.skipped?.length,o=n===`extracting`||n===`indexing`,s=i||a||!t&&e.errors?.length||r!=null&&e.total_files!=null&&r<e.total_files,c;return c=o?D.running:n===`partial`||n===`failed`?D[n]:s?D.abnormal:n===`done`?D.done:D.unknown,{...c,running:o,files:`${r??`-`} / ${e.total_files??`-`}`,errors:i??`-`}}function k(e,t){if(t===`fts_only`)return`未启用（FTS-only）`;if(!e?.length)return`不可用`;let n=e.filter(e=>e.selected!==!1);if(!n.length)return`${e.length} 个分区 · 未选中任何分区`;let r=n.length<e.length?`已选 ${n.length} / ${e.length}`:`${n.length} 个分区`,i=new Set(n.map(e=>e.index_state??(e.indices.length?`indexed`:`missing`))),a={indexed:`索引就绪`,exact:`小库精确扫描`,missing:`有待建索引`,empty:`空分区`};return`${r} · ${[...i].map(e=>a[e]).join(` / `)}`}function A(e){if(!e||e.source_status!==`ok`||e.source_files===null)return null;let t=e.indexed_files/Math.max(e.source_files,1)*100;return t>=100?100:Math.min(99.9,Math.floor(t*10)/10)}function j(e,t){return!!t&&t!==e}export{E as a,k as i,j as n,O as r,A as t};