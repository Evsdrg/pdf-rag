import{A as e,C as t,D as n,E as r,G as i,I as a,K as o,M as s,O as c,R as l,S as u,Y as d,a as f,b as p,j as m,nt as h,ot as g,u as _,y as v}from"./_plugin-vue_export-helper-gihqKkHL.js";import{A as y,At as b,D as x,Dt as S,E as C,Et as w,Gt as T,Ht as E,Jt as D,Kt as O,Mt as k,N as ee,Nt as A,O as j,Ot as M,Pt as te,St as N,Ut as P,Vt as F,Xt as I,Yt as L,Zt as R,_ as z,_t as B,an as V,d as H,dt as ne,j as U,jt as re,lt as ie,mt as W,nn as G,s as K,ut as q,vt as ae,x as oe,yt as J,zt as Y}from"./light-B19rYdUI.js";import{a as X,c as se,d as ce,f as le,l as ue,m as de,o as Z,s as fe,t as pe,u as me}from"./Popover-ClkDcXGR.js";import{t as he}from"./happens-in-D4nrdV77.js";import{l as ge}from"./light-BgQbPf7W.js";import{n as _e}from"./get-slot-CXdiXisf.js";import{o as ve,r as ye}from"./Spin-CvwGrDM5.js";import{n as be,t as xe}from"./Empty-DUm3HgVc.js";import{D as Se,E as Ce,F as Q,O as we,R as Te,k as Ee,x as De}from"./index-BY7ZsaLa.js";function Oe(e){return e&-e}var ke=class{constructor(e,t){this.l=e,this.min=t;let n=Array(e+1);for(let t=0;t<e+1;++t)n[t]=0;this.ft=n}add(e,t){if(t===0)return;let{l:n,ft:r}=this;for(e+=1;e<=n;)r[e]+=t,e+=Oe(e)}get(e){return this.sum(e+1)-this.sum(e)}sum(e){if(e===void 0&&(e=this.l),e<=0)return 0;let{ft:t,min:n,l:r}=this;if(e>r)throw Error("[FinweckTree.sum]: `i` is larger than length.");let i=e*n;for(;e>0;)i+=t[e],e-=Oe(e);return i}getBound(e){let t=0,n=this.l;for(;n>t;){let r=Math.floor((t+n)/2),i=this.sum(r);if(i>e){n=r;continue}if(i<e){if(t===r)return this.sum(t+1)<=e?t+1:r;t=r}else return r}return t}},Ae;function je(){return typeof document>`u`?!1:(Ae===void 0&&(Ae=`matchMedia`in window&&window.matchMedia(`(pointer:coarse)`).matches),Ae)}var Me;function Ne(){return typeof document>`u`?1:(Me===void 0&&(Me=`chrome`in window?window.devicePixelRatio:1),Me)}var Pe=`VVirtualListXScroll`;function Fe({columnsRef:e,renderColRef:t,renderItemWithColsRef:n}){let r=h(0),i=h(0),o=_(()=>{let t=e.value;if(t.length===0)return null;let n=new ke(t.length,0);return t.forEach((e,t)=>{n.add(t,e.width)}),n}),s=k(()=>{let e=o.value;return e===null?0:Math.max(e.getBound(i.value)-1,0)}),c=e=>{let t=o.value;return t===null?0:t.sum(e)},l=k(()=>{let t=o.value;return t===null?0:Math.min(t.getBound(i.value+r.value)+1,e.value.length-1)});return a(Pe,{startIndexRef:s,endIndexRef:l,columnsRef:e,renderColRef:t,renderItemWithColsRef:n,getLeft:c}),{listWidthRef:r,scrollLeftRef:i}}var Ie=v({name:`VirtualListRow`,props:{index:{type:Number,required:!0},item:{type:Object,required:!0}},setup(){let{startIndexRef:e,endIndexRef:n,columnsRef:r,getLeft:i,renderColRef:a,renderItemWithColsRef:o}=t(Pe);return{startIndex:e,endIndex:n,columns:r,renderCol:a,renderItemWithCols:o,getLeft:i}},render(){let{startIndex:e,endIndex:t,columns:n,renderCol:r,renderItemWithCols:i,getLeft:a,item:o}=this;if(i!=null)return i({itemIndex:this.index,startColIndex:e,endColIndex:t,allColumns:n,item:o,getLeft:a});if(r!=null){let i=[];for(let s=e;s<=t;++s){let e=n[s];i.push(r({column:e,left:a(s),item:o}))}return i}return null}}),Le=Z(`.v-vl`,{maxHeight:`inherit`,height:`100%`,overflow:`auto`,minWidth:`1px`},[Z(`&:not(.v-vl--show-scrollbar)`,{scrollbarWidth:`none`},[Z(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,{width:0,height:0,display:`none`})])]),Re=v({name:`VirtualList`,inheritAttrs:!1,props:{showScrollbar:{type:Boolean,default:!0},columns:{type:Array,default:()=>[]},renderCol:Function,renderItemWithCols:Function,items:{type:Array,default:()=>[]},itemSize:{type:Number,required:!0},itemResizable:Boolean,itemsStyle:[String,Object],visibleItemsTag:{type:[String,Object],default:`div`},visibleItemsProps:Object,ignoreItemResize:Boolean,onScroll:Function,onWheel:Function,onResize:Function,defaultScrollKey:[Number,String],defaultScrollIndex:Number,keyField:{type:String,default:`key`},paddingTop:{type:[Number,String],default:0},paddingBottom:{type:[Number,String],default:0}},setup(e){let t=M();Le.mount({id:`vueuc/virtual-list`,head:!0,anchorMetaName:fe,ssr:t}),s(()=>{let{defaultScrollIndex:t,defaultScrollKey:n}=e;t==null?n!=null&&S({key:n}):S({index:t})});let n=!1,r=!1;c(()=>{if(n=!1,!r){r=!0;return}S({top:y.value,left:o.value})}),m(()=>{n=!0,r||=!0});let i=k(()=>{if(e.renderCol==null&&e.renderItemWithCols==null||e.columns.length===0)return;let t=0;return e.columns.forEach(e=>{t+=e.width}),t}),a=_(()=>{let t=new Map,{keyField:n}=e;return e.items.forEach((e,r)=>{t.set(e[n],r)}),t}),{scrollLeftRef:o,listWidthRef:l}=Fe({columnsRef:g(e,`columns`),renderColRef:g(e,`renderCol`),renderItemWithColsRef:g(e,`renderItemWithCols`)}),u=h(null),d=h(void 0),f=new Map,p=_(()=>{let{items:t,itemSize:n,keyField:r}=e,i=new ke(t.length,n);return t.forEach((e,t)=>{let n=e[r],a=f.get(n);a!==void 0&&i.add(t,a)}),i}),v=h(0),y=h(0),b=k(()=>Math.max(p.value.getBound(y.value-Y(e.paddingTop))-1,0)),x=_(()=>{let{value:t}=d;if(t===void 0)return[];let{items:n,itemSize:r}=e,i=b.value,a=Math.min(i+Math.ceil(t/r+1),n.length-1),o=[];for(let e=i;e<=a;++e)o.push(n[e]);return o}),S=(e,t)=>{if(typeof e==`number`){D(e,t,`auto`);return}let{left:n,top:r,index:i,key:o,position:s,behavior:c,debounce:l=!0}=e;if(n!==void 0||r!==void 0)D(n,r,c);else if(i!==void 0)T(i,c,l);else if(o!==void 0){let e=a.value.get(o);e!==void 0&&T(e,c,l)}else s===`bottom`?D(0,2**53-1,c):s===`top`&&D(0,0,c)},C,w=null;function T(t,n,r){let{value:i}=p,a=i.sum(t)+Y(e.paddingTop);if(!r)u.value.scrollTo({left:0,top:a,behavior:n});else{C=t,w!==null&&window.clearTimeout(w),w=window.setTimeout(()=>{C=void 0,w=null},16);let{scrollTop:e,offsetHeight:r}=u.value;if(a>e){let o=i.get(t);a+o<=e+r||u.value.scrollTo({left:0,top:a+o-r,behavior:n})}else u.value.scrollTo({left:0,top:a,behavior:n})}}function D(e,t,n){u.value.scrollTo({left:e,top:t,behavior:n})}function O(t,r){if(n||e.ignoreItemResize||F(r.target))return;let{value:i}=p,o=a.value.get(t),s=i.get(o),c=r.borderBoxSize?.[0]?.blockSize??r.contentRect.height;if(c===s)return;c-e.itemSize===0?f.delete(t):f.set(t,c-e.itemSize);let l=c-s;if(l===0)return;i.add(o,l);let d=u.value;if(d!=null){if(C===void 0){let e=i.sum(o);d.scrollTop>e&&d.scrollBy(0,l)}else(o<C||o===C&&c+i.sum(o)>d.scrollTop+d.offsetHeight)&&d.scrollBy(0,l);P()}v.value++}let ee=!je(),A=!1;function j(t){var n;(n=e.onScroll)==null||n.call(e,t),(!ee||!A)&&P()}function te(t){var n;if((n=e.onWheel)==null||n.call(e,t),ee){let e=u.value;if(e!=null){if(t.deltaX===0&&(e.scrollTop===0&&t.deltaY<=0||e.scrollTop+e.offsetHeight>=e.scrollHeight&&t.deltaY>=0))return;t.preventDefault(),e.scrollTop+=t.deltaY/Ne(),e.scrollLeft+=t.deltaX/Ne(),P(),A=!0,de(()=>{A=!1})}}}function N(t){if(n||F(t.target))return;if(e.renderCol==null&&e.renderItemWithCols==null){if(t.contentRect.height===d.value)return}else if(t.contentRect.height===d.value&&t.contentRect.width===l.value)return;d.value=t.contentRect.height,l.value=t.contentRect.width;let{onResize:r}=e;r!==void 0&&r(t)}function P(){let{value:e}=u;e!=null&&(y.value=e.scrollTop,o.value=e.scrollLeft)}function F(e){let t=e;for(;t!==null;){if(t.style.display===`none`)return!0;t=t.parentElement}return!1}return{listHeight:d,listStyle:{overflow:`auto`},keyToIndex:a,itemsStyle:_(()=>{let{itemResizable:t}=e,n=E(p.value.sum());return v.value,[e.itemsStyle,{boxSizing:`content-box`,width:E(i.value),height:t?``:n,minHeight:t?n:``,paddingTop:E(e.paddingTop),paddingBottom:E(e.paddingBottom)}]}),visibleItemsStyle:_(()=>(v.value,{transform:`translateY(${E(p.value.sum(b.value))})`})),viewportItems:x,listElRef:u,itemsElRef:h(null),scrollTo:S,handleListResize:N,handleListScroll:j,handleListWheel:te,handleItemResize:O}},render(){let{itemResizable:e,keyField:t,keyToIndex:n,visibleItemsTag:i}=this;return u(w,{onResize:this.handleListResize},{default:()=>{var a;return u(`div`,r(this.$attrs,{class:[`v-vl`,this.showScrollbar&&`v-vl--show-scrollbar`],onScroll:this.handleListScroll,onWheel:this.handleListWheel,ref:`listElRef`}),[this.items.length===0?(a=this.$slots).empty?.call(a):u(`div`,{ref:`itemsElRef`,class:`v-vl-items`,style:this.itemsStyle},[u(i,Object.assign({class:`v-vl-visible-items`,style:this.visibleItemsStyle},this.visibleItemsProps),{default:()=>{let{renderCol:r,renderItemWithCols:i}=this;return this.viewportItems.map(a=>{let o=a[t],s=n.get(o),c=r==null?void 0:u(Ie,{index:s,item:a}),l=i==null?void 0:u(Ie,{index:s,item:a}),d=this.$slots.default({item:a,renderedCols:c,renderedItemWithCols:l,index:s})[0];return e?u(w,{key:o,onResize:e=>this.handleItemResize(o,e)},{default:()=>d}):(d.key=o,d)})}})])])}})}}),$=`v-hidden`,ze=Z(`[v-hidden]`,{display:`none!important`}),Be=v({name:`Overflow`,props:{getCounter:Function,getTail:Function,updateCounter:Function,onUpdateCount:Function,onUpdateOverflow:Function},setup(e,{slots:t}){let n=h(null),r=h(null);function i(i){let{value:a}=n,{getCounter:o,getTail:s}=e,c;if(c=o===void 0?r.value:o(),!a||!c)return;c.hasAttribute($)&&c.removeAttribute($);let{children:l}=a;if(i.showAllItemsBeforeCalculate)for(let e of l)e.hasAttribute($)&&e.removeAttribute($);let u=a.offsetWidth,d=[],f=t.tail?s?.():null,p=f?f.offsetWidth:0,m=!1,h=a.children.length-+!!t.tail;for(let t=0;t<h-1;++t){if(t<0)continue;let n=l[t];if(m){n.hasAttribute($)||n.setAttribute($,``);continue}n.hasAttribute($)&&n.removeAttribute($);let r=n.offsetWidth;if(p+=r,d[t]=r,p>u){let{updateCounter:n}=e;for(let r=t;r>=0;--r){let i=h-1-r;n===void 0?c.textContent=`${i}`:n(i);let a=c.offsetWidth;if(p-=d[r],p+a<=u||r===0){m=!0,t=r-1,f&&(t===-1?(f.style.maxWidth=`${u-a}px`,f.style.boxSizing=`border-box`):f.style.maxWidth=``);let{onUpdateCount:n}=e;n&&n(i);break}}}}let{onUpdateOverflow:g}=e;m?g!==void 0&&g(!0):(g!==void 0&&g(!1),c.setAttribute($,``))}let a=M();return ze.mount({id:`vueuc/overflow`,head:!0,anchorMetaName:fe,ssr:a}),s(()=>i({showAllItemsBeforeCalculate:!1})),{selfRef:n,counterRef:r,sync:i}},render(){let{$slots:e}=this;return n(()=>this.sync({showAllItemsBeforeCalculate:!1})),u(`div`,{class:`v-overflow`,ref:`selfRef`},[l(e,`default`),e.counter?e.counter():u(`span`,{style:{display:`inline-block`},ref:`counterRef`}),e.tail?e.tail():null])}});function Ve(t,n){n&&(s(()=>{let{value:e}=t;e&&S.registerHandler(e,n)}),i(t,(e,t)=>{t&&S.unregisterHandler(t)},{deep:!1}),e(()=>{let{value:e}=t;e&&S.unregisterHandler(e)}))}function He(e){switch(typeof e){case`string`:return e||void 0;case`number`:return String(e);default:return}}function Ue(e){let t=e.filter(e=>e!==void 0);if(t.length!==0)return t.length===1?t[0]:t=>{e.forEach(e=>{e&&e(t)})}}var We=v({name:`Checkmark`,render(){return u(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 16 16`},u(`g`,{fill:`none`},u(`path`,{d:`M14.046 3.486a.75.75 0 0 1-.032 1.06l-7.93 7.474a.85.85 0 0 1-1.188-.022l-2.68-2.72a.75.75 0 1 1 1.068-1.053l2.234 2.267l7.468-7.038a.75.75 0 0 1 1.06.032z`,fill:`currentColor`})))}}),Ge=v({name:`ChevronDown`,render(){return u(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},u(`path`,{d:`M3.14645 5.64645C3.34171 5.45118 3.65829 5.45118 3.85355 5.64645L8 9.79289L12.1464 5.64645C12.3417 5.45118 12.6583 5.45118 12.8536 5.64645C13.0488 5.84171 13.0488 6.15829 12.8536 6.35355L8.35355 10.8536C8.15829 11.0488 7.84171 11.0488 7.64645 10.8536L3.14645 6.35355C2.95118 6.15829 2.95118 5.84171 3.14645 5.64645Z`,fill:`currentColor`}))}}),Ke=C(`clear`,()=>u(`svg`,{viewBox:`0 0 16 16`,version:`1.1`,xmlns:`http://www.w3.org/2000/svg`},u(`g`,{stroke:`none`,"stroke-width":`1`,fill:`none`,"fill-rule":`evenodd`},u(`g`,{fill:`currentColor`,"fill-rule":`nonzero`},u(`path`,{d:`M8,2 C11.3137085,2 14,4.6862915 14,8 C14,11.3137085 11.3137085,14 8,14 C4.6862915,14 2,11.3137085 2,8 C2,4.6862915 4.6862915,2 8,2 Z M6.5343055,5.83859116 C6.33943736,5.70359511 6.07001296,5.72288026 5.89644661,5.89644661 L5.89644661,5.89644661 L5.83859116,5.9656945 C5.70359511,6.16056264 5.72288026,6.42998704 5.89644661,6.60355339 L5.89644661,6.60355339 L7.293,8 L5.89644661,9.39644661 L5.83859116,9.4656945 C5.70359511,9.66056264 5.72288026,9.92998704 5.89644661,10.1035534 L5.89644661,10.1035534 L5.9656945,10.1614088 C6.16056264,10.2964049 6.42998704,10.2771197 6.60355339,10.1035534 L6.60355339,10.1035534 L8,8.707 L9.39644661,10.1035534 L9.4656945,10.1614088 C9.66056264,10.2964049 9.92998704,10.2771197 10.1035534,10.1035534 L10.1035534,10.1035534 L10.1614088,10.0343055 C10.2964049,9.83943736 10.2771197,9.57001296 10.1035534,9.39644661 L10.1035534,9.39644661 L8.707,8 L10.1035534,6.60355339 L10.1614088,6.5343055 C10.2964049,6.33943736 10.2771197,6.07001296 10.1035534,5.89644661 L10.1035534,5.89644661 L10.0343055,5.83859116 C9.83943736,5.70359511 9.57001296,5.72288026 9.39644661,5.89644661 L9.39644661,5.89644661 L8,7.293 L6.60355339,5.89644661 Z`}))))),qe=v({name:`Eye`,render(){return u(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},u(`path`,{d:`M255.66 112c-77.94 0-157.89 45.11-220.83 135.33a16 16 0 0 0-.27 17.77C82.92 340.8 161.8 400 255.66 400c92.84 0 173.34-59.38 221.79-135.25a16.14 16.14 0 0 0 0-17.47C428.89 172.28 347.8 112 255.66 112z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`}),u(`circle`,{cx:`256`,cy:`256`,r:`80`,fill:`none`,stroke:`currentColor`,"stroke-miterlimit":`10`,"stroke-width":`32`}))}}),Je=v({name:`EyeOff`,render(){return u(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},u(`path`,{d:`M432 448a15.92 15.92 0 0 1-11.31-4.69l-352-352a16 16 0 0 1 22.62-22.62l352 352A16 16 0 0 1 432 448z`,fill:`currentColor`}),u(`path`,{d:`M255.66 384c-41.49 0-81.5-12.28-118.92-36.5c-34.07-22-64.74-53.51-88.7-91v-.08c19.94-28.57 41.78-52.73 65.24-72.21a2 2 0 0 0 .14-2.94L93.5 161.38a2 2 0 0 0-2.71-.12c-24.92 21-48.05 46.76-69.08 76.92a31.92 31.92 0 0 0-.64 35.54c26.41 41.33 60.4 76.14 98.28 100.65C162 402 207.9 416 255.66 416a239.13 239.13 0 0 0 75.8-12.58a2 2 0 0 0 .77-3.31l-21.58-21.58a4 4 0 0 0-3.83-1a204.8 204.8 0 0 1-51.16 6.47z`,fill:`currentColor`}),u(`path`,{d:`M490.84 238.6c-26.46-40.92-60.79-75.68-99.27-100.53C349 110.55 302 96 255.66 96a227.34 227.34 0 0 0-74.89 12.83a2 2 0 0 0-.75 3.31l21.55 21.55a4 4 0 0 0 3.88 1a192.82 192.82 0 0 1 50.21-6.69c40.69 0 80.58 12.43 118.55 37c34.71 22.4 65.74 53.88 89.76 91a.13.13 0 0 1 0 .16a310.72 310.72 0 0 1-64.12 72.73a2 2 0 0 0-.15 2.95l19.9 19.89a2 2 0 0 0 2.7.13a343.49 343.49 0 0 0 68.64-78.48a32.2 32.2 0 0 0-.1-34.78z`,fill:`currentColor`}),u(`path`,{d:`M256 160a95.88 95.88 0 0 0-21.37 2.4a2 2 0 0 0-1 3.38l112.59 112.56a2 2 0 0 0 3.38-1A96 96 0 0 0 256 160z`,fill:`currentColor`}),u(`path`,{d:`M165.78 233.66a2 2 0 0 0-3.38 1a96 96 0 0 0 115 115a2 2 0 0 0 1-3.38z`,fill:`currentColor`}))}}),Ye=O(`base-clear`,`
 flex-shrink: 0;
 height: 1em;
 width: 1em;
 position: relative;
`,[T(`>`,[D(`clear`,`
 font-size: var(--n-clear-size);
 height: 1em;
 width: 1em;
 cursor: pointer;
 color: var(--n-clear-color);
 transition: color .3s var(--n-bezier);
 display: flex;
 `,[T(`&:hover`,`
 color: var(--n-clear-color-hover)!important;
 `),T(`&:active`,`
 color: var(--n-clear-color-pressed)!important;
 `)]),D(`placeholder`,`
 display: flex;
 `),D(`clear, placeholder`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[oe({originalTransform:`translateX(-50%) translateY(-50%)`,left:`50%`,top:`50%`})])])]),Xe=v({name:`BaseClear`,props:{clsPrefix:{type:String,required:!0},show:Boolean,onClear:Function},setup(e){return U(`-base-clear`,Ye,g(e,`clsPrefix`)),{handleMouseDown(e){e.preventDefault()}}},render(){let{clsPrefix:e}=this;return u(`div`,{class:`${e}-base-clear`},u(x,null,{default:()=>{var t;return this.show?u(`div`,{key:`dismiss`,class:`${e}-base-clear__clear`,onClick:this.onClear,onMousedown:this.handleMouseDown,"data-clear":!0},B(this.$slots.icon,()=>[u(j,{clsPrefix:e},{default:()=>u(Ke,null)})])):u(`div`,{key:`icon`,class:`${e}-base-clear__placeholder`},(t=this.$slots).placeholder?.call(t))}}))}}),Ze=v({props:{onFocus:Function,onBlur:Function},setup(e){return()=>u(`div`,{style:`width: 0; height: 0`,tabindex:0,onFocus:e.onFocus,onBlur:e.onBlur})}});function Qe(e){return Array.isArray(e)?e:[e]}var $e={STOP:`STOP`};function et(e,t){let n=t(e);e.children!==void 0&&n!==$e.STOP&&e.children.forEach(e=>et(e,t))}function tt(e,t={}){let{preserveGroup:n=!1}=t,r=[],i=n?e=>{e.isLeaf||(r.push(e.key),a(e.children))}:e=>{e.isLeaf||(e.isGroup||r.push(e.key),a(e.children))};function a(e){e.forEach(i)}return a(e),r}function nt(e,t){let{isLeaf:n}=e;return n===void 0?!t(e):n}function rt(e){return e.children}function it(e){return e.key}function at(){return!1}function ot(e,t){let{isLeaf:n}=e;return!(n===!1&&!Array.isArray(t(e)))}function st(e){return e.disabled===!0}function ct(e,t){return e.isLeaf===!1&&!Array.isArray(t(e))}function lt(e){return e==null?[]:Array.isArray(e)?e:e.checkedKeys??[]}function ut(e){return e==null||Array.isArray(e)?[]:e.indeterminateKeys??[]}function dt(e,t){let n=new Set(e);return t.forEach(e=>{n.has(e)||n.add(e)}),Array.from(n)}function ft(e,t){let n=new Set(e);return t.forEach(e=>{n.has(e)&&n.delete(e)}),Array.from(n)}function pt(e){return e?.type===`group`}function mt(e){let t=new Map;return e.forEach((e,n)=>{t.set(e.key,n)}),e=>t.get(e)??null}var ht=class extends Error{constructor(){super(),this.message=`SubtreeNotLoadedError: checking a subtree whose required nodes are not fully loaded.`}};function gt(e,t,n,r){return bt(t.concat(e),n,r,!1)}function _t(e,t){let n=new Set;return e.forEach(e=>{let r=t.treeNodeMap.get(e);if(r!==void 0){let e=r.parent;for(;e!==null&&!(e.disabled||n.has(e.key));)n.add(e.key),e=e.parent}}),n}function vt(e,t,n,r){let i=bt(t,n,r,!1),a=bt(e,n,r,!0),o=_t(e,n),s=[];return i.forEach(e=>{(a.has(e)||o.has(e))&&s.push(e)}),s.forEach(e=>i.delete(e)),i}function yt(e,t){let{checkedKeys:n,keysToCheck:r,keysToUncheck:i,indeterminateKeys:a,cascade:o,leafOnly:s,checkStrategy:c,allowNotLoaded:l}=e;if(!o)return r===void 0?i===void 0?{checkedKeys:Array.from(n),indeterminateKeys:Array.from(a)}:{checkedKeys:ft(n,i),indeterminateKeys:Array.from(a)}:{checkedKeys:dt(n,r),indeterminateKeys:Array.from(a)};let{levelTreeNodeMap:u}=t,d;d=i===void 0?r===void 0?bt(n,t,l,!1):gt(r,n,t,l):vt(i,n,t,l);let f=c===`parent`,p=c===`child`||s,m=d,h=new Set,g=Math.max.apply(null,Array.from(u.keys()));for(let e=g;e>=0;--e){let t=e===0,n=u.get(e);for(let e of n){if(e.isLeaf)continue;let{key:n,shallowLoaded:r}=e;if(p&&r&&e.children.forEach(e=>{!e.disabled&&!e.isLeaf&&e.shallowLoaded&&m.has(e.key)&&m.delete(e.key)}),e.disabled||!r)continue;let i=!0,a=!1,o=!0;for(let t of e.children){let e=t.key;if(!t.disabled){if(o&&=!1,m.has(e))a=!0;else if(h.has(e)){a=!0,i=!1;break}else if(i=!1,a)break}}i&&!o?(f&&e.children.forEach(e=>{!e.disabled&&m.has(e.key)&&m.delete(e.key)}),m.add(n)):a&&h.add(n),t&&p&&m.has(n)&&m.delete(n)}}return{checkedKeys:Array.from(m),indeterminateKeys:Array.from(h)}}function bt(e,t,n,r){let{treeNodeMap:i,getChildren:a}=t,o=new Set,s=new Set(e);return e.forEach(e=>{let t=i.get(e);t!==void 0&&et(t,e=>{if(e.disabled)return $e.STOP;let{key:t}=e;if(!o.has(t)&&(o.add(t),s.add(t),ct(e.rawNode,a))){if(r)return $e.STOP;if(!n)throw new ht}})}),s}function xt(e,{includeGroup:t=!1,includeSelf:n=!0},r){let i=r.treeNodeMap,a=e==null?null:i.get(e)??null,o={keyPath:[],treeNodePath:[],treeNode:a};if(a?.ignored)return o.treeNode=null,o;for(;a;)!a.ignored&&(t||!a.isGroup)&&o.treeNodePath.push(a),a=a.parent;return o.treeNodePath.reverse(),n||o.treeNodePath.pop(),o.keyPath=o.treeNodePath.map(e=>e.key),o}function St(e){if(e.length===0)return null;let t=e[0];return t.isGroup||t.ignored||t.disabled?t.getNext():t}function Ct(e,t){let n=e.siblings,r=n.length,{index:i}=e;return t?n[(i+1)%r]:i===n.length-1?null:n[i+1]}function wt(e,t,{loop:n=!1,includeDisabled:r=!1}={}){let i=t===`prev`?Tt:Ct,a={reverse:t===`prev`},o=!1,s=null;function c(t){if(t!==null){if(t===e){if(!o)o=!0;else if(!e.disabled&&!e.isGroup){s=e;return}}else if((!t.disabled||r)&&!t.ignored&&!t.isGroup){s=t;return}if(t.isGroup){let e=Dt(t,a);e===null?c(i(t,n)):s=e}else{let e=i(t,!1);if(e!==null)c(e);else{let e=Et(t);e?.isGroup?c(i(e,n)):n&&c(i(t,!0))}}}}return c(e),s}function Tt(e,t){let n=e.siblings,r=n.length,{index:i}=e;return t?n[(i-1+r)%r]:i===0?null:n[i-1]}function Et(e){return e.parent}function Dt(e,t={}){let{reverse:n=!1}=t,{children:r}=e;if(r){let{length:e}=r,i=n?e-1:0,a=n?-1:e,o=n?-1:1;for(let e=i;e!==a;e+=o){let n=r[e];if(!n.disabled&&!n.ignored)if(n.isGroup){let e=Dt(n,t);if(e!==null)return e}else return n}}return null}var Ot={getChild(){return this.ignored?null:Dt(this)},getParent(){let{parent:e}=this;return e?.isGroup?e.getParent():e},getNext(e={}){return wt(this,`next`,e)},getPrev(e={}){return wt(this,`prev`,e)}};function kt(e,t){let n=t?new Set(t):void 0,r=[];function i(e){e.forEach(e=>{r.push(e),!(e.isLeaf||!e.children||e.ignored)&&(e.isGroup||n===void 0||n.has(e.key))&&i(e.children)})}return i(e),r}function At(e,t){let n=e.key;for(;t;){if(t.key===n)return!0;t=t.parent}return!1}function jt(e,t,n,r,i,a=null,o=0){let s=[];return e.forEach((c,l)=>{var u;let d=Object.create(r);if(d.rawNode=c,d.siblings=s,d.level=o,d.index=l,d.isFirstChild=l===0,d.isLastChild=l+1===e.length,d.parent=a,!d.ignored){let e=i(c);Array.isArray(e)&&(d.children=jt(e,t,n,r,i,d,o+1))}s.push(d),t.set(d.key,d),n.has(o)||n.set(o,[]),(u=n.get(o))==null||u.push(d)}),s}function Mt(e,t={}){let n=new Map,r=new Map,{getDisabled:i=st,getIgnored:a=at,getIsGroup:o=pt,getKey:s=it}=t,c=t.getChildren??rt,l=t.ignoreEmptyChildren?e=>{let t=c(e);return Array.isArray(t)?t.length?t:null:t}:c,u=jt(e,n,r,Object.assign({get key(){return s(this.rawNode)},get disabled(){return i(this.rawNode)},get isGroup(){return o(this.rawNode)},get isLeaf(){return nt(this.rawNode,l)},get shallowLoaded(){return ot(this.rawNode,l)},get ignored(){return a(this.rawNode)},contains(e){return At(this,e)}},Ot),l);function d(e){if(e==null)return null;let t=n.get(e);return t&&!t.isGroup&&!t.ignored?t:null}function f(e){if(e==null)return null;let t=n.get(e);return t&&!t.ignored?t:null}function p(e,t){let n=f(e);return n?n.getPrev(t):null}function m(e,t){let n=f(e);return n?n.getNext(t):null}function h(e){let t=f(e);return t?t.getParent():null}function g(e){let t=f(e);return t?t.getChild():null}let _={treeNodes:u,treeNodeMap:n,levelTreeNodeMap:r,maxLevel:Math.max(...r.keys()),getChildren:l,getFlattenedNodes(e){return kt(u,e)},getNode:d,getPrev:p,getNext:m,getParent:h,getChild:g,getFirstAvailableNode(){return St(u)},getPath(e,t={}){return xt(e,t,_)},getCheckedKeys(e,t={}){let{cascade:n=!0,leafOnly:r=!1,checkStrategy:i=`all`,allowNotLoaded:a=!1}=t;return yt({checkedKeys:lt(e),indeterminateKeys:ut(e),cascade:n,leafOnly:r,checkStrategy:i,allowNotLoaded:a},_)},check(e,t,n={}){let{cascade:r=!0,leafOnly:i=!1,checkStrategy:a=`all`,allowNotLoaded:o=!1}=n;return yt({checkedKeys:lt(t),indeterminateKeys:ut(t),keysToCheck:e==null?[]:Qe(e),cascade:r,leafOnly:i,checkStrategy:a,allowNotLoaded:o},_)},uncheck(e,t,n={}){let{cascade:r=!0,leafOnly:i=!1,checkStrategy:a=`all`,allowNotLoaded:o=!1}=n;return yt({checkedKeys:lt(t),indeterminateKeys:ut(t),keysToUncheck:e==null?[]:Qe(e),cascade:r,leafOnly:i,checkStrategy:a,allowNotLoaded:o},_)},getNonLeafKeys(e={}){return tt(u,e)}};return _}var Nt=v({name:`NBaseSelectGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{renderLabelRef:e,renderOptionRef:n,labelFieldRef:r,nodePropsRef:i}=t(le);return{labelField:r,nodeProps:i,renderLabel:e,renderOption:n}},render(){let{clsPrefix:e,renderLabel:t,renderOption:n,nodeProps:r,tmNode:{rawNode:i}}=this,a=r?.(i),o=t?t(i,!1):Q(i[this.labelField],i,!1),s=u(`div`,Object.assign({},a,{class:[`${e}-base-select-group-header`,a?.class]}),o);return i.render?i.render({node:s,option:i}):n?n({node:s,option:i,selected:!1}):s}});function Pt(e,t){return u(G,{name:`fade-in-scale-up-transition`},{default:()=>e?u(j,{clsPrefix:t,class:`${t}-base-select-option__check`},{default:()=>u(We)}):null})}var Ft=v({name:`NBaseSelectOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(e){let{valueRef:n,pendingTmNodeRef:r,multipleRef:i,valueSetRef:a,renderLabelRef:o,renderOptionRef:s,labelFieldRef:c,valueFieldRef:l,showCheckmarkRef:u,nodePropsRef:d,handleOptionClick:f,handleOptionMouseEnter:p}=t(le),m=k(()=>{let{value:t}=r;return t?e.tmNode.key===t.key:!1});function h(t){let{tmNode:n}=e;n.disabled||f(t,n)}function g(t){let{tmNode:n}=e;n.disabled||p(t,n)}function _(t){let{tmNode:n}=e,{value:r}=m;n.disabled||r||p(t,n)}return{multiple:i,isGrouped:k(()=>{let{tmNode:t}=e,{parent:n}=t;return n&&n.rawNode.type===`group`}),showCheckmark:u,nodeProps:d,isPending:m,isSelected:k(()=>{let{value:t}=n,{value:r}=i;if(t===null)return!1;let o=e.tmNode.rawNode[l.value];if(r){let{value:e}=a;return e.has(o)}return t===o}),labelField:c,renderLabel:o,renderOption:s,handleMouseMove:_,handleMouseEnter:g,handleClick:h}},render(){let{clsPrefix:e,tmNode:{rawNode:t},isSelected:n,isPending:r,isGrouped:i,showCheckmark:a,nodeProps:o,renderOption:s,renderLabel:c,handleClick:l,handleMouseEnter:d,handleMouseMove:f}=this,p=Pt(n,e),m=c?[c(t,n),a&&p]:[Q(t[this.labelField],t,n),a&&p],h=o?.(t),g=u(`div`,Object.assign({},h,{class:[`${e}-base-select-option`,t.class,h?.class,{[`${e}-base-select-option--disabled`]:t.disabled,[`${e}-base-select-option--selected`]:n,[`${e}-base-select-option--grouped`]:i,[`${e}-base-select-option--pending`]:r,[`${e}-base-select-option--show-checkmark`]:a}],style:[h?.style||``,t.style||``],onClick:Ue([l,h?.onClick]),onMouseenter:Ue([d,h?.onMouseenter]),onMousemove:Ue([f,h?.onMousemove])}),u(`div`,{class:`${e}-base-select-option__content`},m));return t.render?t.render({node:g,option:t,selected:n}):s?s({node:g,option:t,selected:n}):g}}),It=O(`base-select-menu`,`
 line-height: 1.5;
 outline: none;
 z-index: 0;
 position: relative;
 border-radius: var(--n-border-radius);
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-color);
`,[O(`scrollbar`,`
 max-height: var(--n-height);
 `),O(`virtual-list`,`
 max-height: var(--n-height);
 `),O(`base-select-option`,`
 min-height: var(--n-option-height);
 font-size: var(--n-option-font-size);
 display: flex;
 align-items: center;
 `,[D(`content`,`
 z-index: 1;
 white-space: nowrap;
 text-overflow: ellipsis;
 overflow: hidden;
 `)]),O(`base-select-group-header`,`
 min-height: var(--n-option-height);
 font-size: .93em;
 display: flex;
 align-items: center;
 `),O(`base-select-menu-option-wrapper`,`
 position: relative;
 width: 100%;
 `),D(`loading, empty`,`
 display: flex;
 padding: 12px 32px;
 flex: 1;
 justify-content: center;
 `),D(`loading`,`
 color: var(--n-loading-color);
 font-size: var(--n-loading-size);
 `),D(`header`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),D(`action`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-top: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),O(`base-select-group-header`,`
 position: relative;
 cursor: default;
 padding: var(--n-option-padding);
 color: var(--n-group-header-text-color);
 `),O(`base-select-option`,`
 cursor: pointer;
 position: relative;
 padding: var(--n-option-padding);
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 box-sizing: border-box;
 color: var(--n-option-text-color);
 opacity: 1;
 `,[L(`show-checkmark`,`
 padding-right: calc(var(--n-option-padding-right) + 20px);
 `),T(`&::before`,`
 content: "";
 position: absolute;
 left: 4px;
 right: 4px;
 top: 0;
 bottom: 0;
 border-radius: var(--n-border-radius);
 transition: background-color .3s var(--n-bezier);
 `),T(`&:active`,`
 color: var(--n-option-text-color-pressed);
 `),L(`grouped`,`
 padding-left: calc(var(--n-option-padding-left) * 1.5);
 `),L(`pending`,[T(`&::before`,`
 background-color: var(--n-option-color-pending);
 `)]),L(`selected`,`
 color: var(--n-option-text-color-active);
 `,[T(`&::before`,`
 background-color: var(--n-option-color-active);
 `),L(`pending`,[T(`&::before`,`
 background-color: var(--n-option-color-active-pending);
 `)])]),L(`disabled`,`
 cursor: not-allowed;
 `,[I(`selected`,`
 color: var(--n-option-text-color-disabled);
 `),L(`selected`,`
 opacity: var(--n-option-opacity-disabled);
 `)]),D(`check`,`
 font-size: 16px;
 position: absolute;
 right: calc(var(--n-option-padding-right) - 4px);
 top: calc(50% - 7px);
 color: var(--n-option-check-color);
 transition: color .3s var(--n-bezier);
 `,[we({enterScale:`0.5`})])])]),Lt=v({name:`InternalSelectMenu`,props:Object.assign(Object.assign({},y.props),{clsPrefix:{type:String,required:!0},scrollable:{type:Boolean,default:!0},treeMate:{type:Object,required:!0},multiple:Boolean,size:{type:String,default:`medium`},value:{type:[String,Number,Array],default:null},autoPending:Boolean,virtualScroll:{type:Boolean,default:!0},show:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},loading:Boolean,focusable:Boolean,renderLabel:Function,renderOption:Function,nodeProps:Function,showCheckmark:{type:Boolean,default:!0},onMousedown:Function,onScroll:Function,onFocus:Function,onBlur:Function,onKeyup:Function,onKeydown:Function,onTabOut:Function,onMouseenter:Function,onMouseleave:Function,onResize:Function,resetMenuOnOptionsChange:{type:Boolean,default:!0},inlineThemeDisabled:Boolean,scrollbarProps:Object,onToggle:Function}),setup(t){let{mergedClsPrefixRef:r,mergedRtlRef:o,mergedComponentPropsRef:c}=ne(t),l=ee(`InternalSelectMenu`,o,r),u=y(`InternalSelectMenu`,`-internal-select-menu`,It,Ee,t,g(t,`clsPrefix`)),d=h(null),f=h(null),p=h(null),m=_(()=>t.treeMate.getFlattenedNodes()),v=_(()=>mt(m.value)),b=h(null);function x(){let{treeMate:e}=t,n=null,{value:r}=t;r===null?n=e.getFirstAvailableNode():(n=t.multiple?e.getNode((r||[])[(r||[]).length-1]):e.getNode(r),(!n||n.disabled)&&(n=e.getFirstAvailableNode())),H(n||null)}function S(){let{value:e}=b;e&&!t.treeMate.getNode(e.key)&&(b.value=null)}let C;i(()=>t.show,e=>{e?C=i(()=>t.treeMate,()=>{t.resetMenuOnOptionsChange?(t.autoPending?x():S(),n(U)):S()},{immediate:!0}):C?.()},{immediate:!0}),e(()=>{C?.()});let w=_(()=>Y(u.value.self[R(`optionHeight`,t.size)])),T=_(()=>F(u.value.self[R(`padding`,t.size)])),E=_(()=>t.multiple&&Array.isArray(t.value)?new Set(t.value):new Set),D=_(()=>{let e=m.value;return e&&e.length===0}),O=_(()=>c?.value?.Select?.renderEmpty);function k(e){let{onToggle:n}=t;n&&n(e)}function A(e){let{onScroll:n}=t;n&&n(e)}function j(e){var t;(t=p.value)==null||t.sync(),A(e)}function M(){var e;(e=p.value)==null||e.sync()}function te(){let{value:e}=b;return e||null}function N(e,t){t.disabled||H(t,!1)}function P(e,t){t.disabled||k(t)}function I(e){var n;he(e,`action`)||(n=t.onKeyup)==null||n.call(t,e)}function L(e){var n;he(e,`action`)||(n=t.onKeydown)==null||n.call(t,e)}function z(e){var n;(n=t.onMousedown)==null||n.call(t,e),!t.focusable&&e.preventDefault()}function B(){let{value:e}=b;e&&H(e.getNext({loop:!0}),!0)}function V(){let{value:e}=b;e&&H(e.getPrev({loop:!0}),!0)}function H(e,t=!1){b.value=e,t&&U()}function U(){var e,n;let r=b.value;if(!r)return;let i=v.value(r.key);i!==null&&(t.virtualScroll?(e=f.value)==null||e.scrollTo({index:i}):(n=p.value)==null||n.scrollTo({index:i,elSize:w.value}))}function re(e){var n;d.value?.contains(e.target)&&((n=t.onFocus)==null||n.call(t,e))}function ie(e){var n;d.value?.contains(e.relatedTarget)||(n=t.onBlur)==null||n.call(t,e)}a(le,{handleOptionMouseEnter:N,handleOptionClick:P,valueSetRef:E,pendingTmNodeRef:b,nodePropsRef:g(t,`nodeProps`),showCheckmarkRef:g(t,`showCheckmark`),multipleRef:g(t,`multiple`),valueRef:g(t,`value`),renderLabelRef:g(t,`renderLabel`),renderOptionRef:g(t,`renderOption`),labelFieldRef:g(t,`labelField`),valueFieldRef:g(t,`valueField`)}),a(ce,d),s(()=>{let{value:e}=p;e&&e.sync()});let W=_(()=>{let{size:e}=t,{common:{cubicBezierEaseInOut:n},self:{height:r,borderRadius:i,color:a,groupHeaderTextColor:o,actionDividerColor:s,optionTextColorPressed:c,optionTextColor:l,optionTextColorDisabled:d,optionTextColorActive:f,optionOpacityDisabled:p,optionCheckColor:m,actionTextColor:h,optionColorPending:g,optionColorActive:_,loadingColor:v,loadingSize:y,optionColorActivePending:b,[R(`optionFontSize`,e)]:x,[R(`optionHeight`,e)]:S,[R(`optionPadding`,e)]:C}}=u.value;return{"--n-height":r,"--n-action-divider-color":s,"--n-action-text-color":h,"--n-bezier":n,"--n-border-radius":i,"--n-color":a,"--n-option-font-size":x,"--n-group-header-text-color":o,"--n-option-check-color":m,"--n-option-color-pending":g,"--n-option-color-active":_,"--n-option-color-active-pending":b,"--n-option-height":S,"--n-option-opacity-disabled":p,"--n-option-text-color":l,"--n-option-text-color-active":f,"--n-option-text-color-disabled":d,"--n-option-text-color-pressed":c,"--n-option-padding":C,"--n-option-padding-left":F(C,`left`),"--n-option-padding-right":F(C,`right`),"--n-loading-color":v,"--n-loading-size":y}}),{inlineThemeDisabled:G}=t,K=G?q(`internal-select-menu`,_(()=>t.size[0]),W,t):void 0,ae={selfRef:d,next:B,prev:V,getPendingTmNode:te};return Ve(d,t.onResize),Object.assign({mergedTheme:u,mergedClsPrefix:r,rtlEnabled:l,virtualListRef:f,scrollbarRef:p,itemSize:w,padding:T,flattenedNodes:m,empty:D,mergedRenderEmpty:O,virtualListContainer(){let{value:e}=f;return e?.listElRef},virtualListContent(){let{value:e}=f;return e?.itemsElRef},doScroll:A,handleFocusin:re,handleFocusout:ie,handleKeyUp:I,handleKeyDown:L,handleMouseDown:z,handleVirtualListResize:M,handleVirtualListScroll:j,cssVars:G?void 0:W,themeClass:K?.themeClass,onRender:K?.onRender},ae)},render(){let{$slots:e,virtualScroll:t,clsPrefix:n,mergedTheme:r,themeClass:i,onRender:a}=this;return a?.(),u(`div`,{ref:`selfRef`,tabindex:this.focusable?0:-1,class:[`${n}-base-select-menu`,`${n}-base-select-menu--${this.size}-size`,this.rtlEnabled&&`${n}-base-select-menu--rtl`,i,this.multiple&&`${n}-base-select-menu--multiple`],style:this.cssVars,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onKeyup:this.handleKeyUp,onKeydown:this.handleKeyDown,onMousedown:this.handleMouseDown,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},J(e.header,e=>e&&u(`div`,{class:`${n}-base-select-menu__header`,"data-header":!0,key:`header`},e)),this.loading?u(`div`,{class:`${n}-base-select-menu__loading`},u(z,{clsPrefix:n,strokeWidth:20})):this.empty?u(`div`,{class:`${n}-base-select-menu__empty`,"data-empty":!0},B(e.empty,()=>[this.mergedRenderEmpty?.call(this)||u(xe,{theme:r.peers.Empty,themeOverrides:r.peerOverrides.Empty,size:this.size})])):u(H,Object.assign({ref:`scrollbarRef`,theme:r.peers.Scrollbar,themeOverrides:r.peerOverrides.Scrollbar,scrollable:this.scrollable,container:t?this.virtualListContainer:void 0,content:t?this.virtualListContent:void 0,onScroll:t?void 0:this.doScroll},this.scrollbarProps),{default:()=>t?u(Re,{ref:`virtualListRef`,class:`${n}-virtual-list`,items:this.flattenedNodes,itemSize:this.itemSize,showScrollbar:!1,paddingTop:this.padding.top,paddingBottom:this.padding.bottom,onResize:this.handleVirtualListResize,onScroll:this.handleVirtualListScroll,itemResizable:!0},{default:({item:e})=>e.isGroup?u(Nt,{key:e.key,clsPrefix:n,tmNode:e}):e.ignored?null:u(Ft,{clsPrefix:n,key:e.key,tmNode:e})}):u(`div`,{class:`${n}-base-select-menu-option-wrapper`,style:{paddingTop:this.padding.top,paddingBottom:this.padding.bottom}},this.flattenedNodes.map(e=>e.isGroup?u(Nt,{key:e.key,clsPrefix:n,tmNode:e}):u(Ft,{clsPrefix:n,key:e.key,tmNode:e})))}),J(e.action,e=>e&&[u(`div`,{class:`${n}-base-select-menu__action`,"data-action":!0,key:`action`},e),u(Ze,{onFocus:this.onTabOut,key:`focus-detector`})]))}}),Rt=v({name:`InternalSelectionSuffix`,props:{clsPrefix:{type:String,required:!0},showArrow:{type:Boolean,default:void 0},showClear:{type:Boolean,default:void 0},loading:{type:Boolean,default:!1},onClear:Function},setup(e,{slots:t}){return()=>{let{clsPrefix:n}=e;return u(z,{clsPrefix:n,class:`${n}-base-suffix`,strokeWidth:24,scale:.85,show:e.loading},{default:()=>e.showArrow?u(Xe,{clsPrefix:n,show:e.showClear,onClear:e.onClear},{placeholder:()=>u(j,{clsPrefix:n,class:`${n}-base-suffix__arrow`},{default:()=>B(t.default,()=>[u(Ge,null)])})}):null})}}}),zt=T([O(`base-selection`,`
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
 `,[O(`base-loading`,`
 color: var(--n-loading-color);
 `),O(`base-selection-tags`,`min-height: var(--n-height);`),D(`border, state-border`,`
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
 `),D(`state-border`,`
 z-index: 1;
 border-color: #0000;
 `),O(`base-suffix`,`
 cursor: pointer;
 position: absolute;
 top: 50%;
 transform: translateY(-50%);
 right: 10px;
 `,[D(`arrow`,`
 font-size: var(--n-arrow-size);
 color: var(--n-arrow-color);
 transition: color .3s var(--n-bezier);
 `)]),O(`base-selection-overlay`,`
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
 `,[D(`wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),O(`base-selection-placeholder`,`
 color: var(--n-placeholder-color);
 `,[D(`inner`,`
 max-width: 100%;
 overflow: hidden;
 `)]),O(`base-selection-tags`,`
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
 `),O(`base-selection-label`,`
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
 `,[O(`base-selection-input`,`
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
 `,[D(`content`,`
 text-overflow: ellipsis;
 overflow: hidden;
 white-space: nowrap; 
 `)]),D(`render-label`,`
 color: var(--n-text-color);
 `)]),I(`disabled`,[T(`&:hover`,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-hover);
 border: var(--n-border-hover);
 `)]),L(`focus`,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-focus);
 border: var(--n-border-focus);
 `)]),L(`active`,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-active);
 border: var(--n-border-active);
 `),O(`base-selection-label`,`background-color: var(--n-color-active);`),O(`base-selection-tags`,`background-color: var(--n-color-active);`)])]),L(`disabled`,`cursor: not-allowed;`,[D(`arrow`,`
 color: var(--n-arrow-color-disabled);
 `),O(`base-selection-label`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[O(`base-selection-input`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 `),D(`render-label`,`
 color: var(--n-text-color-disabled);
 `)]),O(`base-selection-tags`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `),O(`base-selection-placeholder`,`
 cursor: not-allowed;
 color: var(--n-placeholder-color-disabled);
 `)]),O(`base-selection-input-tag`,`
 height: calc(var(--n-height) - 6px);
 line-height: calc(var(--n-height) - 6px);
 outline: none;
 display: none;
 position: relative;
 margin-bottom: 3px;
 max-width: 100%;
 vertical-align: bottom;
 `,[D(`input`,`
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
 `),D(`mirror`,`
 position: absolute;
 left: 0;
 top: 0;
 white-space: pre;
 visibility: hidden;
 user-select: none;
 -webkit-user-select: none;
 opacity: 0;
 `)]),[`warning`,`error`].map(e=>L(`${e}-status`,[D(`state-border`,`border: var(--n-border-${e});`),I(`disabled`,[T(`&:hover`,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-hover-${e});
 border: var(--n-border-hover-${e});
 `)]),L(`active`,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-active-${e});
 border: var(--n-border-active-${e});
 `),O(`base-selection-label`,`background-color: var(--n-color-active-${e});`),O(`base-selection-tags`,`background-color: var(--n-color-active-${e});`)]),L(`focus`,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),O(`base-selection-popover`,`
 margin-bottom: -3px;
 display: flex;
 flex-wrap: wrap;
 margin-right: -8px;
 `),O(`base-selection-tag-wrapper`,`
 max-width: 100%;
 display: inline-flex;
 padding: 0 7px 3px 0;
 `,[T(`&:last-child`,`padding-right: 0;`),O(`tag`,`
 font-size: 14px;
 max-width: 100%;
 `,[D(`content`,`
 line-height: 1.25;
 text-overflow: ellipsis;
 overflow: hidden;
 `)])])]),Bt=v({name:`InternalSelection`,props:Object.assign(Object.assign({},y.props),{clsPrefix:{type:String,required:!0},bordered:{type:Boolean,default:void 0},active:Boolean,pattern:{type:String,default:``},placeholder:String,selectedOption:{type:Object,default:null},selectedOptions:{type:Array,default:null},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},multiple:Boolean,filterable:Boolean,clearable:Boolean,disabled:Boolean,size:{type:String,default:`medium`},loading:Boolean,autofocus:Boolean,showArrow:{type:Boolean,default:!0},inputProps:Object,focused:Boolean,renderTag:Function,onKeydown:Function,onClick:Function,onBlur:Function,onFocus:Function,onDeleteOption:Function,maxTagCount:[String,Number],ellipsisTagPopoverProps:Object,onClear:Function,onPatternInput:Function,onPatternFocus:Function,onPatternBlur:Function,renderLabel:Function,status:String,inlineThemeDisabled:Boolean,ignoreComposition:{type:Boolean,default:!0},onResize:Function}),setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:r}=ne(e),a=ee(`InternalSelection`,r,t),c=h(null),l=h(null),u=h(null),d=h(null),f=h(null),p=h(null),m=h(null),v=h(null),b=h(null),x=h(null),S=h(!1),C=h(!1),w=h(!1),T=y(`InternalSelection`,`-internal-selection`,zt,Se,e,g(e,`clsPrefix`)),E=_(()=>e.clearable&&!e.disabled&&(w.value||e.active)),D=_(()=>e.selectedOption?e.renderTag?e.renderTag({option:e.selectedOption,handleClose:()=>{}}):e.renderLabel?e.renderLabel(e.selectedOption,!0):Q(e.selectedOption[e.labelField],e.selectedOption,!0):e.placeholder),O=_(()=>{let t=e.selectedOption;if(t)return t[e.labelField]}),k=_(()=>e.multiple?!!(Array.isArray(e.selectedOptions)&&e.selectedOptions.length):e.selectedOption!==null);function A(){var t;let{value:n}=c;if(n){let{value:r}=l;r&&(r.style.width=`${n.offsetWidth}px`,e.maxTagCount!==`responsive`&&((t=b.value)==null||t.sync({showAllItemsBeforeCalculate:!1})))}}function j(){let{value:e}=x;e&&(e.style.display=`none`)}function M(){let{value:e}=x;e&&(e.style.display=`inline-block`)}i(g(e,`active`),e=>{e||j()}),i(g(e,`pattern`),()=>{e.multiple&&n(A)});function te(t){let{onFocus:n}=e;n&&n(t)}function N(t){let{onBlur:n}=e;n&&n(t)}function P(t){let{onDeleteOption:n}=e;n&&n(t)}function I(t){let{onClear:n}=e;n&&n(t)}function L(t){let{onPatternInput:n}=e;n&&n(t)}function z(e){(!e.relatedTarget||!u.value?.contains(e.relatedTarget))&&te(e)}function B(e){u.value?.contains(e.relatedTarget)||N(e)}function V(e){I(e)}function H(){w.value=!0}function U(){w.value=!1}function re(t){!e.active||!e.filterable||t.target!==l.value&&t.preventDefault()}function ie(e){P(e)}let W=h(!1);function G(t){if(t.key===`Backspace`&&!W.value&&!e.pattern.length){let{selectedOptions:t}=e;t?.length&&ie(t[t.length-1])}}let K=null;function ae(t){let{value:n}=c;n&&(n.textContent=t.target.value,A()),e.ignoreComposition&&W.value?K=t:L(t)}function oe(){W.value=!0}function J(){W.value=!1,e.ignoreComposition&&L(K),K=null}function Y(t){var n;C.value=!0,(n=e.onPatternFocus)==null||n.call(e,t)}function X(t){var n;C.value=!1,(n=e.onPatternBlur)==null||n.call(e,t)}function se(){var t,n;if(e.filterable)C.value=!1,(t=p.value)==null||t.blur(),(n=l.value)==null||n.blur();else if(e.multiple){let{value:e}=d;e?.blur()}else{let{value:e}=f;e?.blur()}}function ce(){var t,n,r;e.filterable?(C.value=!1,(t=p.value)==null||t.focus()):e.multiple?(n=d.value)==null||n.focus():(r=f.value)==null||r.focus()}function le(){let{value:e}=l;e&&(M(),e.focus())}function ue(){let{value:e}=l;e&&e.blur()}function de(e){let{value:t}=m;t&&t.setTextContent(`+${e}`)}function Z(){let{value:e}=v;return e}function fe(){return l.value}let pe=null;function me(){pe!==null&&window.clearTimeout(pe)}function he(){e.active||(me(),pe=window.setTimeout(()=>{k.value&&(S.value=!0)},100))}function ge(){me()}function _e(e){e||(me(),S.value=!1)}i(k,e=>{e||(S.value=!1)}),s(()=>{o(()=>{let t=p.value;t&&(e.disabled?t.removeAttribute(`tabindex`):t.tabIndex=C.value?-1:0)})}),Ve(u,e.onResize);let{inlineThemeDisabled:ve}=e,ye=_(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{fontWeight:r,borderRadius:i,color:a,placeholderColor:o,textColor:s,paddingSingle:c,paddingMultiple:l,caretColor:u,colorDisabled:d,textColorDisabled:f,placeholderColorDisabled:p,colorActive:m,boxShadowFocus:h,boxShadowActive:g,boxShadowHover:_,border:v,borderFocus:y,borderHover:b,borderActive:x,arrowColor:S,arrowColorDisabled:C,loadingColor:w,colorActiveWarning:E,boxShadowFocusWarning:D,boxShadowActiveWarning:O,boxShadowHoverWarning:k,borderWarning:ee,borderFocusWarning:A,borderHoverWarning:j,borderActiveWarning:M,colorActiveError:te,boxShadowFocusError:N,boxShadowActiveError:P,boxShadowHoverError:I,borderError:L,borderFocusError:z,borderHoverError:B,borderActiveError:V,clearColor:H,clearColorHover:ne,clearColorPressed:U,clearSize:re,arrowSize:ie,[R(`height`,t)]:W,[R(`fontSize`,t)]:G}}=T.value,K=F(c),q=F(l);return{"--n-bezier":n,"--n-border":v,"--n-border-active":x,"--n-border-focus":y,"--n-border-hover":b,"--n-border-radius":i,"--n-box-shadow-active":g,"--n-box-shadow-focus":h,"--n-box-shadow-hover":_,"--n-caret-color":u,"--n-color":a,"--n-color-active":m,"--n-color-disabled":d,"--n-font-size":G,"--n-height":W,"--n-padding-single-top":K.top,"--n-padding-multiple-top":q.top,"--n-padding-single-right":K.right,"--n-padding-multiple-right":q.right,"--n-padding-single-left":K.left,"--n-padding-multiple-left":q.left,"--n-padding-single-bottom":K.bottom,"--n-padding-multiple-bottom":q.bottom,"--n-placeholder-color":o,"--n-placeholder-color-disabled":p,"--n-text-color":s,"--n-text-color-disabled":f,"--n-arrow-color":S,"--n-arrow-color-disabled":C,"--n-loading-color":w,"--n-color-active-warning":E,"--n-box-shadow-focus-warning":D,"--n-box-shadow-active-warning":O,"--n-box-shadow-hover-warning":k,"--n-border-warning":ee,"--n-border-focus-warning":A,"--n-border-hover-warning":j,"--n-border-active-warning":M,"--n-color-active-error":te,"--n-box-shadow-focus-error":N,"--n-box-shadow-active-error":P,"--n-box-shadow-hover-error":I,"--n-border-error":L,"--n-border-focus-error":z,"--n-border-hover-error":B,"--n-border-active-error":V,"--n-clear-size":re,"--n-clear-color":H,"--n-clear-color-hover":ne,"--n-clear-color-pressed":U,"--n-arrow-size":ie,"--n-font-weight":r}}),be=ve?q(`internal-selection`,_(()=>e.size[0]),ye,e):void 0;return{mergedTheme:T,mergedClearable:E,mergedClsPrefix:t,rtlEnabled:a,patternInputFocused:C,filterablePlaceholder:D,label:O,selected:k,showTagsPanel:S,isComposing:W,counterRef:m,counterWrapperRef:v,patternInputMirrorRef:c,patternInputRef:l,selfRef:u,multipleElRef:d,singleElRef:f,patternInputWrapperRef:p,overflowRef:b,inputTagElRef:x,handleMouseDown:re,handleFocusin:z,handleClear:V,handleMouseEnter:H,handleMouseLeave:U,handleDeleteOption:ie,handlePatternKeyDown:G,handlePatternInputInput:ae,handlePatternInputBlur:X,handlePatternInputFocus:Y,handleMouseEnterCounter:he,handleMouseLeaveCounter:ge,handleFocusout:B,handleCompositionEnd:J,handleCompositionStart:oe,onPopoverUpdateShow:_e,focus:ce,focusInput:le,blur:se,blurInput:ue,updateCounter:de,getCounter:Z,getTail:fe,renderLabel:e.renderLabel,cssVars:ve?void 0:ye,themeClass:be?.themeClass,onRender:be?.onRender}},render(){let{status:e,multiple:t,size:n,disabled:r,filterable:i,maxTagCount:a,bordered:o,clsPrefix:s,ellipsisTagPopoverProps:c,onRender:l,renderTag:d,renderLabel:p}=this;l?.();let m=a===`responsive`,h=typeof a==`number`,g=m||h,_=u(W,null,{default:()=>u(Rt,{clsPrefix:s,loading:this.loading,showArrow:this.showArrow,showClear:this.mergedClearable&&this.selected,onClear:this.handleClear},{default:()=>{var e;return(e=this.$slots).arrow?.call(e)}})}),v;if(t){let{labelField:e}=this,t=t=>u(`div`,{class:`${s}-base-selection-tag-wrapper`,key:t.value},d?d({option:t,handleClose:()=>{this.handleDeleteOption(t)}}):u(ye,{size:n,closable:!t.disabled,disabled:r,onClose:()=>{this.handleDeleteOption(t)},internalCloseIsButtonTag:!1,internalCloseFocusable:!1},{default:()=>p?p(t,!0):Q(t[e],t,!0)})),o=()=>(h?this.selectedOptions.slice(0,a):this.selectedOptions).map(t),l=i?u(`div`,{class:`${s}-base-selection-input-tag`,ref:`inputTagElRef`,key:`__input-tag__`},u(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,tabindex:-1,disabled:r,value:this.pattern,autofocus:this.autofocus,class:`${s}-base-selection-input-tag__input`,onBlur:this.handlePatternInputBlur,onFocus:this.handlePatternInputFocus,onKeydown:this.handlePatternKeyDown,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),u(`span`,{ref:`patternInputMirrorRef`,class:`${s}-base-selection-input-tag__mirror`},this.pattern)):null,y=m?()=>u(`div`,{class:`${s}-base-selection-tag-wrapper`,ref:`counterWrapperRef`},u(ye,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,onMouseleave:this.handleMouseLeaveCounter,disabled:r})):void 0,b;if(h){let e=this.selectedOptions.length-a;e>0&&(b=u(`div`,{class:`${s}-base-selection-tag-wrapper`,key:`__counter__`},u(ye,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,disabled:r},{default:()=>`+${e}`})))}let x=m?i?u(Be,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,getTail:this.getTail,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:y,tail:()=>l}):u(Be,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:y}):h&&b?o().concat(b):o(),S=g?()=>u(`div`,{class:`${s}-base-selection-popover`},m?o():this.selectedOptions.map(t)):void 0,C=g?Object.assign({show:this.showTagsPanel,trigger:`hover`,overlap:!0,placement:`top`,width:`trigger`,onUpdateShow:this.onPopoverUpdateShow,theme:this.mergedTheme.peers.Popover,themeOverrides:this.mergedTheme.peerOverrides.Popover},c):null,w=!this.selected&&(!this.active||!this.pattern&&!this.isComposing)?u(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`},u(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):null,T=i?u(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-tags`},x,m?null:l,_):u(`div`,{ref:`multipleElRef`,class:`${s}-base-selection-tags`,tabindex:r?void 0:0},x,_);v=u(f,null,g?u(pe,Object.assign({},C,{scrollable:!0,style:`max-height: calc(var(--v-target-height) * 6.6);`}),{trigger:()=>T,default:S}):T,w)}else if(i){let e=this.pattern||this.isComposing,t=this.active?!e:!this.selected,n=!this.active&&this.selected;v=u(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-label`,title:this.patternInputFocused?void 0:He(this.label)},u(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,class:`${s}-base-selection-input`,value:this.active?this.pattern:``,placeholder:``,readonly:r,disabled:r,tabindex:-1,autofocus:this.autofocus,onFocus:this.handlePatternInputFocus,onBlur:this.handlePatternInputBlur,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),n?u(`div`,{class:`${s}-base-selection-label__render-label ${s}-base-selection-overlay`,key:`input`},u(`div`,{class:`${s}-base-selection-overlay__wrapper`},d?d({option:this.selectedOption,handleClose:()=>{}}):p?p(this.selectedOption,!0):Q(this.label,this.selectedOption,!0))):null,t?u(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},u(`div`,{class:`${s}-base-selection-overlay__wrapper`},this.filterablePlaceholder)):null,_)}else v=u(`div`,{ref:`singleElRef`,class:`${s}-base-selection-label`,tabindex:this.disabled?void 0:0},this.label===void 0?u(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},u(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):u(`div`,{class:`${s}-base-selection-input`,title:He(this.label),key:`input`},u(`div`,{class:`${s}-base-selection-input__content`},d?d({option:this.selectedOption,handleClose:()=>{}}):p?p(this.selectedOption,!0):Q(this.label,this.selectedOption,!0))),_);return u(`div`,{ref:`selfRef`,class:[`${s}-base-selection`,this.rtlEnabled&&`${s}-base-selection--rtl`,this.themeClass,e&&`${s}-base-selection--${e}-status`,{[`${s}-base-selection--active`]:this.active,[`${s}-base-selection--selected`]:this.selected||this.active&&this.pattern,[`${s}-base-selection--disabled`]:this.disabled,[`${s}-base-selection--multiple`]:this.multiple,[`${s}-base-selection--focus`]:this.focused}],style:this.cssVars,onClick:this.onClick,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onKeydown:this.onKeydown,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onMousedown:this.handleMouseDown},v,o?u(`div`,{class:`${s}-base-selection__border`}):null,o?u(`div`,{class:`${s}-base-selection__state-border`}):null)}}),Vt=b(`n-input`),Ht=O(`input`,`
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
`,[D(`input, textarea`,`
 overflow: hidden;
 flex-grow: 1;
 position: relative;
 `),D(`input-el, textarea-el, input-mirror, textarea-mirror, separator, placeholder`,`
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
 `),D(`input-el, textarea-el`,`
 -webkit-appearance: none;
 scrollbar-width: none;
 width: 100%;
 min-width: 0;
 text-decoration-color: var(--n-text-decoration-color);
 color: var(--n-text-color);
 caret-color: var(--n-caret-color);
 background-color: transparent;
 `,[T(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `),T(`&::placeholder`,`
 color: #0000;
 -webkit-text-fill-color: transparent !important;
 `),T(`&:-webkit-autofill ~`,[D(`placeholder`,`display: none;`)])]),L(`round`,[I(`textarea`,`border-radius: calc(var(--n-height) / 2);`)]),D(`placeholder`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 overflow: hidden;
 color: var(--n-placeholder-color);
 `,[T(`span`,`
 width: 100%;
 display: inline-block;
 `)]),L(`textarea`,[D(`placeholder`,`overflow: visible;`)]),I(`autosize`,`width: 100%;`),L(`autosize`,[D(`textarea-el, input-el`,`
 position: absolute;
 top: 0;
 left: 0;
 height: 100%;
 `)]),O(`input-wrapper`,`
 overflow: hidden;
 display: inline-flex;
 flex-grow: 1;
 position: relative;
 padding-left: var(--n-padding-left);
 padding-right: var(--n-padding-right);
 `),D(`input-mirror`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre;
 pointer-events: none;
 `),D(`input-el`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 `,[T(`&[type=password]::-ms-reveal`,`display: none;`),T(`+`,[D(`placeholder`,`
 display: flex;
 align-items: center; 
 `)])]),I(`textarea`,[D(`placeholder`,`white-space: nowrap;`)]),D(`eye`,`
 display: flex;
 align-items: center;
 justify-content: center;
 transition: color .3s var(--n-bezier);
 `),L(`textarea`,`width: 100%;`,[O(`input-word-count`,`
 position: absolute;
 right: var(--n-padding-right);
 bottom: var(--n-padding-vertical);
 `),L(`resizable`,[O(`input-wrapper`,`
 resize: vertical;
 min-height: var(--n-height);
 `)]),D(`textarea-el, textarea-mirror, placeholder`,`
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
 `),D(`textarea-mirror`,`
 width: 100%;
 pointer-events: none;
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre-wrap;
 overflow-wrap: break-word;
 `)]),L(`pair`,[D(`input-el, placeholder`,`text-align: center;`),D(`separator`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 white-space: nowrap;
 `,[O(`icon`,`
 color: var(--n-icon-color);
 `),O(`base-icon`,`
 color: var(--n-icon-color);
 `)])]),L(`disabled`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[D(`border`,`border: var(--n-border-disabled);`),D(`input-el, textarea-el`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 text-decoration-color: var(--n-text-color-disabled);
 `),D(`placeholder`,`color: var(--n-placeholder-color-disabled);`),D(`separator`,`color: var(--n-text-color-disabled);`,[O(`icon`,`
 color: var(--n-icon-color-disabled);
 `),O(`base-icon`,`
 color: var(--n-icon-color-disabled);
 `)]),O(`input-word-count`,`
 color: var(--n-count-text-color-disabled);
 `),D(`suffix, prefix`,`color: var(--n-text-color-disabled);`,[O(`icon`,`
 color: var(--n-icon-color-disabled);
 `),O(`internal-icon`,`
 color: var(--n-icon-color-disabled);
 `)])]),I(`disabled`,[D(`eye`,`
 color: var(--n-icon-color);
 cursor: pointer;
 `,[T(`&:hover`,`
 color: var(--n-icon-color-hover);
 `),T(`&:active`,`
 color: var(--n-icon-color-pressed);
 `)]),T(`&:hover`,[D(`state-border`,`border: var(--n-border-hover);`)]),L(`focus`,`background-color: var(--n-color-focus);`,[D(`state-border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),D(`border, state-border`,`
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
 `),D(`state-border`,`
 border-color: #0000;
 z-index: 1;
 `),D(`prefix`,`margin-right: 4px;`),D(`suffix`,`
 margin-left: 4px;
 `),D(`suffix, prefix`,`
 transition: color .3s var(--n-bezier);
 flex-wrap: nowrap;
 flex-shrink: 0;
 line-height: var(--n-height);
 white-space: nowrap;
 display: inline-flex;
 align-items: center;
 justify-content: center;
 color: var(--n-suffix-text-color);
 `,[O(`base-loading`,`
 font-size: var(--n-icon-size);
 margin: 0 2px;
 color: var(--n-loading-color);
 `),O(`base-clear`,`
 font-size: var(--n-icon-size);
 `,[D(`placeholder`,[O(`base-icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)])]),T(`>`,[O(`icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)]),O(`base-icon`,`
 font-size: var(--n-icon-size);
 `)]),O(`input-word-count`,`
 pointer-events: none;
 line-height: 1.5;
 font-size: .85em;
 color: var(--n-count-text-color);
 transition: color .3s var(--n-bezier);
 margin-left: 4px;
 font-variant: tabular-nums;
 `),[`warning`,`error`].map(e=>L(`${e}-status`,[I(`disabled`,[O(`base-loading`,`
 color: var(--n-loading-color-${e})
 `),D(`input-el, textarea-el`,`
 caret-color: var(--n-caret-color-${e});
 `),D(`state-border`,`
 border: var(--n-border-${e});
 `),T(`&:hover`,[D(`state-border`,`
 border: var(--n-border-hover-${e});
 `)]),T(`&:focus`,`
 background-color: var(--n-color-focus-${e});
 `,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)]),L(`focus`,`
 background-color: var(--n-color-focus-${e});
 `,[D(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),Ut=O(`input`,[L(`disabled`,[D(`input-el, textarea-el`,`
 -webkit-text-fill-color: var(--n-text-color-disabled);
 `)])]);function Wt(e){let t=0;for(let n of e)t++;return t}function Gt(e){return e===``||e==null}function Kt(e){let t=h(null);function n(){let{value:n}=e;if(!n?.focus){a();return}let{selectionStart:r,selectionEnd:i,value:o}=n;if(r==null||i==null){a();return}t.value={start:r,end:i,beforeText:o.slice(0,r),afterText:o.slice(i)}}function r(){var n;let{value:r}=t,{value:i}=e;if(!r||!i)return;let{value:a}=i,{start:o,beforeText:s,afterText:c}=r,l=a.length;if(a.endsWith(c))l=a.length-c.length;else if(a.startsWith(s))l=s.length;else{let e=s[o-1],t=a.indexOf(e,o-1);t!==-1&&(l=t+1)}(n=i.setSelectionRange)==null||n.call(i,l,l)}function a(){t.value=null}return i(e,a),{recordCursor:n,restoreCursor:r}}var qt=v({name:`InputWordCount`,setup(e,{slots:n}){let{mergedValueRef:r,maxlengthRef:i,mergedClsPrefixRef:a,countGraphemesRef:o}=t(Vt),s=_(()=>{let{value:e}=r;return e===null||Array.isArray(e)?0:(o.value||Wt)(e)});return()=>{let{value:e}=i,{value:t}=r;return u(`span`,{class:`${a.value}-input-word-count`},ae(n.default,{value:t===null||Array.isArray(t)?``:t},()=>[e===void 0?s.value:`${s.value} / ${e}`]))}}}),Jt=Object.assign(Object.assign({},y.props),{bordered:{type:Boolean,default:void 0},type:{type:String,default:`text`},placeholder:[Array,String],defaultValue:{type:[String,Array],default:null},value:[String,Array],disabled:{type:Boolean,default:void 0},size:String,rows:{type:[Number,String],default:3},round:Boolean,minlength:[String,Number],maxlength:[String,Number],clearable:Boolean,autosize:{type:[Boolean,Object],default:!1},pair:Boolean,separator:String,readonly:{type:[String,Boolean],default:!1},passivelyActivated:Boolean,showPasswordOn:String,stateful:{type:Boolean,default:!0},autofocus:Boolean,inputProps:Object,resizable:{type:Boolean,default:!0},showCount:Boolean,loading:{type:Boolean,default:void 0},allowInput:Function,renderCount:Function,onMousedown:Function,onKeydown:Function,onKeyup:[Function,Array],onInput:[Function,Array],onFocus:[Function,Array],onBlur:[Function,Array],onClick:[Function,Array],onChange:[Function,Array],onClear:[Function,Array],countGraphemes:Function,status:String,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],textDecoration:[String,Array],attrSize:{type:Number,default:20},onInputBlur:[Function,Array],onInputFocus:[Function,Array],onDeactivate:[Function,Array],onActivate:[Function,Array],onWrapperFocus:[Function,Array],onWrapperBlur:[Function,Array],internalDeactivateOnEnter:Boolean,internalForceFocus:Boolean,internalLoadingBeforeSuffix:{type:Boolean,default:!0},showPasswordToggle:Boolean}),Yt=v({name:`Input`,props:Jt,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:r,inlineThemeDisabled:c,mergedRtlRef:l,mergedComponentPropsRef:u}=ne(e),d=y(`Input`,`-input`,Ht,Ce,e,t);K&&U(`-input-safari`,Ut,t);let f=h(null),m=h(null),v=h(null),b=h(null),x=h(null),S=h(null),C=h(null),w=Kt(C),T=h(null),{localeRef:E}=be(`Input`),D=h(e.defaultValue),O=g(e,`value`),j=_e(O,D),M=ie(e,{mergedSize:t=>{let{size:n}=e;if(n)return n;let{mergedSize:r}=t||{};return r?.value?r.value:u?.value?.Input?.size||`medium`}}),{mergedSizeRef:P,mergedDisabledRef:I,mergedStatusRef:L}=M,z=h(!1),B=h(!1),V=h(!1),H=h(!1),re=null,W=_(()=>{let{placeholder:t,pair:n}=e;return n?Array.isArray(t)?t:t===void 0?[``,``]:[t,t]:t===void 0?[E.value.placeholder]:[t]}),G=_(()=>{let{value:e}=V,{value:t}=j,{value:n}=W;return!e&&(Gt(t)||Array.isArray(t)&&Gt(t[0]))&&n[0]}),ae=_(()=>{let{value:e}=V,{value:t}=j,{value:n}=W;return!e&&n[1]&&(Gt(t)||Array.isArray(t)&&Gt(t[1]))}),oe=k(()=>e.internalForceFocus||z.value),J=k(()=>{if(I.value||e.readonly||!e.clearable||!oe.value&&!B.value)return!1;let{value:t}=j,{value:n}=oe;return e.pair?!!(Array.isArray(t)&&(t[0]||t[1]))&&(B.value||n):!!t&&(B.value||n)}),Y=_(()=>{let{showPasswordOn:t}=e;if(t)return t;if(e.showPasswordToggle)return`click`}),X=h(!1),se=_(()=>{let{textDecoration:t}=e;return t?Array.isArray(t)?t.map(e=>({textDecoration:e})):[{textDecoration:t}]:[``,``]}),ce=h(void 0),le=()=>{if(e.type===`textarea`){let{autosize:t}=e;if(t&&(ce.value=T.value?.$el?.offsetWidth),!m.value||typeof t==`boolean`)return;let{paddingTop:n,paddingBottom:r,lineHeight:i}=window.getComputedStyle(m.value),a=Number(n.slice(0,-2)),o=Number(r.slice(0,-2)),s=Number(i.slice(0,-2)),{value:c}=v;if(!c)return;if(t.minRows){let e=Math.max(t.minRows,1),n=`${a+o+s*e}px`;c.style.minHeight=n}if(t.maxRows){let e=`${a+o+s*t.maxRows}px`;c.style.maxHeight=e}}},ue=_(()=>{let{maxlength:t}=e;return t===void 0?void 0:Number(t)});s(()=>{let{value:e}=j;Array.isArray(e)||Qe(e)});let de=p().proxy;function Z(t,n){let{onUpdateValue:r,"onUpdate:value":i,onInput:a}=e,{nTriggerFormInput:o}=M;r&&N(r,t,n),i&&N(i,t,n),a&&N(a,t,n),D.value=t,o()}function fe(t,n){let{onChange:r}=e,{nTriggerFormChange:i}=M;r&&N(r,t,n),D.value=t,i()}function pe(t){let{onBlur:n}=e,{nTriggerFormBlur:r}=M;n&&N(n,t),r()}function me(t){let{onFocus:n}=e,{nTriggerFormFocus:r}=M;n&&N(n,t),r()}function he(t){let{onClear:n}=e;n&&N(n,t)}function ge(t){let{onInputBlur:n}=e;n&&N(n,t)}function ve(t){let{onInputFocus:n}=e;n&&N(n,t)}function ye(){let{onDeactivate:t}=e;t&&N(t)}function xe(){let{onActivate:t}=e;t&&N(t)}function Se(t){let{onClick:n}=e;n&&N(n,t)}function Q(t){let{onWrapperFocus:n}=e;n&&N(n,t)}function we(t){let{onWrapperBlur:n}=e;n&&N(n,t)}function Te(){V.value=!0}function Ee(e){V.value=!1,e.target===S.value?De(e,1):De(e,0)}function De(t,r=0,i=`input`){let a=t.target.value;if(Qe(a),t instanceof InputEvent&&!t.isComposing&&(V.value=!1),e.type===`textarea`){let{value:e}=T;e&&e.syncUnifiedContainer()}if(re=a,V.value)return;w.recordCursor();let o=Oe(a);if(o)if(!e.pair)i===`input`?Z(a,{source:r}):fe(a,{source:r});else{let{value:e}=j;e=Array.isArray(e)?[e[0],e[1]]:[``,``],e[r]=a,i===`input`?Z(e,{source:r}):fe(e,{source:r})}de.$forceUpdate(),o||n(w.restoreCursor)}function Oe(t){let{countGraphemes:n,maxlength:r,minlength:i}=e;if(n){let e;if(r!==void 0&&(e===void 0&&(e=n(t)),e>Number(r))||i!==void 0&&(e===void 0&&(e=n(t)),e<Number(r)))return!1}let{allowInput:a}=e;return typeof a!=`function`||a(t)}function ke(e){ge(e),e.relatedTarget===f.value&&ye(),(e.relatedTarget===null||e.relatedTarget!==x.value&&e.relatedTarget!==S.value&&e.relatedTarget!==m.value)&&(H.value=!1),Ne(e,`blur`),C.value=null}function Ae(e,t){ve(e),z.value=!0,H.value=!0,xe(),Ne(e,`focus`),t===0?C.value=x.value:t===1?C.value=S.value:t===2&&(C.value=m.value)}function je(t){e.passivelyActivated&&(we(t),Ne(t,`blur`))}function Me(t){e.passivelyActivated&&(z.value=!0,Q(t),Ne(t,`focus`))}function Ne(e,t){e.relatedTarget!==null&&(e.relatedTarget===x.value||e.relatedTarget===S.value||e.relatedTarget===m.value||e.relatedTarget===f.value)||(t===`focus`?(me(e),z.value=!0):t===`blur`&&(pe(e),z.value=!1))}function Pe(e,t){De(e,t,`change`)}function Fe(e){Se(e)}function Ie(e){he(e),Le()}function Le(){e.pair?(Z([``,``],{source:`clear`}),fe([``,``],{source:`clear`})):(Z(``,{source:`clear`}),fe(``,{source:`clear`}))}function Re(t){let{onMousedown:n}=e;n&&n(t);let{tagName:r}=t.target;if(r!==`INPUT`&&r!==`TEXTAREA`){if(e.resizable){let{value:e}=f;if(e){let{left:n,top:r,width:i,height:a}=e.getBoundingClientRect();if(n+i-14<t.clientX&&t.clientX<n+i&&r+a-14<t.clientY&&t.clientY<r+a)return}}t.preventDefault(),z.value||Ke()}}function $(){var t;B.value=!0,e.type===`textarea`&&((t=T.value)==null||t.handleMouseEnterWrapper())}function ze(){var t;B.value=!1,e.type===`textarea`&&((t=T.value)==null||t.handleMouseLeaveWrapper())}function Be(){I.value||Y.value===`click`&&(X.value=!X.value)}function Ve(e){if(I.value)return;e.preventDefault();let t=e=>{e.preventDefault(),A(`mouseup`,document,t)};if(te(`mouseup`,document,t),Y.value!==`mousedown`)return;X.value=!0;let n=()=>{X.value=!1,A(`mouseup`,document,n)};te(`mouseup`,document,n)}function He(t){e.onKeyup&&N(e.onKeyup,t)}function Ue(t){switch(e.onKeydown&&N(e.onKeydown,t),t.key){case`Escape`:Ge();break;case`Enter`:We(t)}}function We(t){var n,r;if(e.passivelyActivated){let{value:i}=H;if(i){e.internalDeactivateOnEnter&&Ge();return}t.preventDefault(),e.type===`textarea`?(n=m.value)==null||n.focus():(r=x.value)==null||r.focus()}}function Ge(){e.passivelyActivated&&(H.value=!1,n(()=>{var e;(e=f.value)==null||e.focus()}))}function Ke(){var t,n,r;I.value||(e.passivelyActivated?(t=f.value)==null||t.focus():((n=m.value)==null||n.focus(),(r=x.value)==null||r.focus()))}function qe(){f.value?.contains(document.activeElement)&&document.activeElement.blur()}function Je(){var e,t;(e=m.value)==null||e.select(),(t=x.value)==null||t.select()}function Ye(){I.value||(m.value?m.value.focus():x.value&&x.value.focus())}function Xe(){let{value:e}=f;e?.contains(document.activeElement)&&e!==document.activeElement&&Ge()}function Ze(t){if(e.type===`textarea`){let{value:e}=m;e?.scrollTo(t)}else{let{value:e}=x;e?.scrollTo(t)}}function Qe(t){let{type:n,pair:r,autosize:i}=e;if(!r&&i)if(n===`textarea`){let{value:e}=v;e&&(e.textContent=`${t??``}\r\n`)}else{let{value:e}=b;e&&(t?e.textContent=t:e.innerHTML=`&nbsp;`)}}function $e(){le()}let et=h({top:`0`});function tt(e){var t;let{scrollTop:n}=e.target;et.value.top=`${-n}px`,(t=T.value)==null||t.syncUnifiedContainer()}let nt=null;o(()=>{let{autosize:t,type:n}=e;t&&n===`textarea`?nt=i(j,e=>{!Array.isArray(e)&&e!==re&&Qe(e)}):nt?.()});let rt=null;o(()=>{e.type===`textarea`?rt=i(j,e=>{var t;!Array.isArray(e)&&e!==re&&((t=T.value)==null||t.syncUnifiedContainer())}):rt?.()}),a(Vt,{mergedValueRef:j,maxlengthRef:ue,mergedClsPrefixRef:t,countGraphemesRef:g(e,`countGraphemes`)});let it={wrapperElRef:f,inputElRef:x,textareaElRef:m,isCompositing:V,clear:Le,focus:Ke,blur:qe,select:Je,deactivate:Xe,activate:Ye,scrollTo:Ze},at=ee(`Input`,l,t),ot=_(()=>{let{value:e}=P,{common:{cubicBezierEaseInOut:t},self:{color:n,borderRadius:r,textColor:i,caretColor:a,caretColorError:o,caretColorWarning:s,textDecorationColor:c,border:l,borderDisabled:u,borderHover:f,borderFocus:p,placeholderColor:m,placeholderColorDisabled:h,lineHeightTextarea:g,colorDisabled:_,colorFocus:v,textColorDisabled:y,boxShadowFocus:b,iconSize:x,colorFocusWarning:S,boxShadowFocusWarning:C,borderWarning:w,borderFocusWarning:T,borderHoverWarning:E,colorFocusError:D,boxShadowFocusError:O,borderError:k,borderFocusError:ee,borderHoverError:A,clearSize:j,clearColor:M,clearColorHover:te,clearColorPressed:N,iconColor:I,iconColorDisabled:L,suffixTextColor:z,countTextColor:B,countTextColorDisabled:V,iconColorHover:H,iconColorPressed:ne,loadingColor:U,loadingColorError:re,loadingColorWarning:ie,fontWeight:W,[R(`padding`,e)]:G,[R(`fontSize`,e)]:K,[R(`height`,e)]:q}}=d.value,{left:ae,right:oe}=F(G);return{"--n-bezier":t,"--n-count-text-color":B,"--n-count-text-color-disabled":V,"--n-color":n,"--n-font-size":K,"--n-font-weight":W,"--n-border-radius":r,"--n-height":q,"--n-padding-left":ae,"--n-padding-right":oe,"--n-text-color":i,"--n-caret-color":a,"--n-text-decoration-color":c,"--n-border":l,"--n-border-disabled":u,"--n-border-hover":f,"--n-border-focus":p,"--n-placeholder-color":m,"--n-placeholder-color-disabled":h,"--n-icon-size":x,"--n-line-height-textarea":g,"--n-color-disabled":_,"--n-color-focus":v,"--n-text-color-disabled":y,"--n-box-shadow-focus":b,"--n-loading-color":U,"--n-caret-color-warning":s,"--n-color-focus-warning":S,"--n-box-shadow-focus-warning":C,"--n-border-warning":w,"--n-border-focus-warning":T,"--n-border-hover-warning":E,"--n-loading-color-warning":ie,"--n-caret-color-error":o,"--n-color-focus-error":D,"--n-box-shadow-focus-error":O,"--n-border-error":k,"--n-border-focus-error":ee,"--n-border-hover-error":A,"--n-loading-color-error":re,"--n-clear-color":M,"--n-clear-size":j,"--n-clear-color-hover":te,"--n-clear-color-pressed":N,"--n-icon-color":I,"--n-icon-color-hover":H,"--n-icon-color-pressed":ne,"--n-icon-color-disabled":L,"--n-suffix-text-color":z}}),st=c?q(`input`,_(()=>{let{value:e}=P;return e[0]}),ot,e):void 0;return Object.assign(Object.assign({},it),{wrapperElRef:f,inputElRef:x,inputMirrorElRef:b,inputEl2Ref:S,textareaElRef:m,textareaMirrorElRef:v,textareaScrollbarInstRef:T,rtlEnabled:at,uncontrolledValue:D,mergedValue:j,passwordVisible:X,mergedPlaceholder:W,showPlaceholder1:G,showPlaceholder2:ae,mergedFocus:oe,isComposing:V,activated:H,showClearButton:J,mergedSize:P,mergedDisabled:I,textDecorationStyle:se,mergedClsPrefix:t,mergedBordered:r,mergedShowPasswordOn:Y,placeholderStyle:et,mergedStatus:L,textAreaScrollContainerWidth:ce,handleTextAreaScroll:tt,handleCompositionStart:Te,handleCompositionEnd:Ee,handleInput:De,handleInputBlur:ke,handleInputFocus:Ae,handleWrapperBlur:je,handleWrapperFocus:Me,handleMouseEnter:$,handleMouseLeave:ze,handleMouseDown:Re,handleChange:Pe,handleClick:Fe,handleClear:Ie,handlePasswordToggleClick:Be,handlePasswordToggleMousedown:Ve,handleWrapperKeydown:Ue,handleWrapperKeyup:He,handleTextAreaMirrorResize:$e,getTextareaScrollContainer:()=>m.value,mergedTheme:d,cssVars:c?void 0:ot,themeClass:st?.themeClass,onRender:st?.onRender})},render(){let{mergedClsPrefix:e,mergedStatus:t,themeClass:n,type:r,countGraphemes:i,onRender:a}=this,o=this.$slots;return a?.(),u(`div`,{ref:`wrapperElRef`,class:[`${e}-input`,`${e}-input--${this.mergedSize}-size`,n,t&&`${e}-input--${t}-status`,{[`${e}-input--rtl`]:this.rtlEnabled,[`${e}-input--disabled`]:this.mergedDisabled,[`${e}-input--textarea`]:r===`textarea`,[`${e}-input--resizable`]:this.resizable&&!this.autosize,[`${e}-input--autosize`]:this.autosize,[`${e}-input--round`]:this.round&&r!==`textarea`,[`${e}-input--pair`]:this.pair,[`${e}-input--focus`]:this.mergedFocus,[`${e}-input--stateful`]:this.stateful}],style:this.cssVars,tabindex:!this.mergedDisabled&&this.passivelyActivated&&!this.activated?0:void 0,onFocus:this.handleWrapperFocus,onBlur:this.handleWrapperBlur,onClick:this.handleClick,onMousedown:this.handleMouseDown,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd,onKeyup:this.handleWrapperKeyup,onKeydown:this.handleWrapperKeydown},u(`div`,{class:`${e}-input-wrapper`},J(o.prefix,t=>t&&u(`div`,{class:`${e}-input__prefix`},t)),r===`textarea`?u(H,{ref:`textareaScrollbarInstRef`,class:`${e}-input__textarea`,container:this.getTextareaScrollContainer,theme:this.theme?.peers?.Scrollbar,themeOverrides:this.themeOverrides?.peers?.Scrollbar,triggerDisplayManually:!0,useUnifiedContainer:!0,internalHoistYRail:!0},{default:()=>{let{textAreaScrollContainerWidth:t}=this,n={width:this.autosize&&t&&`${t}px`};return u(f,null,u(`textarea`,Object.assign({},this.inputProps,{ref:`textareaElRef`,class:[`${e}-input__textarea-el`,this.inputProps?.class],autofocus:this.autofocus,rows:Number(this.rows),placeholder:this.placeholder,value:this.mergedValue,disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,readonly:this.readonly,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,style:[this.textDecorationStyle[0],this.inputProps?.style,n],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,2)},onInput:this.handleInput,onChange:this.handleChange,onScroll:this.handleTextAreaScroll})),this.showPlaceholder1?u(`div`,{class:`${e}-input__placeholder`,style:[this.placeholderStyle,n],key:`placeholder`},this.mergedPlaceholder[0]):null,this.autosize?u(w,{onResize:this.handleTextAreaMirrorResize},{default:()=>u(`div`,{ref:`textareaMirrorElRef`,class:`${e}-input__textarea-mirror`,key:`mirror`})}):null)}}):u(`div`,{class:`${e}-input__input`},u(`input`,Object.assign({type:r===`password`&&this.mergedShowPasswordOn&&this.passwordVisible?`text`:r},this.inputProps,{ref:`inputElRef`,class:[`${e}-input__input-el`,this.inputProps?.class],style:[this.textDecorationStyle[0],this.inputProps?.style],tabindex:this.passivelyActivated&&!this.activated?-1:this.inputProps?.tabindex,placeholder:this.mergedPlaceholder[0],disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[0]:this.mergedValue,readonly:this.readonly,autofocus:this.autofocus,size:this.attrSize,onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,0)},onInput:e=>{this.handleInput(e,0)},onChange:e=>{this.handleChange(e,0)}})),this.showPlaceholder1?u(`div`,{class:`${e}-input__placeholder`},u(`span`,null,this.mergedPlaceholder[0])):null,this.autosize?u(`div`,{class:`${e}-input__input-mirror`,key:`mirror`,ref:`inputMirrorElRef`},`\xA0`):null),!this.pair&&J(o.suffix,t=>t||this.clearable||this.showCount||this.mergedShowPasswordOn||this.loading!==void 0?u(`div`,{class:`${e}-input__suffix`},[J(o[`clear-icon-placeholder`],t=>(this.clearable||t)&&u(Xe,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{placeholder:()=>t,icon:()=>{var e;return(e=this.$slots)[`clear-icon`]?.call(e)}})),this.internalLoadingBeforeSuffix?null:t,this.loading===void 0?null:u(Rt,{clsPrefix:e,loading:this.loading,showArrow:!1,showClear:!1,style:this.cssVars}),this.internalLoadingBeforeSuffix?t:null,this.showCount&&this.type!==`textarea`?u(qt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):o.count?.call(o,e)}}):null,this.mergedShowPasswordOn&&this.type===`password`?u(`div`,{class:`${e}-input__eye`,onMousedown:this.handlePasswordToggleMousedown,onClick:this.handlePasswordToggleClick},this.passwordVisible?B(o[`password-visible-icon`],()=>[u(j,{clsPrefix:e},{default:()=>u(qe,null)})]):B(o[`password-invisible-icon`],()=>[u(j,{clsPrefix:e},{default:()=>u(Je,null)})])):null]):null)),this.pair?u(`span`,{class:`${e}-input__separator`},B(o.separator,()=>[this.separator])):null,this.pair?u(`div`,{class:`${e}-input-wrapper`},u(`div`,{class:`${e}-input__input`},u(`input`,{ref:`inputEl2Ref`,type:this.type,class:`${e}-input__input-el`,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,placeholder:this.mergedPlaceholder[1],disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[1]:void 0,readonly:this.readonly,style:this.textDecorationStyle[1],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,1)},onInput:e=>{this.handleInput(e,1)},onChange:e=>{this.handleChange(e,1)}}),this.showPlaceholder2?u(`div`,{class:`${e}-input__placeholder`},u(`span`,null,this.mergedPlaceholder[1])):null),J(o.suffix,t=>(this.clearable||t)&&u(`div`,{class:`${e}-input__suffix`},[this.clearable&&u(Xe,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{icon:()=>o[`clear-icon`]?.call(o),placeholder:()=>o[`clear-icon-placeholder`]?.call(o)}),t]))):null,this.mergedBordered?u(`div`,{class:`${e}-input__border`}):null,this.mergedBordered?u(`div`,{class:`${e}-input__state-border`}):null,this.showCount&&r===`textarea`?u(qt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):o.count?.call(o,e)}}):null)}});function Xt(e){return e.type===`group`}function Zt(e){return e.type===`ignored`}function Qt(e,t){try{return!!(1+t.toString().toLowerCase().indexOf(e.trim().toLowerCase()))}catch{return!1}}function $t(e,t){return{getIsGroup:Xt,getIgnored:Zt,getKey(t){return Xt(t)?t.name||t.key||`key-required`:t[e]},getChildren(e){return e[t]}}}function en(e,t,n,r){if(!t)return e;function i(e){if(!Array.isArray(e))return[];let a=[];for(let o of e)if(Xt(o)){let e=i(o[r]);e.length&&a.push(Object.assign({},o,{[r]:e}))}else if(Zt(o))continue;else t(n,o)&&a.push(o);return a}return i(e)}function tn(e,t,n){let r=new Map;return e.forEach(e=>{Xt(e)?e[n].forEach(e=>{r.set(e[t],e)}):r.set(e[t],e)}),r}var nn=T([O(`select`,`
 z-index: auto;
 outline: none;
 width: 100%;
 position: relative;
 font-weight: var(--n-font-weight);
 `),O(`select-menu`,`
 margin: 4px 0;
 box-shadow: var(--n-menu-box-shadow);
 `,[we({originalTransition:`background-color .3s var(--n-bezier), box-shadow .3s var(--n-bezier)`})])]),rn=Object.assign(Object.assign({},y.props),{to:me.propTo,bordered:{type:Boolean,default:void 0},clearable:Boolean,clearCreatedOptionsOnClear:{type:Boolean,default:!0},clearFilterAfterSelect:{type:Boolean,default:!0},options:{type:Array,default:()=>[]},defaultValue:{type:[String,Number,Array],default:null},keyboard:{type:Boolean,default:!0},value:[String,Number,Array],placeholder:String,menuProps:Object,multiple:Boolean,size:String,menuSize:{type:String},filterable:Boolean,disabled:{type:Boolean,default:void 0},remote:Boolean,loading:Boolean,filter:Function,placement:{type:String,default:`bottom-start`},widthMode:{type:String,default:`trigger`},tag:Boolean,onCreate:Function,fallbackOption:{type:[Function,Boolean],default:void 0},show:{type:Boolean,default:void 0},showArrow:{type:Boolean,default:!0},maxTagCount:[Number,String],ellipsisTagPopoverProps:Object,consistentMenuWidth:{type:Boolean,default:!0},virtualScroll:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},childrenField:{type:String,default:`children`},renderLabel:Function,renderOption:Function,renderTag:Function,"onUpdate:value":[Function,Array],inputProps:Object,nodeProps:Function,ignoreComposition:{type:Boolean,default:!0},showOnFocus:Boolean,onUpdateValue:[Function,Array],onBlur:[Function,Array],onClear:[Function,Array],onFocus:[Function,Array],onScroll:[Function,Array],onSearch:[Function,Array],onUpdateShow:[Function,Array],"onUpdate:show":[Function,Array],displayDirective:{type:String,default:`show`},resetMenuOnOptionsChange:{type:Boolean,default:!0},status:String,showCheckmark:{type:Boolean,default:!0},scrollbarProps:Object,onChange:[Function,Array],items:Array}),an=v({name:`Select`,props:rn,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:n,namespaceRef:r,inlineThemeDisabled:a,mergedComponentPropsRef:o}=ne(e),s=y(`Select`,`-select`,nn,De,e,t),c=h(e.defaultValue),l=g(e,`value`),u=_e(l,c),d=h(!1),f=h(``),p=ve(e,[`items`,`options`]),m=h([]),v=h([]),b=_(()=>v.value.concat(m.value).concat(p.value)),x=_(()=>{let{filter:t}=e;if(t)return t;let{labelField:n,valueField:r}=e;return(e,t)=>{if(!t)return!1;let i=t[n];if(typeof i==`string`)return Qt(e,i);let a=t[r];return typeof a==`string`?Qt(e,a):typeof a==`number`&&Qt(e,String(a))}}),S=_(()=>{if(e.remote)return p.value;{let{value:t}=b,{value:n}=f;return!n.length||!e.filterable?t:en(t,x.value,n,e.childrenField)}}),C=_(()=>{let{valueField:t,childrenField:n}=e,r=$t(t,n);return Mt(S.value,r)}),w=_(()=>tn(b.value,e.valueField,e.childrenField)),T=h(!1),E=_e(g(e,`show`),T),D=h(null),O=h(null),k=h(null),{localeRef:ee}=be(`Select`),A=_(()=>e.placeholder??ee.value.placeholder),j=[],M=h(new Map),te=_(()=>{let{fallbackOption:t}=e;if(t===void 0){let{labelField:t,valueField:n}=e;return e=>({[t]:String(e),[n]:e})}return t===!1?!1:e=>Object.assign(t(e),{value:e})});function F(t){let n=e.remote,{value:r}=M,{value:i}=w,{value:a}=te,o=[];return t.forEach(e=>{if(i.has(e))o.push(i.get(e));else if(n&&r.has(e))o.push(r.get(e));else if(a){let t=a(e);t&&o.push(t)}}),o}let I=_(()=>{if(e.multiple){let{value:e}=u;return Array.isArray(e)?F(e):[]}return null}),L=_(()=>{let{value:t}=u;return!e.multiple&&!Array.isArray(t)?t===null?null:F([t])[0]||null:null}),R=ie(e,{mergedSize:t=>{let{size:n}=e;if(n)return n;let{mergedSize:r}=t||{};return r?.value?r.value:o?.value?.Select?.size||`medium`}}),{mergedSizeRef:z,mergedDisabledRef:B,mergedStatusRef:V}=R;function H(t,n){let{onChange:r,"onUpdate:value":i,onUpdateValue:a}=e,{nTriggerFormChange:o,nTriggerFormInput:s}=R;r&&N(r,t,n),a&&N(a,t,n),i&&N(i,t,n),c.value=t,o(),s()}function U(t){let{onBlur:n}=e,{nTriggerFormBlur:r}=R;n&&N(n,t),r()}function W(){let{onClear:t}=e;t&&N(t)}function G(t){let{onFocus:n,showOnFocus:r}=e,{nTriggerFormFocus:i}=R;n&&N(n,t),i(),r&&Y()}function K(t){let{onSearch:n}=e;n&&N(n,t)}function ae(t){let{onScroll:n}=e;n&&N(n,t)}function oe(){var t;let{remote:n,multiple:r}=e;if(n){let{value:n}=M;if(r){let{valueField:r}=e;(t=I.value)==null||t.forEach(e=>{n.set(e[r],e)})}else{let t=L.value;t&&n.set(t[e.valueField],t)}}}function J(t){let{onUpdateShow:n,"onUpdate:show":r}=e;n&&N(n,t),r&&N(r,t),T.value=t}function Y(){B.value||(J(!0),T.value=!0,e.filterable&&Ne())}function X(){J(!1)}function se(){f.value=``,v.value=j}let ce=h(!1);function le(){e.filterable&&(ce.value=!0)}function ue(){e.filterable&&(ce.value=!1,E.value||se())}function de(){B.value||(E.value?e.filterable?Ne():X():Y())}function Z(e){(k.value?.selfRef)?.contains(e.relatedTarget)||(d.value=!1,U(e),X())}function fe(e){G(e),d.value=!0}function pe(){d.value=!0}function ge(e){D.value?.$el.contains(e.relatedTarget)||(d.value=!1,U(e),X())}function ye(){var e;(e=D.value)==null||e.focus(),X()}function xe(e){E.value&&(D.value?.$el.contains(P(e))||X())}function Se(t){if(!Array.isArray(t))return[];if(te.value)return Array.from(t);{let{remote:n}=e,{value:r}=w;if(n){let{value:e}=M;return t.filter(t=>r.has(t)||e.has(t))}return t.filter(e=>r.has(e))}}function Ce(e){Q(e.rawNode)}function Q(t){if(B.value)return;let{tag:n,remote:r,clearFilterAfterSelect:i,valueField:a}=e;if(n&&!r){let{value:e}=v,t=e[0]||null;if(t){let e=m.value;e.length?e.push(t):m.value=[t],v.value=j}}if(r&&M.value.set(t[a],t),e.multiple){let e=Se(u.value),o=e.findIndex(e=>e===t[a]);if(~o){if(e.splice(o,1),n&&!r){let e=we(t[a]);~e&&(m.value.splice(e,1),i&&(f.value=``))}}else e.push(t[a]),i&&(f.value=``);H(e,F(e))}else{if(n&&!r){let e=we(t[a]);~e?m.value=[m.value[e]]:m.value=j}Me(),X(),H(t[a],t)}}function we(t){return m.value.findIndex(n=>n[e.valueField]===t)}function Ee(t){E.value||Y();let{value:n}=t.target;f.value=n;let{tag:r,remote:i}=e;if(K(n),r&&!i){if(!n){v.value=j;return}let{onCreate:t}=e,r=t?t(n):{[e.labelField]:n,[e.valueField]:n},{valueField:i,labelField:a}=e;p.value.some(e=>e[i]===r[i]||e[a]===r[a])||m.value.some(e=>e[i]===r[i]||e[a]===r[a])?v.value=j:v.value=[r]}}function Oe(t){t.stopPropagation();let{multiple:n,tag:r,remote:i,clearCreatedOptionsOnClear:a}=e;!n&&e.filterable&&X(),r&&!i&&a&&(m.value=j),W(),n?H([],[]):H(null,null)}function ke(e){!he(e,`action`)&&!he(e,`empty`)&&!he(e,`header`)&&e.preventDefault()}function Ae(e){ae(e)}function je(t){var n,r,i;if(!e.keyboard){t.preventDefault();return}switch(t.key){case` `:if(e.filterable)break;t.preventDefault();case`Enter`:if(!D.value?.isComposing){if(E.value){let t=k.value?.getPendingTmNode();t?Ce(t):e.filterable||(X(),Me())}else if(Y(),e.tag&&ce.value){let t=v.value[0];if(t){let n=t[e.valueField],{value:r}=u;e.multiple&&Array.isArray(r)&&r.includes(n)||Q(t)}}}t.preventDefault();break;case`ArrowUp`:if(t.preventDefault(),e.loading)return;E.value&&((n=k.value)==null||n.prev());break;case`ArrowDown`:if(t.preventDefault(),e.loading)return;E.value?(r=k.value)==null||r.next():Y();break;case`Escape`:E.value&&(Te(t),X()),(i=D.value)==null||i.focus()}}function Me(){var e;(e=D.value)==null||e.focus()}function Ne(){var e;(e=D.value)==null||e.focusInput()}function Pe(){var e;E.value&&((e=O.value)==null||e.syncPosition())}oe(),i(g(e,`options`),oe);let Fe={focus:()=>{var e;(e=D.value)==null||e.focus()},focusInput:()=>{var e;(e=D.value)==null||e.focusInput()},blur:()=>{var e;(e=D.value)==null||e.blur()},blurInput:()=>{var e;(e=D.value)==null||e.blurInput()}},Ie=_(()=>{let{self:{menuBoxShadow:e}}=s.value;return{"--n-menu-box-shadow":e}}),Le=a?q(`select`,void 0,Ie,e):void 0;return Object.assign(Object.assign({},Fe),{mergedStatus:V,mergedClsPrefix:t,mergedBordered:n,namespace:r,treeMate:C,isMounted:re(),triggerRef:D,menuRef:k,pattern:f,uncontrolledShow:T,mergedShow:E,adjustedTo:me(e),uncontrolledValue:c,mergedValue:u,followerRef:O,localizedPlaceholder:A,selectedOption:L,selectedOptions:I,mergedSize:z,mergedDisabled:B,focused:d,activeWithoutMenuOpen:ce,inlineThemeDisabled:a,onTriggerInputFocus:le,onTriggerInputBlur:ue,handleTriggerOrMenuResize:Pe,handleMenuFocus:pe,handleMenuBlur:ge,handleMenuTabOut:ye,handleTriggerClick:de,handleToggle:Ce,handleDeleteOption:Q,handlePatternInput:Ee,handleClear:Oe,handleTriggerBlur:Z,handleTriggerFocus:fe,handleKeydown:je,handleMenuAfterLeave:se,handleMenuClickOutside:xe,handleMenuScroll:Ae,handleMenuKeydown:je,handleMenuMousedown:ke,mergedTheme:s,cssVars:a?void 0:Ie,themeClass:Le?.themeClass,onRender:Le?.onRender})},render(){return u(`div`,{class:`${this.mergedClsPrefix}-select`},u(ue,null,{default:()=>[u(se,null,{default:()=>u(Bt,{ref:`triggerRef`,inlineThemeDisabled:this.inlineThemeDisabled,status:this.mergedStatus,inputProps:this.inputProps,clsPrefix:this.mergedClsPrefix,showArrow:this.showArrow,maxTagCount:this.maxTagCount,ellipsisTagPopoverProps:this.ellipsisTagPopoverProps,bordered:this.mergedBordered,active:this.activeWithoutMenuOpen||this.mergedShow,pattern:this.pattern,placeholder:this.localizedPlaceholder,selectedOption:this.selectedOption,selectedOptions:this.selectedOptions,multiple:this.multiple,renderTag:this.renderTag,renderLabel:this.renderLabel,filterable:this.filterable,clearable:this.clearable,disabled:this.mergedDisabled,size:this.mergedSize,theme:this.mergedTheme.peers.InternalSelection,labelField:this.labelField,valueField:this.valueField,themeOverrides:this.mergedTheme.peerOverrides.InternalSelection,loading:this.loading,focused:this.focused,onClick:this.handleTriggerClick,onDeleteOption:this.handleDeleteOption,onPatternInput:this.handlePatternInput,onClear:this.handleClear,onBlur:this.handleTriggerBlur,onFocus:this.handleTriggerFocus,onKeydown:this.handleKeydown,onPatternBlur:this.onTriggerInputBlur,onPatternFocus:this.onTriggerInputFocus,onResize:this.handleTriggerOrMenuResize,ignoreComposition:this.ignoreComposition},{arrow:()=>{var e;return[(e=this.$slots).arrow?.call(e)]}})}),u(X,{ref:`followerRef`,show:this.mergedShow,to:this.adjustedTo,teleportDisabled:this.adjustedTo===me.tdkey,containerClass:this.namespace,width:this.consistentMenuWidth?`target`:void 0,minWidth:`target`,placement:this.placement},{default:()=>u(G,{name:`fade-in-scale-up-transition`,appear:this.isMounted,onAfterLeave:this.handleMenuAfterLeave},{default:()=>{var e;return this.mergedShow||this.displayDirective===`show`?((e=this.onRender)==null||e.call(this),d(u(Lt,Object.assign({},this.menuProps,{ref:`menuRef`,onResize:this.handleTriggerOrMenuResize,inlineThemeDisabled:this.inlineThemeDisabled,virtualScroll:this.consistentMenuWidth&&this.virtualScroll,class:[`${this.mergedClsPrefix}-select-menu`,this.themeClass,this.menuProps?.class],clsPrefix:this.mergedClsPrefix,focusable:!0,labelField:this.labelField,valueField:this.valueField,autoPending:!0,nodeProps:this.nodeProps,theme:this.mergedTheme.peers.InternalSelectMenu,themeOverrides:this.mergedTheme.peerOverrides.InternalSelectMenu,treeMate:this.treeMate,multiple:this.multiple,size:this.menuSize,renderOption:this.renderOption,renderLabel:this.renderLabel,value:this.mergedValue,style:[this.menuProps?.style,this.cssVars],onToggle:this.handleToggle,onScroll:this.handleMenuScroll,onFocus:this.handleMenuFocus,onBlur:this.handleMenuBlur,onKeydown:this.handleMenuKeydown,onTabOut:this.handleMenuTabOut,onMousedown:this.handleMenuMousedown,show:this.mergedShow,showCheckmark:this.showCheckmark,resetMenuOnOptionsChange:this.resetMenuOnOptionsChange,scrollbarProps:this.scrollbarProps}),{empty:()=>{var e;return[(e=this.$slots).empty?.call(e)]},header:()=>{var e;return[(e=this.$slots).header?.call(e)]},action:()=>{var e;return[(e=this.$slots).action?.call(e)]}}),this.displayDirective===`show`?[[V,this.mergedShow],[ge,this.handleMenuClickOutside,void 0,{capture:!0}]]:[[ge,this.handleMenuClickOutside,void 0,{capture:!0}]])):null}})})]}))}});export{Mt as a,Re as c,Lt as i,$t as n,Ge as o,Yt as r,Ue as s,an as t};