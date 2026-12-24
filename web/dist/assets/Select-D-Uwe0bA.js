import{A as e,Bn as t,Bt as n,Cn as r,D as i,Dt as a,E as o,Et as s,Ft as c,Gt as l,Jt as u,Ln as d,Lt as f,M as p,N as m,O as h,On as g,Ot as _,Pt as v,Qt as y,Rt as b,Tn as x,_ as S,_t as C,bn as w,bt as T,c as E,dn as D,dt as ee,fn as O,gn as k,gt as A,hn as j,j as M,jn as N,kn as P,ln as F,lt as te,mn as I,nn as L,un as ne,ut as re,vn as R,vt as z,wt as B,x as V,yn as H,zt as U}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{C as W,T as G,_ as K,f as q,g as J,h as ie,k as ae,p as Y,t as X,u as Z,v as oe,w as se}from"./Popover-CLf0UyIH.js";import{S as ce,_ as le,b as ue,d as de,g as fe,h as pe,m as me,o as he,p as ge,r as _e,s as ve,u as ye,v as be,x as xe}from"./Spin-BPmyOvaV.js";import{C as Se,E as Q,T as Ce,v as we,w as Te}from"./index-DPDOUZEf.js";function Ee(e,t){let{target:n}=e;for(;n;){if(n.dataset&&n.dataset[t]!==void 0)return!0;n=n.parentElement}return!1}function De(e){return e&-e}var Oe=class{constructor(e,t){this.l=e,this.min=t;let n=Array(e+1);for(let t=0;t<e+1;++t)n[t]=0;this.ft=n}add(e,t){if(t===0)return;let{l:n,ft:r}=this;for(e+=1;e<=n;)r[e]+=t,e+=De(e)}get(e){return this.sum(e+1)-this.sum(e)}sum(e){if(e===void 0&&(e=this.l),e<=0)return 0;let{ft:t,min:n,l:r}=this;if(e>r)throw Error("[FinweckTree.sum]: `i` is larger than length.");let i=e*n;for(;e>0;)i+=t[e],e-=De(e);return i}getBound(e){let t=0,n=this.l;for(;n>t;){let r=Math.floor((t+n)/2),i=this.sum(r);if(i>e){n=r;continue}if(i<e){if(t===r)return this.sum(t+1)<=e?t+1:r;t=r}else return r}return t}},ke;function Ae(){return typeof document>`u`?!1:(ke===void 0&&(ke=`matchMedia`in window&&window.matchMedia(`(pointer:coarse)`).matches),ke)}var je;function Me(){return typeof document>`u`?1:(je===void 0&&(je=`chrome`in window?window.devicePixelRatio:1),je)}var Ne=`VVirtualListXScroll`;function Pe({columnsRef:e,renderColRef:t,renderItemWithColsRef:n}){let i=d(0),a=d(0),o=L(()=>{let t=e.value;if(t.length===0)return null;let n=new Oe(t.length,0);return t.forEach((e,t)=>{n.add(t,e.width)}),n}),s=_(()=>{let e=o.value;return e===null?0:Math.max(e.getBound(a.value)-1,0)}),c=e=>{let t=o.value;return t===null?0:t.sum(e)},l=_(()=>{let t=o.value;return t===null?0:Math.min(t.getBound(a.value+i.value)+1,e.value.length-1)});return r(Ne,{startIndexRef:s,endIndexRef:l,columnsRef:e,renderColRef:t,renderItemWithColsRef:n,getLeft:c}),{listWidthRef:i,scrollLeftRef:a}}var Fe=F({name:`VirtualListRow`,props:{index:{type:Number,required:!0},item:{type:Object,required:!0}},setup(){let{startIndexRef:e,endIndexRef:t,columnsRef:n,getLeft:r,renderColRef:i,renderItemWithColsRef:a}=O(Ne);return{startIndex:e,endIndex:t,columns:n,renderCol:i,renderItemWithCols:a,getLeft:r}},render(){let{startIndex:e,endIndex:t,columns:n,renderCol:r,renderItemWithCols:i,getLeft:a,item:o}=this;if(i!=null)return i({itemIndex:this.index,startColIndex:e,endColIndex:t,allColumns:n,item:o,getLeft:a});if(r!=null){let i=[];for(let s=e;s<=t;++s){let e=n[s];i.push(r({column:e,left:a(s),item:o}))}return i}return null}}),Ie=q(`.v-vl`,{maxHeight:`inherit`,height:`100%`,overflow:`auto`,minWidth:`1px`},[q(`&:not(.v-vl--show-scrollbar)`,{scrollbarWidth:`none`},[q(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,{width:0,height:0,display:`none`})])]),Le=F({name:`VirtualList`,inheritAttrs:!1,props:{showScrollbar:{type:Boolean,default:!0},columns:{type:Array,default:()=>[]},renderCol:Function,renderItemWithCols:Function,items:{type:Array,default:()=>[]},itemSize:{type:Number,required:!0},itemResizable:Boolean,itemsStyle:[String,Object],visibleItemsTag:{type:[String,Object],default:`div`},visibleItemsProps:Object,ignoreItemResize:Boolean,onScroll:Function,onWheel:Function,onResize:Function,defaultScrollKey:[Number,String],defaultScrollIndex:Number,keyField:{type:String,default:`key`},paddingTop:{type:[Number,String],default:0},paddingBottom:{type:[Number,String],default:0}},setup(e){let n=B();Ie.mount({id:`vueuc/virtual-list`,head:!0,anchorMetaName:Y,ssr:n}),w(()=>{let{defaultScrollIndex:t,defaultScrollKey:n}=e;t==null?n!=null&&y({key:n}):y({index:t})});let r=!1,i=!1;k(()=>{if(r=!1,!i){i=!0;return}y({top:h.value,left:s.value})}),H(()=>{r=!0,i||=!0});let a=_(()=>{if(e.renderCol==null&&e.renderItemWithCols==null||e.columns.length===0)return;let t=0;return e.columns.forEach(e=>{t+=e.width}),t}),o=L(()=>{let t=new Map,{keyField:n}=e;return e.items.forEach((e,r)=>{t.set(e[n],r)}),t}),{scrollLeftRef:s,listWidthRef:c}=Pe({columnsRef:t(e,`columns`),renderColRef:t(e,`renderCol`),renderItemWithColsRef:t(e,`renderItemWithCols`)}),l=d(null),u=d(void 0),f=new Map,p=L(()=>{let{items:t,itemSize:n,keyField:r}=e,i=new Oe(t.length,n);return t.forEach((e,t)=>{let n=e[r],a=f.get(n);a!==void 0&&i.add(t,a)}),i}),m=d(0),h=d(0),g=_(()=>Math.max(p.value.getBound(h.value-be(e.paddingTop))-1,0)),v=L(()=>{let{value:t}=u;if(t===void 0)return[];let{items:n,itemSize:r}=e,i=g.value,a=Math.min(i+Math.ceil(t/r+1),n.length-1),o=[];for(let e=i;e<=a;++e)o.push(n[e]);return o}),y=(e,t)=>{if(typeof e==`number`){C(e,t,`auto`);return}let{left:n,top:r,index:i,key:a,position:s,behavior:c,debounce:l=!0}=e;if(n!==void 0||r!==void 0)C(n,r,c);else if(i!==void 0)S(i,c,l);else if(a!==void 0){let e=o.value.get(a);e!==void 0&&S(e,c,l)}else s===`bottom`?C(0,2**53-1,c):s===`top`&&C(0,0,c)},b,x=null;function S(t,n,r){let{value:i}=p,a=i.sum(t)+be(e.paddingTop);if(!r)l.value.scrollTo({left:0,top:a,behavior:n});else{b=t,x!==null&&window.clearTimeout(x),x=window.setTimeout(()=>{b=void 0,x=null},16);let{scrollTop:e,offsetHeight:r}=l.value;if(a>e){let o=i.get(t);a+o<=e+r||l.value.scrollTo({left:0,top:a+o-r,behavior:n})}else l.value.scrollTo({left:0,top:a,behavior:n})}}function C(e,t,n){l.value.scrollTo({left:e,top:t,behavior:n})}function T(t,n){if(r||e.ignoreItemResize||M(n.target))return;let{value:i}=p,a=o.value.get(t),s=i.get(a),c=n.borderBoxSize?.[0]?.blockSize??n.contentRect.height;if(c===s)return;c-e.itemSize===0?f.delete(t):f.set(t,c-e.itemSize);let u=c-s;if(u===0)return;i.add(a,u);let d=l.value;if(d!=null){if(b===void 0){let e=i.sum(a);d.scrollTop>e&&d.scrollBy(0,u)}else(a<b||a===b&&c+i.sum(a)>d.scrollTop+d.offsetHeight)&&d.scrollBy(0,u);j()}m.value++}let E=!Ae(),D=!1;function ee(t){var n;(n=e.onScroll)==null||n.call(e,t),(!E||!D)&&j()}function O(t){var n;if((n=e.onWheel)==null||n.call(e,t),E){let e=l.value;if(e!=null){if(t.deltaX===0&&(e.scrollTop===0&&t.deltaY<=0||e.scrollTop+e.offsetHeight>=e.scrollHeight&&t.deltaY>=0))return;t.preventDefault(),e.scrollTop+=t.deltaY/Me(),e.scrollLeft+=t.deltaX/Me(),j(),D=!0,ae(()=>{D=!1})}}}function A(t){if(r||M(t.target))return;if(e.renderCol==null&&e.renderItemWithCols==null){if(t.contentRect.height===u.value)return}else if(t.contentRect.height===u.value&&t.contentRect.width===c.value)return;u.value=t.contentRect.height,c.value=t.contentRect.width;let{onResize:n}=e;n!==void 0&&n(t)}function j(){let{value:e}=l;e!=null&&(h.value=e.scrollTop,s.value=e.scrollLeft)}function M(e){let t=e;for(;t!==null;){if(t.style.display===`none`)return!0;t=t.parentElement}return!1}return{listHeight:u,listStyle:{overflow:`auto`},keyToIndex:o,itemsStyle:L(()=>{let{itemResizable:t}=e,n=xe(p.value.sum());return m.value,[e.itemsStyle,{boxSizing:`content-box`,width:xe(a.value),height:t?``:n,minHeight:t?n:``,paddingTop:xe(e.paddingTop),paddingBottom:xe(e.paddingBottom)}]}),visibleItemsStyle:L(()=>(m.value,{transform:`translateY(${xe(p.value.sum(g.value))})`})),viewportItems:v,listElRef:l,itemsElRef:d(null),scrollTo:y,handleListResize:A,handleListScroll:ee,handleListWheel:O,handleItemResize:T}},render(){let{itemResizable:e,keyField:t,keyToIndex:n,visibleItemsTag:r}=this;return D(ge,{onResize:this.handleListResize},{default:()=>{var i;return D(`div`,I(this.$attrs,{class:[`v-vl`,this.showScrollbar&&`v-vl--show-scrollbar`],onScroll:this.handleListScroll,onWheel:this.handleListWheel,ref:`listElRef`}),[this.items.length===0?(i=this.$slots).empty?.call(i):D(`div`,{ref:`itemsElRef`,class:`v-vl-items`,style:this.itemsStyle},[D(r,Object.assign({class:`v-vl-visible-items`,style:this.visibleItemsStyle},this.visibleItemsProps),{default:()=>{let{renderCol:r,renderItemWithCols:i}=this;return this.viewportItems.map(a=>{let o=a[t],s=n.get(o),c=r==null?void 0:D(Fe,{index:s,item:a}),l=i==null?void 0:D(Fe,{index:s,item:a}),u=this.$slots.default({item:a,renderedCols:c,renderedItemWithCols:l,index:s})[0];return e?D(ge,{key:o,onResize:e=>this.handleItemResize(o,e)},{default:()=>u}):(u.key=o,u)})}})])])}})}}),$=`v-hidden`,Re=q(`[v-hidden]`,{display:`none!important`}),ze=F({name:`Overflow`,props:{getCounter:Function,getTail:Function,updateCounter:Function,onUpdateCount:Function,onUpdateOverflow:Function},setup(e,{slots:t}){let n=d(null),r=d(null);function i(i){let{value:a}=n,{getCounter:o,getTail:s}=e,c;if(c=o===void 0?r.value:o(),!a||!c)return;c.hasAttribute($)&&c.removeAttribute($);let{children:l}=a;if(i.showAllItemsBeforeCalculate)for(let e of l)e.hasAttribute($)&&e.removeAttribute($);let u=a.offsetWidth,d=[],f=t.tail?s?.():null,p=f?f.offsetWidth:0,m=!1,h=a.children.length-+!!t.tail;for(let t=0;t<h-1;++t){if(t<0)continue;let n=l[t];if(m){n.hasAttribute($)||n.setAttribute($,``);continue}n.hasAttribute($)&&n.removeAttribute($);let r=n.offsetWidth;if(p+=r,d[t]=r,p>u){let{updateCounter:n}=e;for(let r=t;r>=0;--r){let i=h-1-r;n===void 0?c.textContent=`${i}`:n(i);let a=c.offsetWidth;if(p-=d[r],p+a<=u||r===0){m=!0,t=r-1,f&&(t===-1?(f.style.maxWidth=`${u-a}px`,f.style.boxSizing=`border-box`):f.style.maxWidth=``);let{onUpdateCount:n}=e;n&&n(i);break}}}}let{onUpdateOverflow:g}=e;m?g!==void 0&&g(!0):(g!==void 0&&g(!1),c.setAttribute($,``))}let a=B();return Re.mount({id:`vueuc/overflow`,head:!0,anchorMetaName:Y,ssr:a}),w(()=>i({showAllItemsBeforeCalculate:!1})),{selfRef:n,counterRef:r,sync:i}},render(){let{$slots:e}=this;return j(()=>this.sync({showAllItemsBeforeCalculate:!1})),D(`div`,{class:`v-overflow`,ref:`selfRef`},[x(e,`default`),e.counter?e.counter():D(`span`,{style:{display:`inline-block`},ref:`counterRef`}),e.tail?e.tail():null])}});function Be(e,t){t&&(w(()=>{let{value:n}=e;n&&me.registerHandler(n,t)}),g(e,(e,t)=>{t&&me.unregisterHandler(t)},{deep:!1}),R(()=>{let{value:t}=e;t&&me.unregisterHandler(t)}))}var Ve=new WeakSet;function He(e){Ve.add(e)}function Ue(e){return!Ve.has(e)}function We(e){switch(typeof e){case`string`:return e||void 0;case`number`:return String(e);default:return}}function Ge(e){let t=e.filter(e=>e!==void 0);if(t.length!==0)return t.length===1?t[0]:t=>{e.forEach(e=>{e&&e(t)})}}var Ke=F({name:`Checkmark`,render(){return D(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 16 16`},D(`g`,{fill:`none`},D(`path`,{d:`M14.046 3.486a.75.75 0 0 1-.032 1.06l-7.93 7.474a.85.85 0 0 1-1.188-.022l-2.68-2.72a.75.75 0 1 1 1.068-1.053l2.234 2.267l7.468-7.038a.75.75 0 0 1 1.06.032z`,fill:`currentColor`})))}}),qe=F({name:`ChevronDown`,render(){return D(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},D(`path`,{d:`M3.14645 5.64645C3.34171 5.45118 3.65829 5.45118 3.85355 5.64645L8 9.79289L12.1464 5.64645C12.3417 5.45118 12.6583 5.45118 12.8536 5.64645C13.0488 5.84171 13.0488 6.15829 12.8536 6.35355L8.35355 10.8536C8.15829 11.0488 7.84171 11.0488 7.64645 10.8536L3.14645 6.35355C2.95118 6.15829 2.95118 5.84171 3.14645 5.64645Z`,fill:`currentColor`}))}}),Je=o(`clear`,()=>D(`svg`,{viewBox:`0 0 16 16`,version:`1.1`,xmlns:`http://www.w3.org/2000/svg`},D(`g`,{stroke:`none`,"stroke-width":`1`,fill:`none`,"fill-rule":`evenodd`},D(`g`,{fill:`currentColor`,"fill-rule":`nonzero`},D(`path`,{d:`M8,2 C11.3137085,2 14,4.6862915 14,8 C14,11.3137085 11.3137085,14 8,14 C4.6862915,14 2,11.3137085 2,8 C2,4.6862915 4.6862915,2 8,2 Z M6.5343055,5.83859116 C6.33943736,5.70359511 6.07001296,5.72288026 5.89644661,5.89644661 L5.89644661,5.89644661 L5.83859116,5.9656945 C5.70359511,6.16056264 5.72288026,6.42998704 5.89644661,6.60355339 L5.89644661,6.60355339 L7.293,8 L5.89644661,9.39644661 L5.83859116,9.4656945 C5.70359511,9.66056264 5.72288026,9.92998704 5.89644661,10.1035534 L5.89644661,10.1035534 L5.9656945,10.1614088 C6.16056264,10.2964049 6.42998704,10.2771197 6.60355339,10.1035534 L6.60355339,10.1035534 L8,8.707 L9.39644661,10.1035534 L9.4656945,10.1614088 C9.66056264,10.2964049 9.92998704,10.2771197 10.1035534,10.1035534 L10.1035534,10.1035534 L10.1614088,10.0343055 C10.2964049,9.83943736 10.2771197,9.57001296 10.1035534,9.39644661 L10.1035534,9.39644661 L8.707,8 L10.1035534,6.60355339 L10.1614088,6.5343055 C10.2964049,6.33943736 10.2771197,6.07001296 10.1035534,5.89644661 L10.1035534,5.89644661 L10.0343055,5.83859116 C9.83943736,5.70359511 9.57001296,5.72288026 9.39644661,5.89644661 L9.39644661,5.89644661 L8,7.293 L6.60355339,5.89644661 Z`}))))),Ye=F({name:`Eye`,render(){return D(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},D(`path`,{d:`M255.66 112c-77.94 0-157.89 45.11-220.83 135.33a16 16 0 0 0-.27 17.77C82.92 340.8 161.8 400 255.66 400c92.84 0 173.34-59.38 221.79-135.25a16.14 16.14 0 0 0 0-17.47C428.89 172.28 347.8 112 255.66 112z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`}),D(`circle`,{cx:`256`,cy:`256`,r:`80`,fill:`none`,stroke:`currentColor`,"stroke-miterlimit":`10`,"stroke-width":`32`}))}}),Xe=F({name:`EyeOff`,render(){return D(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},D(`path`,{d:`M432 448a15.92 15.92 0 0 1-11.31-4.69l-352-352a16 16 0 0 1 22.62-22.62l352 352A16 16 0 0 1 432 448z`,fill:`currentColor`}),D(`path`,{d:`M255.66 384c-41.49 0-81.5-12.28-118.92-36.5c-34.07-22-64.74-53.51-88.7-91v-.08c19.94-28.57 41.78-52.73 65.24-72.21a2 2 0 0 0 .14-2.94L93.5 161.38a2 2 0 0 0-2.71-.12c-24.92 21-48.05 46.76-69.08 76.92a31.92 31.92 0 0 0-.64 35.54c26.41 41.33 60.4 76.14 98.28 100.65C162 402 207.9 416 255.66 416a239.13 239.13 0 0 0 75.8-12.58a2 2 0 0 0 .77-3.31l-21.58-21.58a4 4 0 0 0-3.83-1a204.8 204.8 0 0 1-51.16 6.47z`,fill:`currentColor`}),D(`path`,{d:`M490.84 238.6c-26.46-40.92-60.79-75.68-99.27-100.53C349 110.55 302 96 255.66 96a227.34 227.34 0 0 0-74.89 12.83a2 2 0 0 0-.75 3.31l21.55 21.55a4 4 0 0 0 3.88 1a192.82 192.82 0 0 1 50.21-6.69c40.69 0 80.58 12.43 118.55 37c34.71 22.4 65.74 53.88 89.76 91a.13.13 0 0 1 0 .16a310.72 310.72 0 0 1-64.12 72.73a2 2 0 0 0-.15 2.95l19.9 19.89a2 2 0 0 0 2.7.13a343.49 343.49 0 0 0 68.64-78.48a32.2 32.2 0 0 0-.1-34.78z`,fill:`currentColor`}),D(`path`,{d:`M256 160a95.88 95.88 0 0 0-21.37 2.4a2 2 0 0 0-1 3.38l112.59 112.56a2 2 0 0 0 3.38-1A96 96 0 0 0 256 160z`,fill:`currentColor`}),D(`path`,{d:`M165.78 233.66a2 2 0 0 0-3.38 1a96 96 0 0 0 115 115a2 2 0 0 0 1-3.38z`,fill:`currentColor`}))}}),Ze=c(`base-clear`,`
 flex-shrink: 0;
 height: 1em;
 width: 1em;
 position: relative;
`,[v(`>`,[f(`clear`,`
 font-size: var(--n-clear-size);
 height: 1em;
 width: 1em;
 cursor: pointer;
 color: var(--n-clear-color);
 transition: color .3s var(--n-bezier);
 display: flex;
 `,[v(`&:hover`,`
 color: var(--n-clear-color-hover)!important;
 `),v(`&:active`,`
 color: var(--n-clear-color-pressed)!important;
 `)]),f(`placeholder`,`
 display: flex;
 `),f(`clear, placeholder`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[V({originalTransform:`translateX(-50%) translateY(-50%)`,left:`50%`,top:`50%`})])])]),Qe=F({name:`BaseClear`,props:{clsPrefix:{type:String,required:!0},show:Boolean,onClear:Function},setup(e){return M(`-base-clear`,Ze,t(e,`clsPrefix`)),{handleMouseDown(e){e.preventDefault()}}},render(){let{clsPrefix:e}=this;return D(`div`,{class:`${e}-base-clear`},D(i,null,{default:()=>{var t;return this.show?D(`div`,{key:`dismiss`,class:`${e}-base-clear__clear`,onClick:this.onClear,onMousedown:this.handleMouseDown,"data-clear":!0},A(this.$slots.icon,()=>[D(h,{clsPrefix:e},{default:()=>D(Je,null)})])):D(`div`,{key:`icon`,class:`${e}-base-clear__placeholder`},(t=this.$slots).placeholder?.call(t))}}))}}),$e=F({props:{onFocus:Function,onBlur:Function},setup(e){return()=>D(`div`,{style:`width: 0; height: 0`,tabindex:0,onFocus:e.onFocus,onBlur:e.onBlur})}});function et(e){return Array.isArray(e)?e:[e]}var tt={STOP:`STOP`};function nt(e,t){let n=t(e);e.children!==void 0&&n!==tt.STOP&&e.children.forEach(e=>nt(e,t))}function rt(e,t={}){let{preserveGroup:n=!1}=t,r=[],i=n?e=>{e.isLeaf||(r.push(e.key),a(e.children))}:e=>{e.isLeaf||(e.isGroup||r.push(e.key),a(e.children))};function a(e){e.forEach(i)}return a(e),r}function it(e,t){let{isLeaf:n}=e;return n===void 0?!t(e):n}function at(e){return e.children}function ot(e){return e.key}function st(){return!1}function ct(e,t){let{isLeaf:n}=e;return!(n===!1&&!Array.isArray(t(e)))}function lt(e){return e.disabled===!0}function ut(e,t){return e.isLeaf===!1&&!Array.isArray(t(e))}function dt(e){return e==null?[]:Array.isArray(e)?e:e.checkedKeys??[]}function ft(e){return e==null||Array.isArray(e)?[]:e.indeterminateKeys??[]}function pt(e,t){let n=new Set(e);return t.forEach(e=>{n.has(e)||n.add(e)}),Array.from(n)}function mt(e,t){let n=new Set(e);return t.forEach(e=>{n.has(e)&&n.delete(e)}),Array.from(n)}function ht(e){return e?.type===`group`}function gt(e){let t=new Map;return e.forEach((e,n)=>{t.set(e.key,n)}),e=>t.get(e)??null}var _t=class extends Error{constructor(){super(),this.message=`SubtreeNotLoadedError: checking a subtree whose required nodes are not fully loaded.`}};function vt(e,t,n,r){return St(t.concat(e),n,r,!1)}function yt(e,t){let n=new Set;return e.forEach(e=>{let r=t.treeNodeMap.get(e);if(r!==void 0){let e=r.parent;for(;e!==null&&!(e.disabled||n.has(e.key));)n.add(e.key),e=e.parent}}),n}function bt(e,t,n,r){let i=St(t,n,r,!1),a=St(e,n,r,!0),o=yt(e,n),s=[];return i.forEach(e=>{(a.has(e)||o.has(e))&&s.push(e)}),s.forEach(e=>i.delete(e)),i}function xt(e,t){let{checkedKeys:n,keysToCheck:r,keysToUncheck:i,indeterminateKeys:a,cascade:o,leafOnly:s,checkStrategy:c,allowNotLoaded:l}=e;if(!o)return r===void 0?i===void 0?{checkedKeys:Array.from(n),indeterminateKeys:Array.from(a)}:{checkedKeys:mt(n,i),indeterminateKeys:Array.from(a)}:{checkedKeys:pt(n,r),indeterminateKeys:Array.from(a)};let{levelTreeNodeMap:u}=t,d;d=i===void 0?r===void 0?St(n,t,l,!1):vt(r,n,t,l):bt(i,n,t,l);let f=c===`parent`,p=c===`child`||s,m=d,h=new Set,g=Math.max.apply(null,Array.from(u.keys()));for(let e=g;e>=0;--e){let t=e===0,n=u.get(e);for(let e of n){if(e.isLeaf)continue;let{key:n,shallowLoaded:r}=e;if(p&&r&&e.children.forEach(e=>{!e.disabled&&!e.isLeaf&&e.shallowLoaded&&m.has(e.key)&&m.delete(e.key)}),e.disabled||!r)continue;let i=!0,a=!1,o=!0;for(let t of e.children){let e=t.key;if(!t.disabled){if(o&&=!1,m.has(e))a=!0;else if(h.has(e)){a=!0,i=!1;break}else if(i=!1,a)break}}i&&!o?(f&&e.children.forEach(e=>{!e.disabled&&m.has(e.key)&&m.delete(e.key)}),m.add(n)):a&&h.add(n),t&&p&&m.has(n)&&m.delete(n)}}return{checkedKeys:Array.from(m),indeterminateKeys:Array.from(h)}}function St(e,t,n,r){let{treeNodeMap:i,getChildren:a}=t,o=new Set,s=new Set(e);return e.forEach(e=>{let t=i.get(e);t!==void 0&&nt(t,e=>{if(e.disabled)return tt.STOP;let{key:t}=e;if(!o.has(t)&&(o.add(t),s.add(t),ut(e.rawNode,a))){if(r)return tt.STOP;if(!n)throw new _t}})}),s}function Ct(e,{includeGroup:t=!1,includeSelf:n=!0},r){let i=r.treeNodeMap,a=e==null?null:i.get(e)??null,o={keyPath:[],treeNodePath:[],treeNode:a};if(a?.ignored)return o.treeNode=null,o;for(;a;)!a.ignored&&(t||!a.isGroup)&&o.treeNodePath.push(a),a=a.parent;return o.treeNodePath.reverse(),n||o.treeNodePath.pop(),o.keyPath=o.treeNodePath.map(e=>e.key),o}function wt(e){if(e.length===0)return null;let t=e[0];return t.isGroup||t.ignored||t.disabled?t.getNext():t}function Tt(e,t){let n=e.siblings,r=n.length,{index:i}=e;return t?n[(i+1)%r]:i===n.length-1?null:n[i+1]}function Et(e,t,{loop:n=!1,includeDisabled:r=!1}={}){let i=t===`prev`?Dt:Tt,a={reverse:t===`prev`},o=!1,s=null;function c(t){if(t!==null){if(t===e){if(!o)o=!0;else if(!e.disabled&&!e.isGroup){s=e;return}}else if((!t.disabled||r)&&!t.ignored&&!t.isGroup){s=t;return}if(t.isGroup){let e=kt(t,a);e===null?c(i(t,n)):s=e}else{let e=i(t,!1);if(e!==null)c(e);else{let e=Ot(t);e?.isGroup?c(i(e,n)):n&&c(i(t,!0))}}}}return c(e),s}function Dt(e,t){let n=e.siblings,r=n.length,{index:i}=e;return t?n[(i-1+r)%r]:i===0?null:n[i-1]}function Ot(e){return e.parent}function kt(e,t={}){let{reverse:n=!1}=t,{children:r}=e;if(r){let{length:e}=r,i=n?e-1:0,a=n?-1:e,o=n?-1:1;for(let e=i;e!==a;e+=o){let n=r[e];if(!n.disabled&&!n.ignored)if(n.isGroup){let e=kt(n,t);if(e!==null)return e}else return n}}return null}var At={getChild(){return this.ignored?null:kt(this)},getParent(){let{parent:e}=this;return e?.isGroup?e.getParent():e},getNext(e={}){return Et(this,`next`,e)},getPrev(e={}){return Et(this,`prev`,e)}};function jt(e,t){let n=t?new Set(t):void 0,r=[];function i(e){e.forEach(e=>{r.push(e),!(e.isLeaf||!e.children||e.ignored)&&(e.isGroup||n===void 0||n.has(e.key))&&i(e.children)})}return i(e),r}function Mt(e,t){let n=e.key;for(;t;){if(t.key===n)return!0;t=t.parent}return!1}function Nt(e,t,n,r,i,a=null,o=0){let s=[];return e.forEach((c,l)=>{var u;let d=Object.create(r);if(d.rawNode=c,d.siblings=s,d.level=o,d.index=l,d.isFirstChild=l===0,d.isLastChild=l+1===e.length,d.parent=a,!d.ignored){let e=i(c);Array.isArray(e)&&(d.children=Nt(e,t,n,r,i,d,o+1))}s.push(d),t.set(d.key,d),n.has(o)||n.set(o,[]),(u=n.get(o))==null||u.push(d)}),s}function Pt(e,t={}){let n=new Map,r=new Map,{getDisabled:i=lt,getIgnored:a=st,getIsGroup:o=ht,getKey:s=ot}=t,c=t.getChildren??at,l=t.ignoreEmptyChildren?e=>{let t=c(e);return Array.isArray(t)?t.length?t:null:t}:c,u=Nt(e,n,r,Object.assign({get key(){return s(this.rawNode)},get disabled(){return i(this.rawNode)},get isGroup(){return o(this.rawNode)},get isLeaf(){return it(this.rawNode,l)},get shallowLoaded(){return ct(this.rawNode,l)},get ignored(){return a(this.rawNode)},contains(e){return Mt(this,e)}},At),l);function d(e){if(e==null)return null;let t=n.get(e);return t&&!t.isGroup&&!t.ignored?t:null}function f(e){if(e==null)return null;let t=n.get(e);return t&&!t.ignored?t:null}function p(e,t){let n=f(e);return n?n.getPrev(t):null}function m(e,t){let n=f(e);return n?n.getNext(t):null}function h(e){let t=f(e);return t?t.getParent():null}function g(e){let t=f(e);return t?t.getChild():null}let _={treeNodes:u,treeNodeMap:n,levelTreeNodeMap:r,maxLevel:Math.max(...r.keys()),getChildren:l,getFlattenedNodes(e){return jt(u,e)},getNode:d,getPrev:p,getNext:m,getParent:h,getChild:g,getFirstAvailableNode(){return wt(u)},getPath(e,t={}){return Ct(e,t,_)},getCheckedKeys(e,t={}){let{cascade:n=!0,leafOnly:r=!1,checkStrategy:i=`all`,allowNotLoaded:a=!1}=t;return xt({checkedKeys:dt(e),indeterminateKeys:ft(e),cascade:n,leafOnly:r,checkStrategy:i,allowNotLoaded:a},_)},check(e,t,n={}){let{cascade:r=!0,leafOnly:i=!1,checkStrategy:a=`all`,allowNotLoaded:o=!1}=n;return xt({checkedKeys:dt(t),indeterminateKeys:ft(t),keysToCheck:e==null?[]:et(e),cascade:r,leafOnly:i,checkStrategy:a,allowNotLoaded:o},_)},uncheck(e,t,n={}){let{cascade:r=!0,leafOnly:i=!1,checkStrategy:a=`all`,allowNotLoaded:o=!1}=n;return xt({checkedKeys:dt(t),indeterminateKeys:ft(t),keysToUncheck:e==null?[]:et(e),cascade:r,leafOnly:i,checkStrategy:a,allowNotLoaded:o},_)},getNonLeafKeys(e={}){return rt(u,e)}};return _}var Ft=F({name:`NBaseSelectGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{renderLabelRef:e,renderOptionRef:t,labelFieldRef:n,nodePropsRef:r}=O(se);return{labelField:n,nodeProps:r,renderLabel:e,renderOption:t}},render(){let{clsPrefix:e,renderLabel:t,renderOption:n,nodeProps:r,tmNode:{rawNode:i}}=this,a=r?.(i),o=t?t(i,!1):Q(i[this.labelField],i,!1),s=D(`div`,Object.assign({},a,{class:[`${e}-base-select-group-header`,a?.class]}),o);return i.render?i.render({node:s,option:i}):n?n({node:s,option:i,selected:!1}):s}});function It(e,t){return D(l,{name:`fade-in-scale-up-transition`},{default:()=>e?D(h,{clsPrefix:t,class:`${t}-base-select-option__check`},{default:()=>D(Ke)}):null})}var Lt=F({name:`NBaseSelectOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(e){let{valueRef:t,pendingTmNodeRef:n,multipleRef:r,valueSetRef:i,renderLabelRef:a,renderOptionRef:o,labelFieldRef:s,valueFieldRef:c,showCheckmarkRef:l,nodePropsRef:u,handleOptionClick:d,handleOptionMouseEnter:f}=O(se),p=_(()=>{let{value:t}=n;return t?e.tmNode.key===t.key:!1});function m(t){let{tmNode:n}=e;n.disabled||d(t,n)}function h(t){let{tmNode:n}=e;n.disabled||f(t,n)}function g(t){let{tmNode:n}=e,{value:r}=p;n.disabled||r||f(t,n)}return{multiple:r,isGrouped:_(()=>{let{tmNode:t}=e,{parent:n}=t;return n&&n.rawNode.type===`group`}),showCheckmark:l,nodeProps:u,isPending:p,isSelected:_(()=>{let{value:n}=t,{value:a}=r;if(n===null)return!1;let o=e.tmNode.rawNode[c.value];if(a){let{value:e}=i;return e.has(o)}return n===o}),labelField:s,renderLabel:a,renderOption:o,handleMouseMove:g,handleMouseEnter:h,handleClick:m}},render(){let{clsPrefix:e,tmNode:{rawNode:t},isSelected:n,isPending:r,isGrouped:i,showCheckmark:a,nodeProps:o,renderOption:s,renderLabel:c,handleClick:l,handleMouseEnter:u,handleMouseMove:d}=this,f=It(n,e),p=c?[c(t,n),a&&f]:[Q(t[this.labelField],t,n),a&&f],m=o?.(t),h=D(`div`,Object.assign({},m,{class:[`${e}-base-select-option`,t.class,m?.class,{[`${e}-base-select-option--disabled`]:t.disabled,[`${e}-base-select-option--selected`]:n,[`${e}-base-select-option--grouped`]:i,[`${e}-base-select-option--pending`]:r,[`${e}-base-select-option--show-checkmark`]:a}],style:[m?.style||``,t.style||``],onClick:Ge([l,m?.onClick]),onMouseenter:Ge([u,m?.onMouseenter]),onMousemove:Ge([d,m?.onMousemove])}),D(`div`,{class:`${e}-base-select-option__content`},p));return t.render?t.render({node:h,option:t,selected:n}):s?s({node:h,option:t,selected:n}):h}}),{cubicBezierEaseIn:Rt,cubicBezierEaseOut:zt}=p;function Bt({transformOrigin:e=`inherit`,duration:t=`.2s`,enterScale:n=`.9`,originalTransform:r=``,originalTransition:i=``}={}){return[v(`&.fade-in-scale-up-transition-leave-active`,{transformOrigin:e,transition:`opacity ${t} ${Rt}, transform ${t} ${Rt} ${i&&`,${i}`}`}),v(`&.fade-in-scale-up-transition-enter-active`,{transformOrigin:e,transition:`opacity ${t} ${zt}, transform ${t} ${zt} ${i&&`,${i}`}`}),v(`&.fade-in-scale-up-transition-enter-from, &.fade-in-scale-up-transition-leave-to`,{opacity:0,transform:`${r} scale(${n})`}),v(`&.fade-in-scale-up-transition-leave-from, &.fade-in-scale-up-transition-enter-to`,{opacity:1,transform:`${r} scale(1)`})]}var Vt=c(`base-select-menu`,`
 line-height: 1.5;
 outline: none;
 z-index: 0;
 position: relative;
 border-radius: var(--n-border-radius);
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-color);
`,[c(`scrollbar`,`
 max-height: var(--n-height);
 `),c(`virtual-list`,`
 max-height: var(--n-height);
 `),c(`base-select-option`,`
 min-height: var(--n-option-height);
 font-size: var(--n-option-font-size);
 display: flex;
 align-items: center;
 `,[f(`content`,`
 z-index: 1;
 white-space: nowrap;
 text-overflow: ellipsis;
 overflow: hidden;
 `)]),c(`base-select-group-header`,`
 min-height: var(--n-option-height);
 font-size: .93em;
 display: flex;
 align-items: center;
 `),c(`base-select-menu-option-wrapper`,`
 position: relative;
 width: 100%;
 `),f(`loading, empty`,`
 display: flex;
 padding: 12px 32px;
 flex: 1;
 justify-content: center;
 `),f(`loading`,`
 color: var(--n-loading-color);
 font-size: var(--n-loading-size);
 `),f(`header`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),f(`action`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-top: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),c(`base-select-group-header`,`
 position: relative;
 cursor: default;
 padding: var(--n-option-padding);
 color: var(--n-group-header-text-color);
 `),c(`base-select-option`,`
 cursor: pointer;
 position: relative;
 padding: var(--n-option-padding);
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 box-sizing: border-box;
 color: var(--n-option-text-color);
 opacity: 1;
 `,[b(`show-checkmark`,`
 padding-right: calc(var(--n-option-padding-right) + 20px);
 `),v(`&::before`,`
 content: "";
 position: absolute;
 left: 4px;
 right: 4px;
 top: 0;
 bottom: 0;
 border-radius: var(--n-border-radius);
 transition: background-color .3s var(--n-bezier);
 `),v(`&:active`,`
 color: var(--n-option-text-color-pressed);
 `),b(`grouped`,`
 padding-left: calc(var(--n-option-padding-left) * 1.5);
 `),b(`pending`,[v(`&::before`,`
 background-color: var(--n-option-color-pending);
 `)]),b(`selected`,`
 color: var(--n-option-text-color-active);
 `,[v(`&::before`,`
 background-color: var(--n-option-color-active);
 `),b(`pending`,[v(`&::before`,`
 background-color: var(--n-option-color-active-pending);
 `)])]),b(`disabled`,`
 cursor: not-allowed;
 `,[U(`selected`,`
 color: var(--n-option-text-color-disabled);
 `),b(`selected`,`
 opacity: var(--n-option-opacity-disabled);
 `)]),f(`check`,`
 font-size: 16px;
 position: absolute;
 right: calc(var(--n-option-padding-right) - 4px);
 top: calc(50% - 7px);
 color: var(--n-option-check-color);
 transition: color .3s var(--n-bezier);
 `,[Bt({enterScale:`0.5`})])])]),Ht=F({name:`InternalSelectMenu`,props:Object.assign(Object.assign({},e.props),{clsPrefix:{type:String,required:!0},scrollable:{type:Boolean,default:!0},treeMate:{type:Object,required:!0},multiple:Boolean,size:{type:String,default:`medium`},value:{type:[String,Number,Array],default:null},autoPending:Boolean,virtualScroll:{type:Boolean,default:!0},show:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},loading:Boolean,focusable:Boolean,renderLabel:Function,renderOption:Function,nodeProps:Function,showCheckmark:{type:Boolean,default:!0},onMousedown:Function,onScroll:Function,onFocus:Function,onBlur:Function,onKeyup:Function,onKeydown:Function,onTabOut:Function,onMouseenter:Function,onMouseleave:Function,onResize:Function,resetMenuOnOptionsChange:{type:Boolean,default:!0},inlineThemeDisabled:Boolean,scrollbarProps:Object,onToggle:Function}),setup(i){let{mergedClsPrefixRef:a,mergedRtlRef:o,mergedComponentPropsRef:s}=ee(i),c=m(`InternalSelectMenu`,o,a),l=e(`InternalSelectMenu`,`-internal-select-menu`,Vt,Ce,i,t(i,`clsPrefix`)),u=d(null),f=d(null),p=d(null),h=L(()=>i.treeMate.getFlattenedNodes()),_=L(()=>gt(h.value)),v=d(null);function y(){let{treeMate:e}=i,t=null,{value:n}=i;n===null?t=e.getFirstAvailableNode():(t=i.multiple?e.getNode((n||[])[(n||[]).length-1]):e.getNode(n),(!t||t.disabled)&&(t=e.getFirstAvailableNode())),V(t||null)}function b(){let{value:e}=v;e&&!i.treeMate.getNode(e.key)&&(v.value=null)}let x;g(()=>i.show,e=>{e?x=g(()=>i.treeMate,()=>{i.resetMenuOnOptionsChange?(i.autoPending?y():b(),j(H)):b()},{immediate:!0}):x?.()},{immediate:!0}),R(()=>{x?.()});let S=L(()=>be(l.value.self[n(`optionHeight`,i.size)])),C=L(()=>ue(l.value.self[n(`padding`,i.size)])),T=L(()=>i.multiple&&Array.isArray(i.value)?new Set(i.value):new Set),E=L(()=>{let e=h.value;return e&&e.length===0}),D=L(()=>s?.value?.Select?.renderEmpty);function O(e){let{onToggle:t}=i;t&&t(e)}function k(e){let{onScroll:t}=i;t&&t(e)}function A(e){var t;(t=p.value)==null||t.sync(),k(e)}function M(){var e;(e=p.value)==null||e.sync()}function N(){let{value:e}=v;return e||null}function P(e,t){t.disabled||V(t,!1)}function F(e,t){t.disabled||O(t)}function te(e){var t;Ee(e,`action`)||(t=i.onKeyup)==null||t.call(i,e)}function I(e){var t;Ee(e,`action`)||(t=i.onKeydown)==null||t.call(i,e)}function ne(e){var t;(t=i.onMousedown)==null||t.call(i,e),!i.focusable&&e.preventDefault()}function z(){let{value:e}=v;e&&V(e.getNext({loop:!0}),!0)}function B(){let{value:e}=v;e&&V(e.getPrev({loop:!0}),!0)}function V(e,t=!1){v.value=e,t&&H()}function H(){var e,t;let n=v.value;if(!n)return;let r=_.value(n.key);r!==null&&(i.virtualScroll?(e=f.value)==null||e.scrollTo({index:r}):(t=p.value)==null||t.scrollTo({index:r,elSize:S.value}))}function U(e){var t;u.value?.contains(e.target)&&((t=i.onFocus)==null||t.call(i,e))}function G(e){var t;u.value?.contains(e.relatedTarget)||(t=i.onBlur)==null||t.call(i,e)}r(se,{handleOptionMouseEnter:P,handleOptionClick:F,valueSetRef:T,pendingTmNodeRef:v,nodePropsRef:t(i,`nodeProps`),showCheckmarkRef:t(i,`showCheckmark`),multipleRef:t(i,`multiple`),valueRef:t(i,`value`),renderLabelRef:t(i,`renderLabel`),renderOptionRef:t(i,`renderOption`),labelFieldRef:t(i,`labelField`),valueFieldRef:t(i,`valueField`)}),r(W,u),w(()=>{let{value:e}=p;e&&e.sync()});let K=L(()=>{let{size:e}=i,{common:{cubicBezierEaseInOut:t},self:{height:r,borderRadius:a,color:o,groupHeaderTextColor:s,actionDividerColor:c,optionTextColorPressed:u,optionTextColor:d,optionTextColorDisabled:f,optionTextColorActive:p,optionOpacityDisabled:m,optionCheckColor:h,actionTextColor:g,optionColorPending:_,optionColorActive:v,loadingColor:y,loadingSize:b,optionColorActivePending:x,[n(`optionFontSize`,e)]:S,[n(`optionHeight`,e)]:C,[n(`optionPadding`,e)]:w}}=l.value;return{"--n-height":r,"--n-action-divider-color":c,"--n-action-text-color":g,"--n-bezier":t,"--n-border-radius":a,"--n-color":o,"--n-option-font-size":S,"--n-group-header-text-color":s,"--n-option-check-color":h,"--n-option-color-pending":_,"--n-option-color-active":v,"--n-option-color-active-pending":x,"--n-option-height":C,"--n-option-opacity-disabled":m,"--n-option-text-color":d,"--n-option-text-color-active":p,"--n-option-text-color-disabled":f,"--n-option-text-color-pressed":u,"--n-option-padding":w,"--n-option-padding-left":ue(w,`left`),"--n-option-padding-right":ue(w,`right`),"--n-loading-color":y,"--n-loading-size":b}}),{inlineThemeDisabled:q}=i,J=q?re(`internal-select-menu`,L(()=>i.size[0]),K,i):void 0,ie={selfRef:u,next:z,prev:B,getPendingTmNode:N};return Be(u,i.onResize),Object.assign({mergedTheme:l,mergedClsPrefix:a,rtlEnabled:c,virtualListRef:f,scrollbarRef:p,itemSize:S,padding:C,flattenedNodes:h,empty:E,mergedRenderEmpty:D,virtualListContainer(){let{value:e}=f;return e?.listElRef},virtualListContent(){let{value:e}=f;return e?.itemsElRef},doScroll:k,handleFocusin:U,handleFocusout:G,handleKeyUp:te,handleKeyDown:I,handleMouseDown:ne,handleVirtualListResize:M,handleVirtualListScroll:A,cssVars:q?void 0:K,themeClass:J?.themeClass,onRender:J?.onRender},ie)},render(){let{$slots:e,virtualScroll:t,clsPrefix:n,mergedTheme:r,themeClass:i,onRender:a}=this;return a?.(),D(`div`,{ref:`selfRef`,tabindex:this.focusable?0:-1,class:[`${n}-base-select-menu`,`${n}-base-select-menu--${this.size}-size`,this.rtlEnabled&&`${n}-base-select-menu--rtl`,i,this.multiple&&`${n}-base-select-menu--multiple`],style:this.cssVars,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onKeyup:this.handleKeyUp,onKeydown:this.handleKeyDown,onMousedown:this.handleMouseDown,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},z(e.header,e=>e&&D(`div`,{class:`${n}-base-select-menu__header`,"data-header":!0,key:`header`},e)),this.loading?D(`div`,{class:`${n}-base-select-menu__loading`},D(S,{clsPrefix:n,strokeWidth:20})):this.empty?D(`div`,{class:`${n}-base-select-menu__empty`,"data-empty":!0},A(e.empty,()=>[this.mergedRenderEmpty?.call(this)||D(he,{theme:r.peers.Empty,themeOverrides:r.peerOverrides.Empty,size:this.size})])):D(ve,Object.assign({ref:`scrollbarRef`,theme:r.peers.Scrollbar,themeOverrides:r.peerOverrides.Scrollbar,scrollable:this.scrollable,container:t?this.virtualListContainer:void 0,content:t?this.virtualListContent:void 0,onScroll:t?void 0:this.doScroll},this.scrollbarProps),{default:()=>t?D(Le,{ref:`virtualListRef`,class:`${n}-virtual-list`,items:this.flattenedNodes,itemSize:this.itemSize,showScrollbar:!1,paddingTop:this.padding.top,paddingBottom:this.padding.bottom,onResize:this.handleVirtualListResize,onScroll:this.handleVirtualListScroll,itemResizable:!0},{default:({item:e})=>e.isGroup?D(Ft,{key:e.key,clsPrefix:n,tmNode:e}):e.ignored?null:D(Lt,{clsPrefix:n,key:e.key,tmNode:e})}):D(`div`,{class:`${n}-base-select-menu-option-wrapper`,style:{paddingTop:this.padding.top,paddingBottom:this.padding.bottom}},this.flattenedNodes.map(e=>e.isGroup?D(Ft,{key:e.key,clsPrefix:n,tmNode:e}):D(Lt,{clsPrefix:n,key:e.key,tmNode:e})))}),z(e.action,e=>e&&[D(`div`,{class:`${n}-base-select-menu__action`,"data-action":!0,key:`action`},e),D($e,{onFocus:this.onTabOut,key:`focus-detector`})]))}}),Ut=F({name:`InternalSelectionSuffix`,props:{clsPrefix:{type:String,required:!0},showArrow:{type:Boolean,default:void 0},showClear:{type:Boolean,default:void 0},loading:{type:Boolean,default:!1},onClear:Function},setup(e,{slots:t}){return()=>{let{clsPrefix:n}=e;return D(S,{clsPrefix:n,class:`${n}-base-suffix`,strokeWidth:24,scale:.85,show:e.loading},{default:()=>e.showArrow?D(Qe,{clsPrefix:n,show:e.showClear,onClear:e.onClear},{placeholder:()=>D(h,{clsPrefix:n,class:`${n}-base-suffix__arrow`},{default:()=>A(t.default,()=>[D(qe,null)])})}):null})}}}),Wt=v([c(`base-selection`,`
 --n-padding-single: var(--n-padding-single-top) var(--n-padding-single-right) var(--n-padding-single-bottom) var(--n-padding-single-left);
 --n-padding-multiple: var(--n-padding-multiple-top) var(--n-padding-multiple-right) var(--n-padding-multiple-bottom) var(--n-padding-multiple-left);
 position: relative;
 z-index: auto;
 box-shadow: none;
 width: 100%;
 max-width: 100%;
 display: inline-block;
 vertical-align: bottom;
 border-radius: var(--n-border-radius);
 min-height: var(--n-height);
 line-height: 1.5;
 font-size: var(--n-font-size);
 `,[c(`base-loading`,`
 color: var(--n-loading-color);
 `),c(`base-selection-tags`,`min-height: var(--n-height);`),f(`border, state-border`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 border: var(--n-border);
 border-radius: inherit;
 transition:
 box-shadow .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `),f(`state-border`,`
 z-index: 1;
 border-color: #0000;
 `),c(`base-suffix`,`
 cursor: pointer;
 position: absolute;
 top: 50%;
 transform: translateY(-50%);
 right: 10px;
 `,[f(`arrow`,`
 font-size: var(--n-arrow-size);
 color: var(--n-arrow-color);
 transition: color .3s var(--n-bezier);
 `)]),c(`base-selection-overlay`,`
 display: flex;
 align-items: center;
 white-space: nowrap;
 pointer-events: none;
 position: absolute;
 top: 0;
 right: 0;
 bottom: 0;
 left: 0;
 padding: var(--n-padding-single);
 transition: color .3s var(--n-bezier);
 `,[f(`wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),c(`base-selection-placeholder`,`
 color: var(--n-placeholder-color);
 `,[f(`inner`,`
 max-width: 100%;
 overflow: hidden;
 `)]),c(`base-selection-tags`,`
 cursor: pointer;
 outline: none;
 box-sizing: border-box;
 position: relative;
 z-index: auto;
 display: flex;
 padding: var(--n-padding-multiple);
 flex-wrap: wrap;
 align-items: center;
 width: 100%;
 vertical-align: bottom;
 background-color: var(--n-color);
 border-radius: inherit;
 transition:
 color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `),c(`base-selection-label`,`
 height: var(--n-height);
 display: inline-flex;
 width: 100%;
 vertical-align: bottom;
 cursor: pointer;
 outline: none;
 z-index: auto;
 box-sizing: border-box;
 position: relative;
 transition:
 color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 border-radius: inherit;
 background-color: var(--n-color);
 align-items: center;
 `,[c(`base-selection-input`,`
 font-size: inherit;
 line-height: inherit;
 outline: none;
 cursor: pointer;
 box-sizing: border-box;
 border:none;
 width: 100%;
 padding: var(--n-padding-single);
 background-color: #0000;
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 caret-color: var(--n-caret-color);
 `,[f(`content`,`
 text-overflow: ellipsis;
 overflow: hidden;
 white-space: nowrap; 
 `)]),f(`render-label`,`
 color: var(--n-text-color);
 `)]),U(`disabled`,[v(`&:hover`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-hover);
 border: var(--n-border-hover);
 `)]),b(`focus`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus);
 border: var(--n-border-focus);
 `)]),b(`active`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-active);
 border: var(--n-border-active);
 `),c(`base-selection-label`,`background-color: var(--n-color-active);`),c(`base-selection-tags`,`background-color: var(--n-color-active);`)])]),b(`disabled`,`cursor: not-allowed;`,[f(`arrow`,`
 color: var(--n-arrow-color-disabled);
 `),c(`base-selection-label`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[c(`base-selection-input`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 `),f(`render-label`,`
 color: var(--n-text-color-disabled);
 `)]),c(`base-selection-tags`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `),c(`base-selection-placeholder`,`
 cursor: not-allowed;
 color: var(--n-placeholder-color-disabled);
 `)]),c(`base-selection-input-tag`,`
 height: calc(var(--n-height) - 6px);
 line-height: calc(var(--n-height) - 6px);
 outline: none;
 display: none;
 position: relative;
 margin-bottom: 3px;
 max-width: 100%;
 vertical-align: bottom;
 `,[f(`input`,`
 font-size: inherit;
 font-family: inherit;
 min-width: 1px;
 padding: 0;
 background-color: #0000;
 outline: none;
 border: none;
 max-width: 100%;
 overflow: hidden;
 width: 1em;
 line-height: inherit;
 cursor: pointer;
 color: var(--n-text-color);
 caret-color: var(--n-caret-color);
 `),f(`mirror`,`
 position: absolute;
 left: 0;
 top: 0;
 white-space: pre;
 visibility: hidden;
 user-select: none;
 -webkit-user-select: none;
 opacity: 0;
 `)]),[`warning`,`error`].map(e=>b(`${e}-status`,[f(`state-border`,`border: var(--n-border-${e});`),U(`disabled`,[v(`&:hover`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-hover-${e});
 border: var(--n-border-hover-${e});
 `)]),b(`active`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-active-${e});
 border: var(--n-border-active-${e});
 `),c(`base-selection-label`,`background-color: var(--n-color-active-${e});`),c(`base-selection-tags`,`background-color: var(--n-color-active-${e});`)]),b(`focus`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),c(`base-selection-popover`,`
 margin-bottom: -3px;
 display: flex;
 flex-wrap: wrap;
 margin-right: -8px;
 `),c(`base-selection-tag-wrapper`,`
 max-width: 100%;
 display: inline-flex;
 padding: 0 7px 3px 0;
 `,[v(`&:last-child`,`padding-right: 0;`),c(`tag`,`
 font-size: 14px;
 max-width: 100%;
 `,[f(`content`,`
 line-height: 1.25;
 text-overflow: ellipsis;
 overflow: hidden;
 `)])])]),Gt=F({name:`InternalSelection`,props:Object.assign(Object.assign({},e.props),{clsPrefix:{type:String,required:!0},bordered:{type:Boolean,default:void 0},active:Boolean,pattern:{type:String,default:``},placeholder:String,selectedOption:{type:Object,default:null},selectedOptions:{type:Array,default:null},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},multiple:Boolean,filterable:Boolean,clearable:Boolean,disabled:Boolean,size:{type:String,default:`medium`},loading:Boolean,autofocus:Boolean,showArrow:{type:Boolean,default:!0},inputProps:Object,focused:Boolean,renderTag:Function,onKeydown:Function,onClick:Function,onBlur:Function,onFocus:Function,onDeleteOption:Function,maxTagCount:[String,Number],ellipsisTagPopoverProps:Object,onClear:Function,onPatternInput:Function,onPatternFocus:Function,onPatternBlur:Function,renderLabel:Function,status:String,inlineThemeDisabled:Boolean,ignoreComposition:{type:Boolean,default:!0},onResize:Function}),setup(r){let{mergedClsPrefixRef:i,mergedRtlRef:a}=ee(r),o=m(`InternalSelection`,a,i),s=d(null),c=d(null),l=d(null),u=d(null),f=d(null),p=d(null),h=d(null),_=d(null),v=d(null),y=d(null),b=d(!1),x=d(!1),S=d(!1),C=e(`InternalSelection`,`-internal-selection`,Wt,Te,r,t(r,`clsPrefix`)),T=L(()=>r.clearable&&!r.disabled&&(S.value||r.active)),E=L(()=>r.selectedOption?r.renderTag?r.renderTag({option:r.selectedOption,handleClose:()=>{}}):r.renderLabel?r.renderLabel(r.selectedOption,!0):Q(r.selectedOption[r.labelField],r.selectedOption,!0):r.placeholder),D=L(()=>{let e=r.selectedOption;if(e)return e[r.labelField]}),O=L(()=>r.multiple?!!(Array.isArray(r.selectedOptions)&&r.selectedOptions.length):r.selectedOption!==null);function k(){var e;let{value:t}=s;if(t){let{value:n}=c;n&&(n.style.width=`${t.offsetWidth}px`,r.maxTagCount!==`responsive`&&((e=v.value)==null||e.sync({showAllItemsBeforeCalculate:!1})))}}function A(){let{value:e}=y;e&&(e.style.display=`none`)}function M(){let{value:e}=y;e&&(e.style.display=`inline-block`)}g(t(r,`active`),e=>{e||A()}),g(t(r,`pattern`),()=>{r.multiple&&j(k)});function N(e){let{onFocus:t}=r;t&&t(e)}function F(e){let{onBlur:t}=r;t&&t(e)}function te(e){let{onDeleteOption:t}=r;t&&t(e)}function I(e){let{onClear:t}=r;t&&t(e)}function ne(e){let{onPatternInput:t}=r;t&&t(e)}function R(e){(!e.relatedTarget||!l.value?.contains(e.relatedTarget))&&N(e)}function z(e){l.value?.contains(e.relatedTarget)||F(e)}function B(e){I(e)}function V(){S.value=!0}function H(){S.value=!1}function U(e){!r.active||!r.filterable||e.target!==c.value&&e.preventDefault()}function W(e){te(e)}let G=d(!1);function K(e){if(e.key===`Backspace`&&!G.value&&!r.pattern.length){let{selectedOptions:e}=r;e?.length&&W(e[e.length-1])}}let q=null;function J(e){let{value:t}=s;t&&(t.textContent=e.target.value,k()),r.ignoreComposition&&G.value?q=e:ne(e)}function ie(){G.value=!0}function ae(){G.value=!1,r.ignoreComposition&&ne(q),q=null}function Y(e){var t;x.value=!0,(t=r.onPatternFocus)==null||t.call(r,e)}function X(e){var t;x.value=!1,(t=r.onPatternBlur)==null||t.call(r,e)}function Z(){var e,t;if(r.filterable)x.value=!1,(e=p.value)==null||e.blur(),(t=c.value)==null||t.blur();else if(r.multiple){let{value:e}=u;e?.blur()}else{let{value:e}=f;e?.blur()}}function oe(){var e,t,n;r.filterable?(x.value=!1,(e=p.value)==null||e.focus()):r.multiple?(t=u.value)==null||t.focus():(n=f.value)==null||n.focus()}function se(){let{value:e}=c;e&&(M(),e.focus())}function ce(){let{value:e}=c;e&&e.blur()}function le(e){let{value:t}=h;t&&t.setTextContent(`+${e}`)}function de(){let{value:e}=_;return e}function fe(){return c.value}let pe=null;function me(){pe!==null&&window.clearTimeout(pe)}function he(){r.active||(me(),pe=window.setTimeout(()=>{O.value&&(b.value=!0)},100))}function ge(){me()}function _e(e){e||(me(),b.value=!1)}g(O,e=>{e||(b.value=!1)}),w(()=>{P(()=>{let e=p.value;e&&(r.disabled?e.removeAttribute(`tabindex`):e.tabIndex=x.value?-1:0)})}),Be(l,r.onResize);let{inlineThemeDisabled:ve}=r,ye=L(()=>{let{size:e}=r,{common:{cubicBezierEaseInOut:t},self:{fontWeight:i,borderRadius:a,color:o,placeholderColor:s,textColor:c,paddingSingle:l,paddingMultiple:u,caretColor:d,colorDisabled:f,textColorDisabled:p,placeholderColorDisabled:m,colorActive:h,boxShadowFocus:g,boxShadowActive:_,boxShadowHover:v,border:y,borderFocus:b,borderHover:x,borderActive:S,arrowColor:w,arrowColorDisabled:T,loadingColor:E,colorActiveWarning:D,boxShadowFocusWarning:ee,boxShadowActiveWarning:O,boxShadowHoverWarning:k,borderWarning:A,borderFocusWarning:j,borderHoverWarning:M,borderActiveWarning:N,colorActiveError:P,boxShadowFocusError:F,boxShadowActiveError:te,boxShadowHoverError:I,borderError:L,borderFocusError:ne,borderHoverError:re,borderActiveError:R,clearColor:z,clearColorHover:B,clearColorPressed:V,clearSize:H,arrowSize:U,[n(`height`,e)]:W,[n(`fontSize`,e)]:G}}=C.value,K=ue(l),q=ue(u);return{"--n-bezier":t,"--n-border":y,"--n-border-active":S,"--n-border-focus":b,"--n-border-hover":x,"--n-border-radius":a,"--n-box-shadow-active":_,"--n-box-shadow-focus":g,"--n-box-shadow-hover":v,"--n-caret-color":d,"--n-color":o,"--n-color-active":h,"--n-color-disabled":f,"--n-font-size":G,"--n-height":W,"--n-padding-single-top":K.top,"--n-padding-multiple-top":q.top,"--n-padding-single-right":K.right,"--n-padding-multiple-right":q.right,"--n-padding-single-left":K.left,"--n-padding-multiple-left":q.left,"--n-padding-single-bottom":K.bottom,"--n-padding-multiple-bottom":q.bottom,"--n-placeholder-color":s,"--n-placeholder-color-disabled":m,"--n-text-color":c,"--n-text-color-disabled":p,"--n-arrow-color":w,"--n-arrow-color-disabled":T,"--n-loading-color":E,"--n-color-active-warning":D,"--n-box-shadow-focus-warning":ee,"--n-box-shadow-active-warning":O,"--n-box-shadow-hover-warning":k,"--n-border-warning":A,"--n-border-focus-warning":j,"--n-border-hover-warning":M,"--n-border-active-warning":N,"--n-color-active-error":P,"--n-box-shadow-focus-error":F,"--n-box-shadow-active-error":te,"--n-box-shadow-hover-error":I,"--n-border-error":L,"--n-border-focus-error":ne,"--n-border-hover-error":re,"--n-border-active-error":R,"--n-clear-size":H,"--n-clear-color":z,"--n-clear-color-hover":B,"--n-clear-color-pressed":V,"--n-arrow-size":U,"--n-font-weight":i}}),be=ve?re(`internal-selection`,L(()=>r.size[0]),ye,r):void 0;return{mergedTheme:C,mergedClearable:T,mergedClsPrefix:i,rtlEnabled:o,patternInputFocused:x,filterablePlaceholder:E,label:D,selected:O,showTagsPanel:b,isComposing:G,counterRef:h,counterWrapperRef:_,patternInputMirrorRef:s,patternInputRef:c,selfRef:l,multipleElRef:u,singleElRef:f,patternInputWrapperRef:p,overflowRef:v,inputTagElRef:y,handleMouseDown:U,handleFocusin:R,handleClear:B,handleMouseEnter:V,handleMouseLeave:H,handleDeleteOption:W,handlePatternKeyDown:K,handlePatternInputInput:J,handlePatternInputBlur:X,handlePatternInputFocus:Y,handleMouseEnterCounter:he,handleMouseLeaveCounter:ge,handleFocusout:z,handleCompositionEnd:ae,handleCompositionStart:ie,onPopoverUpdateShow:_e,focus:oe,focusInput:se,blur:Z,blurInput:ce,updateCounter:le,getCounter:de,getTail:fe,renderLabel:r.renderLabel,cssVars:ve?void 0:ye,themeClass:be?.themeClass,onRender:be?.onRender}},render(){let{status:e,multiple:t,size:n,disabled:r,filterable:i,maxTagCount:a,bordered:o,clsPrefix:s,ellipsisTagPopoverProps:c,onRender:l,renderTag:u,renderLabel:d}=this;l?.();let f=a===`responsive`,p=typeof a==`number`,m=f||p,h=D(de,null,{default:()=>D(Ut,{clsPrefix:s,loading:this.loading,showArrow:this.showArrow,showClear:this.mergedClearable&&this.selected,onClear:this.handleClear},{default:()=>{var e;return(e=this.$slots).arrow?.call(e)}})}),g;if(t){let{labelField:e}=this,t=t=>D(`div`,{class:`${s}-base-selection-tag-wrapper`,key:t.value},u?u({option:t,handleClose:()=>{this.handleDeleteOption(t)}}):D(_e,{size:n,closable:!t.disabled,disabled:r,onClose:()=>{this.handleDeleteOption(t)},internalCloseIsButtonTag:!1,internalCloseFocusable:!1},{default:()=>d?d(t,!0):Q(t[e],t,!0)})),o=()=>(p?this.selectedOptions.slice(0,a):this.selectedOptions).map(t),l=i?D(`div`,{class:`${s}-base-selection-input-tag`,ref:`inputTagElRef`,key:`__input-tag__`},D(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,tabindex:-1,disabled:r,value:this.pattern,autofocus:this.autofocus,class:`${s}-base-selection-input-tag__input`,onBlur:this.handlePatternInputBlur,onFocus:this.handlePatternInputFocus,onKeydown:this.handlePatternKeyDown,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),D(`span`,{ref:`patternInputMirrorRef`,class:`${s}-base-selection-input-tag__mirror`},this.pattern)):null,_=f?()=>D(`div`,{class:`${s}-base-selection-tag-wrapper`,ref:`counterWrapperRef`},D(_e,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,onMouseleave:this.handleMouseLeaveCounter,disabled:r})):void 0,v;if(p){let e=this.selectedOptions.length-a;e>0&&(v=D(`div`,{class:`${s}-base-selection-tag-wrapper`,key:`__counter__`},D(_e,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,disabled:r},{default:()=>`+${e}`})))}let b=f?i?D(ze,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,getTail:this.getTail,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:_,tail:()=>l}):D(ze,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:_}):p&&v?o().concat(v):o(),x=m?()=>D(`div`,{class:`${s}-base-selection-popover`},f?o():this.selectedOptions.map(t)):void 0,S=m?Object.assign({show:this.showTagsPanel,trigger:`hover`,overlap:!0,placement:`top`,width:`trigger`,onUpdateShow:this.onPopoverUpdateShow,theme:this.mergedTheme.peers.Popover,themeOverrides:this.mergedTheme.peerOverrides.Popover},c):null,C=!this.selected&&(!this.active||!this.pattern&&!this.isComposing)?D(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`},D(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):null,w=i?D(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-tags`},b,f?null:l,h):D(`div`,{ref:`multipleElRef`,class:`${s}-base-selection-tags`,tabindex:r?void 0:0},b,h);g=D(y,null,m?D(X,Object.assign({},S,{scrollable:!0,style:`max-height: calc(var(--v-target-height) * 6.6);`}),{trigger:()=>w,default:x}):w,C)}else if(i){let e=this.pattern||this.isComposing,t=this.active?!e:!this.selected,n=!this.active&&this.selected;g=D(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-label`,title:this.patternInputFocused?void 0:We(this.label)},D(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,class:`${s}-base-selection-input`,value:this.active?this.pattern:``,placeholder:``,readonly:r,disabled:r,tabindex:-1,autofocus:this.autofocus,onFocus:this.handlePatternInputFocus,onBlur:this.handlePatternInputBlur,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),n?D(`div`,{class:`${s}-base-selection-label__render-label ${s}-base-selection-overlay`,key:`input`},D(`div`,{class:`${s}-base-selection-overlay__wrapper`},u?u({option:this.selectedOption,handleClose:()=>{}}):d?d(this.selectedOption,!0):Q(this.label,this.selectedOption,!0))):null,t?D(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},D(`div`,{class:`${s}-base-selection-overlay__wrapper`},this.filterablePlaceholder)):null,h)}else g=D(`div`,{ref:`singleElRef`,class:`${s}-base-selection-label`,tabindex:this.disabled?void 0:0},this.label===void 0?D(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},D(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):D(`div`,{class:`${s}-base-selection-input`,title:We(this.label),key:`input`},D(`div`,{class:`${s}-base-selection-input__content`},u?u({option:this.selectedOption,handleClose:()=>{}}):d?d(this.selectedOption,!0):Q(this.label,this.selectedOption,!0))),h);return D(`div`,{ref:`selfRef`,class:[`${s}-base-selection`,this.rtlEnabled&&`${s}-base-selection--rtl`,this.themeClass,e&&`${s}-base-selection--${e}-status`,{[`${s}-base-selection--active`]:this.active,[`${s}-base-selection--selected`]:this.selected||this.active&&this.pattern,[`${s}-base-selection--disabled`]:this.disabled,[`${s}-base-selection--multiple`]:this.multiple,[`${s}-base-selection--focus`]:this.focused}],style:this.cssVars,onClick:this.onClick,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onKeydown:this.onKeydown,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onMousedown:this.handleMouseDown},g,o?D(`div`,{class:`${s}-base-selection__border`}):null,o?D(`div`,{class:`${s}-base-selection__state-border`}):null)}}),Kt=s(`n-input`),qt=c(`input`,`
 max-width: 100%;
 cursor: text;
 line-height: 1.5;
 z-index: auto;
 outline: none;
 box-sizing: border-box;
 position: relative;
 display: inline-flex;
 border-radius: var(--n-border-radius);
 background-color: var(--n-color);
 transition: background-color .3s var(--n-bezier);
 font-size: var(--n-font-size);
 font-weight: var(--n-font-weight);
 --n-padding-vertical: calc((var(--n-height) - 1.5 * var(--n-font-size)) / 2);
`,[f(`input, textarea`,`
 overflow: hidden;
 flex-grow: 1;
 position: relative;
 `),f(`input-el, textarea-el, input-mirror, textarea-mirror, separator, placeholder`,`
 box-sizing: border-box;
 font-size: inherit;
 line-height: 1.5;
 font-family: inherit;
 border: none;
 outline: none;
 background-color: #0000;
 text-align: inherit;
 transition:
 -webkit-text-fill-color .3s var(--n-bezier),
 caret-color .3s var(--n-bezier),
 color .3s var(--n-bezier),
 text-decoration-color .3s var(--n-bezier);
 `),f(`input-el, textarea-el`,`
 -webkit-appearance: none;
 scrollbar-width: none;
 width: 100%;
 min-width: 0;
 text-decoration-color: var(--n-text-decoration-color);
 color: var(--n-text-color);
 caret-color: var(--n-caret-color);
 background-color: transparent;
 `,[v(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `),v(`&::placeholder`,`
 color: #0000;
 -webkit-text-fill-color: transparent !important;
 `),v(`&:-webkit-autofill ~`,[f(`placeholder`,`display: none;`)])]),b(`round`,[U(`textarea`,`border-radius: calc(var(--n-height) / 2);`)]),f(`placeholder`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 overflow: hidden;
 color: var(--n-placeholder-color);
 `,[v(`span`,`
 width: 100%;
 display: inline-block;
 `)]),b(`textarea`,[f(`placeholder`,`overflow: visible;`)]),U(`autosize`,`width: 100%;`),b(`autosize`,[f(`textarea-el, input-el`,`
 position: absolute;
 top: 0;
 left: 0;
 height: 100%;
 `)]),c(`input-wrapper`,`
 overflow: hidden;
 display: inline-flex;
 flex-grow: 1;
 position: relative;
 padding-left: var(--n-padding-left);
 padding-right: var(--n-padding-right);
 `),f(`input-mirror`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre;
 pointer-events: none;
 `),f(`input-el`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 `,[v(`&[type=password]::-ms-reveal`,`display: none;`),v(`+`,[f(`placeholder`,`
 display: flex;
 align-items: center; 
 `)])]),U(`textarea`,[f(`placeholder`,`white-space: nowrap;`)]),f(`eye`,`
 display: flex;
 align-items: center;
 justify-content: center;
 transition: color .3s var(--n-bezier);
 `),b(`textarea`,`width: 100%;`,[c(`input-word-count`,`
 position: absolute;
 right: var(--n-padding-right);
 bottom: var(--n-padding-vertical);
 `),b(`resizable`,[c(`input-wrapper`,`
 resize: vertical;
 min-height: var(--n-height);
 `)]),f(`textarea-el, textarea-mirror, placeholder`,`
 height: 100%;
 padding-left: 0;
 padding-right: 0;
 padding-top: var(--n-padding-vertical);
 padding-bottom: var(--n-padding-vertical);
 word-break: break-word;
 display: inline-block;
 vertical-align: bottom;
 box-sizing: border-box;
 line-height: var(--n-line-height-textarea);
 margin: 0;
 resize: none;
 white-space: pre-wrap;
 scroll-padding-block-end: var(--n-padding-vertical);
 `),f(`textarea-mirror`,`
 width: 100%;
 pointer-events: none;
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre-wrap;
 overflow-wrap: break-word;
 `)]),b(`pair`,[f(`input-el, placeholder`,`text-align: center;`),f(`separator`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 white-space: nowrap;
 `,[c(`icon`,`
 color: var(--n-icon-color);
 `),c(`base-icon`,`
 color: var(--n-icon-color);
 `)])]),b(`disabled`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[f(`border`,`border: var(--n-border-disabled);`),f(`input-el, textarea-el`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 text-decoration-color: var(--n-text-color-disabled);
 `),f(`placeholder`,`color: var(--n-placeholder-color-disabled);`),f(`separator`,`color: var(--n-text-color-disabled);`,[c(`icon`,`
 color: var(--n-icon-color-disabled);
 `),c(`base-icon`,`
 color: var(--n-icon-color-disabled);
 `)]),c(`input-word-count`,`
 color: var(--n-count-text-color-disabled);
 `),f(`suffix, prefix`,`color: var(--n-text-color-disabled);`,[c(`icon`,`
 color: var(--n-icon-color-disabled);
 `),c(`internal-icon`,`
 color: var(--n-icon-color-disabled);
 `)])]),U(`disabled`,[f(`eye`,`
 color: var(--n-icon-color);
 cursor: pointer;
 `,[v(`&:hover`,`
 color: var(--n-icon-color-hover);
 `),v(`&:active`,`
 color: var(--n-icon-color-pressed);
 `)]),v(`&:hover`,[f(`state-border`,`border: var(--n-border-hover);`)]),b(`focus`,`background-color: var(--n-color-focus);`,[f(`state-border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),f(`border, state-border`,`
 box-sizing: border-box;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 border-radius: inherit;
 border: var(--n-border);
 transition:
 box-shadow .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `),f(`state-border`,`
 border-color: #0000;
 z-index: 1;
 `),f(`prefix`,`margin-right: 4px;`),f(`suffix`,`
 margin-left: 4px;
 `),f(`suffix, prefix`,`
 transition: color .3s var(--n-bezier);
 flex-wrap: nowrap;
 flex-shrink: 0;
 line-height: var(--n-height);
 white-space: nowrap;
 display: inline-flex;
 align-items: center;
 justify-content: center;
 color: var(--n-suffix-text-color);
 `,[c(`base-loading`,`
 font-size: var(--n-icon-size);
 margin: 0 2px;
 color: var(--n-loading-color);
 `),c(`base-clear`,`
 font-size: var(--n-icon-size);
 `,[f(`placeholder`,[c(`base-icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)])]),v(`>`,[c(`icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)]),c(`base-icon`,`
 font-size: var(--n-icon-size);
 `)]),c(`input-word-count`,`
 pointer-events: none;
 line-height: 1.5;
 font-size: .85em;
 color: var(--n-count-text-color);
 transition: color .3s var(--n-bezier);
 margin-left: 4px;
 font-variant: tabular-nums;
 `),[`warning`,`error`].map(e=>b(`${e}-status`,[U(`disabled`,[c(`base-loading`,`
 color: var(--n-loading-color-${e})
 `),f(`input-el, textarea-el`,`
 caret-color: var(--n-caret-color-${e});
 `),f(`state-border`,`
 border: var(--n-border-${e});
 `),v(`&:hover`,[f(`state-border`,`
 border: var(--n-border-hover-${e});
 `)]),v(`&:focus`,`
 background-color: var(--n-color-focus-${e});
 `,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)]),b(`focus`,`
 background-color: var(--n-color-focus-${e});
 `,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),Jt=c(`input`,[b(`disabled`,[f(`input-el, textarea-el`,`
 -webkit-text-fill-color: var(--n-text-color-disabled);
 `)])]);function Yt(e){let t=0;for(let n of e)t++;return t}function Xt(e){return e===``||e==null}function Zt(e){let t=d(null);function n(){let{value:n}=e;if(!n?.focus){i();return}let{selectionStart:r,selectionEnd:a,value:o}=n;if(r==null||a==null){i();return}t.value={start:r,end:a,beforeText:o.slice(0,r),afterText:o.slice(a)}}function r(){var n;let{value:r}=t,{value:i}=e;if(!r||!i)return;let{value:a}=i,{start:o,beforeText:s,afterText:c}=r,l=a.length;if(a.endsWith(c))l=a.length-c.length;else if(a.startsWith(s))l=s.length;else{let e=s[o-1],t=a.indexOf(e,o-1);t!==-1&&(l=t+1)}(n=i.setSelectionRange)==null||n.call(i,l,l)}function i(){t.value=null}return g(e,i),{recordCursor:n,restoreCursor:r}}var Qt=F({name:`InputWordCount`,setup(e,{slots:t}){let{mergedValueRef:n,maxlengthRef:r,mergedClsPrefixRef:i,countGraphemesRef:a}=O(Kt),o=L(()=>{let{value:e}=n;return e===null||Array.isArray(e)?0:(a.value||Yt)(e)});return()=>{let{value:e}=r,{value:a}=n;return D(`span`,{class:`${i.value}-input-word-count`},C(t.default,{value:a===null||Array.isArray(a)?``:a},()=>[e===void 0?o.value:`${o.value} / ${e}`]))}}}),$t=Object.assign(Object.assign({},e.props),{bordered:{type:Boolean,default:void 0},type:{type:String,default:`text`},placeholder:[Array,String],defaultValue:{type:[String,Array],default:null},value:[String,Array],disabled:{type:Boolean,default:void 0},size:String,rows:{type:[Number,String],default:3},round:Boolean,minlength:[String,Number],maxlength:[String,Number],clearable:Boolean,autosize:{type:[Boolean,Object],default:!1},pair:Boolean,separator:String,readonly:{type:[String,Boolean],default:!1},passivelyActivated:Boolean,showPasswordOn:String,stateful:{type:Boolean,default:!0},autofocus:Boolean,inputProps:Object,resizable:{type:Boolean,default:!0},showCount:Boolean,loading:{type:Boolean,default:void 0},allowInput:Function,renderCount:Function,onMousedown:Function,onKeydown:Function,onKeyup:[Function,Array],onInput:[Function,Array],onFocus:[Function,Array],onBlur:[Function,Array],onClick:[Function,Array],onChange:[Function,Array],onClear:[Function,Array],countGraphemes:Function,status:String,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],textDecoration:[String,Array],attrSize:{type:Number,default:20},onInputBlur:[Function,Array],onInputFocus:[Function,Array],onDeactivate:[Function,Array],onActivate:[Function,Array],onWrapperFocus:[Function,Array],onWrapperBlur:[Function,Array],internalDeactivateOnEnter:Boolean,internalForceFocus:Boolean,internalLoadingBeforeSuffix:{type:Boolean,default:!0},showPasswordToggle:Boolean}),en=F({name:`Input`,props:$t,slots:Object,setup(i){let{mergedClsPrefixRef:a,mergedBorderedRef:o,inlineThemeDisabled:s,mergedRtlRef:c,mergedComponentPropsRef:l}=ee(i),u=e(`Input`,`-input`,qt,Se,i,a);E&&M(`-input-safari`,Jt,a);let f=d(null),p=d(null),h=d(null),v=d(null),y=d(null),b=d(null),x=d(null),S=Zt(x),C=d(null),{localeRef:D}=ye(`Input`),O=d(i.defaultValue),k=t(i,`value`),A=G(k,O),N=te(i,{mergedSize:e=>{let{size:t}=i;if(t)return t;let{mergedSize:n}=e||{};return n?.value?n.value:l?.value?.Input?.size||`medium`}}),{mergedSizeRef:F,mergedDisabledRef:I,mergedStatusRef:R}=N,z=d(!1),B=d(!1),V=d(!1),H=d(!1),U=null,W=L(()=>{let{placeholder:e,pair:t}=i;return t?Array.isArray(e)?e:e===void 0?[``,``]:[e,e]:e===void 0?[D.value.placeholder]:[e]}),K=L(()=>{let{value:e}=V,{value:t}=A,{value:n}=W;return!e&&(Xt(t)||Array.isArray(t)&&Xt(t[0]))&&n[0]}),q=L(()=>{let{value:e}=V,{value:t}=A,{value:n}=W;return!e&&n[1]&&(Xt(t)||Array.isArray(t)&&Xt(t[1]))}),J=_(()=>i.internalForceFocus||z.value),ie=_(()=>{if(I.value||i.readonly||!i.clearable||!J.value&&!B.value)return!1;let{value:e}=A,{value:t}=J;return i.pair?!!(Array.isArray(e)&&(e[0]||e[1]))&&(B.value||t):!!e&&(B.value||t)}),ae=L(()=>{let{showPasswordOn:e}=i;if(e)return e;if(i.showPasswordToggle)return`click`}),Y=d(!1),X=L(()=>{let{textDecoration:e}=i;return e?Array.isArray(e)?e.map(e=>({textDecoration:e})):[{textDecoration:e}]:[``,``]}),Z=d(void 0),oe=()=>{if(i.type===`textarea`){let{autosize:e}=i;if(e&&(Z.value=C.value?.$el?.offsetWidth),!p.value||typeof e==`boolean`)return;let{paddingTop:t,paddingBottom:n,lineHeight:r}=window.getComputedStyle(p.value),a=Number(t.slice(0,-2)),o=Number(n.slice(0,-2)),s=Number(r.slice(0,-2)),{value:c}=h;if(!c)return;if(e.minRows){let t=Math.max(e.minRows,1),n=`${a+o+s*t}px`;c.style.minHeight=n}if(e.maxRows){let t=`${a+o+s*e.maxRows}px`;c.style.maxHeight=t}}},se=L(()=>{let{maxlength:e}=i;return e===void 0?void 0:Number(e)});w(()=>{let{value:e}=A;Array.isArray(e)||Qe(e)});let ce=ne().proxy;function de(e,t){let{onUpdateValue:n,"onUpdate:value":r,onInput:a}=i,{nTriggerFormInput:o}=N;n&&T(n,e,t),r&&T(r,e,t),a&&T(a,e,t),O.value=e,o()}function pe(e,t){let{onChange:n}=i,{nTriggerFormChange:r}=N;n&&T(n,e,t),O.value=e,r()}function me(e){let{onBlur:t}=i,{nTriggerFormBlur:n}=N;t&&T(t,e),n()}function he(e){let{onFocus:t}=i,{nTriggerFormFocus:n}=N;t&&T(t,e),n()}function ge(e){let{onClear:t}=i;t&&T(t,e)}function _e(e){let{onInputBlur:t}=i;t&&T(t,e)}function ve(e){let{onInputFocus:t}=i;t&&T(t,e)}function be(){let{onDeactivate:e}=i;e&&T(e)}function xe(){let{onActivate:e}=i;e&&T(e)}function Q(e){let{onClick:t}=i;t&&T(t,e)}function Ce(e){let{onWrapperFocus:t}=i;t&&T(t,e)}function we(e){let{onWrapperBlur:t}=i;t&&T(t,e)}function Te(){V.value=!0}function Ee(e){V.value=!1,e.target===b.value?De(e,1):De(e,0)}function De(e,t=0,n=`input`){let r=e.target.value;if(Qe(r),e instanceof InputEvent&&!e.isComposing&&(V.value=!1),i.type===`textarea`){let{value:e}=C;e&&e.syncUnifiedContainer()}if(U=r,V.value)return;S.recordCursor();let a=Oe(r);if(a)if(!i.pair)n===`input`?de(r,{source:t}):pe(r,{source:t});else{let{value:e}=A;e=Array.isArray(e)?[e[0],e[1]]:[``,``],e[t]=r,n===`input`?de(e,{source:t}):pe(e,{source:t})}ce.$forceUpdate(),a||j(S.restoreCursor)}function Oe(e){let{countGraphemes:t,maxlength:n,minlength:r}=i;if(t){let i;if(n!==void 0&&(i===void 0&&(i=t(e)),i>Number(n))||r!==void 0&&(i===void 0&&(i=t(e)),i<Number(n)))return!1}let{allowInput:a}=i;return typeof a!=`function`||a(e)}function ke(e){_e(e),e.relatedTarget===f.value&&be(),(e.relatedTarget===null||e.relatedTarget!==y.value&&e.relatedTarget!==b.value&&e.relatedTarget!==p.value)&&(H.value=!1),Ne(e,`blur`),x.value=null}function Ae(e,t){ve(e),z.value=!0,H.value=!0,xe(),Ne(e,`focus`),t===0?x.value=y.value:t===1?x.value=b.value:t===2&&(x.value=p.value)}function je(e){i.passivelyActivated&&(we(e),Ne(e,`blur`))}function Me(e){i.passivelyActivated&&(z.value=!0,Ce(e),Ne(e,`focus`))}function Ne(e,t){e.relatedTarget!==null&&(e.relatedTarget===y.value||e.relatedTarget===b.value||e.relatedTarget===p.value||e.relatedTarget===f.value)||(t===`focus`?(he(e),z.value=!0):t===`blur`&&(me(e),z.value=!1))}function Pe(e,t){De(e,t,`change`)}function Fe(e){Q(e)}function Ie(e){ge(e),Le()}function Le(){i.pair?(de([``,``],{source:`clear`}),pe([``,``],{source:`clear`})):(de(``,{source:`clear`}),pe(``,{source:`clear`}))}function $(e){let{onMousedown:t}=i;t&&t(e);let{tagName:n}=e.target;if(n!==`INPUT`&&n!==`TEXTAREA`){if(i.resizable){let{value:t}=f;if(t){let{left:n,top:r,width:i,height:a}=t.getBoundingClientRect();if(n+i-14<e.clientX&&e.clientX<n+i&&r+a-14<e.clientY&&e.clientY<r+a)return}}e.preventDefault(),z.value||Ke()}}function Re(){var e;B.value=!0,i.type===`textarea`&&((e=C.value)==null||e.handleMouseEnterWrapper())}function ze(){var e;B.value=!1,i.type===`textarea`&&((e=C.value)==null||e.handleMouseLeaveWrapper())}function Be(){I.value||ae.value===`click`&&(Y.value=!Y.value)}function Ve(e){if(I.value)return;e.preventDefault();let t=e=>{e.preventDefault(),fe(`mouseup`,document,t)};if(le(`mouseup`,document,t),ae.value!==`mousedown`)return;Y.value=!0;let n=()=>{Y.value=!1,fe(`mouseup`,document,n)};le(`mouseup`,document,n)}function He(e){i.onKeyup&&T(i.onKeyup,e)}function Ue(e){switch(i.onKeydown&&T(i.onKeydown,e),e.key){case`Escape`:Ge();break;case`Enter`:We(e)}}function We(e){var t,n;if(i.passivelyActivated){let{value:r}=H;if(r){i.internalDeactivateOnEnter&&Ge();return}e.preventDefault(),i.type===`textarea`?(t=p.value)==null||t.focus():(n=y.value)==null||n.focus()}}function Ge(){i.passivelyActivated&&(H.value=!1,j(()=>{var e;(e=f.value)==null||e.focus()}))}function Ke(){var e,t,n;I.value||(i.passivelyActivated?(e=f.value)==null||e.focus():((t=p.value)==null||t.focus(),(n=y.value)==null||n.focus()))}function qe(){f.value?.contains(document.activeElement)&&document.activeElement.blur()}function Je(){var e,t;(e=p.value)==null||e.select(),(t=y.value)==null||t.select()}function Ye(){I.value||(p.value?p.value.focus():y.value&&y.value.focus())}function Xe(){let{value:e}=f;e?.contains(document.activeElement)&&e!==document.activeElement&&Ge()}function Ze(e){if(i.type===`textarea`){let{value:t}=p;t?.scrollTo(e)}else{let{value:t}=y;t?.scrollTo(e)}}function Qe(e){let{type:t,pair:n,autosize:r}=i;if(!n&&r)if(t===`textarea`){let{value:t}=h;t&&(t.textContent=`${e??``}\r\n`)}else{let{value:t}=v;t&&(e?t.textContent=e:t.innerHTML=`&nbsp;`)}}function $e(){oe()}let et=d({top:`0`});function tt(e){var t;let{scrollTop:n}=e.target;et.value.top=`${-n}px`,(t=C.value)==null||t.syncUnifiedContainer()}let nt=null;P(()=>{let{autosize:e,type:t}=i;e&&t===`textarea`?nt=g(A,e=>{!Array.isArray(e)&&e!==U&&Qe(e)}):nt?.()});let rt=null;P(()=>{i.type===`textarea`?rt=g(A,e=>{var t;!Array.isArray(e)&&e!==U&&((t=C.value)==null||t.syncUnifiedContainer())}):rt?.()}),r(Kt,{mergedValueRef:A,maxlengthRef:se,mergedClsPrefixRef:a,countGraphemesRef:t(i,`countGraphemes`)});let it={wrapperElRef:f,inputElRef:y,textareaElRef:p,isCompositing:V,clear:Le,focus:Ke,blur:qe,select:Je,deactivate:Xe,activate:Ye,scrollTo:Ze},at=m(`Input`,c,a),ot=L(()=>{let{value:e}=F,{common:{cubicBezierEaseInOut:t},self:{color:r,borderRadius:i,textColor:a,caretColor:o,caretColorError:s,caretColorWarning:c,textDecorationColor:l,border:d,borderDisabled:f,borderHover:p,borderFocus:m,placeholderColor:h,placeholderColorDisabled:g,lineHeightTextarea:_,colorDisabled:v,colorFocus:y,textColorDisabled:b,boxShadowFocus:x,iconSize:S,colorFocusWarning:C,boxShadowFocusWarning:w,borderWarning:T,borderFocusWarning:E,borderHoverWarning:D,colorFocusError:ee,boxShadowFocusError:O,borderError:k,borderFocusError:A,borderHoverError:j,clearSize:M,clearColor:N,clearColorHover:P,clearColorPressed:te,iconColor:I,iconColorDisabled:L,suffixTextColor:ne,countTextColor:re,countTextColorDisabled:R,iconColorHover:z,iconColorPressed:B,loadingColor:V,loadingColorError:H,loadingColorWarning:U,fontWeight:W,[n(`padding`,e)]:G,[n(`fontSize`,e)]:K,[n(`height`,e)]:q}}=u.value,{left:J,right:ie}=ue(G);return{"--n-bezier":t,"--n-count-text-color":re,"--n-count-text-color-disabled":R,"--n-color":r,"--n-font-size":K,"--n-font-weight":W,"--n-border-radius":i,"--n-height":q,"--n-padding-left":J,"--n-padding-right":ie,"--n-text-color":a,"--n-caret-color":o,"--n-text-decoration-color":l,"--n-border":d,"--n-border-disabled":f,"--n-border-hover":p,"--n-border-focus":m,"--n-placeholder-color":h,"--n-placeholder-color-disabled":g,"--n-icon-size":S,"--n-line-height-textarea":_,"--n-color-disabled":v,"--n-color-focus":y,"--n-text-color-disabled":b,"--n-box-shadow-focus":x,"--n-loading-color":V,"--n-caret-color-warning":c,"--n-color-focus-warning":C,"--n-box-shadow-focus-warning":w,"--n-border-warning":T,"--n-border-focus-warning":E,"--n-border-hover-warning":D,"--n-loading-color-warning":U,"--n-caret-color-error":s,"--n-color-focus-error":ee,"--n-box-shadow-focus-error":O,"--n-border-error":k,"--n-border-focus-error":A,"--n-border-hover-error":j,"--n-loading-color-error":H,"--n-clear-color":N,"--n-clear-size":M,"--n-clear-color-hover":P,"--n-clear-color-pressed":te,"--n-icon-color":I,"--n-icon-color-hover":z,"--n-icon-color-pressed":B,"--n-icon-color-disabled":L,"--n-suffix-text-color":ne}}),st=s?re(`input`,L(()=>{let{value:e}=F;return e[0]}),ot,i):void 0;return Object.assign(Object.assign({},it),{wrapperElRef:f,inputElRef:y,inputMirrorElRef:v,inputEl2Ref:b,textareaElRef:p,textareaMirrorElRef:h,textareaScrollbarInstRef:C,rtlEnabled:at,uncontrolledValue:O,mergedValue:A,passwordVisible:Y,mergedPlaceholder:W,showPlaceholder1:K,showPlaceholder2:q,mergedFocus:J,isComposing:V,activated:H,showClearButton:ie,mergedSize:F,mergedDisabled:I,textDecorationStyle:X,mergedClsPrefix:a,mergedBordered:o,mergedShowPasswordOn:ae,placeholderStyle:et,mergedStatus:R,textAreaScrollContainerWidth:Z,handleTextAreaScroll:tt,handleCompositionStart:Te,handleCompositionEnd:Ee,handleInput:De,handleInputBlur:ke,handleInputFocus:Ae,handleWrapperBlur:je,handleWrapperFocus:Me,handleMouseEnter:Re,handleMouseLeave:ze,handleMouseDown:$,handleChange:Pe,handleClick:Fe,handleClear:Ie,handlePasswordToggleClick:Be,handlePasswordToggleMousedown:Ve,handleWrapperKeydown:Ue,handleWrapperKeyup:He,handleTextAreaMirrorResize:$e,getTextareaScrollContainer:()=>p.value,mergedTheme:u,cssVars:s?void 0:ot,themeClass:st?.themeClass,onRender:st?.onRender})},render(){let{mergedClsPrefix:e,mergedStatus:t,themeClass:n,type:r,countGraphemes:i,onRender:a}=this,o=this.$slots;return a?.(),D(`div`,{ref:`wrapperElRef`,class:[`${e}-input`,`${e}-input--${this.mergedSize}-size`,n,t&&`${e}-input--${t}-status`,{[`${e}-input--rtl`]:this.rtlEnabled,[`${e}-input--disabled`]:this.mergedDisabled,[`${e}-input--textarea`]:r===`textarea`,[`${e}-input--resizable`]:this.resizable&&!this.autosize,[`${e}-input--autosize`]:this.autosize,[`${e}-input--round`]:this.round&&r!==`textarea`,[`${e}-input--pair`]:this.pair,[`${e}-input--focus`]:this.mergedFocus,[`${e}-input--stateful`]:this.stateful}],style:this.cssVars,tabindex:!this.mergedDisabled&&this.passivelyActivated&&!this.activated?0:void 0,onFocus:this.handleWrapperFocus,onBlur:this.handleWrapperBlur,onClick:this.handleClick,onMousedown:this.handleMouseDown,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd,onKeyup:this.handleWrapperKeyup,onKeydown:this.handleWrapperKeydown},D(`div`,{class:`${e}-input-wrapper`},z(o.prefix,t=>t&&D(`div`,{class:`${e}-input__prefix`},t)),r===`textarea`?D(ve,{ref:`textareaScrollbarInstRef`,class:`${e}-input__textarea`,container:this.getTextareaScrollContainer,theme:this.theme?.peers?.Scrollbar,themeOverrides:this.themeOverrides?.peers?.Scrollbar,triggerDisplayManually:!0,useUnifiedContainer:!0,internalHoistYRail:!0},{default:()=>{let{textAreaScrollContainerWidth:t}=this,n={width:this.autosize&&t&&`${t}px`};return D(y,null,D(`textarea`,Object.assign({},this.inputProps,{ref:`textareaElRef`,class:[`${e}-input__textarea-el`,this.inputProps?.class],autofocus:this.autofocus,rows:Number(this.rows),placeholder:this.placeholder,value:this.mergedValue,disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,readonly:this.readonly,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,style:[this.textDecorationStyle[0],this.inputProps?.style,n],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,2)},onInput:this.handleInput,onChange:this.handleChange,onScroll:this.handleTextAreaScroll})),this.showPlaceholder1?D(`div`,{class:`${e}-input__placeholder`,style:[this.placeholderStyle,n],key:`placeholder`},this.mergedPlaceholder[0]):null,this.autosize?D(ge,{onResize:this.handleTextAreaMirrorResize},{default:()=>D(`div`,{ref:`textareaMirrorElRef`,class:`${e}-input__textarea-mirror`,key:`mirror`})}):null)}}):D(`div`,{class:`${e}-input__input`},D(`input`,Object.assign({type:r===`password`&&this.mergedShowPasswordOn&&this.passwordVisible?`text`:r},this.inputProps,{ref:`inputElRef`,class:[`${e}-input__input-el`,this.inputProps?.class],style:[this.textDecorationStyle[0],this.inputProps?.style],tabindex:this.passivelyActivated&&!this.activated?-1:this.inputProps?.tabindex,placeholder:this.mergedPlaceholder[0],disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[0]:this.mergedValue,readonly:this.readonly,autofocus:this.autofocus,size:this.attrSize,onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,0)},onInput:e=>{this.handleInput(e,0)},onChange:e=>{this.handleChange(e,0)}})),this.showPlaceholder1?D(`div`,{class:`${e}-input__placeholder`},D(`span`,null,this.mergedPlaceholder[0])):null,this.autosize?D(`div`,{class:`${e}-input__input-mirror`,key:`mirror`,ref:`inputMirrorElRef`},`\xA0`):null),!this.pair&&z(o.suffix,t=>t||this.clearable||this.showCount||this.mergedShowPasswordOn||this.loading!==void 0?D(`div`,{class:`${e}-input__suffix`},[z(o[`clear-icon-placeholder`],t=>(this.clearable||t)&&D(Qe,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{placeholder:()=>t,icon:()=>{var e;return(e=this.$slots)[`clear-icon`]?.call(e)}})),this.internalLoadingBeforeSuffix?null:t,this.loading===void 0?null:D(Ut,{clsPrefix:e,loading:this.loading,showArrow:!1,showClear:!1,style:this.cssVars}),this.internalLoadingBeforeSuffix?t:null,this.showCount&&this.type!==`textarea`?D(Qt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):o.count?.call(o,e)}}):null,this.mergedShowPasswordOn&&this.type===`password`?D(`div`,{class:`${e}-input__eye`,onMousedown:this.handlePasswordToggleMousedown,onClick:this.handlePasswordToggleClick},this.passwordVisible?A(o[`password-visible-icon`],()=>[D(h,{clsPrefix:e},{default:()=>D(Ye,null)})]):A(o[`password-invisible-icon`],()=>[D(h,{clsPrefix:e},{default:()=>D(Xe,null)})])):null]):null)),this.pair?D(`span`,{class:`${e}-input__separator`},A(o.separator,()=>[this.separator])):null,this.pair?D(`div`,{class:`${e}-input-wrapper`},D(`div`,{class:`${e}-input__input`},D(`input`,{ref:`inputEl2Ref`,type:this.type,class:`${e}-input__input-el`,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,placeholder:this.mergedPlaceholder[1],disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[1]:void 0,readonly:this.readonly,style:this.textDecorationStyle[1],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,1)},onInput:e=>{this.handleInput(e,1)},onChange:e=>{this.handleChange(e,1)}}),this.showPlaceholder2?D(`div`,{class:`${e}-input__placeholder`},D(`span`,null,this.mergedPlaceholder[1])):null),z(o.suffix,t=>(this.clearable||t)&&D(`div`,{class:`${e}-input__suffix`},[this.clearable&&D(Qe,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{icon:()=>o[`clear-icon`]?.call(o),placeholder:()=>o[`clear-icon-placeholder`]?.call(o)}),t]))):null,this.mergedBordered?D(`div`,{class:`${e}-input__border`}):null,this.mergedBordered?D(`div`,{class:`${e}-input__state-border`}):null,this.showCount&&r===`textarea`?D(Qt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):o.count?.call(o,e)}}):null)}});function tn(e){return e.type===`group`}function nn(e){return e.type===`ignored`}function rn(e,t){try{return!!(1+t.toString().toLowerCase().indexOf(e.trim().toLowerCase()))}catch{return!1}}function an(e,t){return{getIsGroup:tn,getIgnored:nn,getKey(t){return tn(t)?t.name||t.key||`key-required`:t[e]},getChildren(e){return e[t]}}}function on(e,t,n,r){if(!t)return e;function i(e){if(!Array.isArray(e))return[];let a=[];for(let o of e)if(tn(o)){let e=i(o[r]);e.length&&a.push(Object.assign({},o,{[r]:e}))}else if(nn(o))continue;else t(n,o)&&a.push(o);return a}return i(e)}function sn(e,t,n){let r=new Map;return e.forEach(e=>{tn(e)?e[n].forEach(e=>{r.set(e[t],e)}):r.set(e[t],e)}),r}var cn=v([c(`select`,`
 z-index: auto;
 outline: none;
 width: 100%;
 position: relative;
 font-weight: var(--n-font-weight);
 `),c(`select-menu`,`
 margin: 4px 0;
 box-shadow: var(--n-menu-box-shadow);
 `,[Bt({originalTransition:`background-color .3s var(--n-bezier), box-shadow .3s var(--n-bezier)`})])]),ln=Object.assign(Object.assign({},e.props),{to:oe.propTo,bordered:{type:Boolean,default:void 0},clearable:Boolean,clearCreatedOptionsOnClear:{type:Boolean,default:!0},clearFilterAfterSelect:{type:Boolean,default:!0},options:{type:Array,default:()=>[]},defaultValue:{type:[String,Number,Array],default:null},keyboard:{type:Boolean,default:!0},value:[String,Number,Array],placeholder:String,menuProps:Object,multiple:Boolean,size:String,menuSize:{type:String},filterable:Boolean,disabled:{type:Boolean,default:void 0},remote:Boolean,loading:Boolean,filter:Function,placement:{type:String,default:`bottom-start`},widthMode:{type:String,default:`trigger`},tag:Boolean,onCreate:Function,fallbackOption:{type:[Function,Boolean],default:void 0},show:{type:Boolean,default:void 0},showArrow:{type:Boolean,default:!0},maxTagCount:[Number,String],ellipsisTagPopoverProps:Object,consistentMenuWidth:{type:Boolean,default:!0},virtualScroll:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},childrenField:{type:String,default:`children`},renderLabel:Function,renderOption:Function,renderTag:Function,"onUpdate:value":[Function,Array],inputProps:Object,nodeProps:Function,ignoreComposition:{type:Boolean,default:!0},showOnFocus:Boolean,onUpdateValue:[Function,Array],onBlur:[Function,Array],onClear:[Function,Array],onFocus:[Function,Array],onScroll:[Function,Array],onSearch:[Function,Array],onUpdateShow:[Function,Array],"onUpdate:show":[Function,Array],displayDirective:{type:String,default:`show`},resetMenuOnOptionsChange:{type:Boolean,default:!0},status:String,showCheckmark:{type:Boolean,default:!0},scrollbarProps:Object,onChange:[Function,Array],items:Array}),un=F({name:`Select`,props:ln,slots:Object,setup(n){let{mergedClsPrefixRef:r,mergedBorderedRef:i,namespaceRef:o,inlineThemeDisabled:s,mergedComponentPropsRef:c}=ee(n),l=e(`Select`,`-select`,cn,we,n,r),u=d(n.defaultValue),f=t(n,`value`),p=G(f,u),m=d(!1),h=d(``),_=pe(n,[`items`,`options`]),v=d([]),y=d([]),b=L(()=>y.value.concat(v.value).concat(_.value)),x=L(()=>{let{filter:e}=n;if(e)return e;let{labelField:t,valueField:r}=n;return(e,n)=>{if(!n)return!1;let i=n[t];if(typeof i==`string`)return rn(e,i);let a=n[r];return typeof a==`string`?rn(e,a):typeof a==`number`&&rn(e,String(a))}}),S=L(()=>{if(n.remote)return _.value;{let{value:e}=b,{value:t}=h;return!t.length||!n.filterable?e:on(e,x.value,t,n.childrenField)}}),C=L(()=>{let{valueField:e,childrenField:t}=n,r=an(e,t);return Pt(S.value,r)}),w=L(()=>sn(b.value,n.valueField,n.childrenField)),E=d(!1),D=G(t(n,`show`),E),O=d(null),k=d(null),A=d(null),{localeRef:j}=ye(`Select`),M=L(()=>n.placeholder??j.value.placeholder),N=[],P=d(new Map),F=L(()=>{let{fallbackOption:e}=n;if(e===void 0){let{labelField:e,valueField:t}=n;return n=>({[e]:String(n),[t]:n})}return e===!1?!1:t=>Object.assign(e(t),{value:t})});function I(e){let t=n.remote,{value:r}=P,{value:i}=w,{value:a}=F,o=[];return e.forEach(e=>{if(i.has(e))o.push(i.get(e));else if(t&&r.has(e))o.push(r.get(e));else if(a){let t=a(e);t&&o.push(t)}}),o}let ne=L(()=>{if(n.multiple){let{value:e}=p;return Array.isArray(e)?I(e):[]}return null}),R=L(()=>{let{value:e}=p;return!n.multiple&&!Array.isArray(e)?e===null?null:I([e])[0]||null:null}),z=te(n,{mergedSize:e=>{let{size:t}=n;if(t)return t;let{mergedSize:r}=e||{};return r?.value?r.value:c?.value?.Select?.size||`medium`}}),{mergedSizeRef:B,mergedDisabledRef:V,mergedStatusRef:H}=z;function U(e,t){let{onChange:r,"onUpdate:value":i,onUpdateValue:a}=n,{nTriggerFormChange:o,nTriggerFormInput:s}=z;r&&T(r,e,t),a&&T(a,e,t),i&&T(i,e,t),u.value=e,o(),s()}function W(e){let{onBlur:t}=n,{nTriggerFormBlur:r}=z;t&&T(t,e),r()}function K(){let{onClear:e}=n;e&&T(e)}function q(e){let{onFocus:t,showOnFocus:r}=n,{nTriggerFormFocus:i}=z;t&&T(t,e),i(),r&&X()}function J(e){let{onSearch:t}=n;t&&T(t,e)}function ie(e){let{onScroll:t}=n;t&&T(t,e)}function ae(){var e;let{remote:t,multiple:r}=n;if(t){let{value:t}=P;if(r){let{valueField:r}=n;(e=ne.value)==null||e.forEach(e=>{t.set(e[r],e)})}else{let e=R.value;e&&t.set(e[n.valueField],e)}}}function Y(e){let{onUpdateShow:t,"onUpdate:show":r}=n;t&&T(t,e),r&&T(r,e),E.value=e}function X(){V.value||(Y(!0),E.value=!0,n.filterable&&Me())}function Z(){Y(!1)}function se(){h.value=``,y.value=N}let le=d(!1);function ue(){n.filterable&&(le.value=!0)}function de(){n.filterable&&(le.value=!1,D.value||se())}function fe(){V.value||(D.value?n.filterable?Me():Z():X())}function me(e){(A.value?.selfRef)?.contains(e.relatedTarget)||(m.value=!1,W(e),Z())}function he(e){q(e),m.value=!0}function ge(){m.value=!0}function _e(e){O.value?.$el.contains(e.relatedTarget)||(m.value=!1,W(e),Z())}function ve(){var e;(e=O.value)==null||e.focus(),Z()}function be(e){D.value&&(O.value?.$el.contains(ce(e))||Z())}function xe(e){if(!Array.isArray(e))return[];if(F.value)return Array.from(e);{let{remote:t}=n,{value:r}=w;if(t){let{value:t}=P;return e.filter(e=>r.has(e)||t.has(e))}return e.filter(e=>r.has(e))}}function Se(e){Q(e.rawNode)}function Q(e){if(V.value)return;let{tag:t,remote:r,clearFilterAfterSelect:i,valueField:a}=n;if(t&&!r){let{value:e}=y,t=e[0]||null;if(t){let e=v.value;e.length?e.push(t):v.value=[t],y.value=N}}if(r&&P.value.set(e[a],e),n.multiple){let n=xe(p.value),o=n.findIndex(t=>t===e[a]);if(~o){if(n.splice(o,1),t&&!r){let t=Ce(e[a]);~t&&(v.value.splice(t,1),i&&(h.value=``))}}else n.push(e[a]),i&&(h.value=``);U(n,I(n))}else{if(t&&!r){let t=Ce(e[a]);~t?v.value=[v.value[t]]:v.value=N}je(),Z(),U(e[a],e)}}function Ce(e){return v.value.findIndex(t=>t[n.valueField]===e)}function Te(e){D.value||X();let{value:t}=e.target;h.value=t;let{tag:r,remote:i}=n;if(J(t),r&&!i){if(!t){y.value=N;return}let{onCreate:e}=n,r=e?e(t):{[n.labelField]:t,[n.valueField]:t},{valueField:i,labelField:a}=n;_.value.some(e=>e[i]===r[i]||e[a]===r[a])||v.value.some(e=>e[i]===r[i]||e[a]===r[a])?y.value=N:y.value=[r]}}function De(e){e.stopPropagation();let{multiple:t,tag:r,remote:i,clearCreatedOptionsOnClear:a}=n;!t&&n.filterable&&Z(),r&&!i&&a&&(v.value=N),K(),t?U([],[]):U(null,null)}function Oe(e){!Ee(e,`action`)&&!Ee(e,`empty`)&&!Ee(e,`header`)&&e.preventDefault()}function ke(e){ie(e)}function Ae(e){var t,r,i;if(!n.keyboard){e.preventDefault();return}switch(e.key){case` `:if(n.filterable)break;e.preventDefault();case`Enter`:if(!O.value?.isComposing){if(D.value){let e=A.value?.getPendingTmNode();e?Se(e):n.filterable||(Z(),je())}else if(X(),n.tag&&le.value){let e=y.value[0];if(e){let t=e[n.valueField],{value:r}=p;n.multiple&&Array.isArray(r)&&r.includes(t)||Q(e)}}}e.preventDefault();break;case`ArrowUp`:if(e.preventDefault(),n.loading)return;D.value&&((t=A.value)==null||t.prev());break;case`ArrowDown`:if(e.preventDefault(),n.loading)return;D.value?(r=A.value)==null||r.next():X();break;case`Escape`:D.value&&(He(e),Z()),(i=O.value)==null||i.focus()}}function je(){var e;(e=O.value)==null||e.focus()}function Me(){var e;(e=O.value)==null||e.focusInput()}function Ne(){var e;D.value&&((e=k.value)==null||e.syncPosition())}ae(),g(t(n,`options`),ae);let Pe={focus:()=>{var e;(e=O.value)==null||e.focus()},focusInput:()=>{var e;(e=O.value)==null||e.focusInput()},blur:()=>{var e;(e=O.value)==null||e.blur()},blurInput:()=>{var e;(e=O.value)==null||e.blurInput()}},Fe=L(()=>{let{self:{menuBoxShadow:e}}=l.value;return{"--n-menu-box-shadow":e}}),Ie=s?re(`select`,void 0,Fe,n):void 0;return Object.assign(Object.assign({},Pe),{mergedStatus:H,mergedClsPrefix:r,mergedBordered:i,namespace:o,treeMate:C,isMounted:a(),triggerRef:O,menuRef:A,pattern:h,uncontrolledShow:E,mergedShow:D,adjustedTo:oe(n),uncontrolledValue:u,mergedValue:p,followerRef:k,localizedPlaceholder:M,selectedOption:R,selectedOptions:ne,mergedSize:B,mergedDisabled:V,focused:m,activeWithoutMenuOpen:le,inlineThemeDisabled:s,onTriggerInputFocus:ue,onTriggerInputBlur:de,handleTriggerOrMenuResize:Ne,handleMenuFocus:ge,handleMenuBlur:_e,handleMenuTabOut:ve,handleTriggerClick:fe,handleToggle:Se,handleDeleteOption:Q,handlePatternInput:Te,handleClear:De,handleTriggerBlur:me,handleTriggerFocus:he,handleKeydown:Ae,handleMenuAfterLeave:se,handleMenuClickOutside:be,handleMenuScroll:ke,handleMenuKeydown:Ae,handleMenuMousedown:Oe,mergedTheme:l,cssVars:s?void 0:Fe,themeClass:Ie?.themeClass,onRender:Ie?.onRender})},render(){return D(`div`,{class:`${this.mergedClsPrefix}-select`},D(K,null,{default:()=>[D(J,null,{default:()=>D(Gt,{ref:`triggerRef`,inlineThemeDisabled:this.inlineThemeDisabled,status:this.mergedStatus,inputProps:this.inputProps,clsPrefix:this.mergedClsPrefix,showArrow:this.showArrow,maxTagCount:this.maxTagCount,ellipsisTagPopoverProps:this.ellipsisTagPopoverProps,bordered:this.mergedBordered,active:this.activeWithoutMenuOpen||this.mergedShow,pattern:this.pattern,placeholder:this.localizedPlaceholder,selectedOption:this.selectedOption,selectedOptions:this.selectedOptions,multiple:this.multiple,renderTag:this.renderTag,renderLabel:this.renderLabel,filterable:this.filterable,clearable:this.clearable,disabled:this.mergedDisabled,size:this.mergedSize,theme:this.mergedTheme.peers.InternalSelection,labelField:this.labelField,valueField:this.valueField,themeOverrides:this.mergedTheme.peerOverrides.InternalSelection,loading:this.loading,focused:this.focused,onClick:this.handleTriggerClick,onDeleteOption:this.handleDeleteOption,onPatternInput:this.handlePatternInput,onClear:this.handleClear,onBlur:this.handleTriggerBlur,onFocus:this.handleTriggerFocus,onKeydown:this.handleKeydown,onPatternBlur:this.onTriggerInputBlur,onPatternFocus:this.onTriggerInputFocus,onResize:this.handleTriggerOrMenuResize,ignoreComposition:this.ignoreComposition},{arrow:()=>{var e;return[(e=this.$slots).arrow?.call(e)]}})}),D(Z,{ref:`followerRef`,show:this.mergedShow,to:this.adjustedTo,teleportDisabled:this.adjustedTo===oe.tdkey,containerClass:this.namespace,width:this.consistentMenuWidth?`target`:void 0,minWidth:`target`,placement:this.placement},{default:()=>D(l,{name:`fade-in-scale-up-transition`,appear:this.isMounted,onAfterLeave:this.handleMenuAfterLeave},{default:()=>{var e;return this.mergedShow||this.displayDirective===`show`?((e=this.onRender)==null||e.call(this),N(D(Ht,Object.assign({},this.menuProps,{ref:`menuRef`,onResize:this.handleTriggerOrMenuResize,inlineThemeDisabled:this.inlineThemeDisabled,virtualScroll:this.consistentMenuWidth&&this.virtualScroll,class:[`${this.mergedClsPrefix}-select-menu`,this.themeClass,this.menuProps?.class],clsPrefix:this.mergedClsPrefix,focusable:!0,labelField:this.labelField,valueField:this.valueField,autoPending:!0,nodeProps:this.nodeProps,theme:this.mergedTheme.peers.InternalSelectMenu,themeOverrides:this.mergedTheme.peerOverrides.InternalSelectMenu,treeMate:this.treeMate,multiple:this.multiple,size:this.menuSize,renderOption:this.renderOption,renderLabel:this.renderLabel,value:this.mergedValue,style:[this.menuProps?.style,this.cssVars],onToggle:this.handleToggle,onScroll:this.handleMenuScroll,onFocus:this.handleMenuFocus,onBlur:this.handleMenuBlur,onKeydown:this.handleMenuKeydown,onTabOut:this.handleMenuTabOut,onMousedown:this.handleMenuMousedown,show:this.mergedShow,showCheckmark:this.showCheckmark,resetMenuOnOptionsChange:this.resetMenuOnOptionsChange,scrollbarProps:this.scrollbarProps}),{empty:()=>{var e;return[(e=this.$slots).empty?.call(e)]},header:()=>{var e;return[(e=this.$slots).header?.call(e)]},action:()=>{var e;return[(e=this.$slots).action?.call(e)]}}),this.displayDirective===`show`?[[u,this.mergedShow],[ie,this.handleMenuClickOutside,void 0,{capture:!0}]]:[[ie,this.handleMenuClickOutside,void 0,{capture:!0}]])):null}})})]}))}});export{Bt as a,Ge as c,Ee as d,Ht as i,Ue as l,an as n,Pt as o,en as r,qe as s,un as t,Le as u};