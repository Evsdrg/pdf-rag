import{$ as e,Dt as t,Ft as n,H as r,It as i,Lt as a,Mt as o,Nt as s,Ot as c,Q as l,Tt as u,U as d,Vt as f,X as p,Xt as m,Y as h,Zt as g,dn as _,en as v,et as y,f as b,ht as x,jt as S,sn as C,tt as w,ut as T,wt as E}from"./_plugin-vue_export-helper-DgzEBiR0.js";import{$ as D,D as O,E as ee,G as k,H as A,J as j,K as M,L as N,M as P,N as F,P as I,Q as L,T as te,V as R,X as z,Y as ne,_ as B,a as V,b as re,c as H,et as U,f as W,it as G,k as K,q,r as J,tt as Y,v as ie,x as ae,y as X}from"./Button-DU5NCwSk.js";import{n as oe,t as Z}from"./Empty-lm4o0d2n.js";import{r as Q}from"./Spin-DHvdk7CM.js";import{$ as se,A as ce,F as le,I as ue,L as de,M as fe,P as $,Q as pe,T as me,W as he,X as ge,at as _e,ct as ve,et as ye,it as be,j as xe,mt as Se,nt as Ce,ot as we,pt as Te,rt as Ee,st as De,tt as Oe}from"./index-CAMirb6O.js";function ke(e){return e&-e}var Ae=class{constructor(e,t){this.l=e,this.min=t;let n=Array(e+1);for(let t=0;t<e+1;++t)n[t]=0;this.ft=n}add(e,t){if(t===0)return;let{l:n,ft:r}=this;for(e+=1;e<=n;)r[e]+=t,e+=ke(e)}get(e){return this.sum(e+1)-this.sum(e)}sum(e){if(e===void 0&&(e=this.l),e<=0)return 0;let{ft:t,min:n,l:r}=this;if(e>r)throw Error("[FinweckTree.sum]: `i` is larger than length.");let i=e*n;for(;e>0;)i+=t[e],e-=ke(e);return i}getBound(e){let t=0,n=this.l;for(;n>t;){let r=Math.floor((t+n)/2),i=this.sum(r);if(i>e){n=r;continue}if(i<e){if(t===r)return this.sum(t+1)<=e?t+1:r;t=r}else return r}return t}},je;function Me(){return typeof document>`u`?!1:(je===void 0&&(je=`matchMedia`in window&&window.matchMedia(`(pointer:coarse)`).matches),je)}var Ne;function Pe(){return typeof document>`u`?1:(Ne===void 0&&(Ne=`chrome`in window?window.devicePixelRatio:1),Ne)}var Fe=`VVirtualListXScroll`;function Ie({columnsRef:e,renderColRef:t,renderItemWithColsRef:n}){let r=C(0),i=C(0),a=x(()=>{let t=e.value;if(t.length===0)return null;let n=new Ae(t.length,0);return t.forEach((e,t)=>{n.add(t,e.width)}),n}),o=q(()=>{let e=a.value;return e===null?0:Math.max(e.getBound(i.value)-1,0)}),s=e=>{let t=a.value;return t===null?0:t.sum(e)},c=q(()=>{let t=a.value;return t===null?0:Math.min(t.getBound(i.value+r.value)+1,e.value.length-1)});return f(Fe,{startIndexRef:o,endIndexRef:c,columnsRef:e,renderColRef:t,renderItemWithColsRef:n,getLeft:s}),{listWidthRef:r,scrollLeftRef:i}}var Le=E({name:`VirtualListRow`,props:{index:{type:Number,required:!0},item:{type:Object,required:!0}},setup(){let{startIndexRef:e,endIndexRef:t,columnsRef:n,getLeft:r,renderColRef:i,renderItemWithColsRef:a}=c(Fe);return{startIndex:e,endIndex:t,columns:n,renderCol:i,renderItemWithCols:a,getLeft:r}},render(){let{startIndex:e,endIndex:t,columns:n,renderCol:r,renderItemWithCols:i,getLeft:a,item:o}=this;if(i!=null)return i({itemIndex:this.index,startColIndex:e,endColIndex:t,allColumns:n,item:o,getLeft:a});if(r!=null){let i=[];for(let s=e;s<=t;++s){let e=n[s];i.push(r({column:e,left:a(s),item:o}))}return i}return null}}),Re=ye(`.v-vl`,{maxHeight:`inherit`,height:`100%`,overflow:`auto`,minWidth:`1px`},[ye(`&:not(.v-vl--show-scrollbar)`,{scrollbarWidth:`none`},[ye(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,{width:0,height:0,display:`none`})])]),ze=E({name:`VirtualList`,inheritAttrs:!1,props:{showScrollbar:{type:Boolean,default:!0},columns:{type:Array,default:()=>[]},renderCol:Function,renderItemWithCols:Function,items:{type:Array,default:()=>[]},itemSize:{type:Number,required:!0},itemResizable:Boolean,itemsStyle:[String,Object],visibleItemsTag:{type:[String,Object],default:`div`},visibleItemsProps:Object,ignoreItemResize:Boolean,onScroll:Function,onWheel:Function,onResize:Function,defaultScrollKey:[Number,String],defaultScrollIndex:Number,keyField:{type:String,default:`key`},paddingTop:{type:[Number,String],default:0},paddingBottom:{type:[Number,String],default:0}},setup(e){let t=r();Re.mount({id:`vueuc/virtual-list`,head:!0,anchorMetaName:Oe,ssr:t}),a(()=>{let{defaultScrollIndex:t,defaultScrollKey:n}=e;t==null?n!=null&&S({key:n}):S({index:t})});let n=!1,o=!1;s(()=>{if(n=!1,!o){o=!0;return}S({top:v.value,left:u.value})}),i(()=>{n=!0,o||=!0});let c=q(()=>{if(e.renderCol==null&&e.renderItemWithCols==null||e.columns.length===0)return;let t=0;return e.columns.forEach(e=>{t+=e.width}),t}),l=x(()=>{let t=new Map,{keyField:n}=e;return e.items.forEach((e,r)=>{t.set(e[n],r)}),t}),{scrollLeftRef:u,listWidthRef:d}=Ie({columnsRef:_(e,`columns`),renderColRef:_(e,`renderCol`),renderItemWithColsRef:_(e,`renderItemWithCols`)}),f=C(null),p=C(void 0),m=new Map,h=x(()=>{let{items:t,itemSize:n,keyField:r}=e,i=new Ae(t.length,n);return t.forEach((e,t)=>{let n=e[r],a=m.get(n);a!==void 0&&i.add(t,a)}),i}),g=C(0),v=C(0),y=q(()=>Math.max(h.value.getBound(v.value-z(e.paddingTop))-1,0)),b=x(()=>{let{value:t}=p;if(t===void 0)return[];let{items:n,itemSize:r}=e,i=y.value,a=Math.min(i+Math.ceil(t/r+1),n.length-1),o=[];for(let e=i;e<=a;++e)o.push(n[e]);return o}),S=(e,t)=>{if(typeof e==`number`){O(e,t,`auto`);return}let{left:n,top:r,index:i,key:a,position:o,behavior:s,debounce:c=!0}=e;if(n!==void 0||r!==void 0)O(n,r,s);else if(i!==void 0)E(i,s,c);else if(a!==void 0){let e=l.value.get(a);e!==void 0&&E(e,s,c)}else o===`bottom`?O(0,2**53-1,s):o===`top`&&O(0,0,s)},w,T=null;function E(t,n,r){let{value:i}=h,a=i.sum(t)+z(e.paddingTop);if(!r)f.value.scrollTo({left:0,top:a,behavior:n});else{w=t,T!==null&&window.clearTimeout(T),T=window.setTimeout(()=>{w=void 0,T=null},16);let{scrollTop:e,offsetHeight:r}=f.value;if(a>e){let o=i.get(t);a+o<=e+r||f.value.scrollTo({left:0,top:a+o-r,behavior:n})}else f.value.scrollTo({left:0,top:a,behavior:n})}}function O(e,t,n){f.value.scrollTo({left:e,top:t,behavior:n})}function ee(t,r){if(n||e.ignoreItemResize||F(r.target))return;let{value:i}=h,a=l.value.get(t),o=i.get(a),s=r.borderBoxSize?.[0]?.blockSize??r.contentRect.height;if(s===o)return;s-e.itemSize===0?m.delete(t):m.set(t,s-e.itemSize);let c=s-o;if(c===0)return;i.add(a,c);let u=f.value;if(u!=null){if(w===void 0){let e=i.sum(a);u.scrollTop>e&&u.scrollBy(0,c)}else(a<w||a===w&&s+i.sum(a)>u.scrollTop+u.offsetHeight)&&u.scrollBy(0,c);P()}g.value++}let k=!Me(),A=!1;function j(t){var n;(n=e.onScroll)==null||n.call(e,t),(!k||!A)&&P()}function M(t){var n;if((n=e.onWheel)==null||n.call(e,t),k){let e=f.value;if(e!=null){if(t.deltaX===0&&(e.scrollTop===0&&t.deltaY<=0||e.scrollTop+e.offsetHeight>=e.scrollHeight&&t.deltaY>=0))return;t.preventDefault(),e.scrollTop+=t.deltaY/Pe(),e.scrollLeft+=t.deltaX/Pe(),P(),A=!0,Se(()=>{A=!1})}}}function N(t){if(n||F(t.target))return;if(e.renderCol==null&&e.renderItemWithCols==null){if(t.contentRect.height===p.value)return}else if(t.contentRect.height===p.value&&t.contentRect.width===d.value)return;p.value=t.contentRect.height,d.value=t.contentRect.width;let{onResize:r}=e;r!==void 0&&r(t)}function P(){let{value:e}=f;e!=null&&(v.value=e.scrollTop,u.value=e.scrollLeft)}function F(e){let t=e;for(;t!==null;){if(t.style.display===`none`)return!0;t=t.parentElement}return!1}return{listHeight:p,listStyle:{overflow:`auto`},keyToIndex:l,itemsStyle:x(()=>{let{itemResizable:t}=e,n=D(h.value.sum());return g.value,[e.itemsStyle,{boxSizing:`content-box`,width:D(c.value),height:t?``:n,minHeight:t?n:``,paddingTop:D(e.paddingTop),paddingBottom:D(e.paddingBottom)}]}),visibleItemsStyle:x(()=>(g.value,{transform:`translateY(${D(h.value.sum(y.value))})`})),viewportItems:b,listElRef:f,itemsElRef:C(null),scrollTo:S,handleListResize:N,handleListScroll:j,handleListWheel:M,handleItemResize:ee}},render(){let{itemResizable:e,keyField:n,keyToIndex:r,visibleItemsTag:i}=this;return t(R,{onResize:this.handleListResize},{default:()=>{var a;return t(`div`,S(this.$attrs,{class:[`v-vl`,this.showScrollbar&&`v-vl--show-scrollbar`],onScroll:this.handleListScroll,onWheel:this.handleListWheel,ref:`listElRef`}),[this.items.length===0?(a=this.$slots).empty?.call(a):t(`div`,{ref:`itemsElRef`,class:`v-vl-items`,style:this.itemsStyle},[t(i,Object.assign({class:`v-vl-visible-items`,style:this.visibleItemsStyle},this.visibleItemsProps),{default:()=>{let{renderCol:i,renderItemWithCols:a}=this;return this.viewportItems.map(o=>{let s=o[n],c=r.get(s),l=i==null?void 0:t(Le,{index:c,item:o}),u=a==null?void 0:t(Le,{index:c,item:o}),d=this.$slots.default({item:o,renderedCols:l,renderedItemWithCols:u,index:c})[0];return e?t(R,{key:s,onResize:e=>this.handleItemResize(s,e)},{default:()=>d}):(d.key=s,d)})}})])])}})}});function Be(e,t){t&&(a(()=>{let{value:n}=e;n&&A.registerHandler(n,t)}),m(e,(e,t)=>{t&&A.unregisterHandler(t)},{deep:!1}),n(()=>{let{value:t}=e;t&&A.unregisterHandler(t)}))}function Ve(e){switch(typeof e){case`string`:return e||void 0;case`number`:return String(e);default:return}}function He(e){let t=e.filter(e=>e!==void 0);if(t.length!==0)return t.length===1?t[0]:t=>{e.forEach(e=>{e&&e(t)})}}var Ue=E({name:`Checkmark`,render(){return t(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 16 16`},t(`g`,{fill:`none`},t(`path`,{d:`M14.046 3.486a.75.75 0 0 1-.032 1.06l-7.93 7.474a.85.85 0 0 1-1.188-.022l-2.68-2.72a.75.75 0 1 1 1.068-1.053l2.234 2.267l7.468-7.038a.75.75 0 0 1 1.06.032z`,fill:`currentColor`})))}}),We=E({name:`ChevronDown`,render(){return t(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},t(`path`,{d:`M3.14645 5.64645C3.34171 5.45118 3.65829 5.45118 3.85355 5.64645L8 9.79289L12.1464 5.64645C12.3417 5.45118 12.6583 5.45118 12.8536 5.64645C13.0488 5.84171 13.0488 6.15829 12.8536 6.35355L8.35355 10.8536C8.15829 11.0488 7.84171 11.0488 7.64645 10.8536L3.14645 6.35355C2.95118 6.15829 2.95118 5.84171 3.14645 5.64645Z`,fill:`currentColor`}))}}),Ge=B(`clear`,()=>t(`svg`,{viewBox:`0 0 16 16`,version:`1.1`,xmlns:`http://www.w3.org/2000/svg`},t(`g`,{stroke:`none`,"stroke-width":`1`,fill:`none`,"fill-rule":`evenodd`},t(`g`,{fill:`currentColor`,"fill-rule":`nonzero`},t(`path`,{d:`M8,2 C11.3137085,2 14,4.6862915 14,8 C14,11.3137085 11.3137085,14 8,14 C4.6862915,14 2,11.3137085 2,8 C2,4.6862915 4.6862915,2 8,2 Z M6.5343055,5.83859116 C6.33943736,5.70359511 6.07001296,5.72288026 5.89644661,5.89644661 L5.89644661,5.89644661 L5.83859116,5.9656945 C5.70359511,6.16056264 5.72288026,6.42998704 5.89644661,6.60355339 L5.89644661,6.60355339 L7.293,8 L5.89644661,9.39644661 L5.83859116,9.4656945 C5.70359511,9.66056264 5.72288026,9.92998704 5.89644661,10.1035534 L5.89644661,10.1035534 L5.9656945,10.1614088 C6.16056264,10.2964049 6.42998704,10.2771197 6.60355339,10.1035534 L6.60355339,10.1035534 L8,8.707 L9.39644661,10.1035534 L9.4656945,10.1614088 C9.66056264,10.2964049 9.92998704,10.2771197 10.1035534,10.1035534 L10.1035534,10.1035534 L10.1614088,10.0343055 C10.2964049,9.83943736 10.2771197,9.57001296 10.1035534,9.39644661 L10.1035534,9.39644661 L8.707,8 L10.1035534,6.60355339 L10.1614088,6.5343055 C10.2964049,6.33943736 10.2771197,6.07001296 10.1035534,5.89644661 L10.1035534,5.89644661 L10.0343055,5.83859116 C9.83943736,5.70359511 9.57001296,5.72288026 9.39644661,5.89644661 L9.39644661,5.89644661 L8,7.293 L6.60355339,5.89644661 Z`}))))),Ke=E({name:`Eye`,render(){return t(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},t(`path`,{d:`M255.66 112c-77.94 0-157.89 45.11-220.83 135.33a16 16 0 0 0-.27 17.77C82.92 340.8 161.8 400 255.66 400c92.84 0 173.34-59.38 221.79-135.25a16.14 16.14 0 0 0 0-17.47C428.89 172.28 347.8 112 255.66 112z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`}),t(`circle`,{cx:`256`,cy:`256`,r:`80`,fill:`none`,stroke:`currentColor`,"stroke-miterlimit":`10`,"stroke-width":`32`}))}}),qe=E({name:`EyeOff`,render(){return t(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},t(`path`,{d:`M432 448a15.92 15.92 0 0 1-11.31-4.69l-352-352a16 16 0 0 1 22.62-22.62l352 352A16 16 0 0 1 432 448z`,fill:`currentColor`}),t(`path`,{d:`M255.66 384c-41.49 0-81.5-12.28-118.92-36.5c-34.07-22-64.74-53.51-88.7-91v-.08c19.94-28.57 41.78-52.73 65.24-72.21a2 2 0 0 0 .14-2.94L93.5 161.38a2 2 0 0 0-2.71-.12c-24.92 21-48.05 46.76-69.08 76.92a31.92 31.92 0 0 0-.64 35.54c26.41 41.33 60.4 76.14 98.28 100.65C162 402 207.9 416 255.66 416a239.13 239.13 0 0 0 75.8-12.58a2 2 0 0 0 .77-3.31l-21.58-21.58a4 4 0 0 0-3.83-1a204.8 204.8 0 0 1-51.16 6.47z`,fill:`currentColor`}),t(`path`,{d:`M490.84 238.6c-26.46-40.92-60.79-75.68-99.27-100.53C349 110.55 302 96 255.66 96a227.34 227.34 0 0 0-74.89 12.83a2 2 0 0 0-.75 3.31l21.55 21.55a4 4 0 0 0 3.88 1a192.82 192.82 0 0 1 50.21-6.69c40.69 0 80.58 12.43 118.55 37c34.71 22.4 65.74 53.88 89.76 91a.13.13 0 0 1 0 .16a310.72 310.72 0 0 1-64.12 72.73a2 2 0 0 0-.15 2.95l19.9 19.89a2 2 0 0 0 2.7.13a343.49 343.49 0 0 0 68.64-78.48a32.2 32.2 0 0 0-.1-34.78z`,fill:`currentColor`}),t(`path`,{d:`M256 160a95.88 95.88 0 0 0-21.37 2.4a2 2 0 0 0-1 3.38l112.59 112.56a2 2 0 0 0 3.38-1A96 96 0 0 0 256 160z`,fill:`currentColor`}),t(`path`,{d:`M165.78 233.66a2 2 0 0 0-3.38 1a96 96 0 0 0 115 115a2 2 0 0 0 1-3.38z`,fill:`currentColor`}))}}),Je=p(`base-clear`,`
 flex-shrink: 0;
 height: 1em;
 width: 1em;
 position: relative;
`,[h(`>`,[l(`clear`,`
 font-size: var(--n-clear-size);
 height: 1em;
 width: 1em;
 cursor: pointer;
 color: var(--n-clear-color);
 transition: color .3s var(--n-bezier);
 display: flex;
 `,[h(`&:hover`,`
 color: var(--n-clear-color-hover)!important;
 `),h(`&:active`,`
 color: var(--n-clear-color-pressed)!important;
 `)]),l(`placeholder`,`
 display: flex;
 `),l(`clear, placeholder`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[W({originalTransform:`translateX(-50%) translateY(-50%)`,left:`50%`,top:`50%`})])])]),Ye=E({name:`BaseClear`,props:{clsPrefix:{type:String,required:!0},show:Boolean,onClear:Function},setup(e){return re(`-base-clear`,Je,_(e,`clsPrefix`)),{handleMouseDown(e){e.preventDefault()}}},render(){let{clsPrefix:e}=this;return t(`div`,{class:`${e}-base-clear`},t(ie,null,{default:()=>{var n;return this.show?t(`div`,{key:`dismiss`,class:`${e}-base-clear__clear`,onClick:this.onClear,onMousedown:this.handleMouseDown,"data-clear":!0},P(this.$slots.icon,()=>[t(X,{clsPrefix:e},{default:()=>t(Ge,null)})])):t(`div`,{key:`icon`,class:`${e}-base-clear__placeholder`},(n=this.$slots).placeholder?.call(n))}}))}}),Xe=E({props:{onFocus:Function,onBlur:Function},setup(e){return()=>t(`div`,{style:`width: 0; height: 0`,tabindex:0,onFocus:e.onFocus,onBlur:e.onBlur})}}),Ze=E({name:`NBaseSelectGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{renderLabelRef:e,renderOptionRef:t,labelFieldRef:n,nodePropsRef:r}=c(De);return{labelField:n,nodeProps:r,renderLabel:e,renderOption:t}},render(){let{clsPrefix:e,renderLabel:n,renderOption:r,nodeProps:i,tmNode:{rawNode:a}}=this,o=i?.(a),s=n?n(a,!1):he(a[this.labelField],a,!1),c=t(`div`,Object.assign({},o,{class:[`${e}-base-select-group-header`,o?.class]}),s);return a.render?a.render({node:c,option:a}):r?r({node:c,option:a,selected:!1}):c}});function Qe(e,n){return t(Y,{name:`fade-in-scale-up-transition`},{default:()=>e?t(X,{clsPrefix:n,class:`${n}-base-select-option__check`},{default:()=>t(Ue)}):null})}var $e=E({name:`NBaseSelectOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(e){let{valueRef:t,pendingTmNodeRef:n,multipleRef:r,valueSetRef:i,renderLabelRef:a,renderOptionRef:o,labelFieldRef:s,valueFieldRef:l,showCheckmarkRef:u,nodePropsRef:d,handleOptionClick:f,handleOptionMouseEnter:p}=c(De),m=q(()=>{let{value:t}=n;return t?e.tmNode.key===t.key:!1});function h(t){let{tmNode:n}=e;n.disabled||f(t,n)}function g(t){let{tmNode:n}=e;n.disabled||p(t,n)}function _(t){let{tmNode:n}=e,{value:r}=m;n.disabled||r||p(t,n)}return{multiple:r,isGrouped:q(()=>{let{tmNode:t}=e,{parent:n}=t;return n&&n.rawNode.type===`group`}),showCheckmark:u,nodeProps:d,isPending:m,isSelected:q(()=>{let{value:n}=t,{value:a}=r;if(n===null)return!1;let o=e.tmNode.rawNode[l.value];if(a){let{value:e}=i;return e.has(o)}return n===o}),labelField:s,renderLabel:a,renderOption:o,handleMouseMove:_,handleMouseEnter:g,handleClick:h}},render(){let{clsPrefix:e,tmNode:{rawNode:n},isSelected:r,isPending:i,isGrouped:a,showCheckmark:o,nodeProps:s,renderOption:c,renderLabel:l,handleClick:u,handleMouseEnter:d,handleMouseMove:f}=this,p=Qe(r,e),m=l?[l(n,r),o&&p]:[he(n[this.labelField],n,r),o&&p],h=s?.(n),g=t(`div`,Object.assign({},h,{class:[`${e}-base-select-option`,n.class,h?.class,{[`${e}-base-select-option--disabled`]:n.disabled,[`${e}-base-select-option--selected`]:r,[`${e}-base-select-option--grouped`]:a,[`${e}-base-select-option--pending`]:i,[`${e}-base-select-option--show-checkmark`]:o}],style:[h?.style||``,n.style||``],onClick:He([u,h?.onClick]),onMouseenter:He([d,h?.onMouseenter]),onMousemove:He([f,h?.onMousemove])}),t(`div`,{class:`${e}-base-select-option__content`},m));return n.render?n.render({node:g,option:n,selected:r}):c?c({node:g,option:n,selected:r}):g}}),et=p(`base-select-menu`,`
 line-height: 1.5;
 outline: none;
 z-index: 0;
 position: relative;
 border-radius: var(--n-border-radius);
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-color);
`,[p(`scrollbar`,`
 max-height: var(--n-height);
 `),p(`virtual-list`,`
 max-height: var(--n-height);
 `),p(`base-select-option`,`
 min-height: var(--n-option-height);
 font-size: var(--n-option-font-size);
 display: flex;
 align-items: center;
 `,[l(`content`,`
 z-index: 1;
 white-space: nowrap;
 text-overflow: ellipsis;
 overflow: hidden;
 `)]),p(`base-select-group-header`,`
 min-height: var(--n-option-height);
 font-size: .93em;
 display: flex;
 align-items: center;
 `),p(`base-select-menu-option-wrapper`,`
 position: relative;
 width: 100%;
 `),l(`loading, empty`,`
 display: flex;
 padding: 12px 32px;
 flex: 1;
 justify-content: center;
 `),l(`loading`,`
 color: var(--n-loading-color);
 font-size: var(--n-loading-size);
 `),l(`header`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),l(`action`,`
 padding: 8px var(--n-option-padding-left);
 font-size: var(--n-option-font-size);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 border-top: 1px solid var(--n-action-divider-color);
 color: var(--n-action-text-color);
 `),p(`base-select-group-header`,`
 position: relative;
 cursor: default;
 padding: var(--n-option-padding);
 color: var(--n-group-header-text-color);
 `),p(`base-select-option`,`
 cursor: pointer;
 position: relative;
 padding: var(--n-option-padding);
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 box-sizing: border-box;
 color: var(--n-option-text-color);
 opacity: 1;
 `,[e(`show-checkmark`,`
 padding-right: calc(var(--n-option-padding-right) + 20px);
 `),h(`&::before`,`
 content: "";
 position: absolute;
 left: 4px;
 right: 4px;
 top: 0;
 bottom: 0;
 border-radius: var(--n-border-radius);
 transition: background-color .3s var(--n-bezier);
 `),h(`&:active`,`
 color: var(--n-option-text-color-pressed);
 `),e(`grouped`,`
 padding-left: calc(var(--n-option-padding-left) * 1.5);
 `),e(`pending`,[h(`&::before`,`
 background-color: var(--n-option-color-pending);
 `)]),e(`selected`,`
 color: var(--n-option-text-color-active);
 `,[h(`&::before`,`
 background-color: var(--n-option-color-active);
 `),e(`pending`,[h(`&::before`,`
 background-color: var(--n-option-color-active-pending);
 `)])]),e(`disabled`,`
 cursor: not-allowed;
 `,[y(`selected`,`
 color: var(--n-option-text-color-disabled);
 `),e(`selected`,`
 opacity: var(--n-option-opacity-disabled);
 `)]),l(`check`,`
 font-size: 16px;
 position: absolute;
 right: calc(var(--n-option-padding-right) - 4px);
 top: calc(50% - 7px);
 color: var(--n-option-check-color);
 transition: color .3s var(--n-bezier);
 `,[$({enterScale:`0.5`})])])]),tt=E({name:`InternalSelectMenu`,props:Object.assign(Object.assign({},b.props),{clsPrefix:{type:String,required:!0},scrollable:{type:Boolean,default:!0},treeMate:{type:Object,required:!0},multiple:Boolean,size:{type:String,default:`medium`},value:{type:[String,Number,Array],default:null},autoPending:Boolean,virtualScroll:{type:Boolean,default:!0},show:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},loading:Boolean,focusable:Boolean,renderLabel:Function,renderOption:Function,nodeProps:Function,showCheckmark:{type:Boolean,default:!0},onMousedown:Function,onScroll:Function,onFocus:Function,onBlur:Function,onKeyup:Function,onKeydown:Function,onTabOut:Function,onMouseenter:Function,onMouseleave:Function,onResize:Function,resetMenuOnOptionsChange:{type:Boolean,default:!0},inlineThemeDisabled:Boolean,scrollbarProps:Object,onToggle:Function}),setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:r,mergedComponentPropsRef:i}=O(e),s=ae(`InternalSelectMenu`,r,t),c=b(`InternalSelectMenu`,`-internal-select-menu`,et,le,e,_(e,`clsPrefix`)),l=C(null),u=C(null),d=C(null),p=x(()=>e.treeMate.getFlattenedNodes()),h=x(()=>de(p.value)),g=C(null);function v(){let{treeMate:t}=e,n=null,{value:r}=e;r===null?n=t.getFirstAvailableNode():(n=e.multiple?t.getNode((r||[])[(r||[]).length-1]):t.getNode(r),(!n||n.disabled)&&(n=t.getFirstAvailableNode())),H(n||null)}function y(){let{value:t}=g;t&&!e.treeMate.getNode(t.key)&&(g.value=null)}let S;m(()=>e.show,t=>{t?S=m(()=>e.treeMate,()=>{e.resetMenuOnOptionsChange?(e.autoPending?v():y(),o(U)):y()},{immediate:!0}):S?.()},{immediate:!0}),n(()=>{S?.()});let T=x(()=>z(c.value.self[w(`optionHeight`,e.size)])),E=x(()=>L(c.value.self[w(`padding`,e.size)])),D=x(()=>e.multiple&&Array.isArray(e.value)?new Set(e.value):new Set),k=x(()=>{let e=p.value;return e&&e.length===0}),A=x(()=>i?.value?.Select?.renderEmpty);function j(t){let{onToggle:n}=e;n&&n(t)}function M(t){let{onScroll:n}=e;n&&n(t)}function N(e){var t;(t=d.value)==null||t.sync(),M(e)}function P(){var e;(e=d.value)==null||e.sync()}function F(){let{value:e}=g;return e||null}function I(e,t){t.disabled||H(t,!1)}function te(e,t){t.disabled||j(t)}function R(t){var n;Te(t,`action`)||(n=e.onKeyup)==null||n.call(e,t)}function ne(t){var n;Te(t,`action`)||(n=e.onKeydown)==null||n.call(e,t)}function B(t){var n;(n=e.onMousedown)==null||n.call(e,t),!e.focusable&&t.preventDefault()}function V(){let{value:e}=g;e&&H(e.getNext({loop:!0}),!0)}function re(){let{value:e}=g;e&&H(e.getPrev({loop:!0}),!0)}function H(e,t=!1){g.value=e,t&&U()}function U(){var t,n;let r=g.value;if(!r)return;let i=h.value(r.key);i!==null&&(e.virtualScroll?(t=u.value)==null||t.scrollTo({index:i}):(n=d.value)==null||n.scrollTo({index:i,elSize:T.value}))}function W(t){var n;l.value?.contains(t.target)&&((n=e.onFocus)==null||n.call(e,t))}function G(t){var n;l.value?.contains(t.relatedTarget)||(n=e.onBlur)==null||n.call(e,t)}f(De,{handleOptionMouseEnter:I,handleOptionClick:te,valueSetRef:D,pendingTmNodeRef:g,nodePropsRef:_(e,`nodeProps`),showCheckmarkRef:_(e,`showCheckmark`),multipleRef:_(e,`multiple`),valueRef:_(e,`value`),renderLabelRef:_(e,`renderLabel`),renderOptionRef:_(e,`renderOption`),labelFieldRef:_(e,`labelField`),valueFieldRef:_(e,`valueField`)}),f(we,l),a(()=>{let{value:e}=d;e&&e.sync()});let K=x(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{height:r,borderRadius:i,color:a,groupHeaderTextColor:o,actionDividerColor:s,optionTextColorPressed:l,optionTextColor:u,optionTextColorDisabled:d,optionTextColorActive:f,optionOpacityDisabled:p,optionCheckColor:m,actionTextColor:h,optionColorPending:g,optionColorActive:_,loadingColor:v,loadingSize:y,optionColorActivePending:b,[w(`optionFontSize`,t)]:x,[w(`optionHeight`,t)]:S,[w(`optionPadding`,t)]:C}}=c.value;return{"--n-height":r,"--n-action-divider-color":s,"--n-action-text-color":h,"--n-bezier":n,"--n-border-radius":i,"--n-color":a,"--n-option-font-size":x,"--n-group-header-text-color":o,"--n-option-check-color":m,"--n-option-color-pending":g,"--n-option-color-active":_,"--n-option-color-active-pending":b,"--n-option-height":S,"--n-option-opacity-disabled":p,"--n-option-text-color":u,"--n-option-text-color-active":f,"--n-option-text-color-disabled":d,"--n-option-text-color-pressed":l,"--n-option-padding":C,"--n-option-padding-left":L(C,`left`),"--n-option-padding-right":L(C,`right`),"--n-loading-color":v,"--n-loading-size":y}}),{inlineThemeDisabled:q}=e,J=q?ee(`internal-select-menu`,x(()=>e.size[0]),K,e):void 0,Y={selfRef:l,next:V,prev:re,getPendingTmNode:F};return Be(l,e.onResize),Object.assign({mergedTheme:c,mergedClsPrefix:t,rtlEnabled:s,virtualListRef:u,scrollbarRef:d,itemSize:T,padding:E,flattenedNodes:p,empty:k,mergedRenderEmpty:A,virtualListContainer(){let{value:e}=u;return e?.listElRef},virtualListContent(){let{value:e}=u;return e?.itemsElRef},doScroll:M,handleFocusin:W,handleFocusout:G,handleKeyUp:R,handleKeyDown:ne,handleMouseDown:B,handleVirtualListResize:P,handleVirtualListScroll:N,cssVars:q?void 0:K,themeClass:J?.themeClass,onRender:J?.onRender},Y)},render(){let{$slots:e,virtualScroll:n,clsPrefix:r,mergedTheme:i,themeClass:a,onRender:o}=this;return o?.(),t(`div`,{ref:`selfRef`,tabindex:this.focusable?0:-1,class:[`${r}-base-select-menu`,`${r}-base-select-menu--${this.size}-size`,this.rtlEnabled&&`${r}-base-select-menu--rtl`,a,this.multiple&&`${r}-base-select-menu--multiple`],style:this.cssVars,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onKeyup:this.handleKeyUp,onKeydown:this.handleKeyDown,onMousedown:this.handleMouseDown,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},I(e.header,e=>e&&t(`div`,{class:`${r}-base-select-menu__header`,"data-header":!0,key:`header`},e)),this.loading?t(`div`,{class:`${r}-base-select-menu__loading`},t(H,{clsPrefix:r,strokeWidth:20})):this.empty?t(`div`,{class:`${r}-base-select-menu__empty`,"data-empty":!0},P(e.empty,()=>[this.mergedRenderEmpty?.call(this)||t(Z,{theme:i.peers.Empty,themeOverrides:i.peerOverrides.Empty,size:this.size})])):t(V,Object.assign({ref:`scrollbarRef`,theme:i.peers.Scrollbar,themeOverrides:i.peerOverrides.Scrollbar,scrollable:this.scrollable,container:n?this.virtualListContainer:void 0,content:n?this.virtualListContent:void 0,onScroll:n?void 0:this.doScroll},this.scrollbarProps),{default:()=>n?t(ze,{ref:`virtualListRef`,class:`${r}-virtual-list`,items:this.flattenedNodes,itemSize:this.itemSize,showScrollbar:!1,paddingTop:this.padding.top,paddingBottom:this.padding.bottom,onResize:this.handleVirtualListResize,onScroll:this.handleVirtualListScroll,itemResizable:!0},{default:({item:e})=>e.isGroup?t(Ze,{key:e.key,clsPrefix:r,tmNode:e}):e.ignored?null:t($e,{clsPrefix:r,key:e.key,tmNode:e})}):t(`div`,{class:`${r}-base-select-menu-option-wrapper`,style:{paddingTop:this.padding.top,paddingBottom:this.padding.bottom}},this.flattenedNodes.map(e=>e.isGroup?t(Ze,{key:e.key,clsPrefix:r,tmNode:e}):t($e,{clsPrefix:r,key:e.key,tmNode:e})))}),I(e.action,e=>e&&[t(`div`,{class:`${r}-base-select-menu__action`,"data-action":!0,key:`action`},e),t(Xe,{onFocus:this.onTabOut,key:`focus-detector`})]))}}),nt=E({name:`InternalSelectionSuffix`,props:{clsPrefix:{type:String,required:!0},showArrow:{type:Boolean,default:void 0},showClear:{type:Boolean,default:void 0},loading:{type:Boolean,default:!1},onClear:Function},setup(e,{slots:n}){return()=>{let{clsPrefix:r}=e;return t(H,{clsPrefix:r,class:`${r}-base-suffix`,strokeWidth:24,scale:.85,show:e.loading},{default:()=>e.showArrow?t(Ye,{clsPrefix:r,show:e.showClear,onClear:e.onClear},{placeholder:()=>t(X,{clsPrefix:r,class:`${r}-base-suffix__arrow`},{default:()=>P(n.default,()=>[t(We,null)])})}):null})}}}),rt=h([p(`base-selection`,`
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
 `,[p(`base-loading`,`
 color: var(--n-loading-color);
 `),p(`base-selection-tags`,`min-height: var(--n-height);`),l(`border, state-border`,`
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
 `),l(`state-border`,`
 z-index: 1;
 border-color: #0000;
 `),p(`base-suffix`,`
 cursor: pointer;
 position: absolute;
 top: 50%;
 transform: translateY(-50%);
 right: 10px;
 `,[l(`arrow`,`
 font-size: var(--n-arrow-size);
 color: var(--n-arrow-color);
 transition: color .3s var(--n-bezier);
 `)]),p(`base-selection-overlay`,`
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
 `,[l(`wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),p(`base-selection-placeholder`,`
 color: var(--n-placeholder-color);
 `,[l(`inner`,`
 max-width: 100%;
 overflow: hidden;
 `)]),p(`base-selection-tags`,`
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
 `),p(`base-selection-label`,`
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
 `,[p(`base-selection-input`,`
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
 `,[l(`content`,`
 text-overflow: ellipsis;
 overflow: hidden;
 white-space: nowrap; 
 `)]),l(`render-label`,`
 color: var(--n-text-color);
 `)]),y(`disabled`,[h(`&:hover`,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-hover);
 border: var(--n-border-hover);
 `)]),e(`focus`,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-focus);
 border: var(--n-border-focus);
 `)]),e(`active`,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-active);
 border: var(--n-border-active);
 `),p(`base-selection-label`,`background-color: var(--n-color-active);`),p(`base-selection-tags`,`background-color: var(--n-color-active);`)])]),e(`disabled`,`cursor: not-allowed;`,[l(`arrow`,`
 color: var(--n-arrow-color-disabled);
 `),p(`base-selection-label`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[p(`base-selection-input`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 `),l(`render-label`,`
 color: var(--n-text-color-disabled);
 `)]),p(`base-selection-tags`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `),p(`base-selection-placeholder`,`
 cursor: not-allowed;
 color: var(--n-placeholder-color-disabled);
 `)]),p(`base-selection-input-tag`,`
 height: calc(var(--n-height) - 6px);
 line-height: calc(var(--n-height) - 6px);
 outline: none;
 display: none;
 position: relative;
 margin-bottom: 3px;
 max-width: 100%;
 vertical-align: bottom;
 `,[l(`input`,`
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
 `),l(`mirror`,`
 position: absolute;
 left: 0;
 top: 0;
 white-space: pre;
 visibility: hidden;
 user-select: none;
 -webkit-user-select: none;
 opacity: 0;
 `)]),[`warning`,`error`].map(t=>e(`${t}-status`,[l(`state-border`,`border: var(--n-border-${t});`),y(`disabled`,[h(`&:hover`,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-hover-${t});
 border: var(--n-border-hover-${t});
 `)]),e(`active`,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-active-${t});
 border: var(--n-border-active-${t});
 `),p(`base-selection-label`,`background-color: var(--n-color-active-${t});`),p(`base-selection-tags`,`background-color: var(--n-color-active-${t});`)]),e(`focus`,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${t});
 border: var(--n-border-focus-${t});
 `)])])]))]),p(`base-selection-popover`,`
 margin-bottom: -3px;
 display: flex;
 flex-wrap: wrap;
 margin-right: -8px;
 `),p(`base-selection-tag-wrapper`,`
 max-width: 100%;
 display: inline-flex;
 padding: 0 7px 3px 0;
 `,[h(`&:last-child`,`padding-right: 0;`),p(`tag`,`
 font-size: 14px;
 max-width: 100%;
 `,[l(`content`,`
 line-height: 1.25;
 text-overflow: ellipsis;
 overflow: hidden;
 `)])])]),it=E({name:`InternalSelection`,props:Object.assign(Object.assign({},b.props),{clsPrefix:{type:String,required:!0},bordered:{type:Boolean,default:void 0},active:Boolean,pattern:{type:String,default:``},placeholder:String,selectedOption:{type:Object,default:null},selectedOptions:{type:Array,default:null},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},multiple:Boolean,filterable:Boolean,clearable:Boolean,disabled:Boolean,size:{type:String,default:`medium`},loading:Boolean,autofocus:Boolean,showArrow:{type:Boolean,default:!0},inputProps:Object,focused:Boolean,renderTag:Function,onKeydown:Function,onClick:Function,onBlur:Function,onFocus:Function,onDeleteOption:Function,maxTagCount:[String,Number],ellipsisTagPopoverProps:Object,onClear:Function,onPatternInput:Function,onPatternFocus:Function,onPatternBlur:Function,renderLabel:Function,status:String,inlineThemeDisabled:Boolean,ignoreComposition:{type:Boolean,default:!0},onResize:Function}),setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:n}=O(e),r=ae(`InternalSelection`,n,t),i=C(null),s=C(null),c=C(null),l=C(null),u=C(null),d=C(null),f=C(null),p=C(null),h=C(null),v=C(null),y=C(!1),S=C(!1),T=C(!1),E=b(`InternalSelection`,`-internal-selection`,rt,xe,e,_(e,`clsPrefix`)),D=x(()=>e.clearable&&!e.disabled&&(T.value||e.active)),k=x(()=>e.selectedOption?e.renderTag?e.renderTag({option:e.selectedOption,handleClose:()=>{}}):e.renderLabel?e.renderLabel(e.selectedOption,!0):he(e.selectedOption[e.labelField],e.selectedOption,!0):e.placeholder),A=x(()=>{let t=e.selectedOption;if(t)return t[e.labelField]}),j=x(()=>e.multiple?!!(Array.isArray(e.selectedOptions)&&e.selectedOptions.length):e.selectedOption!==null);function M(){var t;let{value:n}=i;if(n){let{value:r}=s;r&&(r.style.width=`${n.offsetWidth}px`,e.maxTagCount!==`responsive`&&((t=h.value)==null||t.sync({showAllItemsBeforeCalculate:!1})))}}function N(){let{value:e}=v;e&&(e.style.display=`none`)}function P(){let{value:e}=v;e&&(e.style.display=`inline-block`)}m(_(e,`active`),e=>{e||N()}),m(_(e,`pattern`),()=>{e.multiple&&o(M)});function F(t){let{onFocus:n}=e;n&&n(t)}function I(t){let{onBlur:n}=e;n&&n(t)}function te(t){let{onDeleteOption:n}=e;n&&n(t)}function R(t){let{onClear:n}=e;n&&n(t)}function z(t){let{onPatternInput:n}=e;n&&n(t)}function ne(e){(!e.relatedTarget||!c.value?.contains(e.relatedTarget))&&F(e)}function B(e){c.value?.contains(e.relatedTarget)||I(e)}function V(e){R(e)}function re(){T.value=!0}function H(){T.value=!1}function U(t){!e.active||!e.filterable||t.target!==s.value&&t.preventDefault()}function W(e){te(e)}let G=C(!1);function K(t){if(t.key===`Backspace`&&!G.value&&!e.pattern.length){let{selectedOptions:t}=e;t?.length&&W(t[t.length-1])}}let q=null;function J(t){let{value:n}=i;n&&(n.textContent=t.target.value,M()),e.ignoreComposition&&G.value?q=t:z(t)}function Y(){G.value=!0}function ie(){G.value=!1,e.ignoreComposition&&z(q),q=null}function X(t){var n;S.value=!0,(n=e.onPatternFocus)==null||n.call(e,t)}function oe(t){var n;S.value=!1,(n=e.onPatternBlur)==null||n.call(e,t)}function Z(){var t,n;if(e.filterable)S.value=!1,(t=d.value)==null||t.blur(),(n=s.value)==null||n.blur();else if(e.multiple){let{value:e}=l;e?.blur()}else{let{value:e}=u;e?.blur()}}function Q(){var t,n,r;e.filterable?(S.value=!1,(t=d.value)==null||t.focus()):e.multiple?(n=l.value)==null||n.focus():(r=u.value)==null||r.focus()}function se(){let{value:e}=s;e&&(P(),e.focus())}function ce(){let{value:e}=s;e&&e.blur()}function le(e){let{value:t}=f;t&&t.setTextContent(`+${e}`)}function ue(){let{value:e}=p;return e}function de(){return s.value}let fe=null;function $(){fe!==null&&window.clearTimeout(fe)}function pe(){e.active||($(),fe=window.setTimeout(()=>{j.value&&(y.value=!0)},100))}function me(){$()}function ge(e){e||($(),y.value=!1)}m(j,e=>{e||(y.value=!1)}),a(()=>{g(()=>{let t=d.value;t&&(e.disabled?t.removeAttribute(`tabindex`):t.tabIndex=S.value?-1:0)})}),Be(c,e.onResize);let{inlineThemeDisabled:_e}=e,ve=x(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{fontWeight:r,borderRadius:i,color:a,placeholderColor:o,textColor:s,paddingSingle:c,paddingMultiple:l,caretColor:u,colorDisabled:d,textColorDisabled:f,placeholderColorDisabled:p,colorActive:m,boxShadowFocus:h,boxShadowActive:g,boxShadowHover:_,border:v,borderFocus:y,borderHover:b,borderActive:x,arrowColor:S,arrowColorDisabled:C,loadingColor:T,colorActiveWarning:D,boxShadowFocusWarning:O,boxShadowActiveWarning:ee,boxShadowHoverWarning:k,borderWarning:A,borderFocusWarning:j,borderHoverWarning:M,borderActiveWarning:N,colorActiveError:P,boxShadowFocusError:F,boxShadowActiveError:I,boxShadowHoverError:te,borderError:R,borderFocusError:z,borderHoverError:ne,borderActiveError:B,clearColor:V,clearColorHover:re,clearColorPressed:H,clearSize:U,arrowSize:W,[w(`height`,t)]:G,[w(`fontSize`,t)]:K}}=E.value,q=L(c),J=L(l);return{"--n-bezier":n,"--n-border":v,"--n-border-active":x,"--n-border-focus":y,"--n-border-hover":b,"--n-border-radius":i,"--n-box-shadow-active":g,"--n-box-shadow-focus":h,"--n-box-shadow-hover":_,"--n-caret-color":u,"--n-color":a,"--n-color-active":m,"--n-color-disabled":d,"--n-font-size":K,"--n-height":G,"--n-padding-single-top":q.top,"--n-padding-multiple-top":J.top,"--n-padding-single-right":q.right,"--n-padding-multiple-right":J.right,"--n-padding-single-left":q.left,"--n-padding-multiple-left":J.left,"--n-padding-single-bottom":q.bottom,"--n-padding-multiple-bottom":J.bottom,"--n-placeholder-color":o,"--n-placeholder-color-disabled":p,"--n-text-color":s,"--n-text-color-disabled":f,"--n-arrow-color":S,"--n-arrow-color-disabled":C,"--n-loading-color":T,"--n-color-active-warning":D,"--n-box-shadow-focus-warning":O,"--n-box-shadow-active-warning":ee,"--n-box-shadow-hover-warning":k,"--n-border-warning":A,"--n-border-focus-warning":j,"--n-border-hover-warning":M,"--n-border-active-warning":N,"--n-color-active-error":P,"--n-box-shadow-focus-error":F,"--n-box-shadow-active-error":I,"--n-box-shadow-hover-error":te,"--n-border-error":R,"--n-border-focus-error":z,"--n-border-hover-error":ne,"--n-border-active-error":B,"--n-clear-size":U,"--n-clear-color":V,"--n-clear-color-hover":re,"--n-clear-color-pressed":H,"--n-arrow-size":W,"--n-font-weight":r}}),ye=_e?ee(`internal-selection`,x(()=>e.size[0]),ve,e):void 0;return{mergedTheme:E,mergedClearable:D,mergedClsPrefix:t,rtlEnabled:r,patternInputFocused:S,filterablePlaceholder:k,label:A,selected:j,showTagsPanel:y,isComposing:G,counterRef:f,counterWrapperRef:p,patternInputMirrorRef:i,patternInputRef:s,selfRef:c,multipleElRef:l,singleElRef:u,patternInputWrapperRef:d,overflowRef:h,inputTagElRef:v,handleMouseDown:U,handleFocusin:ne,handleClear:V,handleMouseEnter:re,handleMouseLeave:H,handleDeleteOption:W,handlePatternKeyDown:K,handlePatternInputInput:J,handlePatternInputBlur:oe,handlePatternInputFocus:X,handleMouseEnterCounter:pe,handleMouseLeaveCounter:me,handleFocusout:B,handleCompositionEnd:ie,handleCompositionStart:Y,onPopoverUpdateShow:ge,focus:Q,focusInput:se,blur:Z,blurInput:ce,updateCounter:le,getCounter:ue,getTail:de,renderLabel:e.renderLabel,cssVars:_e?void 0:ve,themeClass:ye?.themeClass,onRender:ye?.onRender}},render(){let{status:e,multiple:n,size:r,disabled:i,filterable:a,maxTagCount:o,bordered:s,clsPrefix:c,ellipsisTagPopoverProps:l,onRender:u,renderTag:d,renderLabel:f}=this;u?.();let p=o===`responsive`,m=typeof o==`number`,h=p||m,g=t(K,null,{default:()=>t(nt,{clsPrefix:c,loading:this.loading,showArrow:this.showArrow,showClear:this.mergedClearable&&this.selected,onClear:this.handleClear},{default:()=>{var e;return(e=this.$slots).arrow?.call(e)}})}),_;if(n){let{labelField:e}=this,n=n=>t(`div`,{class:`${c}-base-selection-tag-wrapper`,key:n.value},d?d({option:n,handleClose:()=>{this.handleDeleteOption(n)}}):t(Q,{size:r,closable:!n.disabled,disabled:i,onClose:()=>{this.handleDeleteOption(n)},internalCloseIsButtonTag:!1,internalCloseFocusable:!1},{default:()=>f?f(n,!0):he(n[e],n,!0)})),s=()=>(m?this.selectedOptions.slice(0,o):this.selectedOptions).map(n),u=a?t(`div`,{class:`${c}-base-selection-input-tag`,ref:`inputTagElRef`,key:`__input-tag__`},t(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,tabindex:-1,disabled:i,value:this.pattern,autofocus:this.autofocus,class:`${c}-base-selection-input-tag__input`,onBlur:this.handlePatternInputBlur,onFocus:this.handlePatternInputFocus,onKeydown:this.handlePatternKeyDown,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),t(`span`,{ref:`patternInputMirrorRef`,class:`${c}-base-selection-input-tag__mirror`},this.pattern)):null,v=p?()=>t(`div`,{class:`${c}-base-selection-tag-wrapper`,ref:`counterWrapperRef`},t(Q,{size:r,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,onMouseleave:this.handleMouseLeaveCounter,disabled:i})):void 0,y;if(m){let e=this.selectedOptions.length-o;e>0&&(y=t(`div`,{class:`${c}-base-selection-tag-wrapper`,key:`__counter__`},t(Q,{size:r,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,disabled:i},{default:()=>`+${e}`})))}let b=p?a?t(pe,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,getTail:this.getTail,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:s,counter:v,tail:()=>u}):t(pe,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:s,counter:v}):m&&y?s().concat(y):s(),x=h?()=>t(`div`,{class:`${c}-base-selection-popover`},p?s():this.selectedOptions.map(n)):void 0,S=h?Object.assign({show:this.showTagsPanel,trigger:`hover`,overlap:!0,placement:`top`,width:`trigger`,onUpdateShow:this.onPopoverUpdateShow,theme:this.mergedTheme.peers.Popover,themeOverrides:this.mergedTheme.peerOverrides.Popover},l):null,C=!this.selected&&(!this.active||!this.pattern&&!this.isComposing)?t(`div`,{class:`${c}-base-selection-placeholder ${c}-base-selection-overlay`},t(`div`,{class:`${c}-base-selection-placeholder__inner`},this.placeholder)):null,w=a?t(`div`,{ref:`patternInputWrapperRef`,class:`${c}-base-selection-tags`},b,p?null:u,g):t(`div`,{ref:`multipleElRef`,class:`${c}-base-selection-tags`,tabindex:i?void 0:0},b,g);_=t(T,null,h?t(fe,Object.assign({},S,{scrollable:!0,style:`max-height: calc(var(--v-target-height) * 6.6);`}),{trigger:()=>w,default:x}):w,C)}else if(a){let e=this.pattern||this.isComposing,n=this.active?!e:!this.selected,r=!this.active&&this.selected;_=t(`div`,{ref:`patternInputWrapperRef`,class:`${c}-base-selection-label`,title:this.patternInputFocused?void 0:Ve(this.label)},t(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,class:`${c}-base-selection-input`,value:this.active?this.pattern:``,placeholder:``,readonly:i,disabled:i,tabindex:-1,autofocus:this.autofocus,onFocus:this.handlePatternInputFocus,onBlur:this.handlePatternInputBlur,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),r?t(`div`,{class:`${c}-base-selection-label__render-label ${c}-base-selection-overlay`,key:`input`},t(`div`,{class:`${c}-base-selection-overlay__wrapper`},d?d({option:this.selectedOption,handleClose:()=>{}}):f?f(this.selectedOption,!0):he(this.label,this.selectedOption,!0))):null,n?t(`div`,{class:`${c}-base-selection-placeholder ${c}-base-selection-overlay`,key:`placeholder`},t(`div`,{class:`${c}-base-selection-overlay__wrapper`},this.filterablePlaceholder)):null,g)}else _=t(`div`,{ref:`singleElRef`,class:`${c}-base-selection-label`,tabindex:this.disabled?void 0:0},this.label===void 0?t(`div`,{class:`${c}-base-selection-placeholder ${c}-base-selection-overlay`,key:`placeholder`},t(`div`,{class:`${c}-base-selection-placeholder__inner`},this.placeholder)):t(`div`,{class:`${c}-base-selection-input`,title:Ve(this.label),key:`input`},t(`div`,{class:`${c}-base-selection-input__content`},d?d({option:this.selectedOption,handleClose:()=>{}}):f?f(this.selectedOption,!0):he(this.label,this.selectedOption,!0))),g);return t(`div`,{ref:`selfRef`,class:[`${c}-base-selection`,this.rtlEnabled&&`${c}-base-selection--rtl`,this.themeClass,e&&`${c}-base-selection--${e}-status`,{[`${c}-base-selection--active`]:this.active,[`${c}-base-selection--selected`]:this.selected||this.active&&this.pattern,[`${c}-base-selection--disabled`]:this.disabled,[`${c}-base-selection--multiple`]:this.multiple,[`${c}-base-selection--focus`]:this.focused}],style:this.cssVars,onClick:this.onClick,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onKeydown:this.onKeydown,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onMousedown:this.handleMouseDown},_,s?t(`div`,{class:`${c}-base-selection__border`}):null,s?t(`div`,{class:`${c}-base-selection__state-border`}):null)}}),at=d(`n-input`),ot=p(`input`,`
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
`,[l(`input, textarea`,`
 overflow: hidden;
 flex-grow: 1;
 position: relative;
 `),l(`input-el, textarea-el, input-mirror, textarea-mirror, separator, placeholder`,`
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
 `),l(`input-el, textarea-el`,`
 -webkit-appearance: none;
 scrollbar-width: none;
 width: 100%;
 min-width: 0;
 text-decoration-color: var(--n-text-decoration-color);
 color: var(--n-text-color);
 caret-color: var(--n-caret-color);
 background-color: transparent;
 `,[h(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `),h(`&::placeholder`,`
 color: #0000;
 -webkit-text-fill-color: transparent !important;
 `),h(`&:-webkit-autofill ~`,[l(`placeholder`,`display: none;`)])]),e(`round`,[y(`textarea`,`border-radius: calc(var(--n-height) / 2);`)]),l(`placeholder`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 overflow: hidden;
 color: var(--n-placeholder-color);
 `,[h(`span`,`
 width: 100%;
 display: inline-block;
 `)]),e(`textarea`,[l(`placeholder`,`overflow: visible;`)]),y(`autosize`,`width: 100%;`),e(`autosize`,[l(`textarea-el, input-el`,`
 position: absolute;
 top: 0;
 left: 0;
 height: 100%;
 `)]),p(`input-wrapper`,`
 overflow: hidden;
 display: inline-flex;
 flex-grow: 1;
 position: relative;
 padding-left: var(--n-padding-left);
 padding-right: var(--n-padding-right);
 `),l(`input-mirror`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre;
 pointer-events: none;
 `),l(`input-el`,`
 padding: 0;
 height: var(--n-height);
 line-height: var(--n-height);
 `,[h(`&[type=password]::-ms-reveal`,`display: none;`),h(`+`,[l(`placeholder`,`
 display: flex;
 align-items: center; 
 `)])]),y(`textarea`,[l(`placeholder`,`white-space: nowrap;`)]),l(`eye`,`
 display: flex;
 align-items: center;
 justify-content: center;
 transition: color .3s var(--n-bezier);
 `),e(`textarea`,`width: 100%;`,[p(`input-word-count`,`
 position: absolute;
 right: var(--n-padding-right);
 bottom: var(--n-padding-vertical);
 `),e(`resizable`,[p(`input-wrapper`,`
 resize: vertical;
 min-height: var(--n-height);
 `)]),l(`textarea-el, textarea-mirror, placeholder`,`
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
 `),l(`textarea-mirror`,`
 width: 100%;
 pointer-events: none;
 overflow: hidden;
 visibility: hidden;
 position: static;
 white-space: pre-wrap;
 overflow-wrap: break-word;
 `)]),e(`pair`,[l(`input-el, placeholder`,`text-align: center;`),l(`separator`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 white-space: nowrap;
 `,[p(`icon`,`
 color: var(--n-icon-color);
 `),p(`base-icon`,`
 color: var(--n-icon-color);
 `)])]),e(`disabled`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[l(`border`,`border: var(--n-border-disabled);`),l(`input-el, textarea-el`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 text-decoration-color: var(--n-text-color-disabled);
 `),l(`placeholder`,`color: var(--n-placeholder-color-disabled);`),l(`separator`,`color: var(--n-text-color-disabled);`,[p(`icon`,`
 color: var(--n-icon-color-disabled);
 `),p(`base-icon`,`
 color: var(--n-icon-color-disabled);
 `)]),p(`input-word-count`,`
 color: var(--n-count-text-color-disabled);
 `),l(`suffix, prefix`,`color: var(--n-text-color-disabled);`,[p(`icon`,`
 color: var(--n-icon-color-disabled);
 `),p(`internal-icon`,`
 color: var(--n-icon-color-disabled);
 `)])]),y(`disabled`,[l(`eye`,`
 color: var(--n-icon-color);
 cursor: pointer;
 `,[h(`&:hover`,`
 color: var(--n-icon-color-hover);
 `),h(`&:active`,`
 color: var(--n-icon-color-pressed);
 `)]),h(`&:hover`,[l(`state-border`,`border: var(--n-border-hover);`)]),e(`focus`,`background-color: var(--n-color-focus);`,[l(`state-border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),l(`border, state-border`,`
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
 `),l(`state-border`,`
 border-color: #0000;
 z-index: 1;
 `),l(`prefix`,`margin-right: 4px;`),l(`suffix`,`
 margin-left: 4px;
 `),l(`suffix, prefix`,`
 transition: color .3s var(--n-bezier);
 flex-wrap: nowrap;
 flex-shrink: 0;
 line-height: var(--n-height);
 white-space: nowrap;
 display: inline-flex;
 align-items: center;
 justify-content: center;
 color: var(--n-suffix-text-color);
 `,[p(`base-loading`,`
 font-size: var(--n-icon-size);
 margin: 0 2px;
 color: var(--n-loading-color);
 `),p(`base-clear`,`
 font-size: var(--n-icon-size);
 `,[l(`placeholder`,[p(`base-icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)])]),h(`>`,[p(`icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)]),p(`base-icon`,`
 font-size: var(--n-icon-size);
 `)]),p(`input-word-count`,`
 pointer-events: none;
 line-height: 1.5;
 font-size: .85em;
 color: var(--n-count-text-color);
 transition: color .3s var(--n-bezier);
 margin-left: 4px;
 font-variant: tabular-nums;
 `),[`warning`,`error`].map(t=>e(`${t}-status`,[y(`disabled`,[p(`base-loading`,`
 color: var(--n-loading-color-${t})
 `),l(`input-el, textarea-el`,`
 caret-color: var(--n-caret-color-${t});
 `),l(`state-border`,`
 border: var(--n-border-${t});
 `),h(`&:hover`,[l(`state-border`,`
 border: var(--n-border-hover-${t});
 `)]),h(`&:focus`,`
 background-color: var(--n-color-focus-${t});
 `,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${t});
 border: var(--n-border-focus-${t});
 `)]),e(`focus`,`
 background-color: var(--n-color-focus-${t});
 `,[l(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${t});
 border: var(--n-border-focus-${t});
 `)])])]))]),st=p(`input`,[e(`disabled`,[l(`input-el, textarea-el`,`
 -webkit-text-fill-color: var(--n-text-color-disabled);
 `)])]);function ct(e){let t=0;for(let n of e)t++;return t}function lt(e){return e===``||e==null}function ut(e){let t=C(null);function n(){let{value:n}=e;if(!n?.focus){i();return}let{selectionStart:r,selectionEnd:a,value:o}=n;if(r==null||a==null){i();return}t.value={start:r,end:a,beforeText:o.slice(0,r),afterText:o.slice(a)}}function r(){var n;let{value:r}=t,{value:i}=e;if(!r||!i)return;let{value:a}=i,{start:o,beforeText:s,afterText:c}=r,l=a.length;if(a.endsWith(c))l=a.length-c.length;else if(a.startsWith(s))l=s.length;else{let e=s[o-1],t=a.indexOf(e,o-1);t!==-1&&(l=t+1)}(n=i.setSelectionRange)==null||n.call(i,l,l)}function i(){t.value=null}return m(e,i),{recordCursor:n,restoreCursor:r}}var dt=E({name:`InputWordCount`,setup(e,{slots:n}){let{mergedValueRef:r,maxlengthRef:i,mergedClsPrefixRef:a,countGraphemesRef:o}=c(at),s=x(()=>{let{value:e}=r;return e===null||Array.isArray(e)?0:(o.value||ct)(e)});return()=>{let{value:e}=i,{value:o}=r;return t(`span`,{class:`${a.value}-input-word-count`},F(n.default,{value:o===null||Array.isArray(o)?``:o},()=>[e===void 0?s.value:`${s.value} / ${e}`]))}}}),ft=Object.assign(Object.assign({},b.props),{bordered:{type:Boolean,default:void 0},type:{type:String,default:`text`},placeholder:[Array,String],defaultValue:{type:[String,Array],default:null},value:[String,Array],disabled:{type:Boolean,default:void 0},size:String,rows:{type:[Number,String],default:3},round:Boolean,minlength:[String,Number],maxlength:[String,Number],clearable:Boolean,autosize:{type:[Boolean,Object],default:!1},pair:Boolean,separator:String,readonly:{type:[String,Boolean],default:!1},passivelyActivated:Boolean,showPasswordOn:String,stateful:{type:Boolean,default:!0},autofocus:Boolean,inputProps:Object,resizable:{type:Boolean,default:!0},showCount:Boolean,loading:{type:Boolean,default:void 0},allowInput:Function,renderCount:Function,onMousedown:Function,onKeydown:Function,onKeyup:[Function,Array],onInput:[Function,Array],onFocus:[Function,Array],onBlur:[Function,Array],onClick:[Function,Array],onChange:[Function,Array],onClear:[Function,Array],countGraphemes:Function,status:String,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],textDecoration:[String,Array],attrSize:{type:Number,default:20},onInputBlur:[Function,Array],onInputFocus:[Function,Array],onDeactivate:[Function,Array],onActivate:[Function,Array],onWrapperFocus:[Function,Array],onWrapperBlur:[Function,Array],internalDeactivateOnEnter:Boolean,internalForceFocus:Boolean,internalLoadingBeforeSuffix:{type:Boolean,default:!0},showPasswordToggle:Boolean}),pt=E({name:`Input`,props:ft,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:n,inlineThemeDisabled:r,mergedRtlRef:i,mergedComponentPropsRef:s}=O(e),c=b(`Input`,`-input`,ot,ce,e,t);J&&re(`-input-safari`,st,t);let l=C(null),d=C(null),p=C(null),h=C(null),v=C(null),y=C(null),S=C(null),T=ut(S),E=C(null),{localeRef:D}=oe(`Input`),k=C(e.defaultValue),A=_(e,`value`),M=ve(A,k),P=te(e,{mergedSize:t=>{let{size:n}=e;if(n)return n;let{mergedSize:r}=t||{};return r?.value?r.value:s?.value?.Input?.size||`medium`}}),{mergedSizeRef:F,mergedDisabledRef:I,mergedStatusRef:R}=P,z=C(!1),B=C(!1),V=C(!1),H=C(!1),U=null,W=x(()=>{let{placeholder:t,pair:n}=e;return n?Array.isArray(t)?t:t===void 0?[``,``]:[t,t]:t===void 0?[D.value.placeholder]:[t]}),G=x(()=>{let{value:e}=V,{value:t}=M,{value:n}=W;return!e&&(lt(t)||Array.isArray(t)&&lt(t[0]))&&n[0]}),K=x(()=>{let{value:e}=V,{value:t}=M,{value:n}=W;return!e&&n[1]&&(lt(t)||Array.isArray(t)&&lt(t[1]))}),Y=q(()=>e.internalForceFocus||z.value),ie=q(()=>{if(I.value||e.readonly||!e.clearable||!Y.value&&!B.value)return!1;let{value:t}=M,{value:n}=Y;return e.pair?!!(Array.isArray(t)&&(t[0]||t[1]))&&(B.value||n):!!t&&(B.value||n)}),X=x(()=>{let{showPasswordOn:t}=e;if(t)return t;if(e.showPasswordToggle)return`click`}),Z=C(!1),Q=x(()=>{let{textDecoration:t}=e;return t?Array.isArray(t)?t.map(e=>({textDecoration:e})):[{textDecoration:t}]:[``,``]}),se=C(void 0),le=()=>{if(e.type===`textarea`){let{autosize:t}=e;if(t&&(se.value=E.value?.$el?.offsetWidth),!d.value||typeof t==`boolean`)return;let{paddingTop:n,paddingBottom:r,lineHeight:i}=window.getComputedStyle(d.value),a=Number(n.slice(0,-2)),o=Number(r.slice(0,-2)),s=Number(i.slice(0,-2)),{value:c}=p;if(!c)return;if(t.minRows){let e=Math.max(t.minRows,1),n=`${a+o+s*e}px`;c.style.minHeight=n}if(t.maxRows){let e=`${a+o+s*t.maxRows}px`;c.style.maxHeight=e}}},ue=x(()=>{let{maxlength:t}=e;return t===void 0?void 0:Number(t)});a(()=>{let{value:e}=M;Array.isArray(e)||Qe(e)});let de=u().proxy;function fe(t,n){let{onUpdateValue:r,"onUpdate:value":i,onInput:a}=e,{nTriggerFormInput:o}=P;r&&N(r,t,n),i&&N(i,t,n),a&&N(a,t,n),k.value=t,o()}function $(t,n){let{onChange:r}=e,{nTriggerFormChange:i}=P;r&&N(r,t,n),k.value=t,i()}function pe(t){let{onBlur:n}=e,{nTriggerFormBlur:r}=P;n&&N(n,t),r()}function me(t){let{onFocus:n}=e,{nTriggerFormFocus:r}=P;n&&N(n,t),r()}function he(t){let{onClear:n}=e;n&&N(n,t)}function ge(t){let{onInputBlur:n}=e;n&&N(n,t)}function _e(t){let{onInputFocus:n}=e;n&&N(n,t)}function ye(){let{onDeactivate:t}=e;t&&N(t)}function be(){let{onActivate:t}=e;t&&N(t)}function xe(t){let{onClick:n}=e;n&&N(n,t)}function Se(t){let{onWrapperFocus:n}=e;n&&N(n,t)}function Ce(t){let{onWrapperBlur:n}=e;n&&N(n,t)}function we(){V.value=!0}function Te(e){V.value=!1,e.target===y.value?Ee(e,1):Ee(e,0)}function Ee(t,n=0,r=`input`){let i=t.target.value;if(Qe(i),t instanceof InputEvent&&!t.isComposing&&(V.value=!1),e.type===`textarea`){let{value:e}=E;e&&e.syncUnifiedContainer()}if(U=i,V.value)return;T.recordCursor();let a=De(i);if(a)if(!e.pair)r===`input`?fe(i,{source:n}):$(i,{source:n});else{let{value:e}=M;e=Array.isArray(e)?[e[0],e[1]]:[``,``],e[n]=i,r===`input`?fe(e,{source:n}):$(e,{source:n})}de.$forceUpdate(),a||o(T.restoreCursor)}function De(t){let{countGraphemes:n,maxlength:r,minlength:i}=e;if(n){let e;if(r!==void 0&&(e===void 0&&(e=n(t)),e>Number(r))||i!==void 0&&(e===void 0&&(e=n(t)),e<Number(r)))return!1}let{allowInput:a}=e;return typeof a!=`function`||a(t)}function Oe(e){ge(e),e.relatedTarget===l.value&&ye(),(e.relatedTarget===null||e.relatedTarget!==v.value&&e.relatedTarget!==y.value&&e.relatedTarget!==d.value)&&(H.value=!1),Me(e,`blur`),S.value=null}function ke(e,t){_e(e),z.value=!0,H.value=!0,be(),Me(e,`focus`),t===0?S.value=v.value:t===1?S.value=y.value:t===2&&(S.value=d.value)}function Ae(t){e.passivelyActivated&&(Ce(t),Me(t,`blur`))}function je(t){e.passivelyActivated&&(z.value=!0,Se(t),Me(t,`focus`))}function Me(e,t){e.relatedTarget!==null&&(e.relatedTarget===v.value||e.relatedTarget===y.value||e.relatedTarget===d.value||e.relatedTarget===l.value)||(t===`focus`?(me(e),z.value=!0):t===`blur`&&(pe(e),z.value=!1))}function Ne(e,t){Ee(e,t,`change`)}function Pe(e){xe(e)}function Fe(e){he(e),Ie()}function Ie(){e.pair?(fe([``,``],{source:`clear`}),$([``,``],{source:`clear`})):(fe(``,{source:`clear`}),$(``,{source:`clear`}))}function Le(t){let{onMousedown:n}=e;n&&n(t);let{tagName:r}=t.target;if(r!==`INPUT`&&r!==`TEXTAREA`){if(e.resizable){let{value:e}=l;if(e){let{left:n,top:r,width:i,height:a}=e.getBoundingClientRect();if(n+i-14<t.clientX&&t.clientX<n+i&&r+a-14<t.clientY&&t.clientY<r+a)return}}t.preventDefault(),z.value||Ke()}}function Re(){var t;B.value=!0,e.type===`textarea`&&((t=E.value)==null||t.handleMouseEnterWrapper())}function ze(){var t;B.value=!1,e.type===`textarea`&&((t=E.value)==null||t.handleMouseLeaveWrapper())}function Be(){I.value||X.value===`click`&&(Z.value=!Z.value)}function Ve(e){if(I.value)return;e.preventDefault();let t=e=>{e.preventDefault(),j(`mouseup`,document,t)};if(ne(`mouseup`,document,t),X.value!==`mousedown`)return;Z.value=!0;let n=()=>{Z.value=!1,j(`mouseup`,document,n)};ne(`mouseup`,document,n)}function He(t){e.onKeyup&&N(e.onKeyup,t)}function Ue(t){switch(e.onKeydown&&N(e.onKeydown,t),t.key){case`Escape`:Ge();break;case`Enter`:We(t)}}function We(t){var n,r;if(e.passivelyActivated){let{value:i}=H;if(i){e.internalDeactivateOnEnter&&Ge();return}t.preventDefault(),e.type===`textarea`?(n=d.value)==null||n.focus():(r=v.value)==null||r.focus()}}function Ge(){e.passivelyActivated&&(H.value=!1,o(()=>{var e;(e=l.value)==null||e.focus()}))}function Ke(){var t,n,r;I.value||(e.passivelyActivated?(t=l.value)==null||t.focus():((n=d.value)==null||n.focus(),(r=v.value)==null||r.focus()))}function qe(){l.value?.contains(document.activeElement)&&document.activeElement.blur()}function Je(){var e,t;(e=d.value)==null||e.select(),(t=v.value)==null||t.select()}function Ye(){I.value||(d.value?d.value.focus():v.value&&v.value.focus())}function Xe(){let{value:e}=l;e?.contains(document.activeElement)&&e!==document.activeElement&&Ge()}function Ze(t){if(e.type===`textarea`){let{value:e}=d;e?.scrollTo(t)}else{let{value:e}=v;e?.scrollTo(t)}}function Qe(t){let{type:n,pair:r,autosize:i}=e;if(!r&&i)if(n===`textarea`){let{value:e}=p;e&&(e.textContent=`${t??``}\r\n`)}else{let{value:e}=h;e&&(t?e.textContent=t:e.innerHTML=`&nbsp;`)}}function $e(){le()}let et=C({top:`0`});function tt(e){var t;let{scrollTop:n}=e.target;et.value.top=`${-n}px`,(t=E.value)==null||t.syncUnifiedContainer()}let nt=null;g(()=>{let{autosize:t,type:n}=e;t&&n===`textarea`?nt=m(M,e=>{!Array.isArray(e)&&e!==U&&Qe(e)}):nt?.()});let rt=null;g(()=>{e.type===`textarea`?rt=m(M,e=>{var t;!Array.isArray(e)&&e!==U&&((t=E.value)==null||t.syncUnifiedContainer())}):rt?.()}),f(at,{mergedValueRef:M,maxlengthRef:ue,mergedClsPrefixRef:t,countGraphemesRef:_(e,`countGraphemes`)});let it={wrapperElRef:l,inputElRef:v,textareaElRef:d,isCompositing:V,clear:Ie,focus:Ke,blur:qe,select:Je,deactivate:Xe,activate:Ye,scrollTo:Ze},ct=ae(`Input`,i,t),dt=x(()=>{let{value:e}=F,{common:{cubicBezierEaseInOut:t},self:{color:n,borderRadius:r,textColor:i,caretColor:a,caretColorError:o,caretColorWarning:s,textDecorationColor:l,border:u,borderDisabled:d,borderHover:f,borderFocus:p,placeholderColor:m,placeholderColorDisabled:h,lineHeightTextarea:g,colorDisabled:_,colorFocus:v,textColorDisabled:y,boxShadowFocus:b,iconSize:x,colorFocusWarning:S,boxShadowFocusWarning:C,borderWarning:T,borderFocusWarning:E,borderHoverWarning:D,colorFocusError:O,boxShadowFocusError:ee,borderError:k,borderFocusError:A,borderHoverError:j,clearSize:M,clearColor:N,clearColorHover:P,clearColorPressed:I,iconColor:te,iconColorDisabled:R,suffixTextColor:z,countTextColor:ne,countTextColorDisabled:B,iconColorHover:V,iconColorPressed:re,loadingColor:H,loadingColorError:U,loadingColorWarning:W,fontWeight:G,[w(`padding`,e)]:K,[w(`fontSize`,e)]:q,[w(`height`,e)]:J}}=c.value,{left:Y,right:ie}=L(K);return{"--n-bezier":t,"--n-count-text-color":ne,"--n-count-text-color-disabled":B,"--n-color":n,"--n-font-size":q,"--n-font-weight":G,"--n-border-radius":r,"--n-height":J,"--n-padding-left":Y,"--n-padding-right":ie,"--n-text-color":i,"--n-caret-color":a,"--n-text-decoration-color":l,"--n-border":u,"--n-border-disabled":d,"--n-border-hover":f,"--n-border-focus":p,"--n-placeholder-color":m,"--n-placeholder-color-disabled":h,"--n-icon-size":x,"--n-line-height-textarea":g,"--n-color-disabled":_,"--n-color-focus":v,"--n-text-color-disabled":y,"--n-box-shadow-focus":b,"--n-loading-color":H,"--n-caret-color-warning":s,"--n-color-focus-warning":S,"--n-box-shadow-focus-warning":C,"--n-border-warning":T,"--n-border-focus-warning":E,"--n-border-hover-warning":D,"--n-loading-color-warning":W,"--n-caret-color-error":o,"--n-color-focus-error":O,"--n-box-shadow-focus-error":ee,"--n-border-error":k,"--n-border-focus-error":A,"--n-border-hover-error":j,"--n-loading-color-error":U,"--n-clear-color":N,"--n-clear-size":M,"--n-clear-color-hover":P,"--n-clear-color-pressed":I,"--n-icon-color":te,"--n-icon-color-hover":V,"--n-icon-color-pressed":re,"--n-icon-color-disabled":R,"--n-suffix-text-color":z}}),ft=r?ee(`input`,x(()=>{let{value:e}=F;return e[0]}),dt,e):void 0;return Object.assign(Object.assign({},it),{wrapperElRef:l,inputElRef:v,inputMirrorElRef:h,inputEl2Ref:y,textareaElRef:d,textareaMirrorElRef:p,textareaScrollbarInstRef:E,rtlEnabled:ct,uncontrolledValue:k,mergedValue:M,passwordVisible:Z,mergedPlaceholder:W,showPlaceholder1:G,showPlaceholder2:K,mergedFocus:Y,isComposing:V,activated:H,showClearButton:ie,mergedSize:F,mergedDisabled:I,textDecorationStyle:Q,mergedClsPrefix:t,mergedBordered:n,mergedShowPasswordOn:X,placeholderStyle:et,mergedStatus:R,textAreaScrollContainerWidth:se,handleTextAreaScroll:tt,handleCompositionStart:we,handleCompositionEnd:Te,handleInput:Ee,handleInputBlur:Oe,handleInputFocus:ke,handleWrapperBlur:Ae,handleWrapperFocus:je,handleMouseEnter:Re,handleMouseLeave:ze,handleMouseDown:Le,handleChange:Ne,handleClick:Pe,handleClear:Fe,handlePasswordToggleClick:Be,handlePasswordToggleMousedown:Ve,handleWrapperKeydown:Ue,handleWrapperKeyup:He,handleTextAreaMirrorResize:$e,getTextareaScrollContainer:()=>d.value,mergedTheme:c,cssVars:r?void 0:dt,themeClass:ft?.themeClass,onRender:ft?.onRender})},render(){let{mergedClsPrefix:e,mergedStatus:n,themeClass:r,type:i,countGraphemes:a,onRender:o}=this,s=this.$slots;return o?.(),t(`div`,{ref:`wrapperElRef`,class:[`${e}-input`,`${e}-input--${this.mergedSize}-size`,r,n&&`${e}-input--${n}-status`,{[`${e}-input--rtl`]:this.rtlEnabled,[`${e}-input--disabled`]:this.mergedDisabled,[`${e}-input--textarea`]:i===`textarea`,[`${e}-input--resizable`]:this.resizable&&!this.autosize,[`${e}-input--autosize`]:this.autosize,[`${e}-input--round`]:this.round&&i!==`textarea`,[`${e}-input--pair`]:this.pair,[`${e}-input--focus`]:this.mergedFocus,[`${e}-input--stateful`]:this.stateful}],style:this.cssVars,tabindex:!this.mergedDisabled&&this.passivelyActivated&&!this.activated?0:void 0,onFocus:this.handleWrapperFocus,onBlur:this.handleWrapperBlur,onClick:this.handleClick,onMousedown:this.handleMouseDown,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd,onKeyup:this.handleWrapperKeyup,onKeydown:this.handleWrapperKeydown},t(`div`,{class:`${e}-input-wrapper`},I(s.prefix,n=>n&&t(`div`,{class:`${e}-input__prefix`},n)),i===`textarea`?t(V,{ref:`textareaScrollbarInstRef`,class:`${e}-input__textarea`,container:this.getTextareaScrollContainer,theme:this.theme?.peers?.Scrollbar,themeOverrides:this.themeOverrides?.peers?.Scrollbar,triggerDisplayManually:!0,useUnifiedContainer:!0,internalHoistYRail:!0},{default:()=>{let{textAreaScrollContainerWidth:n}=this,r={width:this.autosize&&n&&`${n}px`};return t(T,null,t(`textarea`,Object.assign({},this.inputProps,{ref:`textareaElRef`,class:[`${e}-input__textarea-el`,this.inputProps?.class],autofocus:this.autofocus,rows:Number(this.rows),placeholder:this.placeholder,value:this.mergedValue,disabled:this.mergedDisabled,maxlength:a?void 0:this.maxlength,minlength:a?void 0:this.minlength,readonly:this.readonly,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,style:[this.textDecorationStyle[0],this.inputProps?.style,r],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,2)},onInput:this.handleInput,onChange:this.handleChange,onScroll:this.handleTextAreaScroll})),this.showPlaceholder1?t(`div`,{class:`${e}-input__placeholder`,style:[this.placeholderStyle,r],key:`placeholder`},this.mergedPlaceholder[0]):null,this.autosize?t(R,{onResize:this.handleTextAreaMirrorResize},{default:()=>t(`div`,{ref:`textareaMirrorElRef`,class:`${e}-input__textarea-mirror`,key:`mirror`})}):null)}}):t(`div`,{class:`${e}-input__input`},t(`input`,Object.assign({type:i===`password`&&this.mergedShowPasswordOn&&this.passwordVisible?`text`:i},this.inputProps,{ref:`inputElRef`,class:[`${e}-input__input-el`,this.inputProps?.class],style:[this.textDecorationStyle[0],this.inputProps?.style],tabindex:this.passivelyActivated&&!this.activated?-1:this.inputProps?.tabindex,placeholder:this.mergedPlaceholder[0],disabled:this.mergedDisabled,maxlength:a?void 0:this.maxlength,minlength:a?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[0]:this.mergedValue,readonly:this.readonly,autofocus:this.autofocus,size:this.attrSize,onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,0)},onInput:e=>{this.handleInput(e,0)},onChange:e=>{this.handleChange(e,0)}})),this.showPlaceholder1?t(`div`,{class:`${e}-input__placeholder`},t(`span`,null,this.mergedPlaceholder[0])):null,this.autosize?t(`div`,{class:`${e}-input__input-mirror`,key:`mirror`,ref:`inputMirrorElRef`},`\xA0`):null),!this.pair&&I(s.suffix,n=>n||this.clearable||this.showCount||this.mergedShowPasswordOn||this.loading!==void 0?t(`div`,{class:`${e}-input__suffix`},[I(s[`clear-icon-placeholder`],n=>(this.clearable||n)&&t(Ye,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{placeholder:()=>n,icon:()=>{var e;return(e=this.$slots)[`clear-icon`]?.call(e)}})),this.internalLoadingBeforeSuffix?null:n,this.loading===void 0?null:t(nt,{clsPrefix:e,loading:this.loading,showArrow:!1,showClear:!1,style:this.cssVars}),this.internalLoadingBeforeSuffix?n:null,this.showCount&&this.type!==`textarea`?t(dt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):s.count?.call(s,e)}}):null,this.mergedShowPasswordOn&&this.type===`password`?t(`div`,{class:`${e}-input__eye`,onMousedown:this.handlePasswordToggleMousedown,onClick:this.handlePasswordToggleClick},this.passwordVisible?P(s[`password-visible-icon`],()=>[t(X,{clsPrefix:e},{default:()=>t(Ke,null)})]):P(s[`password-invisible-icon`],()=>[t(X,{clsPrefix:e},{default:()=>t(qe,null)})])):null]):null)),this.pair?t(`span`,{class:`${e}-input__separator`},P(s.separator,()=>[this.separator])):null,this.pair?t(`div`,{class:`${e}-input-wrapper`},t(`div`,{class:`${e}-input__input`},t(`input`,{ref:`inputEl2Ref`,type:this.type,class:`${e}-input__input-el`,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,placeholder:this.mergedPlaceholder[1],disabled:this.mergedDisabled,maxlength:a?void 0:this.maxlength,minlength:a?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[1]:void 0,readonly:this.readonly,style:this.textDecorationStyle[1],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,1)},onInput:e=>{this.handleInput(e,1)},onChange:e=>{this.handleChange(e,1)}}),this.showPlaceholder2?t(`div`,{class:`${e}-input__placeholder`},t(`span`,null,this.mergedPlaceholder[1])):null),I(s.suffix,n=>(this.clearable||n)&&t(`div`,{class:`${e}-input__suffix`},[this.clearable&&t(Ye,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{icon:()=>s[`clear-icon`]?.call(s),placeholder:()=>s[`clear-icon-placeholder`]?.call(s)}),n]))):null,this.mergedBordered?t(`div`,{class:`${e}-input__border`}):null,this.mergedBordered?t(`div`,{class:`${e}-input__state-border`}):null,this.showCount&&i===`textarea`?t(dt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):s.count?.call(s,e)}}):null)}});function mt(e){return e.type===`group`}function ht(e){return e.type===`ignored`}function gt(e,t){try{return!!(1+t.toString().toLowerCase().indexOf(e.trim().toLowerCase()))}catch{return!1}}function _t(e,t){return{getIsGroup:mt,getIgnored:ht,getKey(t){return mt(t)?t.name||t.key||`key-required`:t[e]},getChildren(e){return e[t]}}}function vt(e,t,n,r){if(!t)return e;function i(e){if(!Array.isArray(e))return[];let a=[];for(let o of e)if(mt(o)){let e=i(o[r]);e.length&&a.push(Object.assign({},o,{[r]:e}))}else if(ht(o))continue;else t(n,o)&&a.push(o);return a}return i(e)}function yt(e,t,n){let r=new Map;return e.forEach(e=>{mt(e)?e[n].forEach(e=>{r.set(e[t],e)}):r.set(e[t],e)}),r}var bt=h([p(`select`,`
 z-index: auto;
 outline: none;
 width: 100%;
 position: relative;
 font-weight: var(--n-font-weight);
 `),p(`select-menu`,`
 margin: 4px 0;
 box-shadow: var(--n-menu-box-shadow);
 `,[$({originalTransition:`background-color .3s var(--n-bezier), box-shadow .3s var(--n-bezier)`})])]),xt=Object.assign(Object.assign({},b.props),{to:_e.propTo,bordered:{type:Boolean,default:void 0},clearable:Boolean,clearCreatedOptionsOnClear:{type:Boolean,default:!0},clearFilterAfterSelect:{type:Boolean,default:!0},options:{type:Array,default:()=>[]},defaultValue:{type:[String,Number,Array],default:null},keyboard:{type:Boolean,default:!0},value:[String,Number,Array],placeholder:String,menuProps:Object,multiple:Boolean,size:String,menuSize:{type:String},filterable:Boolean,disabled:{type:Boolean,default:void 0},remote:Boolean,loading:Boolean,filter:Function,placement:{type:String,default:`bottom-start`},widthMode:{type:String,default:`trigger`},tag:Boolean,onCreate:Function,fallbackOption:{type:[Function,Boolean],default:void 0},show:{type:Boolean,default:void 0},showArrow:{type:Boolean,default:!0},maxTagCount:[Number,String],ellipsisTagPopoverProps:Object,consistentMenuWidth:{type:Boolean,default:!0},virtualScroll:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},childrenField:{type:String,default:`children`},renderLabel:Function,renderOption:Function,renderTag:Function,"onUpdate:value":[Function,Array],inputProps:Object,nodeProps:Function,ignoreComposition:{type:Boolean,default:!0},showOnFocus:Boolean,onUpdateValue:[Function,Array],onBlur:[Function,Array],onClear:[Function,Array],onFocus:[Function,Array],onScroll:[Function,Array],onSearch:[Function,Array],onUpdateShow:[Function,Array],"onUpdate:show":[Function,Array],displayDirective:{type:String,default:`show`},resetMenuOnOptionsChange:{type:Boolean,default:!0},status:String,showCheckmark:{type:Boolean,default:!0},scrollbarProps:Object,onChange:[Function,Array],items:Array}),St=E({name:`Select`,props:xt,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:n,namespaceRef:r,inlineThemeDisabled:i,mergedComponentPropsRef:a}=O(e),o=b(`Select`,`-select`,bt,me,e,t),s=C(e.defaultValue),c=_(e,`value`),l=ve(c,s),u=C(!1),d=C(``),f=k(e,[`items`,`options`]),p=C([]),h=C([]),g=x(()=>h.value.concat(p.value).concat(f.value)),v=x(()=>{let{filter:t}=e;if(t)return t;let{labelField:n,valueField:r}=e;return(e,t)=>{if(!t)return!1;let i=t[n];if(typeof i==`string`)return gt(e,i);let a=t[r];return typeof a==`string`?gt(e,a):typeof a==`number`&&gt(e,String(a))}}),y=x(()=>{if(e.remote)return f.value;{let{value:t}=g,{value:n}=d;return!n.length||!e.filterable?t:vt(t,v.value,n,e.childrenField)}}),S=x(()=>{let{valueField:t,childrenField:n}=e,r=_t(t,n);return ue(y.value,r)}),w=x(()=>yt(g.value,e.valueField,e.childrenField)),T=C(!1),E=ve(_(e,`show`),T),D=C(null),A=C(null),j=C(null),{localeRef:P}=oe(`Select`),F=x(()=>e.placeholder??P.value.placeholder),I=[],L=C(new Map),R=x(()=>{let{fallbackOption:t}=e;if(t===void 0){let{labelField:t,valueField:n}=e;return e=>({[t]:String(e),[n]:e})}return t===!1?!1:e=>Object.assign(t(e),{value:e})});function z(t){let n=e.remote,{value:r}=L,{value:i}=w,{value:a}=R,o=[];return t.forEach(e=>{if(i.has(e))o.push(i.get(e));else if(n&&r.has(e))o.push(r.get(e));else if(a){let t=a(e);t&&o.push(t)}}),o}let ne=x(()=>{if(e.multiple){let{value:e}=l;return Array.isArray(e)?z(e):[]}return null}),B=x(()=>{let{value:t}=l;return!e.multiple&&!Array.isArray(t)?t===null?null:z([t])[0]||null:null}),V=te(e,{mergedSize:t=>{let{size:n}=e;if(n)return n;let{mergedSize:r}=t||{};return r?.value?r.value:a?.value?.Select?.size||`medium`}}),{mergedSizeRef:re,mergedDisabledRef:H,mergedStatusRef:W}=V;function G(t,n){let{onChange:r,"onUpdate:value":i,onUpdateValue:a}=e,{nTriggerFormChange:o,nTriggerFormInput:c}=V;r&&N(r,t,n),a&&N(a,t,n),i&&N(i,t,n),s.value=t,o(),c()}function K(t){let{onBlur:n}=e,{nTriggerFormBlur:r}=V;n&&N(n,t),r()}function q(){let{onClear:t}=e;t&&N(t)}function J(t){let{onFocus:n,showOnFocus:r}=e,{nTriggerFormFocus:i}=V;n&&N(n,t),i(),r&&Z()}function Y(t){let{onSearch:n}=e;n&&N(n,t)}function ie(t){let{onScroll:n}=e;n&&N(n,t)}function ae(){var t;let{remote:n,multiple:r}=e;if(n){let{value:n}=L;if(r){let{valueField:r}=e;(t=ne.value)==null||t.forEach(e=>{n.set(e[r],e)})}else{let t=B.value;t&&n.set(t[e.valueField],t)}}}function X(t){let{onUpdateShow:n,"onUpdate:show":r}=e;n&&N(n,t),r&&N(r,t),T.value=t}function Z(){H.value||(X(!0),T.value=!0,e.filterable&&Ne())}function Q(){X(!1)}function se(){d.value=``,h.value=I}let ce=C(!1);function le(){e.filterable&&(ce.value=!0)}function de(){e.filterable&&(ce.value=!1,E.value||se())}function fe(){H.value||(E.value?e.filterable?Ne():Q():Z())}function $(e){(j.value?.selfRef)?.contains(e.relatedTarget)||(u.value=!1,K(e),Q())}function pe(e){J(e),u.value=!0}function he(){u.value=!0}function ye(e){D.value?.$el.contains(e.relatedTarget)||(u.value=!1,K(e),Q())}function be(){var e;(e=D.value)==null||e.focus(),Q()}function xe(e){E.value&&(D.value?.$el.contains(U(e))||Q())}function Se(t){if(!Array.isArray(t))return[];if(R.value)return Array.from(t);{let{remote:n}=e,{value:r}=w;if(n){let{value:e}=L;return t.filter(t=>r.has(t)||e.has(t))}return t.filter(e=>r.has(e))}}function Ce(e){we(e.rawNode)}function we(t){if(H.value)return;let{tag:n,remote:r,clearFilterAfterSelect:i,valueField:a}=e;if(n&&!r){let{value:e}=h,t=e[0]||null;if(t){let e=p.value;e.length?e.push(t):p.value=[t],h.value=I}}if(r&&L.value.set(t[a],t),e.multiple){let e=Se(l.value),o=e.findIndex(e=>e===t[a]);if(~o){if(e.splice(o,1),n&&!r){let e=Ee(t[a]);~e&&(p.value.splice(e,1),i&&(d.value=``))}}else e.push(t[a]),i&&(d.value=``);G(e,z(e))}else{if(n&&!r){let e=Ee(t[a]);~e?p.value=[p.value[e]]:p.value=I}Me(),Q(),G(t[a],t)}}function Ee(t){return p.value.findIndex(n=>n[e.valueField]===t)}function De(t){E.value||Z();let{value:n}=t.target;d.value=n;let{tag:r,remote:i}=e;if(Y(n),r&&!i){if(!n){h.value=I;return}let{onCreate:t}=e,r=t?t(n):{[e.labelField]:n,[e.valueField]:n},{valueField:i,labelField:a}=e;f.value.some(e=>e[i]===r[i]||e[a]===r[a])||p.value.some(e=>e[i]===r[i]||e[a]===r[a])?h.value=I:h.value=[r]}}function Oe(t){t.stopPropagation();let{multiple:n,tag:r,remote:i,clearCreatedOptionsOnClear:a}=e;!n&&e.filterable&&Q(),r&&!i&&a&&(p.value=I),q(),n?G([],[]):G(null,null)}function ke(e){!Te(e,`action`)&&!Te(e,`empty`)&&!Te(e,`header`)&&e.preventDefault()}function Ae(e){ie(e)}function je(t){var n,r,i;if(!e.keyboard){t.preventDefault();return}switch(t.key){case` `:if(e.filterable)break;t.preventDefault();case`Enter`:if(!D.value?.isComposing){if(E.value){let t=j.value?.getPendingTmNode();t?Ce(t):e.filterable||(Q(),Me())}else if(Z(),e.tag&&ce.value){let t=h.value[0];if(t){let n=t[e.valueField],{value:r}=l;e.multiple&&Array.isArray(r)&&r.includes(n)||we(t)}}}t.preventDefault();break;case`ArrowUp`:if(t.preventDefault(),e.loading)return;E.value&&((n=j.value)==null||n.prev());break;case`ArrowDown`:if(t.preventDefault(),e.loading)return;E.value?(r=j.value)==null||r.next():Z();break;case`Escape`:E.value&&(ge(t),Q()),(i=D.value)==null||i.focus()}}function Me(){var e;(e=D.value)==null||e.focus()}function Ne(){var e;(e=D.value)==null||e.focusInput()}function Pe(){var e;E.value&&((e=A.value)==null||e.syncPosition())}ae(),m(_(e,`options`),ae);let Fe={focus:()=>{var e;(e=D.value)==null||e.focus()},focusInput:()=>{var e;(e=D.value)==null||e.focusInput()},blur:()=>{var e;(e=D.value)==null||e.blur()},blurInput:()=>{var e;(e=D.value)==null||e.blurInput()}},Ie=x(()=>{let{self:{menuBoxShadow:e}}=o.value;return{"--n-menu-box-shadow":e}}),Le=i?ee(`select`,void 0,Ie,e):void 0;return Object.assign(Object.assign({},Fe),{mergedStatus:W,mergedClsPrefix:t,mergedBordered:n,namespace:r,treeMate:S,isMounted:M(),triggerRef:D,menuRef:j,pattern:d,uncontrolledShow:T,mergedShow:E,adjustedTo:_e(e),uncontrolledValue:s,mergedValue:l,followerRef:A,localizedPlaceholder:F,selectedOption:B,selectedOptions:ne,mergedSize:re,mergedDisabled:H,focused:u,activeWithoutMenuOpen:ce,inlineThemeDisabled:i,onTriggerInputFocus:le,onTriggerInputBlur:de,handleTriggerOrMenuResize:Pe,handleMenuFocus:he,handleMenuBlur:ye,handleMenuTabOut:be,handleTriggerClick:fe,handleToggle:Ce,handleDeleteOption:we,handlePatternInput:De,handleClear:Oe,handleTriggerBlur:$,handleTriggerFocus:pe,handleKeydown:je,handleMenuAfterLeave:se,handleMenuClickOutside:xe,handleMenuScroll:Ae,handleMenuKeydown:je,handleMenuMousedown:ke,mergedTheme:o,cssVars:i?void 0:Ie,themeClass:Le?.themeClass,onRender:Le?.onRender})},render(){return t(`div`,{class:`${this.mergedClsPrefix}-select`},t(be,null,{default:()=>[t(Ee,null,{default:()=>t(it,{ref:`triggerRef`,inlineThemeDisabled:this.inlineThemeDisabled,status:this.mergedStatus,inputProps:this.inputProps,clsPrefix:this.mergedClsPrefix,showArrow:this.showArrow,maxTagCount:this.maxTagCount,ellipsisTagPopoverProps:this.ellipsisTagPopoverProps,bordered:this.mergedBordered,active:this.activeWithoutMenuOpen||this.mergedShow,pattern:this.pattern,placeholder:this.localizedPlaceholder,selectedOption:this.selectedOption,selectedOptions:this.selectedOptions,multiple:this.multiple,renderTag:this.renderTag,renderLabel:this.renderLabel,filterable:this.filterable,clearable:this.clearable,disabled:this.mergedDisabled,size:this.mergedSize,theme:this.mergedTheme.peers.InternalSelection,labelField:this.labelField,valueField:this.valueField,themeOverrides:this.mergedTheme.peerOverrides.InternalSelection,loading:this.loading,focused:this.focused,onClick:this.handleTriggerClick,onDeleteOption:this.handleDeleteOption,onPatternInput:this.handlePatternInput,onClear:this.handleClear,onBlur:this.handleTriggerBlur,onFocus:this.handleTriggerFocus,onKeydown:this.handleKeydown,onPatternBlur:this.onTriggerInputBlur,onPatternFocus:this.onTriggerInputFocus,onResize:this.handleTriggerOrMenuResize,ignoreComposition:this.ignoreComposition},{arrow:()=>{var e;return[(e=this.$slots).arrow?.call(e)]}})}),t(se,{ref:`followerRef`,show:this.mergedShow,to:this.adjustedTo,teleportDisabled:this.adjustedTo===_e.tdkey,containerClass:this.namespace,width:this.consistentMenuWidth?`target`:void 0,minWidth:`target`,placement:this.placement},{default:()=>t(Y,{name:`fade-in-scale-up-transition`,appear:this.isMounted,onAfterLeave:this.handleMenuAfterLeave},{default:()=>{var e;return this.mergedShow||this.displayDirective===`show`?((e=this.onRender)==null||e.call(this),v(t(tt,Object.assign({},this.menuProps,{ref:`menuRef`,onResize:this.handleTriggerOrMenuResize,inlineThemeDisabled:this.inlineThemeDisabled,virtualScroll:this.consistentMenuWidth&&this.virtualScroll,class:[`${this.mergedClsPrefix}-select-menu`,this.themeClass,this.menuProps?.class],clsPrefix:this.mergedClsPrefix,focusable:!0,labelField:this.labelField,valueField:this.valueField,autoPending:!0,nodeProps:this.nodeProps,theme:this.mergedTheme.peers.InternalSelectMenu,themeOverrides:this.mergedTheme.peerOverrides.InternalSelectMenu,treeMate:this.treeMate,multiple:this.multiple,size:this.menuSize,renderOption:this.renderOption,renderLabel:this.renderLabel,value:this.mergedValue,style:[this.menuProps?.style,this.cssVars],onToggle:this.handleToggle,onScroll:this.handleMenuScroll,onFocus:this.handleMenuFocus,onBlur:this.handleMenuBlur,onKeydown:this.handleMenuKeydown,onTabOut:this.handleMenuTabOut,onMousedown:this.handleMenuMousedown,show:this.mergedShow,showCheckmark:this.showCheckmark,resetMenuOnOptionsChange:this.resetMenuOnOptionsChange,scrollbarProps:this.scrollbarProps}),{empty:()=>{var e;return[(e=this.$slots).empty?.call(e)]},header:()=>{var e;return[(e=this.$slots).header?.call(e)]},action:()=>{var e;return[(e=this.$slots).action?.call(e)]}}),this.displayDirective===`show`?[[G,this.mergedShow],[Ce,this.handleMenuClickOutside,void 0,{capture:!0}]]:[[Ce,this.handleMenuClickOutside,void 0,{capture:!0}]])):null}})})]}))}});export{We as a,tt as i,_t as n,He as o,pt as r,ze as s,St as t};