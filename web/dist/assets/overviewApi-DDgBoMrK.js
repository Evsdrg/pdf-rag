import{F as e,S as t,ct as n,f as r,m as i,t as a,u as o,wt as s,y as c}from"./_plugin-vue_export-helper-gihqKkHL.js";import{A as l,C as u,Gt as d,Kt as f,O as p,S as m,T as h,Yt as g,Zt as _,dt as v,tn as y,ut as b,w as x}from"./light-B19rYdUI.js";import{t as S}from"./format-length-CJHG8KFQ.js";import{o as C}from"./index-BY7ZsaLa.js";var w={success:t(u,null),error:t(h,null),warning:t(m,null),info:t(x,null)},T=c({name:`ProgressCircle`,props:{clsPrefix:{type:String,required:!0},status:{type:String,required:!0},strokeWidth:{type:Number,required:!0},fillColor:[String,Object],railColor:String,railStyle:[String,Object],percentage:{type:Number,default:0},offsetDegree:{type:Number,default:0},showIndicator:{type:Boolean,required:!0},indicatorTextColor:String,unit:String,viewBoxWidth:{type:Number,required:!0},gapDegree:{type:Number,required:!0},gapOffsetDegree:{type:Number,default:0}},setup(e,{slots:n}){let r=o(()=>{let t=`gradient`,{fillColor:n}=e;return typeof n==`object`?`${t}-${y(JSON.stringify(n))}`:t});function i(t,n,i,a){let{gapDegree:o,viewBoxWidth:s,strokeWidth:c}=e,l=50+c/2,u=`M ${l},${l} m 0,50
      a 50,50 0 1 1 0,-100
      a 50,50 0 1 1 0,100`,d=Math.PI*2*50;return{pathString:u,pathStyle:{stroke:a===`rail`?i:typeof e.fillColor==`object`?`url(#${r.value})`:i,strokeDasharray:`${Math.min(t,100)/100*(d-o)}px ${s*8}px`,strokeDashoffset:`-${o/2}px`,transformOrigin:n?`center`:void 0,transform:n?`rotate(${n}deg)`:void 0}}}let a=()=>{let n=typeof e.fillColor==`object`,i=n?e.fillColor.stops[0]:``,a=n?e.fillColor.stops[1]:``;return n&&t(`defs`,null,t(`linearGradient`,{id:r.value,x1:`0%`,y1:`100%`,x2:`100%`,y2:`0%`},t(`stop`,{offset:`0%`,"stop-color":i}),t(`stop`,{offset:`100%`,"stop-color":a})))};return()=>{let{fillColor:r,railColor:o,strokeWidth:s,offsetDegree:c,status:l,percentage:u,showIndicator:d,indicatorTextColor:f,unit:m,gapOffsetDegree:h,clsPrefix:g}=e,{pathString:_,pathStyle:v}=i(100,0,o,`rail`),{pathString:y,pathStyle:b}=i(u,c,r,`fill`),x=100+s;return t(`div`,{class:`${g}-progress-content`,role:`none`},t(`div`,{class:`${g}-progress-graph`,"aria-hidden":!0},t(`div`,{class:`${g}-progress-graph-circle`,style:{transform:h?`rotate(${h}deg)`:void 0}},t(`svg`,{viewBox:`0 0 ${x} ${x}`},a(),t(`g`,null,t(`path`,{class:`${g}-progress-graph-circle-rail`,d:_,"stroke-width":s,"stroke-linecap":`round`,fill:`none`,style:v})),t(`g`,null,t(`path`,{class:[`${g}-progress-graph-circle-fill`,u===0&&`${g}-progress-graph-circle-fill--empty`],d:y,"stroke-width":s,"stroke-linecap":`round`,fill:`none`,style:b}))))),d?t(`div`,null,n.default?t(`div`,{class:`${g}-progress-custom-content`,role:`none`},n.default()):l==="default"?t(`div`,{class:`${g}-progress-text`,style:{color:f},role:`none`},t(`span`,{class:`${g}-progress-text__percentage`},u),t(`span`,{class:`${g}-progress-text__unit`},m)):t(`div`,{class:`${g}-progress-icon`,"aria-hidden":!0},t(p,{clsPrefix:g},{default:()=>w[l]}))):null)}}}),E={success:t(u,null),error:t(h,null),warning:t(m,null),info:t(x,null)},D=c({name:`ProgressLine`,props:{clsPrefix:{type:String,required:!0},percentage:{type:Number,default:0},railColor:String,railStyle:[String,Object],fillColor:[String,Object],status:{type:String,required:!0},indicatorPlacement:{type:String,required:!0},indicatorTextColor:String,unit:{type:String,default:`%`},processing:{type:Boolean,required:!0},showIndicator:{type:Boolean,required:!0},height:[String,Number],railBorderRadius:[String,Number],fillBorderRadius:[String,Number]},setup(e,{slots:n}){let r=o(()=>S(e.height)),i=o(()=>typeof e.fillColor==`object`?`linear-gradient(to right, ${e.fillColor?.stops[0]} , ${e.fillColor?.stops[1]})`:e.fillColor),a=o(()=>e.railBorderRadius===void 0?e.height===void 0?``:S(e.height,{c:.5}):S(e.railBorderRadius)),s=o(()=>e.fillBorderRadius===void 0?e.railBorderRadius===void 0?e.height===void 0?``:S(e.height,{c:.5}):S(e.railBorderRadius):S(e.fillBorderRadius));return()=>{let{indicatorPlacement:o,railColor:c,railStyle:l,percentage:u,unit:d,indicatorTextColor:f,status:m,showIndicator:h,processing:g,clsPrefix:_}=e;return t(`div`,{class:`${_}-progress-content`,role:`none`},t(`div`,{class:`${_}-progress-graph`,"aria-hidden":!0},t(`div`,{class:[`${_}-progress-graph-line`,{[`${_}-progress-graph-line--indicator-${o}`]:!0}]},t(`div`,{class:`${_}-progress-graph-line-rail`,style:[{backgroundColor:c,height:r.value,borderRadius:a.value},l]},t(`div`,{class:[`${_}-progress-graph-line-fill`,g&&`${_}-progress-graph-line-fill--processing`],style:{maxWidth:`${e.percentage}%`,background:i.value,height:r.value,lineHeight:r.value,borderRadius:s.value}},o===`inside`?t(`div`,{class:`${_}-progress-graph-line-indicator`,style:{color:f}},n.default?n.default():`${u}${d}`):null)))),h&&o===`outside`?t(`div`,null,n.default?t(`div`,{class:`${_}-progress-custom-content`,style:{color:f},role:`none`},n.default()):m==="default"?t(`div`,{role:`none`,class:`${_}-progress-icon ${_}-progress-icon--as-text`,style:{color:f}},u,d):t(`div`,{class:`${_}-progress-icon`,"aria-hidden":!0},t(p,{clsPrefix:_},{default:()=>E[m]}))):null)}}});function O(e,t,n=100){return`m ${n/2} ${n/2-e} a ${e} ${e} 0 1 1 0 ${2*e} a ${e} ${e} 0 1 1 0 -${2*e}`}var k=c({name:`ProgressMultipleCircle`,props:{clsPrefix:{type:String,required:!0},viewBoxWidth:{type:Number,required:!0},percentage:{type:Array,default:[0]},strokeWidth:{type:Number,required:!0},circleGap:{type:Number,required:!0},showIndicator:{type:Boolean,required:!0},fillColor:{type:Array,default:()=>[]},railColor:{type:Array,default:()=>[]},railStyle:{type:Array,default:()=>[]}},setup(e,{slots:n}){let r=o(()=>e.percentage.map((t,n)=>`${Math.PI*t/100*(e.viewBoxWidth/2-e.strokeWidth/2*(1+2*n)-e.circleGap*n)*2}, ${e.viewBoxWidth*8}`)),i=(n,r)=>{let i=e.fillColor[r],a=typeof i==`object`?i.stops[0]:``,o=typeof i==`object`?i.stops[1]:``;return typeof e.fillColor[r]==`object`&&t(`linearGradient`,{id:`gradient-${r}`,x1:`100%`,y1:`0%`,x2:`0%`,y2:`100%`},t(`stop`,{offset:`0%`,"stop-color":a}),t(`stop`,{offset:`100%`,"stop-color":o}))};return()=>{let{viewBoxWidth:a,strokeWidth:o,circleGap:s,showIndicator:c,fillColor:l,railColor:u,railStyle:d,percentage:f,clsPrefix:p}=e;return t(`div`,{class:`${p}-progress-content`,role:`none`},t(`div`,{class:`${p}-progress-graph`,"aria-hidden":!0},t(`div`,{class:`${p}-progress-graph-circle`},t(`svg`,{viewBox:`0 0 ${a} ${a}`},t(`defs`,null,f.map((e,t)=>i(e,t))),f.map((e,n)=>t(`g`,{key:n},t(`path`,{class:`${p}-progress-graph-circle-rail`,d:O(a/2-o/2*(1+2*n)-s*n,o,a),"stroke-width":o,"stroke-linecap":`round`,fill:`none`,style:[{strokeDashoffset:0,stroke:u[n]},d[n]]}),t(`path`,{class:[`${p}-progress-graph-circle-fill`,e===0&&`${p}-progress-graph-circle-fill--empty`],d:O(a/2-o/2*(1+2*n)-s*n,o,a),"stroke-width":o,"stroke-linecap":`round`,fill:`none`,style:{strokeDasharray:r.value[n],strokeDashoffset:0,stroke:typeof l[n]==`object`?`url(#gradient-${n})`:l[n]}})))))),c&&n.default?t(`div`,null,t(`div`,{class:`${p}-progress-text`},n.default())):null)}}}),A=d([f(`progress`,{display:`inline-block`},[f(`progress-icon`,`
 color: var(--n-icon-color);
 transition: color .3s var(--n-bezier);
 `),g(`line`,`
 width: 100%;
 display: block;
 `,[f(`progress-content`,`
 display: flex;
 align-items: center;
 `,[f(`progress-graph`,{flex:1})]),f(`progress-custom-content`,{marginLeft:`14px`}),f(`progress-icon`,`
 width: 30px;
 padding-left: 14px;
 height: var(--n-icon-size-line);
 line-height: var(--n-icon-size-line);
 font-size: var(--n-icon-size-line);
 `,[g(`as-text`,`
 color: var(--n-text-color-line-outer);
 text-align: center;
 width: 40px;
 font-size: var(--n-font-size);
 padding-left: 4px;
 transition: color .3s var(--n-bezier);
 `)])]),g(`circle, dashboard`,{width:`120px`},[f(`progress-custom-content`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 justify-content: center;
 `),f(`progress-text`,`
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
 `),f(`progress-icon`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 display: flex;
 align-items: center;
 color: var(--n-icon-color);
 font-size: var(--n-icon-size-circle);
 `)]),g(`multiple-circle`,`
 width: 200px;
 color: inherit;
 `,[f(`progress-text`,`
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
 `)]),f(`progress-content`,{position:`relative`}),f(`progress-graph`,{position:`relative`},[f(`progress-graph-circle`,[d(`svg`,{verticalAlign:`bottom`}),f(`progress-graph-circle-fill`,`
 stroke: var(--n-fill-color);
 transition:
 opacity .3s var(--n-bezier),
 stroke .3s var(--n-bezier),
 stroke-dasharray .3s var(--n-bezier);
 `,[g(`empty`,{opacity:0})]),f(`progress-graph-circle-rail`,`
 transition: stroke .3s var(--n-bezier);
 overflow: hidden;
 stroke: var(--n-rail-color);
 `)]),f(`progress-graph-line`,[g(`indicator-inside`,[f(`progress-graph-line-rail`,`
 height: 16px;
 line-height: 16px;
 border-radius: 10px;
 `,[f(`progress-graph-line-fill`,`
 height: inherit;
 border-radius: 10px;
 `),f(`progress-graph-line-indicator`,`
 background: #0000;
 white-space: nowrap;
 text-align: right;
 margin-left: 14px;
 margin-right: 14px;
 height: inherit;
 font-size: 12px;
 color: var(--n-text-color-line-inner);
 transition: color .3s var(--n-bezier);
 `)])]),g(`indicator-inside-label`,`
 height: 16px;
 display: flex;
 align-items: center;
 `,[f(`progress-graph-line-rail`,`
 flex: 1;
 transition: background-color .3s var(--n-bezier);
 `),f(`progress-graph-line-indicator`,`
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
 `)]),f(`progress-graph-line-rail`,`
 position: relative;
 overflow: hidden;
 height: var(--n-rail-height);
 border-radius: 5px;
 background-color: var(--n-rail-color);
 transition: background-color .3s var(--n-bezier);
 `,[f(`progress-graph-line-fill`,`
 background: var(--n-fill-color);
 position: relative;
 border-radius: 5px;
 height: inherit;
 width: 100%;
 max-width: 0%;
 transition:
 background-color .3s var(--n-bezier),
 max-width .2s var(--n-bezier);
 `,[g(`processing`,[d(`&::after`,`
 content: "";
 background-image: var(--n-line-bg-processing);
 animation: progress-processing-animation 2s var(--n-bezier) infinite;
 `)])])])])])]),d(`@keyframes progress-processing-animation`,`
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
 `)]),j=Object.assign(Object.assign({},l.props),{processing:Boolean,type:{type:String,default:`line`},gapDegree:Number,gapOffsetDegree:Number,status:{type:String,default:`default`},railColor:[String,Array],railStyle:[String,Array],color:[String,Array,Object],viewBoxWidth:{type:Number,default:100},strokeWidth:{type:Number,default:7},percentage:[Number,Array],unit:{type:String,default:`%`},showIndicator:{type:Boolean,default:!0},indicatorPosition:{type:String,default:`outside`},indicatorPlacement:{type:String,default:`outside`},indicatorTextColor:String,circleGap:{type:Number,default:1},height:Number,borderRadius:[String,Number],fillBorderRadius:[String,Number],offsetDegree:Number}),M=c({name:`Progress`,props:j,setup(e){let t=o(()=>e.indicatorPlacement||e.indicatorPosition),n=o(()=>{if(e.gapDegree||e.gapDegree===0)return e.gapDegree;if(e.type===`dashboard`)return 75}),{mergedClsPrefixRef:r,inlineThemeDisabled:i}=v(e),a=l(`Progress`,`-progress`,A,C,e,r),s=o(()=>{let{status:t}=e,{common:{cubicBezierEaseInOut:n},self:{fontSize:r,fontSizeCircle:i,railColor:o,railHeight:s,iconSizeCircle:c,iconSizeLine:l,textColorCircle:u,textColorLineInner:d,textColorLineOuter:f,lineBgProcessing:p,fontWeightCircle:m,[_(`iconColor`,t)]:h,[_(`fillColor`,t)]:g}}=a.value;return{"--n-bezier":n,"--n-fill-color":g,"--n-font-size":r,"--n-font-size-circle":i,"--n-font-weight-circle":m,"--n-icon-color":h,"--n-icon-size-circle":c,"--n-icon-size-line":l,"--n-line-bg-processing":p,"--n-rail-color":o,"--n-rail-height":s,"--n-text-color-circle":u,"--n-text-color-line-inner":d,"--n-text-color-line-outer":f}}),c=i?b(`progress`,o(()=>e.status[0]),s,e):void 0;return{mergedClsPrefix:r,mergedIndicatorPlacement:t,gapDeg:n,cssVars:i?void 0:s,themeClass:c?.themeClass,onRender:c?.onRender}},render(){let{type:e,cssVars:n,indicatorTextColor:r,showIndicator:i,status:a,railColor:o,railStyle:s,color:c,percentage:l,viewBoxWidth:u,strokeWidth:d,mergedIndicatorPlacement:f,unit:p,borderRadius:m,fillBorderRadius:h,height:g,processing:_,circleGap:v,mergedClsPrefix:y,gapDeg:b,gapOffsetDegree:x,themeClass:S,$slots:C,onRender:w}=this;return w?.(),t(`div`,{class:[S,`${y}-progress`,`${y}-progress--${e}`,`${y}-progress--${a}`],style:n,"aria-valuemax":100,"aria-valuemin":0,"aria-valuenow":l,role:e===`circle`||e===`line`||e===`dashboard`?`progressbar`:`none`},e===`circle`||e===`dashboard`?t(T,{clsPrefix:y,status:a,showIndicator:i,indicatorTextColor:r,railColor:o,fillColor:c,railStyle:s,offsetDegree:this.offsetDegree,percentage:l,viewBoxWidth:u,strokeWidth:d,gapDegree:b===void 0?e===`dashboard`?75:0:b,gapOffsetDegree:x,unit:p},C):e===`line`?t(D,{clsPrefix:y,status:a,showIndicator:i,indicatorTextColor:r,railColor:o,fillColor:c,railStyle:s,percentage:l,processing:_,indicatorPlacement:f,unit:p,fillBorderRadius:h,railBorderRadius:m,height:g},C):e===`multiple-circle`?t(k,{clsPrefix:y,strokeWidth:d,railColor:o,fillColor:c,railStyle:s,viewBoxWidth:u,percentage:l,showIndicator:i,circleGap:v},C):null)}}),N={class:`rag-progress`},P={key:1,class:`rag-muted`,role:`status`},F=a(c({__name:`RagProgress`,props:{percentage:{},label:{},tone:{default:`default`},height:{default:9},unknown:{default:`未知`}},setup(t){let a=t,c=o(()=>a.percentage!=null&&Number.isFinite(a.percentage)&&a.percentage>=0&&a.percentage<=100);return(a,o)=>(e(),i(`div`,N,[c.value?(e(),r(n(M),{key:0,type:`line`,percentage:t.percentage,height:t.height,status:t.tone,"show-indicator":!1,"aria-label":t.label,"border-radius":3},null,8,[`percentage`,`height`,`status`,`aria-label`])):(e(),i(`span`,P,s(t.unknown),1))]))}}),[[`__scopeId`,`data-v-45caf7d5`]]);async function I(e){let t=await fetch(`/api/overview`,{signal:e,cache:`no-store`});if(!t.ok)throw Error(`HTTP ${t.status}`);let n=await t.json();if(n.schema_version!==1)throw Error(`不支持的总览接口版本`);return n}function L(e){if(e==null||!Number.isFinite(e)||e<0)return`未知`;let t=[`B`,`KiB`,`MiB`,`GiB`,`TiB`,`PiB`],n=e===0?0:Math.min(t.length-1,Math.floor(Math.log(e)/Math.log(1024)));return`${(e/1024**n).toLocaleString(`zh-CN`,{maximumFractionDigits:+!!n})} ${t[n]}`}function R(e,t=`complete`){return e==null||t===`unavailable`?`未知`:(t===`partial`?`≥ `:``)+e.toLocaleString(`zh-CN`)}function z(e){if(!e)return`未记录`;let t=new Date(e);return Number.isNaN(t.getTime())?`未知`:t.toLocaleString(`zh-CN`,{hour12:!1})}function B(e,t){return e==null||t==null||!Number.isFinite(e)||!Number.isFinite(t)||t<=0||e<0||e>t?null:100*e/t}function V(e){return e==null||!Number.isFinite(e)||e<0||e>100?`未知`:e>0&&e<.05?`<0.1%`:e<100&&e>=99.95?`>99.9%`:e.toLocaleString(`zh-CN`,{maximumFractionDigits:1})+`%`}function H(e){return e.status!==`complete`||e.files==null||e.pdf==null||e.markdown==null||e.pdf+e.markdown!==e.files?null:B(e.pdf,e.files)}function U(e){let{source:t,indexed:n,unindexed_files:r}=e;return t.status!==`complete`||n.status!==`complete`||t.files==null||r==null?null:B(t.files-r,t.files)}function W(e){let t=e.source.logical_bytes,n=e.index.logical_bytes;if(e.source.status!==`complete`||e.index.status!==`complete`||t==null||n==null)return null;let r=Math.max(t,n),i=B(t,r),a=B(n,r);return i==null||a==null?null:{source:i,index:a}}var G={full:`向量 + 全文`,fts_only:`FTS-only · 仅全文`,unknown:`未知`},K={idle:`暂无任务`,preparing:`准备中`,extracting:`提取中`,indexing:`入库中`,done:`完成`,partial:`部分成功`,failed:`失败`,interrupted:`中断`,unknown:`未知`};export{V as a,B as c,K as d,F as f,R as i,G as l,H as n,z as o,L as r,I as s,U as t,W as u};