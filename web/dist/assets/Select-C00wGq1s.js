import{A as e,Cn as t,Dn as n,E as r,En as i,Et as a,Fn as o,Ft as s,It as c,Kt as l,Lt as u,Mt as d,Nt as f,O as p,Rn as m,Rt as h,St as g,T as _,Tt as v,Ut as y,Xt as b,_n as x,c as S,cn as C,ct as w,en as T,fn as E,gn as D,gt as O,h as k,ht as A,j,k as ee,kn as M,ln as N,lt as te,mn as P,mt as F,pn as I,sn as L,st as ne,un as R,vn as z,vt as B,w as V,wt as H,xn as re,y as U}from"./_plugin-vue_export-helper-6BoHutgM.js";import{S as W,T as G,c as K,d as q,g as ie,h as ae,m as J,p as oe,t as Y,u as X,x as se}from"./Popover-rSHrE633.js";import{t as ce}from"./happens-in-D4nrdV77.js";import{b as le,d as Z,f as ue,g as de,h as fe,l as pe,m as me,o as he,p as ge,r as _e,v as ve,y as Q}from"./Spin-DDX6xpdg.js";import{r as ye}from"./get-slot-Dqr9Qs1B.js";import{n as be,t as xe}from"./Empty-DgOSKDMd.js";import{C as Se,E as Ce,O as we,v as Te,w as Ee}from"./index-51VasWR8.js";function De(e){return e&-e}var Oe=class{constructor(e,t){this.l=e,this.min=t;let n=Array(e+1);for(let t=0;t<e+1;++t)n[t]=0;this.ft=n}add(e,t){if(t===0)return;let{l:n,ft:r}=this;for(e+=1;e<=n;)r[e]+=t,e+=De(e)}get(e){return this.sum(e+1)-this.sum(e)}sum(e){if(e===void 0&&(e=this.l),e<=0)return 0;let{ft:t,min:n,l:r}=this;if(e>r)throw Error("[FinweckTree.sum]: `i` is larger than length.");let i=e*n;for(;e>0;)i+=t[e],e-=De(e);return i}getBound(e){let t=0,n=this.l;for(;n>t;){let r=Math.floor((t+n)/2),i=this.sum(r);if(i>e){n=r;continue}if(i<e){if(t===r)return this.sum(t+1)<=e?t+1:r;t=r}else return r}return t}},ke;function Ae(){return typeof document>`u`?!1:(ke===void 0&&(ke=`matchMedia`in window&&window.matchMedia(`(pointer:coarse)`).matches),ke)}var je;function Me(){return typeof document>`u`?1:(je===void 0&&(je=`chrome`in window?window.devicePixelRatio:1),je)}var Ne=`VVirtualListXScroll`;function Pe({columnsRef:e,renderColRef:t,renderItemWithColsRef:n}){let r=o(0),i=o(0),s=T(()=>{let t=e.value;if(t.length===0)return null;let n=new Oe(t.length,0);return t.forEach((e,t)=>{n.add(t,e.width)}),n}),c=a(()=>{let e=s.value;return e===null?0:Math.max(e.getBound(i.value)-1,0)}),l=e=>{let t=s.value;return t===null?0:t.sum(e)},u=a(()=>{let t=s.value;return t===null?0:Math.min(t.getBound(i.value+r.value)+1,e.value.length-1)});return re(Ne,{startIndexRef:c,endIndexRef:u,columnsRef:e,renderColRef:t,renderItemWithColsRef:n,getLeft:l}),{listWidthRef:r,scrollLeftRef:i}}var Fe=L({name:`VirtualListRow`,props:{index:{type:Number,required:!0},item:{type:Object,required:!0}},setup(){let{startIndexRef:e,endIndexRef:t,columnsRef:n,getLeft:r,renderColRef:i,renderItemWithColsRef:a}=R(Ne);return{startIndex:e,endIndex:t,columns:n,renderCol:i,renderItemWithCols:a,getLeft:r}},render(){let{startIndex:e,endIndex:t,columns:n,renderCol:r,renderItemWithCols:i,getLeft:a,item:o}=this;if(i!=null)return i({itemIndex:this.index,startColIndex:e,endColIndex:t,allColumns:n,item:o,getLeft:a});if(r!=null){let i=[];for(let s=e;s<=t;++s){let e=n[s];i.push(r({column:e,left:a(s),item:o}))}return i}return null}}),Ie=X(`.v-vl`,{maxHeight:`inherit`,height:`100%`,overflow:`auto`,minWidth:`1px`},[X(`&:not(.v-vl--show-scrollbar)`,{scrollbarWidth:`none`},[X(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,{width:0,height:0,display:`none`})])]),Le=L({name:`VirtualList`,inheritAttrs:!1,props:{showScrollbar:{type:Boolean,default:!0},columns:{type:Array,default:()=>[]},renderCol:Function,renderItemWithCols:Function,items:{type:Array,default:()=>[]},itemSize:{type:Number,required:!0},itemResizable:Boolean,itemsStyle:[String,Object],visibleItemsTag:{type:[String,Object],default:`div`},visibleItemsProps:Object,ignoreItemResize:Boolean,onScroll:Function,onWheel:Function,onResize:Function,defaultScrollKey:[Number,String],defaultScrollIndex:Number,keyField:{type:String,default:`key`},paddingTop:{type:[Number,String],default:0},paddingBottom:{type:[Number,String],default:0}},setup(e){let t=g();Ie.mount({id:`vueuc/virtual-list`,head:!0,anchorMetaName:q,ssr:t}),z(()=>{let{defaultScrollIndex:t,defaultScrollKey:n}=e;t==null?n!=null&&b({key:n}):b({index:t})});let n=!1,r=!1;P(()=>{if(n=!1,!r){r=!0;return}b({top:_.value,left:c.value})}),x(()=>{n=!0,r||=!0});let i=a(()=>{if(e.renderCol==null&&e.renderItemWithCols==null||e.columns.length===0)return;let t=0;return e.columns.forEach(e=>{t+=e.width}),t}),s=T(()=>{let t=new Map,{keyField:n}=e;return e.items.forEach((e,r)=>{t.set(e[n],r)}),t}),{scrollLeftRef:c,listWidthRef:l}=Pe({columnsRef:m(e,`columns`),renderColRef:m(e,`renderCol`),renderItemWithColsRef:m(e,`renderItemWithCols`)}),u=o(null),d=o(void 0),f=new Map,p=T(()=>{let{items:t,itemSize:n,keyField:r}=e,i=new Oe(t.length,n);return t.forEach((e,t)=>{let n=e[r],a=f.get(n);a!==void 0&&i.add(t,a)}),i}),h=o(0),_=o(0),v=a(()=>Math.max(p.value.getBound(_.value-de(e.paddingTop))-1,0)),y=T(()=>{let{value:t}=d;if(t===void 0)return[];let{items:n,itemSize:r}=e,i=v.value,a=Math.min(i+Math.ceil(t/r+1),n.length-1),o=[];for(let e=i;e<=a;++e)o.push(n[e]);return o}),b=(e,t)=>{if(typeof e==`number`){E(e,t,`auto`);return}let{left:n,top:r,index:i,key:a,position:o,behavior:c,debounce:l=!0}=e;if(n!==void 0||r!==void 0)E(n,r,c);else if(i!==void 0)w(i,c,l);else if(a!==void 0){let e=s.value.get(a);e!==void 0&&w(e,c,l)}else o===`bottom`?E(0,2**53-1,c):o===`top`&&E(0,0,c)},S,C=null;function w(t,n,r){let{value:i}=p,a=i.sum(t)+de(e.paddingTop);if(!r)u.value.scrollTo({left:0,top:a,behavior:n});else{S=t,C!==null&&window.clearTimeout(C),C=window.setTimeout(()=>{S=void 0,C=null},16);let{scrollTop:e,offsetHeight:r}=u.value;if(a>e){let o=i.get(t);a+o<=e+r||u.value.scrollTo({left:0,top:a+o-r,behavior:n})}else u.value.scrollTo({left:0,top:a,behavior:n})}}function E(e,t,n){u.value.scrollTo({left:e,top:t,behavior:n})}function D(t,r){if(n||e.ignoreItemResize||N(r.target))return;let{value:i}=p,a=s.value.get(t),o=i.get(a),c=r.borderBoxSize?.[0]?.blockSize??r.contentRect.height;if(c===o)return;c-e.itemSize===0?f.delete(t):f.set(t,c-e.itemSize);let l=c-o;if(l===0)return;i.add(a,l);let d=u.value;if(d!=null){if(S===void 0){let e=i.sum(a);d.scrollTop>e&&d.scrollBy(0,l)}else(a<S||a===S&&c+i.sum(a)>d.scrollTop+d.offsetHeight)&&d.scrollBy(0,l);M()}h.value++}let O=!Ae(),k=!1;function A(t){var n;(n=e.onScroll)==null||n.call(e,t),(!O||!k)&&M()}function j(t){var n;if((n=e.onWheel)==null||n.call(e,t),O){let e=u.value;if(e!=null){if(t.deltaX===0&&(e.scrollTop===0&&t.deltaY<=0||e.scrollTop+e.offsetHeight>=e.scrollHeight&&t.deltaY>=0))return;t.preventDefault(),e.scrollTop+=t.deltaY/Me(),e.scrollLeft+=t.deltaX/Me(),M(),k=!0,G(()=>{k=!1})}}}function ee(t){if(n||N(t.target))return;if(e.renderCol==null&&e.renderItemWithCols==null){if(t.contentRect.height===d.value)return}else if(t.contentRect.height===d.value&&t.contentRect.width===l.value)return;d.value=t.contentRect.height,l.value=t.contentRect.width;let{onResize:r}=e;r!==void 0&&r(t)}function M(){let{value:e}=u;e!=null&&(_.value=e.scrollTop,c.value=e.scrollLeft)}function N(e){let t=e;for(;t!==null;){if(t.style.display===`none`)return!0;t=t.parentElement}return!1}return{listHeight:d,listStyle:{overflow:`auto`},keyToIndex:s,itemsStyle:T(()=>{let{itemResizable:t}=e,n=Q(p.value.sum());return h.value,[e.itemsStyle,{boxSizing:`content-box`,width:Q(i.value),height:t?``:n,minHeight:t?n:``,paddingTop:Q(e.paddingTop),paddingBottom:Q(e.paddingBottom)}]}),visibleItemsStyle:T(()=>(h.value,{transform:`translateY(${Q(p.value.sum(v.value))})`})),viewportItems:y,listElRef:u,itemsElRef:o(null),scrollTo:b,handleListResize:ee,handleListScroll:A,handleListWheel:j,handleItemResize:D}},render(){let{itemResizable:e,keyField:t,keyToIndex:n,visibleItemsTag:r}=this;return N(Z,{onResize:this.handleListResize},{default:()=>{var i;return N(`div`,E(this.$attrs,{class:[`v-vl`,this.showScrollbar&&`v-vl--show-scrollbar`],onScroll:this.handleListScroll,onWheel:this.handleListWheel,ref:`listElRef`}),[this.items.length===0?(i=this.$slots).empty?.call(i):N(`div`,{ref:`itemsElRef`,class:`v-vl-items`,style:this.itemsStyle},[N(r,Object.assign({class:`v-vl-visible-items`,style:this.visibleItemsStyle},this.visibleItemsProps),{default:()=>{let{renderCol:r,renderItemWithCols:i}=this;return this.viewportItems.map(a=>{let o=a[t],s=n.get(o),c=r==null?void 0:N(Fe,{index:s,item:a}),l=i==null?void 0:N(Fe,{index:s,item:a}),u=this.$slots.default({item:a,renderedCols:c,renderedItemWithCols:l,index:s})[0];return e?N(Z,{key:o,onResize:e=>this.handleItemResize(o,e)},{default:()=>u}):(u.key=o,u)})}})])])}})}}),$=`v-hidden`,Re=X(`[v-hidden]`,{display:`none!important`}),ze=L({name:`Overflow`,props:{getCounter:Function,getTail:Function,updateCounter:Function,onUpdateCount:Function,onUpdateOverflow:Function},setup(e,{slots:t}){let n=o(null),r=o(null);function i(i){let{value:a}=n,{getCounter:o,getTail:s}=e,c;if(c=o===void 0?r.value:o(),!a||!c)return;c.hasAttribute($)&&c.removeAttribute($);let{children:l}=a;if(i.showAllItemsBeforeCalculate)for(let e of l)e.hasAttribute($)&&e.removeAttribute($);let u=a.offsetWidth,d=[],f=t.tail?s?.():null,p=f?f.offsetWidth:0,m=!1,h=a.children.length-+!!t.tail;for(let t=0;t<h-1;++t){if(t<0)continue;let n=l[t];if(m){n.hasAttribute($)||n.setAttribute($,``);continue}n.hasAttribute($)&&n.removeAttribute($);let r=n.offsetWidth;if(p+=r,d[t]=r,p>u){let{updateCounter:n}=e;for(let r=t;r>=0;--r){let i=h-1-r;n===void 0?c.textContent=`${i}`:n(i);let a=c.offsetWidth;if(p-=d[r],p+a<=u||r===0){m=!0,t=r-1,f&&(t===-1?(f.style.maxWidth=`${u-a}px`,f.style.boxSizing=`border-box`):f.style.maxWidth=``);let{onUpdateCount:n}=e;n&&n(i);break}}}}let{onUpdateOverflow:g}=e;m?g!==void 0&&g(!0):(g!==void 0&&g(!1),c.setAttribute($,``))}let a=g();return Re.mount({id:`vueuc/overflow`,head:!0,anchorMetaName:q,ssr:a}),z(()=>i({showAllItemsBeforeCalculate:!1})),{selfRef:n,counterRef:r,sync:i}},render(){let{$slots:e}=this;return I(()=>this.sync({showAllItemsBeforeCalculate:!1})),N(`div`,{class:`v-overflow`,ref:`selfRef`},[t(e,`default`),e.counter?e.counter():N(`span`,{style:{display:`inline-block`},ref:`counterRef`}),e.tail?e.tail():null])}});function Be(e,t){t&&(z(()=>{let{value:n}=e;n&&ue.registerHandler(n,t)}),i(e,(e,t)=>{t&&ue.unregisterHandler(t)},{deep:!1}),D(()=>{let{value:t}=e;t&&ue.unregisterHandler(t)}))}var Ve=new WeakSet;function He(e){Ve.add(e)}function Ue(e){return!Ve.has(e)}function We(e){switch(typeof e){case`string`:return e||void 0;case`number`:return String(e);default:return}}function Ge(e){let t=e.filter(e=>e!==void 0);if(t.length!==0)return t.length===1?t[0]:t=>{e.forEach(e=>{e&&e(t)})}}var Ke=L({name:`Checkmark`,render(){return N(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 16 16`},N(`g`,{fill:`none`},N(`path`,{d:`M14.046 3.486a.75.75 0 0 1-.032 1.06l-7.93 7.474a.85.85 0 0 1-1.188-.022l-2.68-2.72a.75.75 0 1 1 1.068-1.053l2.234 2.267l7.468-7.038a.75.75 0 0 1 1.06.032z`,fill:`currentColor`})))}}),qe=L({name:`ChevronDown`,render(){return N(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},N(`path`,{d:`M3.14645 5.64645C3.34171 5.45118 3.65829 5.45118 3.85355 5.64645L8 9.79289L12.1464 5.64645C12.3417 5.45118 12.6583 5.45118 12.8536 5.64645C13.0488 5.84171 13.0488 6.15829 12.8536 6.35355L8.35355 10.8536C8.15829 11.0488 7.84171 11.0488 7.64645 10.8536L3.14645 6.35355C2.95118 6.15829 2.95118 5.84171 3.14645 5.64645Z`,fill:`currentColor`}))}}),Je=V(`clear`,()=>N(`svg`,{viewBox:`0 0 16 16`,version:`1.1`,xmlns:`http://www.w3.org/2000/svg`},N(`g`,{stroke:`none`,"stroke-width":`1`,fill:`none`,"fill-rule":`evenodd`},N(`g`,{fill:`currentColor`,"fill-rule":`nonzero`},N(`path`,{d:`M8,2 C11.3137085,2 14,4.6862915 14,8 C14,11.3137085 11.3137085,14 8,14 C4.6862915,14 2,11.3137085 2,8 C2,4.6862915 4.6862915,2 8,2 Z M6.5343055,5.83859116 C6.33943736,5.70359511 6.07001296,5.72288026 5.89644661,5.89644661 L5.89644661,5.89644661 L5.83859116,5.9656945 C5.70359511,6.16056264 5.72288026,6.42998704 5.89644661,6.60355339 L5.89644661,6.60355339 L7.293,8 L5.89644661,9.39644661 L5.83859116,9.4656945 C5.70359511,9.66056264 5.72288026,9.92998704 5.89644661,10.1035534 L5.89644661,10.1035534 L5.9656945,10.1614088 C6.16056264,10.2964049 6.42998704,10.2771197 6.60355339,10.1035534 L6.60355339,10.1035534 L8,8.707 L9.39644661,10.1035534 L9.4656945,10.1614088 C9.66056264,10.2964049 9.92998704,10.2771197 10.1035534,10.1035534 L10.1035534,10.1035534 L10.1614088,10.0343055 C10.2964049,9.83943736 10.2771197,9.57001296 10.1035534,9.39644661 L10.1035534,9.39644661 L8.707,8 L10.1035534,6.60355339 L10.1614088,6.5343055 C10.2964049,6.33943736 10.2771197,6.07001296 10.1035534,5.89644661 L10.1035534,5.89644661 L10.0343055,5.83859116 C9.83943736,5.70359511 9.57001296,5.72288026 9.39644661,5.89644661 L9.39644661,5.89644661 L8,7.293 L6.60355339,5.89644661 Z`}))))),Ye=L({name:`Eye`,render(){return N(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},N(`path`,{d:`M255.66 112c-77.94 0-157.89 45.11-220.83 135.33a16 16 0 0 0-.27 17.77C82.92 340.8 161.8 400 255.66 400c92.84 0 173.34-59.38 221.79-135.25a16.14 16.14 0 0 0 0-17.47C428.89 172.28 347.8 112 255.66 112z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`}),N(`circle`,{cx:`256`,cy:`256`,r:`80`,fill:`none`,stroke:`currentColor`,"stroke-miterlimit":`10`,"stroke-width":`32`}))}}),Xe=L({name:`EyeOff`,render(){return N(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},N(`path`,{d:`M432 448a15.92 15.92 0 0 1-11.31-4.69l-352-352a16 16 0 0 1 22.62-22.62l352 352A16 16 0 0 1 432 448z`,fill:`currentColor`}),N(`path`,{d:`M255.66 384c-41.49 0-81.5-12.28-118.92-36.5c-34.07-22-64.74-53.51-88.7-91v-.08c19.94-28.57 41.78-52.73 65.24-72.21a2 2 0 0 0 .14-2.94L93.5 161.38a2 2 0 0 0-2.71-.12c-24.92 21-48.05 46.76-69.08 76.92a31.92 31.92 0 0 0-.64 35.54c26.41 41.33 60.4 76.14 98.28 100.65C162 402 207.9 416 255.66 416a239.13 239.13 0 0 0 75.8-12.58a2 2 0 0 0 .77-3.31l-21.58-21.58a4 4 0 0 0-3.83-1a204.8 204.8 0 0 1-51.16 6.47z`,fill:`currentColor`}),N(`path`,{d:`M490.84 238.6c-26.46-40.92-60.79-75.68-99.27-100.53C349 110.55 302 96 255.66 96a227.34 227.34 0 0 0-74.89 12.83a2 2 0 0 0-.75 3.31l21.55 21.55a4 4 0 0 0 3.88 1a192.82 192.82 0 0 1 50.21-6.69c40.69 0 80.58 12.43 118.55 37c34.71 22.4 65.74 53.88 89.76 91a.13.13 0 0 1 0 .16a310.72 310.72 0 0 1-64.12 72.73a2 2 0 0 0-.15 2.95l19.9 19.89a2 2 0 0 0 2.7.13a343.49 343.49 0 0 0 68.64-78.48a32.2 32.2 0 0 0-.1-34.78z`,fill:`currentColor`}),N(`path`,{d:`M256 160a95.88 95.88 0 0 0-21.37 2.4a2 2 0 0 0-1 3.38l112.59 112.56a2 2 0 0 0 3.38-1A96 96 0 0 0 256 160z`,fill:`currentColor`}),N(`path`,{d:`M165.78 233.66a2 2 0 0 0-3.38 1a96 96 0 0 0 115 115a2 2 0 0 0 1-3.38z`,fill:`currentColor`}))}}),Ze=f(`base-clear`,`
 flex-shrink: 0;
 height: 1em;
 width: 1em;
 position: relative;
`,[d(`>`,[s(`clear`,`
 font-size: var(--n-clear-size);
 height: 1em;
 width: 1em;
 cursor: pointer;
 color: var(--n-clear-color);
 transition: color .3s var(--n-bezier);
 display: flex;
 `,[d(`&:hover`,`
 color: var(--n-clear-color-hover)!important;
 `),d(`&:active`,`
 color: var(--n-clear-color-pressed)!important;
 `)]),s(`placeholder`,`
 display: flex;
 `),s(`clear, placeholder`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[U({originalTransform:`translateX(-50%) translateY(-50%)`,left:`50%`,top:`50%`})])])]),Qe=L({name:`BaseClear`,props:{clsPrefix:{type:String,required:!0},show:Boolean,onClear:Function},setup(e){return ee(`-base-clear`,Ze,m(e,`clsPrefix`)),{handleMouseDown(e){e.preventDefault()}}},render(){let{clsPrefix:e}=this;return N(`div`,{class:`${e}-base-clear`},N(_,null,{default:()=>{var t;return this.show?N(`div`,{key:`dismiss`,class:`${e}-base-clear__clear`,onClick:this.onClear,onMousedown:this.handleMouseDown,"data-clear":!0},F(this.$slots.icon,()=>[N(r,{clsPrefix:e},{default:()=>N(Je,null)})])):N(`div`,{key:`icon`,class:`${e}-base-clear__placeholder`},(t=this.$slots).placeholder?.call(t))}}))}}),$e=L({props:{onFocus:Function,onBlur:Function},setup(e){return()=>N(`div`,{style:`width: 0; height: 0`,tabindex:0,onFocus:e.onFocus,onBlur:e.onBlur})}});function et(e){return Array.isArray(e)?e:[e]}var tt={STOP:`STOP`};function nt(e,t){let n=t(e);e.children!==void 0&&n!==tt.STOP&&e.children.forEach(e=>nt(e,t))}function rt(e,t={}){let{preserveGroup:n=!1}=t,r=[],i=n?e=>{e.isLeaf||(r.push(e.key),a(e.children))}:e=>{e.isLeaf||(e.isGroup||r.push(e.key),a(e.children))};function a(e){e.forEach(i)}return a(e),r}function it(e,t){let{isLeaf:n}=e;return n===void 0?!t(e):n}function at(e){return e.children}function ot(e){return e.key}function st(){return!1}function ct(e,t){let{isLeaf:n}=e;return!(n===!1&&!Array.isArray(t(e)))}function lt(e){return e.disabled===!0}function ut(e,t){return e.isLeaf===!1&&!Array.isArray(t(e))}function dt(e){return e==null?[]:Array.isArray(e)?e:e.checkedKeys??[]}function ft(e){return e==null||Array.isArray(e)?[]:e.indeterminateKeys??[]}function pt(e,t){let n=new Set(e);return t.forEach(e=>{n.has(e)||n.add(e)}),Array.from(n)}function mt(e,t){let n=new Set(e);return t.forEach(e=>{n.has(e)&&n.delete(e)}),Array.from(n)}function ht(e){return e?.type===`group`}function gt(e){let t=new Map;return e.forEach((e,n)=>{t.set(e.key,n)}),e=>t.get(e)??null}var _t=class extends Error{constructor(){super(),this.message=`SubtreeNotLoadedError: checking a subtree whose required nodes are not fully loaded.`}};function vt(e,t,n,r){return St(t.concat(e),n,r,!1)}function yt(e,t){let n=new Set;return e.forEach(e=>{let r=t.treeNodeMap.get(e);if(r!==void 0){let e=r.parent;for(;e!==null&&!(e.disabled||n.has(e.key));)n.add(e.key),e=e.parent}}),n}function bt(e,t,n,r){let i=St(t,n,r,!1),a=St(e,n,r,!0),o=yt(e,n),s=[];return i.forEach(e=>{(a.has(e)||o.has(e))&&s.push(e)}),s.forEach(e=>i.delete(e)),i}function xt(e,t){let{checkedKeys:n,keysToCheck:r,keysToUncheck:i,indeterminateKeys:a,cascade:o,leafOnly:s,checkStrategy:c,allowNotLoaded:l}=e;if(!o)return r===void 0?i===void 0?{checkedKeys:Array.from(n),indeterminateKeys:Array.from(a)}:{checkedKeys:mt(n,i),indeterminateKeys:Array.from(a)}:{checkedKeys:pt(n,r),indeterminateKeys:Array.from(a)};let{levelTreeNodeMap:u}=t,d;d=i===void 0?r===void 0?St(n,t,l,!1):vt(r,n,t,l):bt(i,n,t,l);let f=c===`parent`,p=c===`child`||s,m=d,h=new Set,g=Math.max.apply(null,Array.from(u.keys()));for(let e=g;e>=0;--e){let t=e===0,n=u.get(e);for(let e of n){if(e.isLeaf)continue;let{key:n,shallowLoaded:r}=e;if(p&&r&&e.children.forEach(e=>{!e.disabled&&!e.isLeaf&&e.shallowLoaded&&m.has(e.key)&&m.delete(e.key)}),e.disabled||!r)continue;let i=!0,a=!1,o=!0;for(let t of e.children){let e=t.key;if(!t.disabled){if(o&&=!1,m.has(e))a=!0;else if(h.has(e)){a=!0,i=!1;break}else if(i=!1,a)break}}i&&!o?(f&&e.children.forEach(e=>{!e.disabled&&m.has(e.key)&&m.delete(e.key)}),m.add(n)):a&&h.add(n),t&&p&&m.has(n)&&m.delete(n)}}return{checkedKeys:Array.from(m),indeterminateKeys:Array.from(h)}}function St(e,t,n,r){let{treeNodeMap:i,getChildren:a}=t,o=new Set,s=new Set(e);return e.forEach(e=>{let t=i.get(e);t!==void 0&&nt(t,e=>{if(e.disabled)return tt.STOP;let{key:t}=e;if(!o.has(t)&&(o.add(t),s.add(t),ut(e.rawNode,a))){if(r)return tt.STOP;if(!n)throw new _t}})}),s}function Ct(e,{includeGroup:t=!1,includeSelf:n=!0},r){let i=r.treeNodeMap,a=e==null?null:i.get(e)??null,o={keyPath:[],treeNodePath:[],treeNode:a};if(a?.ignored)return o.treeNode=null,o;for(;a;)!a.ignored&&(t||!a.isGroup)&&o.treeNodePath.push(a),a=a.parent;return o.treeNodePath.reverse(),n||o.treeNodePath.pop(),o.keyPath=o.treeNodePath.map(e=>e.key),o}function wt(e){if(e.length===0)return null;let t=e[0];return t.isGroup||t.ignored||t.disabled?t.getNext():t}function Tt(e,t){let n=e.siblings,r=n.length,{index:i}=e;return t?n[(i+1)%r]:i===n.length-1?null:n[i+1]}function Et(e,t,{loop:n=!1,includeDisabled:r=!1}={}){let i=t===`prev`?Dt:Tt,a={reverse:t===`prev`},o=!1,s=null;function c(t){if(t!==null){if(t===e){if(!o)o=!0;else if(!e.disabled&&!e.isGroup){s=e;return}}else if((!t.disabled||r)&&!t.ignored&&!t.isGroup){s=t;return}if(t.isGroup){let e=kt(t,a);e===null?c(i(t,n)):s=e}else{let e=i(t,!1);if(e!==null)c(e);else{let e=Ot(t);e?.isGroup?c(i(e,n)):n&&c(i(t,!0))}}}}return c(e),s}function Dt(e,t){let n=e.siblings,r=n.length,{index:i}=e;return t?n[(i-1+r)%r]:i===0?null:n[i-1]}function Ot(e){return e.parent}function kt(e,t={}){let{reverse:n=!1}=t,{children:r}=e;if(r){let{length:e}=r,i=n?e-1:0,a=n?-1:e,o=n?-1:1;for(let e=i;e!==a;e+=o){let n=r[e];if(!n.disabled&&!n.ignored)if(n.isGroup){let e=kt(n,t);if(e!==null)return e}else return n}}return null}var At={getChild(){return this.ignored?null:kt(this)},getParent(){let{parent:e}=this;return e?.isGroup?e.getParent():e},getNext(e={}){return Et(this,`next`,e)},getPrev(e={}){return Et(this,`prev`,e)}};function jt(e,t){let n=t?new Set(t):void 0,r=[];function i(e){e.forEach(e=>{r.push(e),!(e.isLeaf||!e.children||e.ignored)&&(e.isGroup||n===void 0||n.has(e.key))&&i(e.children)})}return i(e),r}function Mt(e,t){let n=e.key;for(;t;){if(t.key===n)return!0;t=t.parent}return!1}function Nt(e,t,n,r,i,a=null,o=0){let s=[];return e.forEach((c,l)=>{var u;let d=Object.create(r);if(d.rawNode=c,d.siblings=s,d.level=o,d.index=l,d.isFirstChild=l===0,d.isLastChild=l+1===e.length,d.parent=a,!d.ignored){let e=i(c);Array.isArray(e)&&(d.children=Nt(e,t,n,r,i,d,o+1))}s.push(d),t.set(d.key,d),n.has(o)||n.set(o,[]),(u=n.get(o))==null||u.push(d)}),s}function Pt(e,t={}){let n=new Map,r=new Map,{getDisabled:i=lt,getIgnored:a=st,getIsGroup:o=ht,getKey:s=ot}=t,c=t.getChildren??at,l=t.ignoreEmptyChildren?e=>{let t=c(e);return Array.isArray(t)?t.length?t:null:t}:c,u=Nt(e,n,r,Object.assign({get key(){return s(this.rawNode)},get disabled(){return i(this.rawNode)},get isGroup(){return o(this.rawNode)},get isLeaf(){return it(this.rawNode,l)},get shallowLoaded(){return ct(this.rawNode,l)},get ignored(){return a(this.rawNode)},contains(e){return Mt(this,e)}},At),l);function d(e){if(e==null)return null;let t=n.get(e);return t&&!t.isGroup&&!t.ignored?t:null}function f(e){if(e==null)return null;let t=n.get(e);return t&&!t.ignored?t:null}function p(e,t){let n=f(e);return n?n.getPrev(t):null}function m(e,t){let n=f(e);return n?n.getNext(t):null}function h(e){let t=f(e);return t?t.getParent():null}function g(e){let t=f(e);return t?t.getChild():null}let _={treeNodes:u,treeNodeMap:n,levelTreeNodeMap:r,maxLevel:Math.max(...r.keys()),getChildren:l,getFlattenedNodes(e){return jt(u,e)},getNode:d,getPrev:p,getNext:m,getParent:h,getChild:g,getFirstAvailableNode(){return wt(u)},getPath(e,t={}){return Ct(e,t,_)},getCheckedKeys(e,t={}){let{cascade:n=!0,leafOnly:r=!1,checkStrategy:i=`all`,allowNotLoaded:a=!1}=t;return xt({checkedKeys:dt(e),indeterminateKeys:ft(e),cascade:n,leafOnly:r,checkStrategy:i,allowNotLoaded:a},_)},check(e,t,n={}){let{cascade:r=!0,leafOnly:i=!1,checkStrategy:a=`all`,allowNotLoaded:o=!1}=n;return xt({checkedKeys:dt(t),indeterminateKeys:ft(t),keysToCheck:e==null?[]:et(e),cascade:r,leafOnly:i,checkStrategy:a,allowNotLoaded:o},_)},uncheck(e,t,n={}){let{cascade:r=!0,leafOnly:i=!1,checkStrategy:a=`all`,allowNotLoaded:o=!1}=n;return xt({checkedKeys:dt(t),indeterminateKeys:ft(t),keysToUncheck:e==null?[]:et(e),cascade:r,leafOnly:i,checkStrategy:a,allowNotLoaded:o},_)},getNonLeafKeys(e={}){return rt(u,e)}};return _}var Ft=L({name:`NBaseSelectGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{renderLabelRef:e,renderOptionRef:t,labelFieldRef:n,nodePropsRef:r}=R(W);return{labelField:n,nodeProps:r,renderLabel:e,renderOption:t}},render(){let{clsPrefix:e,renderLabel:t,renderOption:n,nodeProps:r,tmNode:{rawNode:i}}=this,a=r?.(i),o=t?t(i,!1):we(i[this.labelField],i,!1),s=N(`div`,Object.assign({},a,{class:[`${e}-base-select-group-header`,a?.class]}),o);return i.render?i.render({node:s,option:i}):n?n({node:s,option:i,selected:!1}):s}});function It(e,t){return N(y,{name:`fade-in-scale-up-transition`},{default:()=>e?N(r,{clsPrefix:t,class:`${t}-base-select-option__check`},{default:()=>N(Ke)}):null})}var Lt=L({name:`NBaseSelectOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(e){let{valueRef:t,pendingTmNodeRef:n,multipleRef:r,valueSetRef:i,renderLabelRef:o,renderOptionRef:s,labelFieldRef:c,valueFieldRef:l,showCheckmarkRef:u,nodePropsRef:d,handleOptionClick:f,handleOptionMouseEnter:p}=R(W),m=a(()=>{let{value:t}=n;return t?e.tmNode.key===t.key:!1});function h(t){let{tmNode:n}=e;n.disabled||f(t,n)}function g(t){let{tmNode:n}=e;n.disabled||p(t,n)}function _(t){let{tmNode:n}=e,{value:r}=m;n.disabled||r||p(t,n)}return{multiple:r,isGrouped:a(()=>{let{tmNode:t}=e,{parent:n}=t;return n&&n.rawNode.type===`group`}),showCheckmark:u,nodeProps:d,isPending:m,isSelected:a(()=>{let{value:n}=t,{value:a}=r;if(n===null)return!1;let o=e.tmNode.rawNode[l.value];if(a){let{value:e}=i;return e.has(o)}return n===o}),labelField:c,renderLabel:o,renderOption:s,handleMouseMove:_,handleMouseEnter:g,handleClick:h}},render(){let{clsPrefix:e,tmNode:{rawNode:t},isSelected:n,isPending:r,isGrouped:i,showCheckmark:a,nodeProps:o,renderOption:s,renderLabel:c,handleClick:l,handleMouseEnter:u,handleMouseMove:d}=this,f=It(n,e),p=c?[c(t,n),a&&f]:[we(t[this.labelField],t,n),a&&f],m=o?.(t),h=N(`div`,Object.assign({},m,{class:[`${e}-base-select-option`,t.class,m?.class,{[`${e}-base-select-option--disabled`]:t.disabled,[`${e}-base-select-option--selected`]:n,[`${e}-base-select-option--grouped`]:i,[`${e}-base-select-option--pending`]:r,[`${e}-base-select-option--show-checkmark`]:a}],style:[m?.style||``,t.style||``],onClick:Ge([l,m?.onClick]),onMouseenter:Ge([u,m?.onMouseenter]),onMousemove:Ge([d,m?.onMousemove])}),N(`div`,{class:`${e}-base-select-option__content`},p));return t.render?t.render({node:h,option:t,selected:n}):s?s({node:h,option:t,selected:n}):h}}),{cubicBezierEaseIn:Rt,cubicBezierEaseOut:zt}=e;function Bt({transformOrigin:e=`inherit`,duration:t=`.2s`,enterScale:n=`.9`,originalTransform:r=``,originalTransition:i=``}={}){return[d(`&.fade-in-scale-up-transition-leave-active`,{transformOrigin:e,transition:`opacity ${t} ${Rt}, transform ${t} ${Rt} ${i&&`,${i}`}`}),d(`&.fade-in-scale-up-transition-enter-active`,{transformOrigin:e,transition:`opacity ${t} ${zt}, transform ${t} ${zt} ${i&&`,${i}`}`}),d(`&.fade-in-scale-up-transition-enter-from, &.fade-in-scale-up-transition-leave-to`,{opacity:0,transform:`${r} scale(${n})`}),d(`&.fade-in-scale-up-transition-leave-from, &.fade-in-scale-up-transition-enter-to`,{opacity:1,transform:`${r} scale(1)`})]}var Vt=f(`base-select-menu`,`
 line-height: 1.5;
 outline: none;
 z-index: 0;
 position: relative;
 border-radius: var(--n-border-radius);
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-color);
`,[f(`scrollbar`,`
 max-height: var(--n-height);
 `),f(`virtual-list`,`
 max-height: var(--n-height);
 `),f(`base-select-option`,`
 min-height: var(--n-option-height);
 font-size: var(--n-option-font-size);
 display: flex;
 align-items: center;
 `,[s(`content`,`
 z-index: 1;
 white-space: nowrap;
 text-overflow: ellipsis;
 overflow: hidden;
 `)]),f(`base-select-group-header`,`
 min-height: var(--n-option-height);
 font-size: .93em;
 display: flex;
 align-items: center;
 `),f(`base-select-menu-option-wrapper`,`
 position: relative;
 width: 100%;
 `),s(`loading, empty`,`
 display: flex;
 padding: 12px 32px;
 flex: 1;
 justify-content: center;
 `),s(`loading`,`
 color: var(--n-loading-color);
 font-size: var(--n-loading-size);
 `),s(`header`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),s(`action`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-top: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),f(`base-select-group-header`,`
 position: relative;
 cursor: default;
 padding: var(--n-option-padding);
 color: var(--n-group-header-text-color);
 `),f(`base-select-option`,`
 cursor: pointer;
 position: relative;
 padding: var(--n-option-padding);
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 box-sizing: border-box;
 color: var(--n-option-text-color);
 opacity: 1;
 `,[c(`show-checkmark`,`
 padding-right: calc(var(--n-option-padding-right) + 20px);
 `),d(`&::before`,`
 content: "";
 position: absolute;
 left: 4px;
 right: 4px;
 top: 0;
 bottom: 0;
 border-radius: var(--n-border-radius);
 transition: background-color .3s var(--n-bezier);
 `),d(`&:active`,`
 color: var(--n-option-text-color-pressed);
 `),c(`grouped`,`
 padding-left: calc(var(--n-option-padding-left) * 1.5);
 `),c(`pending`,[d(`&::before`,`
 background-color: var(--n-option-color-pending);
 `)]),c(`selected`,`
 color: var(--n-option-text-color-active);
 `,[d(`&::before`,`
 background-color: var(--n-option-color-active);
 `),c(`pending`,[d(`&::before`,`
 background-color: var(--n-option-color-active-pending);
 `)])]),c(`disabled`,`
 cursor: not-allowed;
 `,[u(`selected`,`
 color: var(--n-option-text-color-disabled);
 `),c(`selected`,`
 opacity: var(--n-option-opacity-disabled);
 `)]),s(`check`,`
 font-size: 16px;
 position: absolute;
 right: calc(var(--n-option-padding-right) - 4px);
 top: calc(50% - 7px);
 color: var(--n-option-check-color);
 transition: color .3s var(--n-bezier);
 `,[Bt({enterScale:`0.5`})])])]),Ht=L({name:`InternalSelectMenu`,props:Object.assign(Object.assign({},p.props),{clsPrefix:{type:String,required:!0},scrollable:{type:Boolean,default:!0},treeMate:{type:Object,required:!0},multiple:Boolean,size:{type:String,default:`medium`},value:{type:[String,Number,Array],default:null},autoPending:Boolean,virtualScroll:{type:Boolean,default:!0},show:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},loading:Boolean,focusable:Boolean,renderLabel:Function,renderOption:Function,nodeProps:Function,showCheckmark:{type:Boolean,default:!0},onMousedown:Function,onScroll:Function,onFocus:Function,onBlur:Function,onKeyup:Function,onKeydown:Function,onTabOut:Function,onMouseenter:Function,onMouseleave:Function,onResize:Function,resetMenuOnOptionsChange:{type:Boolean,default:!0},inlineThemeDisabled:Boolean,scrollbarProps:Object,onToggle:Function}),setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:n,mergedComponentPropsRef:r}=te(e),a=j(`InternalSelectMenu`,n,t),s=p(`InternalSelectMenu`,`-internal-select-menu`,Vt,Ce,e,m(e,`clsPrefix`)),c=o(null),l=o(null),u=o(null),d=T(()=>e.treeMate.getFlattenedNodes()),f=T(()=>gt(d.value)),g=o(null);function _(){let{treeMate:t}=e,n=null,{value:r}=e;r===null?n=t.getFirstAvailableNode():(n=e.multiple?t.getNode((r||[])[(r||[]).length-1]):t.getNode(r),(!n||n.disabled)&&(n=t.getFirstAvailableNode())),V(n||null)}function v(){let{value:t}=g;t&&!e.treeMate.getNode(t.key)&&(g.value=null)}let y;i(()=>e.show,t=>{t?y=i(()=>e.treeMate,()=>{e.resetMenuOnOptionsChange?(e.autoPending?_():v(),I(H)):v()},{immediate:!0}):y?.()},{immediate:!0}),D(()=>{y?.()});let b=T(()=>de(s.value.self[h(`optionHeight`,e.size)])),x=T(()=>ve(s.value.self[h(`padding`,e.size)])),S=T(()=>e.multiple&&Array.isArray(e.value)?new Set(e.value):new Set),C=T(()=>{let e=d.value;return e&&e.length===0}),E=T(()=>r?.value?.Select?.renderEmpty);function O(t){let{onToggle:n}=e;n&&n(t)}function k(t){let{onScroll:n}=e;n&&n(t)}function A(e){var t;(t=u.value)==null||t.sync(),k(e)}function ee(){var e;(e=u.value)==null||e.sync()}function M(){let{value:e}=g;return e||null}function N(e,t){t.disabled||V(t,!1)}function P(e,t){t.disabled||O(t)}function F(t){var n;ce(t,`action`)||(n=e.onKeyup)==null||n.call(e,t)}function L(t){var n;ce(t,`action`)||(n=e.onKeydown)==null||n.call(e,t)}function ne(t){var n;(n=e.onMousedown)==null||n.call(e,t),!e.focusable&&t.preventDefault()}function R(){let{value:e}=g;e&&V(e.getNext({loop:!0}),!0)}function B(){let{value:e}=g;e&&V(e.getPrev({loop:!0}),!0)}function V(e,t=!1){g.value=e,t&&H()}function H(){var t,n;let r=g.value;if(!r)return;let i=f.value(r.key);i!==null&&(e.virtualScroll?(t=l.value)==null||t.scrollTo({index:i}):(n=u.value)==null||n.scrollTo({index:i,elSize:b.value}))}function U(t){var n;c.value?.contains(t.target)&&((n=e.onFocus)==null||n.call(e,t))}function G(t){var n;c.value?.contains(t.relatedTarget)||(n=e.onBlur)==null||n.call(e,t)}re(W,{handleOptionMouseEnter:N,handleOptionClick:P,valueSetRef:S,pendingTmNodeRef:g,nodePropsRef:m(e,`nodeProps`),showCheckmarkRef:m(e,`showCheckmark`),multipleRef:m(e,`multiple`),valueRef:m(e,`value`),renderLabelRef:m(e,`renderLabel`),renderOptionRef:m(e,`renderOption`),labelFieldRef:m(e,`labelField`),valueFieldRef:m(e,`valueField`)}),re(se,c),z(()=>{let{value:e}=u;e&&e.sync()});let K=T(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{height:r,borderRadius:i,color:a,groupHeaderTextColor:o,actionDividerColor:c,optionTextColorPressed:l,optionTextColor:u,optionTextColorDisabled:d,optionTextColorActive:f,optionOpacityDisabled:p,optionCheckColor:m,actionTextColor:g,optionColorPending:_,optionColorActive:v,loadingColor:y,loadingSize:b,optionColorActivePending:x,[h(`optionFontSize`,t)]:S,[h(`optionHeight`,t)]:C,[h(`optionPadding`,t)]:w}}=s.value;return{"--n-height":r,"--n-action-divider-color":c,"--n-action-text-color":g,"--n-bezier":n,"--n-border-radius":i,"--n-color":a,"--n-option-font-size":S,"--n-group-header-text-color":o,"--n-option-check-color":m,"--n-option-color-pending":_,"--n-option-color-active":v,"--n-option-color-active-pending":x,"--n-option-height":C,"--n-option-opacity-disabled":p,"--n-option-text-color":u,"--n-option-text-color-active":f,"--n-option-text-color-disabled":d,"--n-option-text-color-pressed":l,"--n-option-padding":w,"--n-option-padding-left":ve(w,`left`),"--n-option-padding-right":ve(w,`right`),"--n-loading-color":y,"--n-loading-size":b}}),{inlineThemeDisabled:q}=e,ie=q?w(`internal-select-menu`,T(()=>e.size[0]),K,e):void 0,ae={selfRef:c,next:R,prev:B,getPendingTmNode:M};return Be(c,e.onResize),Object.assign({mergedTheme:s,mergedClsPrefix:t,rtlEnabled:a,virtualListRef:l,scrollbarRef:u,itemSize:b,padding:x,flattenedNodes:d,empty:C,mergedRenderEmpty:E,virtualListContainer(){let{value:e}=l;return e?.listElRef},virtualListContent(){let{value:e}=l;return e?.itemsElRef},doScroll:k,handleFocusin:U,handleFocusout:G,handleKeyUp:F,handleKeyDown:L,handleMouseDown:ne,handleVirtualListResize:ee,handleVirtualListScroll:A,cssVars:q?void 0:K,themeClass:ie?.themeClass,onRender:ie?.onRender},ae)},render(){let{$slots:e,virtualScroll:t,clsPrefix:n,mergedTheme:r,themeClass:i,onRender:a}=this;return a?.(),N(`div`,{ref:`selfRef`,tabindex:this.focusable?0:-1,class:[`${n}-base-select-menu`,`${n}-base-select-menu--${this.size}-size`,this.rtlEnabled&&`${n}-base-select-menu--rtl`,i,this.multiple&&`${n}-base-select-menu--multiple`],style:this.cssVars,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onKeyup:this.handleKeyUp,onKeydown:this.handleKeyDown,onMousedown:this.handleMouseDown,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},O(e.header,e=>e&&N(`div`,{class:`${n}-base-select-menu__header`,"data-header":!0,key:`header`},e)),this.loading?N(`div`,{class:`${n}-base-select-menu__loading`},N(k,{clsPrefix:n,strokeWidth:20})):this.empty?N(`div`,{class:`${n}-base-select-menu__empty`,"data-empty":!0},F(e.empty,()=>[this.mergedRenderEmpty?.call(this)||N(xe,{theme:r.peers.Empty,themeOverrides:r.peerOverrides.Empty,size:this.size})])):N(he,Object.assign({ref:`scrollbarRef`,theme:r.peers.Scrollbar,themeOverrides:r.peerOverrides.Scrollbar,scrollable:this.scrollable,container:t?this.virtualListContainer:void 0,content:t?this.virtualListContent:void 0,onScroll:t?void 0:this.doScroll},this.scrollbarProps),{default:()=>t?N(Le,{ref:`virtualListRef`,class:`${n}-virtual-list`,items:this.flattenedNodes,itemSize:this.itemSize,showScrollbar:!1,paddingTop:this.padding.top,paddingBottom:this.padding.bottom,onResize:this.handleVirtualListResize,onScroll:this.handleVirtualListScroll,itemResizable:!0},{default:({item:e})=>e.isGroup?N(Ft,{key:e.key,clsPrefix:n,tmNode:e}):e.ignored?null:N(Lt,{clsPrefix:n,key:e.key,tmNode:e})}):N(`div`,{class:`${n}-base-select-menu-option-wrapper`,style:{paddingTop:this.padding.top,paddingBottom:this.padding.bottom}},this.flattenedNodes.map(e=>e.isGroup?N(Ft,{key:e.key,clsPrefix:n,tmNode:e}):N(Lt,{clsPrefix:n,key:e.key,tmNode:e})))}),O(e.action,e=>e&&[N(`div`,{class:`${n}-base-select-menu__action`,"data-action":!0,key:`action`},e),N($e,{onFocus:this.onTabOut,key:`focus-detector`})]))}}),Ut=L({name:`InternalSelectionSuffix`,props:{clsPrefix:{type:String,required:!0},showArrow:{type:Boolean,default:void 0},showClear:{type:Boolean,default:void 0},loading:{type:Boolean,default:!1},onClear:Function},setup(e,{slots:t}){return()=>{let{clsPrefix:n}=e;return N(k,{clsPrefix:n,class:`${n}-base-suffix`,strokeWidth:24,scale:.85,show:e.loading},{default:()=>e.showArrow?N(Qe,{clsPrefix:n,show:e.showClear,onClear:e.onClear},{placeholder:()=>N(r,{clsPrefix:n,class:`${n}-base-suffix__arrow`},{default:()=>F(t.default,()=>[N(qe,null)])})}):null})}}}),Wt=d([f(`base-selection`,`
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
 `,[f(`base-loading`,`
 color: var(--n-loading-color);
 `),f(`base-selection-tags`,`min-height: var(--n-height);`),s(`border, state-border`,`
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
 `),s(`state-border`,`
 z-index: 1;
 border-color: #0000;
 `),f(`base-suffix`,`
 cursor: pointer;
 position: absolute;
 top: 50%;
 transform: translateY(-50%);
 right: 10px;
 `,[s(`arrow`,`
 font-size: var(--n-arrow-size);
 color: var(--n-arrow-color);
 transition: color .3s var(--n-bezier);
 `)]),f(`base-selection-overlay`,`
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
 `,[s(`wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),f(`base-selection-placeholder`,`
 color: var(--n-placeholder-color);
 `,[s(`inner`,`
 max-width: 100%;
 overflow: hidden;
 `)]),f(`base-selection-tags`,`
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
 `),f(`base-selection-label`,`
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
 `,[f(`base-selection-input`,`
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
 `,[s(`content`,`
 text-overflow: ellipsis;
 overflow: hidden;
 white-space: nowrap; 
 `)]),s(`render-label`,`
 color: var(--n-text-color);
 `)]),u(`disabled`,[d(`&:hover`,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-hover);
 border: var(--n-border-hover);
 `)]),c(`focus`,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-focus);
 border: var(--n-border-focus);
 `)]),c(`active`,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-active);
 border: var(--n-border-active);
 `),f(`base-selection-label`,`background-color: var(--n-color-active);`),f(`base-selection-tags`,`background-color: var(--n-color-active);`)])]),c(`disabled`,`cursor: not-allowed;`,[s(`arrow`,`
 color: var(--n-arrow-color-disabled);
 `),f(`base-selection-label`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[f(`base-selection-input`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 `),s(`render-label`,`
 color: var(--n-text-color-disabled);
 `)]),f(`base-selection-tags`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `),f(`base-selection-placeholder`,`
 cursor: not-allowed;
 color: var(--n-placeholder-color-disabled);
 `)]),f(`base-selection-input-tag`,`
 height: calc(var(--n-height) - 6px);
 line-height: calc(var(--n-height) - 6px);
 outline: none;
 display: none;
 position: relative;
 margin-bottom: 3px;
 max-width: 100%;
 vertical-align: bottom;
 `,[s(`input`,`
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
 `),s(`mirror`,`
 position: absolute;
 left: 0;
 top: 0;
 white-space: pre;
 visibility: hidden;
 user-select: none;
 -webkit-user-select: none;
 opacity: 0;
 `)]),[`warning`,`error`].map(e=>c(`${e}-status`,[s(`state-border`,`border: var(--n-border-${e});`),u(`disabled`,[d(`&:hover`,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-hover-${e});
 border: var(--n-border-hover-${e});
 `)]),c(`active`,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-active-${e});
 border: var(--n-border-active-${e});
 `),f(`base-selection-label`,`background-color: var(--n-color-active-${e});`),f(`base-selection-tags`,`background-color: var(--n-color-active-${e});`)]),c(`focus`,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),f(`base-selection-popover`,`
 margin-bottom: -3px;
 display: flex;
 flex-wrap: wrap;
 margin-right: -8px;
 `),f(`base-selection-tag-wrapper`,`
 max-width: 100%;
 display: inline-flex;
 padding: 0 7px 3px 0;
 `,[d(`&:last-child`,`padding-right: 0;`),f(`tag`,`
 font-size: 14px;
 max-width: 100%;
 `,[s(`content`,`
 line-height: 1.25;
 text-overflow: ellipsis;
 overflow: hidden;
 `)])])]),Gt=L({name:`InternalSelection`,props:Object.assign(Object.assign({},p.props),{clsPrefix:{type:String,required:!0},bordered:{type:Boolean,default:void 0},active:Boolean,pattern:{type:String,default:``},placeholder:String,selectedOption:{type:Object,default:null},selectedOptions:{type:Array,default:null},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},multiple:Boolean,filterable:Boolean,clearable:Boolean,disabled:Boolean,size:{type:String,default:`medium`},loading:Boolean,autofocus:Boolean,showArrow:{type:Boolean,default:!0},inputProps:Object,focused:Boolean,renderTag:Function,onKeydown:Function,onClick:Function,onBlur:Function,onFocus:Function,onDeleteOption:Function,maxTagCount:[String,Number],ellipsisTagPopoverProps:Object,onClear:Function,onPatternInput:Function,onPatternFocus:Function,onPatternBlur:Function,renderLabel:Function,status:String,inlineThemeDisabled:Boolean,ignoreComposition:{type:Boolean,default:!0},onResize:Function}),setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:r}=te(e),a=j(`InternalSelection`,r,t),s=o(null),c=o(null),l=o(null),u=o(null),d=o(null),f=o(null),g=o(null),_=o(null),v=o(null),y=o(null),b=o(!1),x=o(!1),S=o(!1),C=p(`InternalSelection`,`-internal-selection`,Wt,Ee,e,m(e,`clsPrefix`)),E=T(()=>e.clearable&&!e.disabled&&(S.value||e.active)),D=T(()=>e.selectedOption?e.renderTag?e.renderTag({option:e.selectedOption,handleClose:()=>{}}):e.renderLabel?e.renderLabel(e.selectedOption,!0):we(e.selectedOption[e.labelField],e.selectedOption,!0):e.placeholder),O=T(()=>{let t=e.selectedOption;if(t)return t[e.labelField]}),k=T(()=>e.multiple?!!(Array.isArray(e.selectedOptions)&&e.selectedOptions.length):e.selectedOption!==null);function A(){var t;let{value:n}=s;if(n){let{value:r}=c;r&&(r.style.width=`${n.offsetWidth}px`,e.maxTagCount!==`responsive`&&((t=v.value)==null||t.sync({showAllItemsBeforeCalculate:!1})))}}function ee(){let{value:e}=y;e&&(e.style.display=`none`)}function M(){let{value:e}=y;e&&(e.style.display=`inline-block`)}i(m(e,`active`),e=>{e||ee()}),i(m(e,`pattern`),()=>{e.multiple&&I(A)});function N(t){let{onFocus:n}=e;n&&n(t)}function P(t){let{onBlur:n}=e;n&&n(t)}function F(t){let{onDeleteOption:n}=e;n&&n(t)}function L(t){let{onClear:n}=e;n&&n(t)}function ne(t){let{onPatternInput:n}=e;n&&n(t)}function R(e){(!e.relatedTarget||!l.value?.contains(e.relatedTarget))&&N(e)}function B(e){l.value?.contains(e.relatedTarget)||P(e)}function V(e){L(e)}function H(){S.value=!0}function re(){S.value=!1}function U(t){!e.active||!e.filterable||t.target!==c.value&&t.preventDefault()}function W(e){F(e)}let G=o(!1);function K(t){if(t.key===`Backspace`&&!G.value&&!e.pattern.length){let{selectedOptions:t}=e;t?.length&&W(t[t.length-1])}}let q=null;function ie(t){let{value:n}=s;n&&(n.textContent=t.target.value,A()),e.ignoreComposition&&G.value?q=t:ne(t)}function ae(){G.value=!0}function J(){G.value=!1,e.ignoreComposition&&ne(q),q=null}function oe(t){var n;x.value=!0,(n=e.onPatternFocus)==null||n.call(e,t)}function Y(t){var n;x.value=!1,(n=e.onPatternBlur)==null||n.call(e,t)}function X(){var t,n;if(e.filterable)x.value=!1,(t=f.value)==null||t.blur(),(n=c.value)==null||n.blur();else if(e.multiple){let{value:e}=u;e?.blur()}else{let{value:e}=d;e?.blur()}}function se(){var t,n,r;e.filterable?(x.value=!1,(t=f.value)==null||t.focus()):e.multiple?(n=u.value)==null||n.focus():(r=d.value)==null||r.focus()}function ce(){let{value:e}=c;e&&(M(),e.focus())}function le(){let{value:e}=c;e&&e.blur()}function Z(e){let{value:t}=g;t&&t.setTextContent(`+${e}`)}function ue(){let{value:e}=_;return e}function de(){return c.value}let fe=null;function pe(){fe!==null&&window.clearTimeout(fe)}function me(){e.active||(pe(),fe=window.setTimeout(()=>{k.value&&(b.value=!0)},100))}function he(){pe()}function ge(e){e||(pe(),b.value=!1)}i(k,e=>{e||(b.value=!1)}),z(()=>{n(()=>{let t=f.value;t&&(e.disabled?t.removeAttribute(`tabindex`):t.tabIndex=x.value?-1:0)})}),Be(l,e.onResize);let{inlineThemeDisabled:_e}=e,Q=T(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{fontWeight:r,borderRadius:i,color:a,placeholderColor:o,textColor:s,paddingSingle:c,paddingMultiple:l,caretColor:u,colorDisabled:d,textColorDisabled:f,placeholderColorDisabled:p,colorActive:m,boxShadowFocus:g,boxShadowActive:_,boxShadowHover:v,border:y,borderFocus:b,borderHover:x,borderActive:S,arrowColor:w,arrowColorDisabled:T,loadingColor:E,colorActiveWarning:D,boxShadowFocusWarning:O,boxShadowActiveWarning:k,boxShadowHoverWarning:A,borderWarning:j,borderFocusWarning:ee,borderHoverWarning:M,borderActiveWarning:N,colorActiveError:te,boxShadowFocusError:P,boxShadowActiveError:F,boxShadowHoverError:I,borderError:L,borderFocusError:ne,borderHoverError:R,borderActiveError:z,clearColor:B,clearColorHover:V,clearColorPressed:H,clearSize:re,arrowSize:U,[h(`height`,t)]:W,[h(`fontSize`,t)]:G}}=C.value,K=ve(c),q=ve(l);return{"--n-bezier":n,"--n-border":y,"--n-border-active":S,"--n-border-focus":b,"--n-border-hover":x,"--n-border-radius":i,"--n-box-shadow-active":_,"--n-box-shadow-focus":g,"--n-box-shadow-hover":v,"--n-caret-color":u,"--n-color":a,"--n-color-active":m,"--n-color-disabled":d,"--n-font-size":G,"--n-height":W,"--n-padding-single-top":K.top,"--n-padding-multiple-top":q.top,"--n-padding-single-right":K.right,"--n-padding-multiple-right":q.right,"--n-padding-single-left":K.left,"--n-padding-multiple-left":q.left,"--n-padding-single-bottom":K.bottom,"--n-padding-multiple-bottom":q.bottom,"--n-placeholder-color":o,"--n-placeholder-color-disabled":p,"--n-text-color":s,"--n-text-color-disabled":f,"--n-arrow-color":w,"--n-arrow-color-disabled":T,"--n-loading-color":E,"--n-color-active-warning":D,"--n-box-shadow-focus-warning":O,"--n-box-shadow-active-warning":k,"--n-box-shadow-hover-warning":A,"--n-border-warning":j,"--n-border-focus-warning":ee,"--n-border-hover-warning":M,"--n-border-active-warning":N,"--n-color-active-error":te,"--n-box-shadow-focus-error":P,"--n-box-shadow-active-error":F,"--n-box-shadow-hover-error":I,"--n-border-error":L,"--n-border-focus-error":ne,"--n-border-hover-error":R,"--n-border-active-error":z,"--n-clear-size":re,"--n-clear-color":B,"--n-clear-color-hover":V,"--n-clear-color-pressed":H,"--n-arrow-size":U,"--n-font-weight":r}}),ye=_e?w(`internal-selection`,T(()=>e.size[0]),Q,e):void 0;return{mergedTheme:C,mergedClearable:E,mergedClsPrefix:t,rtlEnabled:a,patternInputFocused:x,filterablePlaceholder:D,label:O,selected:k,showTagsPanel:b,isComposing:G,counterRef:g,counterWrapperRef:_,patternInputMirrorRef:s,patternInputRef:c,selfRef:l,multipleElRef:u,singleElRef:d,patternInputWrapperRef:f,overflowRef:v,inputTagElRef:y,handleMouseDown:U,handleFocusin:R,handleClear:V,handleMouseEnter:H,handleMouseLeave:re,handleDeleteOption:W,handlePatternKeyDown:K,handlePatternInputInput:ie,handlePatternInputBlur:Y,handlePatternInputFocus:oe,handleMouseEnterCounter:me,handleMouseLeaveCounter:he,handleFocusout:B,handleCompositionEnd:J,handleCompositionStart:ae,onPopoverUpdateShow:ge,focus:se,focusInput:ce,blur:X,blurInput:le,updateCounter:Z,getCounter:ue,getTail:de,renderLabel:e.renderLabel,cssVars:_e?void 0:Q,themeClass:ye?.themeClass,onRender:ye?.onRender}},render(){let{status:e,multiple:t,size:n,disabled:r,filterable:i,maxTagCount:a,bordered:o,clsPrefix:s,ellipsisTagPopoverProps:c,onRender:l,renderTag:u,renderLabel:d}=this;l?.();let f=a===`responsive`,p=typeof a==`number`,m=f||p,h=N(pe,null,{default:()=>N(Ut,{clsPrefix:s,loading:this.loading,showArrow:this.showArrow,showClear:this.mergedClearable&&this.selected,onClear:this.handleClear},{default:()=>{var e;return(e=this.$slots).arrow?.call(e)}})}),g;if(t){let{labelField:e}=this,t=t=>N(`div`,{class:`${s}-base-selection-tag-wrapper`,key:t.value},u?u({option:t,handleClose:()=>{this.handleDeleteOption(t)}}):N(_e,{size:n,closable:!t.disabled,disabled:r,onClose:()=>{this.handleDeleteOption(t)},internalCloseIsButtonTag:!1,internalCloseFocusable:!1},{default:()=>d?d(t,!0):we(t[e],t,!0)})),o=()=>(p?this.selectedOptions.slice(0,a):this.selectedOptions).map(t),l=i?N(`div`,{class:`${s}-base-selection-input-tag`,ref:`inputTagElRef`,key:`__input-tag__`},N(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,tabindex:-1,disabled:r,value:this.pattern,autofocus:this.autofocus,class:`${s}-base-selection-input-tag__input`,onBlur:this.handlePatternInputBlur,onFocus:this.handlePatternInputFocus,onKeydown:this.handlePatternKeyDown,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),N(`span`,{ref:`patternInputMirrorRef`,class:`${s}-base-selection-input-tag__mirror`},this.pattern)):null,_=f?()=>N(`div`,{class:`${s}-base-selection-tag-wrapper`,ref:`counterWrapperRef`},N(_e,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,onMouseleave:this.handleMouseLeaveCounter,disabled:r})):void 0,v;if(p){let e=this.selectedOptions.length-a;e>0&&(v=N(`div`,{class:`${s}-base-selection-tag-wrapper`,key:`__counter__`},N(_e,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,disabled:r},{default:()=>`+${e}`})))}let y=f?i?N(ze,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,getTail:this.getTail,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:_,tail:()=>l}):N(ze,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:_}):p&&v?o().concat(v):o(),x=m?()=>N(`div`,{class:`${s}-base-selection-popover`},f?o():this.selectedOptions.map(t)):void 0,S=m?Object.assign({show:this.showTagsPanel,trigger:`hover`,overlap:!0,placement:`top`,width:`trigger`,onUpdateShow:this.onPopoverUpdateShow,theme:this.mergedTheme.peers.Popover,themeOverrides:this.mergedTheme.peerOverrides.Popover},c):null,C=!this.selected&&(!this.active||!this.pattern&&!this.isComposing)?N(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`},N(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):null,w=i?N(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-tags`},y,f?null:l,h):N(`div`,{ref:`multipleElRef`,class:`${s}-base-selection-tags`,tabindex:r?void 0:0},y,h);g=N(b,null,m?N(Y,Object.assign({},S,{scrollable:!0,style:`max-height: calc(var(--v-target-height) * 6.6);`}),{trigger:()=>w,default:x}):w,C)}else if(i){let e=this.pattern||this.isComposing,t=this.active?!e:!this.selected,n=!this.active&&this.selected;g=N(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-label`,title:this.patternInputFocused?void 0:We(this.label)},N(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,class:`${s}-base-selection-input`,value:this.active?this.pattern:``,placeholder:``,readonly:r,disabled:r,tabindex:-1,autofocus:this.autofocus,onFocus:this.handlePatternInputFocus,onBlur:this.handlePatternInputBlur,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),n?N(`div`,{class:`${s}-base-selection-label__render-label ${s}-base-selection-overlay`,key:`input`},N(`div`,{class:`${s}-base-selection-overlay__wrapper`},u?u({option:this.selectedOption,handleClose:()=>{}}):d?d(this.selectedOption,!0):we(this.label,this.selectedOption,!0))):null,t?N(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},N(`div`,{class:`${s}-base-selection-overlay__wrapper`},this.filterablePlaceholder)):null,h)}else g=N(`div`,{ref:`singleElRef`,class:`${s}-base-selection-label`,tabindex:this.disabled?void 0:0},this.label===void 0?N(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},N(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):N(`div`,{class:`${s}-base-selection-input`,title:We(this.label),key:`input`},N(`div`,{class:`${s}-base-selection-input__content`},u?u({option:this.selectedOption,handleClose:()=>{}}):d?d(this.selectedOption,!0):we(this.label,this.selectedOption,!0))),h);return N(`div`,{ref:`selfRef`,class:[`${s}-base-selection`,this.rtlEnabled&&`${s}-base-selection--rtl`,this.themeClass,e&&`${s}-base-selection--${e}-status`,{[`${s}-base-selection--active`]:this.active,[`${s}-base-selection--selected`]:this.selected||this.active&&this.pattern,[`${s}-base-selection--disabled`]:this.disabled,[`${s}-base-selection--multiple`]:this.multiple,[`${s}-base-selection--focus`]:this.focused}],style:this.cssVars,onClick:this.onClick,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onKeydown:this.onKeydown,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onMousedown:this.handleMouseDown},g,o?N(`div`,{class:`${s}-base-selection__border`}):null,o?N(`div`,{class:`${s}-base-selection__state-border`}):null)}}),Kt=H(`n-input`),qt=f(`input`,`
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
`,[s(`input, textarea`,`
 overflow: hidden;
 flex-grow: 1;
 position: relative;
 `),s(`input-el, textarea-el, input-mirror, textarea-mirror, separator, placeholder`,`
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
 `),s(`input-el, textarea-el`,`
 -webkit-appearance: none;
 scrollbar-width: none;
 width: 100%;
 min-width: 0;
 text-decoration-color: var(--n-text-decoration-color);
 color: var(--n-text-color);
 caret-color: var(--n-caret-color);
 background-color: transparent;
 `,[d(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `),d(`&::placeholder`,`
 color: #0000;
 -webkit-text-fill-color: transparent !important;
 `),d(`&:-webkit-autofill ~`,[s(`placeholder`,`display: none;`)])]),c(`round`,[u(`textarea`,`border-radius: calc(var(--n-height) / 2);`)]),s(`placeholder`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 overflow: hidden;
 color: var(--n-placeholder-color);
 `,[d(`span`,`
 width: 100%;
 display: inline-block;
 `)]),c(`textarea`,[s(`placeholder`,`overflow: visible;`)]),u(`autosize`,`width: 100%;`),c(`autosize`,[s(`textarea-el, input-el`,`
 position: absolute;
 top: 0;
 left: 0;
 height: 100%;
 `)]),f(`input-wrapper`,`
 overflow: hidden;
 display: inline-flex;
 flex-grow: 1;
 position: relative;
 padding-left: var(--n-padding-left);
 padding-right: var(--n-padding-right);
 `),s(`input-mirror`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre;
 pointer-events: none;
 `),s(`input-el`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 `,[d(`&[type=password]::-ms-reveal`,`display: none;`),d(`+`,[s(`placeholder`,`
 display: flex;
 align-items: center; 
 `)])]),u(`textarea`,[s(`placeholder`,`white-space: nowrap;`)]),s(`eye`,`
 display: flex;
 align-items: center;
 justify-content: center;
 transition: color .3s var(--n-bezier);
 `),c(`textarea`,`width: 100%;`,[f(`input-word-count`,`
 position: absolute;
 right: var(--n-padding-right);
 bottom: var(--n-padding-vertical);
 `),c(`resizable`,[f(`input-wrapper`,`
 resize: vertical;
 min-height: var(--n-height);
 `)]),s(`textarea-el, textarea-mirror, placeholder`,`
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
 `),s(`textarea-mirror`,`
 width: 100%;
 pointer-events: none;
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre-wrap;
 overflow-wrap: break-word;
 `)]),c(`pair`,[s(`input-el, placeholder`,`text-align: center;`),s(`separator`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 white-space: nowrap;
 `,[f(`icon`,`
 color: var(--n-icon-color);
 `),f(`base-icon`,`
 color: var(--n-icon-color);
 `)])]),c(`disabled`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[s(`border`,`border: var(--n-border-disabled);`),s(`input-el, textarea-el`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 text-decoration-color: var(--n-text-color-disabled);
 `),s(`placeholder`,`color: var(--n-placeholder-color-disabled);`),s(`separator`,`color: var(--n-text-color-disabled);`,[f(`icon`,`
 color: var(--n-icon-color-disabled);
 `),f(`base-icon`,`
 color: var(--n-icon-color-disabled);
 `)]),f(`input-word-count`,`
 color: var(--n-count-text-color-disabled);
 `),s(`suffix, prefix`,`color: var(--n-text-color-disabled);`,[f(`icon`,`
 color: var(--n-icon-color-disabled);
 `),f(`internal-icon`,`
 color: var(--n-icon-color-disabled);
 `)])]),u(`disabled`,[s(`eye`,`
 color: var(--n-icon-color);
 cursor: pointer;
 `,[d(`&:hover`,`
 color: var(--n-icon-color-hover);
 `),d(`&:active`,`
 color: var(--n-icon-color-pressed);
 `)]),d(`&:hover`,[s(`state-border`,`border: var(--n-border-hover);`)]),c(`focus`,`background-color: var(--n-color-focus);`,[s(`state-border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),s(`border, state-border`,`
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
 `),s(`state-border`,`
 border-color: #0000;
 z-index: 1;
 `),s(`prefix`,`margin-right: 4px;`),s(`suffix`,`
 margin-left: 4px;
 `),s(`suffix, prefix`,`
 transition: color .3s var(--n-bezier);
 flex-wrap: nowrap;
 flex-shrink: 0;
 line-height: var(--n-height);
 white-space: nowrap;
 display: inline-flex;
 align-items: center;
 justify-content: center;
 color: var(--n-suffix-text-color);
 `,[f(`base-loading`,`
 font-size: var(--n-icon-size);
 margin: 0 2px;
 color: var(--n-loading-color);
 `),f(`base-clear`,`
 font-size: var(--n-icon-size);
 `,[s(`placeholder`,[f(`base-icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)])]),d(`>`,[f(`icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)]),f(`base-icon`,`
 font-size: var(--n-icon-size);
 `)]),f(`input-word-count`,`
 pointer-events: none;
 line-height: 1.5;
 font-size: .85em;
 color: var(--n-count-text-color);
 transition: color .3s var(--n-bezier);
 margin-left: 4px;
 font-variant: tabular-nums;
 `),[`warning`,`error`].map(e=>c(`${e}-status`,[u(`disabled`,[f(`base-loading`,`
 color: var(--n-loading-color-${e})
 `),s(`input-el, textarea-el`,`
 caret-color: var(--n-caret-color-${e});
 `),s(`state-border`,`
 border: var(--n-border-${e});
 `),d(`&:hover`,[s(`state-border`,`
 border: var(--n-border-hover-${e});
 `)]),d(`&:focus`,`
 background-color: var(--n-color-focus-${e});
 `,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)]),c(`focus`,`
 background-color: var(--n-color-focus-${e});
 `,[s(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),Jt=f(`input`,[c(`disabled`,[s(`input-el, textarea-el`,`
 -webkit-text-fill-color: var(--n-text-color-disabled);
 `)])]);function Yt(e){let t=0;for(let n of e)t++;return t}function Xt(e){return e===``||e==null}function Zt(e){let t=o(null);function n(){let{value:n}=e;if(!n?.focus){a();return}let{selectionStart:r,selectionEnd:i,value:o}=n;if(r==null||i==null){a();return}t.value={start:r,end:i,beforeText:o.slice(0,r),afterText:o.slice(i)}}function r(){var n;let{value:r}=t,{value:i}=e;if(!r||!i)return;let{value:a}=i,{start:o,beforeText:s,afterText:c}=r,l=a.length;if(a.endsWith(c))l=a.length-c.length;else if(a.startsWith(s))l=s.length;else{let e=s[o-1],t=a.indexOf(e,o-1);t!==-1&&(l=t+1)}(n=i.setSelectionRange)==null||n.call(i,l,l)}function a(){t.value=null}return i(e,a),{recordCursor:n,restoreCursor:r}}var Qt=L({name:`InputWordCount`,setup(e,{slots:t}){let{mergedValueRef:n,maxlengthRef:r,mergedClsPrefixRef:i,countGraphemesRef:a}=R(Kt),o=T(()=>{let{value:e}=n;return e===null||Array.isArray(e)?0:(a.value||Yt)(e)});return()=>{let{value:e}=r,{value:a}=n;return N(`span`,{class:`${i.value}-input-word-count`},A(t.default,{value:a===null||Array.isArray(a)?``:a},()=>[e===void 0?o.value:`${o.value} / ${e}`]))}}}),$t=Object.assign(Object.assign({},p.props),{bordered:{type:Boolean,default:void 0},type:{type:String,default:`text`},placeholder:[Array,String],defaultValue:{type:[String,Array],default:null},value:[String,Array],disabled:{type:Boolean,default:void 0},size:String,rows:{type:[Number,String],default:3},round:Boolean,minlength:[String,Number],maxlength:[String,Number],clearable:Boolean,autosize:{type:[Boolean,Object],default:!1},pair:Boolean,separator:String,readonly:{type:[String,Boolean],default:!1},passivelyActivated:Boolean,showPasswordOn:String,stateful:{type:Boolean,default:!0},autofocus:Boolean,inputProps:Object,resizable:{type:Boolean,default:!0},showCount:Boolean,loading:{type:Boolean,default:void 0},allowInput:Function,renderCount:Function,onMousedown:Function,onKeydown:Function,onKeyup:[Function,Array],onInput:[Function,Array],onFocus:[Function,Array],onBlur:[Function,Array],onClick:[Function,Array],onChange:[Function,Array],onClear:[Function,Array],countGraphemes:Function,status:String,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],textDecoration:[String,Array],attrSize:{type:Number,default:20},onInputBlur:[Function,Array],onInputFocus:[Function,Array],onDeactivate:[Function,Array],onActivate:[Function,Array],onWrapperFocus:[Function,Array],onWrapperBlur:[Function,Array],internalDeactivateOnEnter:Boolean,internalForceFocus:Boolean,internalLoadingBeforeSuffix:{type:Boolean,default:!0},showPasswordToggle:Boolean}),en=L({name:`Input`,props:$t,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:r,inlineThemeDisabled:s,mergedRtlRef:c,mergedComponentPropsRef:l}=te(e),u=p(`Input`,`-input`,qt,Se,e,t);S&&ee(`-input-safari`,Jt,t);let d=o(null),f=o(null),g=o(null),_=o(null),v=o(null),y=o(null),b=o(null),x=Zt(b),E=o(null),{localeRef:D}=be(`Input`),O=o(e.defaultValue),k=m(e,`value`),A=ye(k,O),M=ne(e,{mergedSize:t=>{let{size:n}=e;if(n)return n;let{mergedSize:r}=t||{};return r?.value?r.value:l?.value?.Input?.size||`medium`}}),{mergedSizeRef:N,mergedDisabledRef:P,mergedStatusRef:F}=M,L=o(!1),R=o(!1),V=o(!1),H=o(!1),U=null,W=T(()=>{let{placeholder:t,pair:n}=e;return n?Array.isArray(t)?t:t===void 0?[``,``]:[t,t]:t===void 0?[D.value.placeholder]:[t]}),G=T(()=>{let{value:e}=V,{value:t}=A,{value:n}=W;return!e&&(Xt(t)||Array.isArray(t)&&Xt(t[0]))&&n[0]}),K=T(()=>{let{value:e}=V,{value:t}=A,{value:n}=W;return!e&&n[1]&&(Xt(t)||Array.isArray(t)&&Xt(t[1]))}),q=a(()=>e.internalForceFocus||L.value),ie=a(()=>{if(P.value||e.readonly||!e.clearable||!q.value&&!R.value)return!1;let{value:t}=A,{value:n}=q;return e.pair?!!(Array.isArray(t)&&(t[0]||t[1]))&&(R.value||n):!!t&&(R.value||n)}),ae=T(()=>{let{showPasswordOn:t}=e;if(t)return t;if(e.showPasswordToggle)return`click`}),J=o(!1),oe=T(()=>{let{textDecoration:t}=e;return t?Array.isArray(t)?t.map(e=>({textDecoration:e})):[{textDecoration:t}]:[``,``]}),Y=o(void 0),X=()=>{if(e.type===`textarea`){let{autosize:t}=e;if(t&&(Y.value=E.value?.$el?.offsetWidth),!f.value||typeof t==`boolean`)return;let{paddingTop:n,paddingBottom:r,lineHeight:i}=window.getComputedStyle(f.value),a=Number(n.slice(0,-2)),o=Number(r.slice(0,-2)),s=Number(i.slice(0,-2)),{value:c}=g;if(!c)return;if(t.minRows){let e=Math.max(t.minRows,1),n=`${a+o+s*e}px`;c.style.minHeight=n}if(t.maxRows){let e=`${a+o+s*t.maxRows}px`;c.style.maxHeight=e}}},se=T(()=>{let{maxlength:t}=e;return t===void 0?void 0:Number(t)});z(()=>{let{value:e}=A;Array.isArray(e)||Qe(e)});let ce=C().proxy;function le(t,n){let{onUpdateValue:r,"onUpdate:value":i,onInput:a}=e,{nTriggerFormInput:o}=M;r&&B(r,t,n),i&&B(i,t,n),a&&B(a,t,n),O.value=t,o()}function Z(t,n){let{onChange:r}=e,{nTriggerFormChange:i}=M;r&&B(r,t,n),O.value=t,i()}function ue(t){let{onBlur:n}=e,{nTriggerFormBlur:r}=M;n&&B(n,t),r()}function de(t){let{onFocus:n}=e,{nTriggerFormFocus:r}=M;n&&B(n,t),r()}function pe(t){let{onClear:n}=e;n&&B(n,t)}function he(t){let{onInputBlur:n}=e;n&&B(n,t)}function ge(t){let{onInputFocus:n}=e;n&&B(n,t)}function _e(){let{onDeactivate:t}=e;t&&B(t)}function Q(){let{onActivate:t}=e;t&&B(t)}function xe(t){let{onClick:n}=e;n&&B(n,t)}function Ce(t){let{onWrapperFocus:n}=e;n&&B(n,t)}function we(t){let{onWrapperBlur:n}=e;n&&B(n,t)}function Te(){V.value=!0}function Ee(e){V.value=!1,e.target===y.value?De(e,1):De(e,0)}function De(t,n=0,r=`input`){let i=t.target.value;if(Qe(i),t instanceof InputEvent&&!t.isComposing&&(V.value=!1),e.type===`textarea`){let{value:e}=E;e&&e.syncUnifiedContainer()}if(U=i,V.value)return;x.recordCursor();let a=Oe(i);if(a)if(!e.pair)r===`input`?le(i,{source:n}):Z(i,{source:n});else{let{value:e}=A;e=Array.isArray(e)?[e[0],e[1]]:[``,``],e[n]=i,r===`input`?le(e,{source:n}):Z(e,{source:n})}ce.$forceUpdate(),a||I(x.restoreCursor)}function Oe(t){let{countGraphemes:n,maxlength:r,minlength:i}=e;if(n){let e;if(r!==void 0&&(e===void 0&&(e=n(t)),e>Number(r))||i!==void 0&&(e===void 0&&(e=n(t)),e<Number(r)))return!1}let{allowInput:a}=e;return typeof a!=`function`||a(t)}function ke(e){he(e),e.relatedTarget===d.value&&_e(),(e.relatedTarget===null||e.relatedTarget!==v.value&&e.relatedTarget!==y.value&&e.relatedTarget!==f.value)&&(H.value=!1),Ne(e,`blur`),b.value=null}function Ae(e,t){ge(e),L.value=!0,H.value=!0,Q(),Ne(e,`focus`),t===0?b.value=v.value:t===1?b.value=y.value:t===2&&(b.value=f.value)}function je(t){e.passivelyActivated&&(we(t),Ne(t,`blur`))}function Me(t){e.passivelyActivated&&(L.value=!0,Ce(t),Ne(t,`focus`))}function Ne(e,t){e.relatedTarget!==null&&(e.relatedTarget===v.value||e.relatedTarget===y.value||e.relatedTarget===f.value||e.relatedTarget===d.value)||(t===`focus`?(de(e),L.value=!0):t===`blur`&&(ue(e),L.value=!1))}function Pe(e,t){De(e,t,`change`)}function Fe(e){xe(e)}function Ie(e){pe(e),Le()}function Le(){e.pair?(le([``,``],{source:`clear`}),Z([``,``],{source:`clear`})):(le(``,{source:`clear`}),Z(``,{source:`clear`}))}function $(t){let{onMousedown:n}=e;n&&n(t);let{tagName:r}=t.target;if(r!==`INPUT`&&r!==`TEXTAREA`){if(e.resizable){let{value:e}=d;if(e){let{left:n,top:r,width:i,height:a}=e.getBoundingClientRect();if(n+i-14<t.clientX&&t.clientX<n+i&&r+a-14<t.clientY&&t.clientY<r+a)return}}t.preventDefault(),L.value||Ke()}}function Re(){var t;R.value=!0,e.type===`textarea`&&((t=E.value)==null||t.handleMouseEnterWrapper())}function ze(){var t;R.value=!1,e.type===`textarea`&&((t=E.value)==null||t.handleMouseLeaveWrapper())}function Be(){P.value||ae.value===`click`&&(J.value=!J.value)}function Ve(e){if(P.value)return;e.preventDefault();let t=e=>{e.preventDefault(),me(`mouseup`,document,t)};if(fe(`mouseup`,document,t),ae.value!==`mousedown`)return;J.value=!0;let n=()=>{J.value=!1,me(`mouseup`,document,n)};fe(`mouseup`,document,n)}function He(t){e.onKeyup&&B(e.onKeyup,t)}function Ue(t){switch(e.onKeydown&&B(e.onKeydown,t),t.key){case`Escape`:Ge();break;case`Enter`:We(t)}}function We(t){var n,r;if(e.passivelyActivated){let{value:i}=H;if(i){e.internalDeactivateOnEnter&&Ge();return}t.preventDefault(),e.type===`textarea`?(n=f.value)==null||n.focus():(r=v.value)==null||r.focus()}}function Ge(){e.passivelyActivated&&(H.value=!1,I(()=>{var e;(e=d.value)==null||e.focus()}))}function Ke(){var t,n,r;P.value||(e.passivelyActivated?(t=d.value)==null||t.focus():((n=f.value)==null||n.focus(),(r=v.value)==null||r.focus()))}function qe(){d.value?.contains(document.activeElement)&&document.activeElement.blur()}function Je(){var e,t;(e=f.value)==null||e.select(),(t=v.value)==null||t.select()}function Ye(){P.value||(f.value?f.value.focus():v.value&&v.value.focus())}function Xe(){let{value:e}=d;e?.contains(document.activeElement)&&e!==document.activeElement&&Ge()}function Ze(t){if(e.type===`textarea`){let{value:e}=f;e?.scrollTo(t)}else{let{value:e}=v;e?.scrollTo(t)}}function Qe(t){let{type:n,pair:r,autosize:i}=e;if(!r&&i)if(n===`textarea`){let{value:e}=g;e&&(e.textContent=`${t??``}\r\n`)}else{let{value:e}=_;e&&(t?e.textContent=t:e.innerHTML=`&nbsp;`)}}function $e(){X()}let et=o({top:`0`});function tt(e){var t;let{scrollTop:n}=e.target;et.value.top=`${-n}px`,(t=E.value)==null||t.syncUnifiedContainer()}let nt=null;n(()=>{let{autosize:t,type:n}=e;t&&n===`textarea`?nt=i(A,e=>{!Array.isArray(e)&&e!==U&&Qe(e)}):nt?.()});let rt=null;n(()=>{e.type===`textarea`?rt=i(A,e=>{var t;!Array.isArray(e)&&e!==U&&((t=E.value)==null||t.syncUnifiedContainer())}):rt?.()}),re(Kt,{mergedValueRef:A,maxlengthRef:se,mergedClsPrefixRef:t,countGraphemesRef:m(e,`countGraphemes`)});let it={wrapperElRef:d,inputElRef:v,textareaElRef:f,isCompositing:V,clear:Le,focus:Ke,blur:qe,select:Je,deactivate:Xe,activate:Ye,scrollTo:Ze},at=j(`Input`,c,t),ot=T(()=>{let{value:e}=N,{common:{cubicBezierEaseInOut:t},self:{color:n,borderRadius:r,textColor:i,caretColor:a,caretColorError:o,caretColorWarning:s,textDecorationColor:c,border:l,borderDisabled:d,borderHover:f,borderFocus:p,placeholderColor:m,placeholderColorDisabled:g,lineHeightTextarea:_,colorDisabled:v,colorFocus:y,textColorDisabled:b,boxShadowFocus:x,iconSize:S,colorFocusWarning:C,boxShadowFocusWarning:w,borderWarning:T,borderFocusWarning:E,borderHoverWarning:D,colorFocusError:O,boxShadowFocusError:k,borderError:A,borderFocusError:j,borderHoverError:ee,clearSize:M,clearColor:te,clearColorHover:P,clearColorPressed:F,iconColor:I,iconColorDisabled:L,suffixTextColor:ne,countTextColor:R,countTextColorDisabled:z,iconColorHover:B,iconColorPressed:V,loadingColor:H,loadingColorError:re,loadingColorWarning:U,fontWeight:W,[h(`padding`,e)]:G,[h(`fontSize`,e)]:K,[h(`height`,e)]:q}}=u.value,{left:ie,right:ae}=ve(G);return{"--n-bezier":t,"--n-count-text-color":R,"--n-count-text-color-disabled":z,"--n-color":n,"--n-font-size":K,"--n-font-weight":W,"--n-border-radius":r,"--n-height":q,"--n-padding-left":ie,"--n-padding-right":ae,"--n-text-color":i,"--n-caret-color":a,"--n-text-decoration-color":c,"--n-border":l,"--n-border-disabled":d,"--n-border-hover":f,"--n-border-focus":p,"--n-placeholder-color":m,"--n-placeholder-color-disabled":g,"--n-icon-size":S,"--n-line-height-textarea":_,"--n-color-disabled":v,"--n-color-focus":y,"--n-text-color-disabled":b,"--n-box-shadow-focus":x,"--n-loading-color":H,"--n-caret-color-warning":s,"--n-color-focus-warning":C,"--n-box-shadow-focus-warning":w,"--n-border-warning":T,"--n-border-focus-warning":E,"--n-border-hover-warning":D,"--n-loading-color-warning":U,"--n-caret-color-error":o,"--n-color-focus-error":O,"--n-box-shadow-focus-error":k,"--n-border-error":A,"--n-border-focus-error":j,"--n-border-hover-error":ee,"--n-loading-color-error":re,"--n-clear-color":te,"--n-clear-size":M,"--n-clear-color-hover":P,"--n-clear-color-pressed":F,"--n-icon-color":I,"--n-icon-color-hover":B,"--n-icon-color-pressed":V,"--n-icon-color-disabled":L,"--n-suffix-text-color":ne}}),st=s?w(`input`,T(()=>{let{value:e}=N;return e[0]}),ot,e):void 0;return Object.assign(Object.assign({},it),{wrapperElRef:d,inputElRef:v,inputMirrorElRef:_,inputEl2Ref:y,textareaElRef:f,textareaMirrorElRef:g,textareaScrollbarInstRef:E,rtlEnabled:at,uncontrolledValue:O,mergedValue:A,passwordVisible:J,mergedPlaceholder:W,showPlaceholder1:G,showPlaceholder2:K,mergedFocus:q,isComposing:V,activated:H,showClearButton:ie,mergedSize:N,mergedDisabled:P,textDecorationStyle:oe,mergedClsPrefix:t,mergedBordered:r,mergedShowPasswordOn:ae,placeholderStyle:et,mergedStatus:F,textAreaScrollContainerWidth:Y,handleTextAreaScroll:tt,handleCompositionStart:Te,handleCompositionEnd:Ee,handleInput:De,handleInputBlur:ke,handleInputFocus:Ae,handleWrapperBlur:je,handleWrapperFocus:Me,handleMouseEnter:Re,handleMouseLeave:ze,handleMouseDown:$,handleChange:Pe,handleClick:Fe,handleClear:Ie,handlePasswordToggleClick:Be,handlePasswordToggleMousedown:Ve,handleWrapperKeydown:Ue,handleWrapperKeyup:He,handleTextAreaMirrorResize:$e,getTextareaScrollContainer:()=>f.value,mergedTheme:u,cssVars:s?void 0:ot,themeClass:st?.themeClass,onRender:st?.onRender})},render(){let{mergedClsPrefix:e,mergedStatus:t,themeClass:n,type:i,countGraphemes:a,onRender:o}=this,s=this.$slots;return o?.(),N(`div`,{ref:`wrapperElRef`,class:[`${e}-input`,`${e}-input--${this.mergedSize}-size`,n,t&&`${e}-input--${t}-status`,{[`${e}-input--rtl`]:this.rtlEnabled,[`${e}-input--disabled`]:this.mergedDisabled,[`${e}-input--textarea`]:i===`textarea`,[`${e}-input--resizable`]:this.resizable&&!this.autosize,[`${e}-input--autosize`]:this.autosize,[`${e}-input--round`]:this.round&&i!==`textarea`,[`${e}-input--pair`]:this.pair,[`${e}-input--focus`]:this.mergedFocus,[`${e}-input--stateful`]:this.stateful}],style:this.cssVars,tabindex:!this.mergedDisabled&&this.passivelyActivated&&!this.activated?0:void 0,onFocus:this.handleWrapperFocus,onBlur:this.handleWrapperBlur,onClick:this.handleClick,onMousedown:this.handleMouseDown,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd,onKeyup:this.handleWrapperKeyup,onKeydown:this.handleWrapperKeydown},N(`div`,{class:`${e}-input-wrapper`},O(s.prefix,t=>t&&N(`div`,{class:`${e}-input__prefix`},t)),i===`textarea`?N(he,{ref:`textareaScrollbarInstRef`,class:`${e}-input__textarea`,container:this.getTextareaScrollContainer,theme:this.theme?.peers?.Scrollbar,themeOverrides:this.themeOverrides?.peers?.Scrollbar,triggerDisplayManually:!0,useUnifiedContainer:!0,internalHoistYRail:!0},{default:()=>{let{textAreaScrollContainerWidth:t}=this,n={width:this.autosize&&t&&`${t}px`};return N(b,null,N(`textarea`,Object.assign({},this.inputProps,{ref:`textareaElRef`,class:[`${e}-input__textarea-el`,this.inputProps?.class],autofocus:this.autofocus,rows:Number(this.rows),placeholder:this.placeholder,value:this.mergedValue,disabled:this.mergedDisabled,maxlength:a?void 0:this.maxlength,minlength:a?void 0:this.minlength,readonly:this.readonly,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,style:[this.textDecorationStyle[0],this.inputProps?.style,n],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,2)},onInput:this.handleInput,onChange:this.handleChange,onScroll:this.handleTextAreaScroll})),this.showPlaceholder1?N(`div`,{class:`${e}-input__placeholder`,style:[this.placeholderStyle,n],key:`placeholder`},this.mergedPlaceholder[0]):null,this.autosize?N(Z,{onResize:this.handleTextAreaMirrorResize},{default:()=>N(`div`,{ref:`textareaMirrorElRef`,class:`${e}-input__textarea-mirror`,key:`mirror`})}):null)}}):N(`div`,{class:`${e}-input__input`},N(`input`,Object.assign({type:i===`password`&&this.mergedShowPasswordOn&&this.passwordVisible?`text`:i},this.inputProps,{ref:`inputElRef`,class:[`${e}-input__input-el`,this.inputProps?.class],style:[this.textDecorationStyle[0],this.inputProps?.style],tabindex:this.passivelyActivated&&!this.activated?-1:this.inputProps?.tabindex,placeholder:this.mergedPlaceholder[0],disabled:this.mergedDisabled,maxlength:a?void 0:this.maxlength,minlength:a?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[0]:this.mergedValue,readonly:this.readonly,autofocus:this.autofocus,size:this.attrSize,onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,0)},onInput:e=>{this.handleInput(e,0)},onChange:e=>{this.handleChange(e,0)}})),this.showPlaceholder1?N(`div`,{class:`${e}-input__placeholder`},N(`span`,null,this.mergedPlaceholder[0])):null,this.autosize?N(`div`,{class:`${e}-input__input-mirror`,key:`mirror`,ref:`inputMirrorElRef`},`\xA0`):null),!this.pair&&O(s.suffix,t=>t||this.clearable||this.showCount||this.mergedShowPasswordOn||this.loading!==void 0?N(`div`,{class:`${e}-input__suffix`},[O(s[`clear-icon-placeholder`],t=>(this.clearable||t)&&N(Qe,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{placeholder:()=>t,icon:()=>{var e;return(e=this.$slots)[`clear-icon`]?.call(e)}})),this.internalLoadingBeforeSuffix?null:t,this.loading===void 0?null:N(Ut,{clsPrefix:e,loading:this.loading,showArrow:!1,showClear:!1,style:this.cssVars}),this.internalLoadingBeforeSuffix?t:null,this.showCount&&this.type!==`textarea`?N(Qt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):s.count?.call(s,e)}}):null,this.mergedShowPasswordOn&&this.type===`password`?N(`div`,{class:`${e}-input__eye`,onMousedown:this.handlePasswordToggleMousedown,onClick:this.handlePasswordToggleClick},this.passwordVisible?F(s[`password-visible-icon`],()=>[N(r,{clsPrefix:e},{default:()=>N(Ye,null)})]):F(s[`password-invisible-icon`],()=>[N(r,{clsPrefix:e},{default:()=>N(Xe,null)})])):null]):null)),this.pair?N(`span`,{class:`${e}-input__separator`},F(s.separator,()=>[this.separator])):null,this.pair?N(`div`,{class:`${e}-input-wrapper`},N(`div`,{class:`${e}-input__input`},N(`input`,{ref:`inputEl2Ref`,type:this.type,class:`${e}-input__input-el`,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,placeholder:this.mergedPlaceholder[1],disabled:this.mergedDisabled,maxlength:a?void 0:this.maxlength,minlength:a?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[1]:void 0,readonly:this.readonly,style:this.textDecorationStyle[1],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,1)},onInput:e=>{this.handleInput(e,1)},onChange:e=>{this.handleChange(e,1)}}),this.showPlaceholder2?N(`div`,{class:`${e}-input__placeholder`},N(`span`,null,this.mergedPlaceholder[1])):null),O(s.suffix,t=>(this.clearable||t)&&N(`div`,{class:`${e}-input__suffix`},[this.clearable&&N(Qe,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{icon:()=>s[`clear-icon`]?.call(s),placeholder:()=>s[`clear-icon-placeholder`]?.call(s)}),t]))):null,this.mergedBordered?N(`div`,{class:`${e}-input__border`}):null,this.mergedBordered?N(`div`,{class:`${e}-input__state-border`}):null,this.showCount&&i===`textarea`?N(Qt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):s.count?.call(s,e)}}):null)}});function tn(e){return e.type===`group`}function nn(e){return e.type===`ignored`}function rn(e,t){try{return!!(1+t.toString().toLowerCase().indexOf(e.trim().toLowerCase()))}catch{return!1}}function an(e,t){return{getIsGroup:tn,getIgnored:nn,getKey(t){return tn(t)?t.name||t.key||`key-required`:t[e]},getChildren(e){return e[t]}}}function on(e,t,n,r){if(!t)return e;function i(e){if(!Array.isArray(e))return[];let a=[];for(let o of e)if(tn(o)){let e=i(o[r]);e.length&&a.push(Object.assign({},o,{[r]:e}))}else if(nn(o))continue;else t(n,o)&&a.push(o);return a}return i(e)}function sn(e,t,n){let r=new Map;return e.forEach(e=>{tn(e)?e[n].forEach(e=>{r.set(e[t],e)}):r.set(e[t],e)}),r}var cn=d([f(`select`,`
 z-index: auto;
 outline: none;
 width: 100%;
 position: relative;
 font-weight: var(--n-font-weight);
 `),f(`select-menu`,`
 margin: 4px 0;
 box-shadow: var(--n-menu-box-shadow);
 `,[Bt({originalTransition:`background-color .3s var(--n-bezier), box-shadow .3s var(--n-bezier)`})])]),ln=Object.assign(Object.assign({},p.props),{to:ie.propTo,bordered:{type:Boolean,default:void 0},clearable:Boolean,clearCreatedOptionsOnClear:{type:Boolean,default:!0},clearFilterAfterSelect:{type:Boolean,default:!0},options:{type:Array,default:()=>[]},defaultValue:{type:[String,Number,Array],default:null},keyboard:{type:Boolean,default:!0},value:[String,Number,Array],placeholder:String,menuProps:Object,multiple:Boolean,size:String,menuSize:{type:String},filterable:Boolean,disabled:{type:Boolean,default:void 0},remote:Boolean,loading:Boolean,filter:Function,placement:{type:String,default:`bottom-start`},widthMode:{type:String,default:`trigger`},tag:Boolean,onCreate:Function,fallbackOption:{type:[Function,Boolean],default:void 0},show:{type:Boolean,default:void 0},showArrow:{type:Boolean,default:!0},maxTagCount:[Number,String],ellipsisTagPopoverProps:Object,consistentMenuWidth:{type:Boolean,default:!0},virtualScroll:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},childrenField:{type:String,default:`children`},renderLabel:Function,renderOption:Function,renderTag:Function,"onUpdate:value":[Function,Array],inputProps:Object,nodeProps:Function,ignoreComposition:{type:Boolean,default:!0},showOnFocus:Boolean,onUpdateValue:[Function,Array],onBlur:[Function,Array],onClear:[Function,Array],onFocus:[Function,Array],onScroll:[Function,Array],onSearch:[Function,Array],onUpdateShow:[Function,Array],"onUpdate:show":[Function,Array],displayDirective:{type:String,default:`show`},resetMenuOnOptionsChange:{type:Boolean,default:!0},status:String,showCheckmark:{type:Boolean,default:!0},scrollbarProps:Object,onChange:[Function,Array],items:Array}),un=L({name:`Select`,props:ln,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:n,namespaceRef:r,inlineThemeDisabled:a,mergedComponentPropsRef:s}=te(e),c=p(`Select`,`-select`,cn,Te,e,t),l=o(e.defaultValue),u=m(e,`value`),d=ye(u,l),f=o(!1),h=o(``),g=ge(e,[`items`,`options`]),_=o([]),y=o([]),b=T(()=>y.value.concat(_.value).concat(g.value)),x=T(()=>{let{filter:t}=e;if(t)return t;let{labelField:n,valueField:r}=e;return(e,t)=>{if(!t)return!1;let i=t[n];if(typeof i==`string`)return rn(e,i);let a=t[r];return typeof a==`string`?rn(e,a):typeof a==`number`&&rn(e,String(a))}}),S=T(()=>{if(e.remote)return g.value;{let{value:t}=b,{value:n}=h;return!n.length||!e.filterable?t:on(t,x.value,n,e.childrenField)}}),C=T(()=>{let{valueField:t,childrenField:n}=e,r=an(t,n);return Pt(S.value,r)}),E=T(()=>sn(b.value,e.valueField,e.childrenField)),D=o(!1),O=ye(m(e,`show`),D),k=o(null),A=o(null),j=o(null),{localeRef:ee}=be(`Select`),M=T(()=>e.placeholder??ee.value.placeholder),N=[],P=o(new Map),F=T(()=>{let{fallbackOption:t}=e;if(t===void 0){let{labelField:t,valueField:n}=e;return e=>({[t]:String(e),[n]:e})}return t===!1?!1:e=>Object.assign(t(e),{value:e})});function I(t){let n=e.remote,{value:r}=P,{value:i}=E,{value:a}=F,o=[];return t.forEach(e=>{if(i.has(e))o.push(i.get(e));else if(n&&r.has(e))o.push(r.get(e));else if(a){let t=a(e);t&&o.push(t)}}),o}let L=T(()=>{if(e.multiple){let{value:e}=d;return Array.isArray(e)?I(e):[]}return null}),R=T(()=>{let{value:t}=d;return!e.multiple&&!Array.isArray(t)?t===null?null:I([t])[0]||null:null}),z=ne(e,{mergedSize:t=>{let{size:n}=e;if(n)return n;let{mergedSize:r}=t||{};return r?.value?r.value:s?.value?.Select?.size||`medium`}}),{mergedSizeRef:V,mergedDisabledRef:H,mergedStatusRef:re}=z;function U(t,n){let{onChange:r,"onUpdate:value":i,onUpdateValue:a}=e,{nTriggerFormChange:o,nTriggerFormInput:s}=z;r&&B(r,t,n),a&&B(a,t,n),i&&B(i,t,n),l.value=t,o(),s()}function W(t){let{onBlur:n}=e,{nTriggerFormBlur:r}=z;n&&B(n,t),r()}function G(){let{onClear:t}=e;t&&B(t)}function K(t){let{onFocus:n,showOnFocus:r}=e,{nTriggerFormFocus:i}=z;n&&B(n,t),i(),r&&Y()}function q(t){let{onSearch:n}=e;n&&B(n,t)}function ae(t){let{onScroll:n}=e;n&&B(n,t)}function J(){var t;let{remote:n,multiple:r}=e;if(n){let{value:n}=P;if(r){let{valueField:r}=e;(t=L.value)==null||t.forEach(e=>{n.set(e[r],e)})}else{let t=R.value;t&&n.set(t[e.valueField],t)}}}function oe(t){let{onUpdateShow:n,"onUpdate:show":r}=e;n&&B(n,t),r&&B(r,t),D.value=t}function Y(){H.value||(oe(!0),D.value=!0,e.filterable&&Me())}function X(){oe(!1)}function se(){h.value=``,y.value=N}let Z=o(!1);function ue(){e.filterable&&(Z.value=!0)}function de(){e.filterable&&(Z.value=!1,O.value||se())}function fe(){H.value||(O.value?e.filterable?Me():X():Y())}function pe(e){(j.value?.selfRef)?.contains(e.relatedTarget)||(f.value=!1,W(e),X())}function me(e){K(e),f.value=!0}function he(){f.value=!0}function _e(e){k.value?.$el.contains(e.relatedTarget)||(f.value=!1,W(e),X())}function ve(){var e;(e=k.value)==null||e.focus(),X()}function Q(e){O.value&&(k.value?.$el.contains(le(e))||X())}function xe(t){if(!Array.isArray(t))return[];if(F.value)return Array.from(t);{let{remote:n}=e,{value:r}=E;if(n){let{value:e}=P;return t.filter(t=>r.has(t)||e.has(t))}return t.filter(e=>r.has(e))}}function Se(e){Ce(e.rawNode)}function Ce(t){if(H.value)return;let{tag:n,remote:r,clearFilterAfterSelect:i,valueField:a}=e;if(n&&!r){let{value:e}=y,t=e[0]||null;if(t){let e=_.value;e.length?e.push(t):_.value=[t],y.value=N}}if(r&&P.value.set(t[a],t),e.multiple){let e=xe(d.value),o=e.findIndex(e=>e===t[a]);if(~o){if(e.splice(o,1),n&&!r){let e=we(t[a]);~e&&(_.value.splice(e,1),i&&(h.value=``))}}else e.push(t[a]),i&&(h.value=``);U(e,I(e))}else{if(n&&!r){let e=we(t[a]);~e?_.value=[_.value[e]]:_.value=N}je(),X(),U(t[a],t)}}function we(t){return _.value.findIndex(n=>n[e.valueField]===t)}function Ee(t){O.value||Y();let{value:n}=t.target;h.value=n;let{tag:r,remote:i}=e;if(q(n),r&&!i){if(!n){y.value=N;return}let{onCreate:t}=e,r=t?t(n):{[e.labelField]:n,[e.valueField]:n},{valueField:i,labelField:a}=e;g.value.some(e=>e[i]===r[i]||e[a]===r[a])||_.value.some(e=>e[i]===r[i]||e[a]===r[a])?y.value=N:y.value=[r]}}function De(t){t.stopPropagation();let{multiple:n,tag:r,remote:i,clearCreatedOptionsOnClear:a}=e;!n&&e.filterable&&X(),r&&!i&&a&&(_.value=N),G(),n?U([],[]):U(null,null)}function Oe(e){!ce(e,`action`)&&!ce(e,`empty`)&&!ce(e,`header`)&&e.preventDefault()}function ke(e){ae(e)}function Ae(t){var n,r,i;if(!e.keyboard){t.preventDefault();return}switch(t.key){case` `:if(e.filterable)break;t.preventDefault();case`Enter`:if(!k.value?.isComposing){if(O.value){let t=j.value?.getPendingTmNode();t?Se(t):e.filterable||(X(),je())}else if(Y(),e.tag&&Z.value){let t=y.value[0];if(t){let n=t[e.valueField],{value:r}=d;e.multiple&&Array.isArray(r)&&r.includes(n)||Ce(t)}}}t.preventDefault();break;case`ArrowUp`:if(t.preventDefault(),e.loading)return;O.value&&((n=j.value)==null||n.prev());break;case`ArrowDown`:if(t.preventDefault(),e.loading)return;O.value?(r=j.value)==null||r.next():Y();break;case`Escape`:O.value&&(He(t),X()),(i=k.value)==null||i.focus()}}function je(){var e;(e=k.value)==null||e.focus()}function Me(){var e;(e=k.value)==null||e.focusInput()}function Ne(){var e;O.value&&((e=A.value)==null||e.syncPosition())}J(),i(m(e,`options`),J);let Pe={focus:()=>{var e;(e=k.value)==null||e.focus()},focusInput:()=>{var e;(e=k.value)==null||e.focusInput()},blur:()=>{var e;(e=k.value)==null||e.blur()},blurInput:()=>{var e;(e=k.value)==null||e.blurInput()}},Fe=T(()=>{let{self:{menuBoxShadow:e}}=c.value;return{"--n-menu-box-shadow":e}}),Ie=a?w(`select`,void 0,Fe,e):void 0;return Object.assign(Object.assign({},Pe),{mergedStatus:re,mergedClsPrefix:t,mergedBordered:n,namespace:r,treeMate:C,isMounted:v(),triggerRef:k,menuRef:j,pattern:h,uncontrolledShow:D,mergedShow:O,adjustedTo:ie(e),uncontrolledValue:l,mergedValue:d,followerRef:A,localizedPlaceholder:M,selectedOption:R,selectedOptions:L,mergedSize:V,mergedDisabled:H,focused:f,activeWithoutMenuOpen:Z,inlineThemeDisabled:a,onTriggerInputFocus:ue,onTriggerInputBlur:de,handleTriggerOrMenuResize:Ne,handleMenuFocus:he,handleMenuBlur:_e,handleMenuTabOut:ve,handleTriggerClick:fe,handleToggle:Se,handleDeleteOption:Ce,handlePatternInput:Ee,handleClear:De,handleTriggerBlur:pe,handleTriggerFocus:me,handleKeydown:Ae,handleMenuAfterLeave:se,handleMenuClickOutside:Q,handleMenuScroll:ke,handleMenuKeydown:Ae,handleMenuMousedown:Oe,mergedTheme:c,cssVars:a?void 0:Fe,themeClass:Ie?.themeClass,onRender:Ie?.onRender})},render(){return N(`div`,{class:`${this.mergedClsPrefix}-select`},N(ae,null,{default:()=>[N(J,null,{default:()=>N(Gt,{ref:`triggerRef`,inlineThemeDisabled:this.inlineThemeDisabled,status:this.mergedStatus,inputProps:this.inputProps,clsPrefix:this.mergedClsPrefix,showArrow:this.showArrow,maxTagCount:this.maxTagCount,ellipsisTagPopoverProps:this.ellipsisTagPopoverProps,bordered:this.mergedBordered,active:this.activeWithoutMenuOpen||this.mergedShow,pattern:this.pattern,placeholder:this.localizedPlaceholder,selectedOption:this.selectedOption,selectedOptions:this.selectedOptions,multiple:this.multiple,renderTag:this.renderTag,renderLabel:this.renderLabel,filterable:this.filterable,clearable:this.clearable,disabled:this.mergedDisabled,size:this.mergedSize,theme:this.mergedTheme.peers.InternalSelection,labelField:this.labelField,valueField:this.valueField,themeOverrides:this.mergedTheme.peerOverrides.InternalSelection,loading:this.loading,focused:this.focused,onClick:this.handleTriggerClick,onDeleteOption:this.handleDeleteOption,onPatternInput:this.handlePatternInput,onClear:this.handleClear,onBlur:this.handleTriggerBlur,onFocus:this.handleTriggerFocus,onKeydown:this.handleKeydown,onPatternBlur:this.onTriggerInputBlur,onPatternFocus:this.onTriggerInputFocus,onResize:this.handleTriggerOrMenuResize,ignoreComposition:this.ignoreComposition},{arrow:()=>{var e;return[(e=this.$slots).arrow?.call(e)]}})}),N(K,{ref:`followerRef`,show:this.mergedShow,to:this.adjustedTo,teleportDisabled:this.adjustedTo===ie.tdkey,containerClass:this.namespace,width:this.consistentMenuWidth?`target`:void 0,minWidth:`target`,placement:this.placement},{default:()=>N(y,{name:`fade-in-scale-up-transition`,appear:this.isMounted,onAfterLeave:this.handleMenuAfterLeave},{default:()=>{var e;return this.mergedShow||this.displayDirective===`show`?((e=this.onRender)==null||e.call(this),M(N(Ht,Object.assign({},this.menuProps,{ref:`menuRef`,onResize:this.handleTriggerOrMenuResize,inlineThemeDisabled:this.inlineThemeDisabled,virtualScroll:this.consistentMenuWidth&&this.virtualScroll,class:[`${this.mergedClsPrefix}-select-menu`,this.themeClass,this.menuProps?.class],clsPrefix:this.mergedClsPrefix,focusable:!0,labelField:this.labelField,valueField:this.valueField,autoPending:!0,nodeProps:this.nodeProps,theme:this.mergedTheme.peers.InternalSelectMenu,themeOverrides:this.mergedTheme.peerOverrides.InternalSelectMenu,treeMate:this.treeMate,multiple:this.multiple,size:this.menuSize,renderOption:this.renderOption,renderLabel:this.renderLabel,value:this.mergedValue,style:[this.menuProps?.style,this.cssVars],onToggle:this.handleToggle,onScroll:this.handleMenuScroll,onFocus:this.handleMenuFocus,onBlur:this.handleMenuBlur,onKeydown:this.handleMenuKeydown,onTabOut:this.handleMenuTabOut,onMousedown:this.handleMenuMousedown,show:this.mergedShow,showCheckmark:this.showCheckmark,resetMenuOnOptionsChange:this.resetMenuOnOptionsChange,scrollbarProps:this.scrollbarProps}),{empty:()=>{var e;return[(e=this.$slots).empty?.call(e)]},header:()=>{var e;return[(e=this.$slots).header?.call(e)]},action:()=>{var e;return[(e=this.$slots).action?.call(e)]}}),this.displayDirective===`show`?[[l,this.mergedShow],[oe,this.handleMenuClickOutside,void 0,{capture:!0}]]:[[oe,this.handleMenuClickOutside,void 0,{capture:!0}]])):null}})})]}))}});export{Bt as a,Ge as c,Ht as i,Ue as l,an as n,Pt as o,en as r,qe as s,un as t,Le as u};