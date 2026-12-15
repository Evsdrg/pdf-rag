import{$ as e,A as t,B as n,Bn as r,Cn as i,Ct as a,D as o,Dn as s,E as c,Et as l,Ht as u,J as d,Jt as f,K as p,Kn as m,Kt as h,Ln as g,M as _,Mn as v,Mt as y,On as b,Rn as x,St as S,T as C,Tn as ee,Tt as w,U as T,Ut as E,Vt as D,Wt as O,Xt as k,Yn as A,Yt as j,Zt as M,at as N,b as P,bn as F,cn as I,ct as L,dn as R,ft as z,gt as B,in as V,it as H,jt as te,k as U,kn as W,kt as G,lt as K,m as q,mt as J,ot as Y,pt as X,q as ne,qt as Z,s as re,tn as ie,ut as Q,vn as $,w as ae,wn as oe,wt as se,xn as ce,xt as le,yn as ue,z as de,zt as fe}from"./_plugin-vue_export-helper-De7gl354.js";import{at as pe,et as me,it as he,ot as ge,tt as _e}from"./api-DpEZOAOu.js";import{D as ve,E as ye,F as be,O as xe,R as Se,S as Ce,T as we,_ as Te,k as Ee,z as De}from"./index-B-LmfkxT.js";function Oe(e){return e&-e}var ke=class{constructor(e,t){this.l=e,this.min=t;let n=Array(e+1);for(let t=0;t<e+1;++t)n[t]=0;this.ft=n}add(e,t){if(t===0)return;let{l:n,ft:r}=this;for(e+=1;e<=n;)r[e]+=t,e+=Oe(e)}get(e){return this.sum(e+1)-this.sum(e)}sum(e){if(e===void 0&&(e=this.l),e<=0)return 0;let{ft:t,min:n,l:r}=this;if(e>r)throw Error("[FinweckTree.sum]: `i` is larger than length.");let i=e*n;for(;e>0;)i+=t[e],e-=Oe(e);return i}getBound(e){let t=0,n=this.l;for(;n>t;){let r=Math.floor((t+n)/2),i=this.sum(r);if(i>e){n=r;continue}if(i<e){if(t===r)return this.sum(t+1)<=e?t+1:r;t=r}else return r}return t}},Ae;function je(){return typeof document>`u`?!1:(Ae===void 0&&(Ae=`matchMedia`in window&&window.matchMedia(`(pointer:coarse)`).matches),Ae)}var Me;function Ne(){return typeof document>`u`?1:(Me===void 0&&(Me=`chrome`in window?window.devicePixelRatio:1),Me)}var Pe=`VVirtualListXScroll`;function Fe({columnsRef:e,renderColRef:t,renderItemWithColsRef:n}){let r=m(0),i=m(0),a=R(()=>{let t=e.value;if(t.length===0)return null;let n=new ke(t.length,0);return t.forEach((e,t)=>{n.add(t,e.width)}),n}),o=G(()=>{let e=a.value;return e===null?0:Math.max(e.getBound(i.value)-1,0)}),s=e=>{let t=a.value;return t===null?0:t.sum(e)},c=G(()=>{let t=a.value;return t===null?0:Math.min(t.getBound(i.value+r.value)+1,e.value.length-1)});return v(Pe,{startIndexRef:o,endIndexRef:c,columnsRef:e,renderColRef:t,renderItemWithColsRef:n,getLeft:s}),{listWidthRef:r,scrollLeftRef:i}}var Ie=$({name:`VirtualListRow`,props:{index:{type:Number,required:!0},item:{type:Object,required:!0}},setup(){let{startIndexRef:e,endIndexRef:t,columnsRef:n,getLeft:r,renderColRef:i,renderItemWithColsRef:a}=ce(Pe);return{startIndex:e,endIndex:t,columns:n,renderCol:i,renderItemWithCols:a,getLeft:r}},render(){let{startIndex:e,endIndex:t,columns:n,renderCol:r,renderItemWithCols:i,getLeft:a,item:o}=this;if(i!=null)return i({itemIndex:this.index,startColIndex:e,endColIndex:t,allColumns:n,item:o,getLeft:a});if(r!=null){let i=[];for(let s=e;s<=t;++s){let e=n[s];i.push(r({column:e,left:a(s),item:o}))}return i}return null}}),Le=L(`.v-vl`,{maxHeight:`inherit`,height:`100%`,overflow:`auto`,minWidth:`1px`},[L(`&:not(.v-vl--show-scrollbar)`,{scrollbarWidth:`none`},[L(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,{width:0,height:0,display:`none`})])]),Re=$({name:`VirtualList`,inheritAttrs:!1,props:{showScrollbar:{type:Boolean,default:!0},columns:{type:Array,default:()=>[]},renderCol:Function,renderItemWithCols:Function,items:{type:Array,default:()=>[]},itemSize:{type:Number,required:!0},itemResizable:Boolean,itemsStyle:[String,Object],visibleItemsTag:{type:[String,Object],default:`div`},visibleItemsProps:Object,ignoreItemResize:Boolean,onScroll:Function,onWheel:Function,onResize:Function,defaultScrollKey:[Number,String],defaultScrollIndex:Number,keyField:{type:String,default:`key`},paddingTop:{type:[Number,String],default:0},paddingBottom:{type:[Number,String],default:0}},setup(e){let t=Q();Le.mount({id:`vueuc/virtual-list`,head:!0,anchorMetaName:K,ssr:t}),W(()=>{let{defaultScrollIndex:t,defaultScrollKey:n}=e;t==null?n!=null&&v({key:n}):v({index:t})});let n=!1,r=!1;ee(()=>{if(n=!1,!r){r=!0;return}v({top:h.value,left:o.value})}),b(()=>{n=!0,r||=!0});let i=G(()=>{if(e.renderCol==null&&e.renderItemWithCols==null||e.columns.length===0)return;let t=0;return e.columns.forEach(e=>{t+=e.width}),t}),a=R(()=>{let t=new Map,{keyField:n}=e;return e.items.forEach((e,r)=>{t.set(e[n],r)}),t}),{scrollLeftRef:o,listWidthRef:s}=Fe({columnsRef:A(e,`columns`),renderColRef:A(e,`renderCol`),renderItemWithColsRef:A(e,`renderItemWithCols`)}),c=m(null),l=m(void 0),d=new Map,f=R(()=>{let{items:t,itemSize:n,keyField:r}=e,i=new ke(t.length,n);return t.forEach((e,t)=>{let n=e[r],a=d.get(n);a!==void 0&&i.add(t,a)}),i}),p=m(0),h=m(0),g=G(()=>Math.max(f.value.getBound(h.value-fe(e.paddingTop))-1,0)),_=R(()=>{let{value:t}=l;if(t===void 0)return[];let{items:n,itemSize:r}=e,i=g.value,a=Math.min(i+Math.ceil(t/r+1),n.length-1),o=[];for(let e=i;e<=a;++e)o.push(n[e]);return o}),v=(e,t)=>{if(typeof e==`number`){C(e,t,`auto`);return}let{left:n,top:r,index:i,key:o,position:s,behavior:c,debounce:l=!0}=e;if(n!==void 0||r!==void 0)C(n,r,c);else if(i!==void 0)S(i,c,l);else if(o!==void 0){let e=a.value.get(o);e!==void 0&&S(e,c,l)}else s===`bottom`?C(0,2**53-1,c):s===`top`&&C(0,0,c)},y,x=null;function S(t,n,r){let{value:i}=f,a=i.sum(t)+fe(e.paddingTop);if(!r)c.value.scrollTo({left:0,top:a,behavior:n});else{y=t,x!==null&&window.clearTimeout(x),x=window.setTimeout(()=>{y=void 0,x=null},16);let{scrollTop:e,offsetHeight:r}=c.value;if(a>e){let o=i.get(t);a+o<=e+r||c.value.scrollTo({left:0,top:a+o-r,behavior:n})}else c.value.scrollTo({left:0,top:a,behavior:n})}}function C(e,t,n){c.value.scrollTo({left:e,top:t,behavior:n})}function w(t,r){if(n||e.ignoreItemResize||N(r.target))return;let{value:i}=f,o=a.value.get(t),s=i.get(o),l=r.borderBoxSize?.[0]?.blockSize??r.contentRect.height;if(l===s)return;l-e.itemSize===0?d.delete(t):d.set(t,l-e.itemSize);let u=l-s;if(u===0)return;i.add(o,u);let m=c.value;if(m!=null){if(y===void 0){let e=i.sum(o);m.scrollTop>e&&m.scrollBy(0,u)}else(o<y||o===y&&l+i.sum(o)>m.scrollTop+m.offsetHeight)&&m.scrollBy(0,u);M()}p.value++}let T=!je(),E=!1;function D(t){var n;(n=e.onScroll)==null||n.call(e,t),(!T||!E)&&M()}function k(t){var n;if((n=e.onWheel)==null||n.call(e,t),T){let e=c.value;if(e!=null){if(t.deltaX===0&&(e.scrollTop===0&&t.deltaY<=0||e.scrollTop+e.offsetHeight>=e.scrollHeight&&t.deltaY>=0))return;t.preventDefault(),e.scrollTop+=t.deltaY/Ne(),e.scrollLeft+=t.deltaX/Ne(),M(),E=!0,O(()=>{E=!1})}}}function j(t){if(n||N(t.target))return;if(e.renderCol==null&&e.renderItemWithCols==null){if(t.contentRect.height===l.value)return}else if(t.contentRect.height===l.value&&t.contentRect.width===s.value)return;l.value=t.contentRect.height,s.value=t.contentRect.width;let{onResize:r}=e;r!==void 0&&r(t)}function M(){let{value:e}=c;e!=null&&(h.value=e.scrollTop,o.value=e.scrollLeft)}function N(e){let t=e;for(;t!==null;){if(t.style.display===`none`)return!0;t=t.parentElement}return!1}return{listHeight:l,listStyle:{overflow:`auto`},keyToIndex:a,itemsStyle:R(()=>{let{itemResizable:t}=e,n=u(f.value.sum());return p.value,[e.itemsStyle,{boxSizing:`content-box`,width:u(i.value),height:t?``:n,minHeight:t?n:``,paddingTop:u(e.paddingTop),paddingBottom:u(e.paddingBottom)}]}),visibleItemsStyle:R(()=>(p.value,{transform:`translateY(${u(f.value.sum(g.value))})`})),viewportItems:_,listElRef:c,itemsElRef:m(null),scrollTo:v,handleListResize:j,handleListScroll:D,handleListWheel:k,handleItemResize:w}},render(){let{itemResizable:e,keyField:t,keyToIndex:n,visibleItemsTag:r}=this;return F(H,{onResize:this.handleListResize},{default:()=>{var a;return F(`div`,i(this.$attrs,{class:[`v-vl`,this.showScrollbar&&`v-vl--show-scrollbar`],onScroll:this.handleListScroll,onWheel:this.handleListWheel,ref:`listElRef`}),[this.items.length===0?(a=this.$slots).empty?.call(a):F(`div`,{ref:`itemsElRef`,class:`v-vl-items`,style:this.itemsStyle},[F(r,Object.assign({class:`v-vl-visible-items`,style:this.visibleItemsStyle},this.visibleItemsProps),{default:()=>{let{renderCol:r,renderItemWithCols:i}=this;return this.viewportItems.map(a=>{let o=a[t],s=n.get(o),c=r==null?void 0:F(Ie,{index:s,item:a}),l=i==null?void 0:F(Ie,{index:s,item:a}),u=this.$slots.default({item:a,renderedCols:c,renderedItemWithCols:l,index:s})[0];return e?F(H,{key:o,onResize:e=>this.handleItemResize(o,e)},{default:()=>u}):(u.key=o,u)})}})])])}})}});function ze(e,t){t&&(W(()=>{let{value:n}=e;n&&N.registerHandler(n,t)}),g(e,(e,t)=>{t&&N.unregisterHandler(t)},{deep:!1}),s(()=>{let{value:t}=e;t&&N.unregisterHandler(t)}))}var Be=new WeakSet;function Ve(e){Be.add(e)}function He(e){return!Be.has(e)}function Ue(e){switch(typeof e){case`string`:return e||void 0;case`number`:return String(e);default:return}}function We(e){let t=e.filter(e=>e!==void 0);if(t.length!==0)return t.length===1?t[0]:t=>{e.forEach(e=>{e&&e(t)})}}var Ge=$({name:`Checkmark`,render(){return F(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 16 16`},F(`g`,{fill:`none`},F(`path`,{d:`M14.046 3.486a.75.75 0 0 1-.032 1.06l-7.93 7.474a.85.85 0 0 1-1.188-.022l-2.68-2.72a.75.75 0 1 1 1.068-1.053l2.234 2.267l7.468-7.038a.75.75 0 0 1 1.06.032z`,fill:`currentColor`})))}}),Ke=$({name:`ChevronDown`,render(){return F(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},F(`path`,{d:`M3.14645 5.64645C3.34171 5.45118 3.65829 5.45118 3.85355 5.64645L8 9.79289L12.1464 5.64645C12.3417 5.45118 12.6583 5.45118 12.8536 5.64645C13.0488 5.84171 13.0488 6.15829 12.8536 6.35355L8.35355 10.8536C8.15829 11.0488 7.84171 11.0488 7.64645 10.8536L3.14645 6.35355C2.95118 6.15829 2.95118 5.84171 3.14645 5.64645Z`,fill:`currentColor`}))}}),qe=C(`clear`,()=>F(`svg`,{viewBox:`0 0 16 16`,version:`1.1`,xmlns:`http://www.w3.org/2000/svg`},F(`g`,{stroke:`none`,"stroke-width":`1`,fill:`none`,"fill-rule":`evenodd`},F(`g`,{fill:`currentColor`,"fill-rule":`nonzero`},F(`path`,{d:`M8,2 C11.3137085,2 14,4.6862915 14,8 C14,11.3137085 11.3137085,14 8,14 C4.6862915,14 2,11.3137085 2,8 C2,4.6862915 4.6862915,2 8,2 Z M6.5343055,5.83859116 C6.33943736,5.70359511 6.07001296,5.72288026 5.89644661,5.89644661 L5.89644661,5.89644661 L5.83859116,5.9656945 C5.70359511,6.16056264 5.72288026,6.42998704 5.89644661,6.60355339 L5.89644661,6.60355339 L7.293,8 L5.89644661,9.39644661 L5.83859116,9.4656945 C5.70359511,9.66056264 5.72288026,9.92998704 5.89644661,10.1035534 L5.89644661,10.1035534 L5.9656945,10.1614088 C6.16056264,10.2964049 6.42998704,10.2771197 6.60355339,10.1035534 L6.60355339,10.1035534 L8,8.707 L9.39644661,10.1035534 L9.4656945,10.1614088 C9.66056264,10.2964049 9.92998704,10.2771197 10.1035534,10.1035534 L10.1035534,10.1035534 L10.1614088,10.0343055 C10.2964049,9.83943736 10.2771197,9.57001296 10.1035534,9.39644661 L10.1035534,9.39644661 L8.707,8 L10.1035534,6.60355339 L10.1614088,6.5343055 C10.2964049,6.33943736 10.2771197,6.07001296 10.1035534,5.89644661 L10.1035534,5.89644661 L10.0343055,5.83859116 C9.83943736,5.70359511 9.57001296,5.72288026 9.39644661,5.89644661 L9.39644661,5.89644661 L8,7.293 L6.60355339,5.89644661 Z`}))))),Je=$({name:`Eye`,render(){return F(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},F(`path`,{d:`M255.66 112c-77.94 0-157.89 45.11-220.83 135.33a16 16 0 0 0-.27 17.77C82.92 340.8 161.8 400 255.66 400c92.84 0 173.34-59.38 221.79-135.25a16.14 16.14 0 0 0 0-17.47C428.89 172.28 347.8 112 255.66 112z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`}),F(`circle`,{cx:`256`,cy:`256`,r:`80`,fill:`none`,stroke:`currentColor`,"stroke-miterlimit":`10`,"stroke-width":`32`}))}}),Ye=$({name:`EyeOff`,render(){return F(`svg`,{xmlns:`http://www.w3.org/2000/svg`,viewBox:`0 0 512 512`},F(`path`,{d:`M432 448a15.92 15.92 0 0 1-11.31-4.69l-352-352a16 16 0 0 1 22.62-22.62l352 352A16 16 0 0 1 432 448z`,fill:`currentColor`}),F(`path`,{d:`M255.66 384c-41.49 0-81.5-12.28-118.92-36.5c-34.07-22-64.74-53.51-88.7-91v-.08c19.94-28.57 41.78-52.73 65.24-72.21a2 2 0 0 0 .14-2.94L93.5 161.38a2 2 0 0 0-2.71-.12c-24.92 21-48.05 46.76-69.08 76.92a31.92 31.92 0 0 0-.64 35.54c26.41 41.33 60.4 76.14 98.28 100.65C162 402 207.9 416 255.66 416a239.13 239.13 0 0 0 75.8-12.58a2 2 0 0 0 .77-3.31l-21.58-21.58a4 4 0 0 0-3.83-1a204.8 204.8 0 0 1-51.16 6.47z`,fill:`currentColor`}),F(`path`,{d:`M490.84 238.6c-26.46-40.92-60.79-75.68-99.27-100.53C349 110.55 302 96 255.66 96a227.34 227.34 0 0 0-74.89 12.83a2 2 0 0 0-.75 3.31l21.55 21.55a4 4 0 0 0 3.88 1a192.82 192.82 0 0 1 50.21-6.69c40.69 0 80.58 12.43 118.55 37c34.71 22.4 65.74 53.88 89.76 91a.13.13 0 0 1 0 .16a310.72 310.72 0 0 1-64.12 72.73a2 2 0 0 0-.15 2.95l19.9 19.89a2 2 0 0 0 2.7.13a343.49 343.49 0 0 0 68.64-78.48a32.2 32.2 0 0 0-.1-34.78z`,fill:`currentColor`}),F(`path`,{d:`M256 160a95.88 95.88 0 0 0-21.37 2.4a2 2 0 0 0-1 3.38l112.59 112.56a2 2 0 0 0 3.38-1A96 96 0 0 0 256 160z`,fill:`currentColor`}),F(`path`,{d:`M165.78 233.66a2 2 0 0 0-3.38 1a96 96 0 0 0 115 115a2 2 0 0 0 1-3.38z`,fill:`currentColor`}))}}),Xe=Z(`base-clear`,`
 flex-shrink: 0;
 height: 1em;
 width: 1em;
 position: relative;
`,[h(`>`,[f(`clear`,`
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
 `)]),f(`placeholder`,`
 display: flex;
 `),f(`clear, placeholder`,`
 position: absolute;
 left: 50%;
 top: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[ae({originalTransform:`translateX(-50%) translateY(-50%)`,left:`50%`,top:`50%`})])])]),Ze=$({name:`BaseClear`,props:{clsPrefix:{type:String,required:!0},show:Boolean,onClear:Function},setup(e){return t(`-base-clear`,Xe,A(e,`clsPrefix`)),{handleMouseDown(e){e.preventDefault()}}},render(){let{clsPrefix:e}=this;return F(`div`,{class:`${e}-base-clear`},F(c,null,{default:()=>{var t;return this.show?F(`div`,{key:`dismiss`,class:`${e}-base-clear__clear`,onClick:this.onClear,onMousedown:this.handleMouseDown,"data-clear":!0},p(this.$slots.icon,()=>[F(o,{clsPrefix:e},{default:()=>F(qe,null)})])):F(`div`,{key:`icon`,class:`${e}-base-clear__placeholder`},(t=this.$slots).placeholder?.call(t))}}))}}),Qe=$({props:{onFocus:Function,onBlur:Function},setup(e){return()=>F(`div`,{style:`width: 0; height: 0`,tabindex:0,onFocus:e.onFocus,onBlur:e.onBlur})}}),$e=$({name:`NBaseSelectGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{renderLabelRef:e,renderOptionRef:t,labelFieldRef:n,nodePropsRef:r}=ce(S);return{labelField:n,nodeProps:r,renderLabel:e,renderOption:t}},render(){let{clsPrefix:e,renderLabel:t,renderOption:n,nodeProps:r,tmNode:{rawNode:i}}=this,a=r?.(i),o=t?t(i,!1):be(i[this.labelField],i,!1),s=F(`div`,Object.assign({},a,{class:[`${e}-base-select-group-header`,a?.class]}),o);return i.render?i.render({node:s,option:i}):n?n({node:s,option:i,selected:!1}):s}});function et(e,t){return F(ie,{name:`fade-in-scale-up-transition`},{default:()=>e?F(o,{clsPrefix:t,class:`${t}-base-select-option__check`},{default:()=>F(Ge)}):null})}var tt=$({name:`NBaseSelectOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(e){let{valueRef:t,pendingTmNodeRef:n,multipleRef:r,valueSetRef:i,renderLabelRef:a,renderOptionRef:o,labelFieldRef:s,valueFieldRef:c,showCheckmarkRef:l,nodePropsRef:u,handleOptionClick:d,handleOptionMouseEnter:f}=ce(S),p=G(()=>{let{value:t}=n;return t?e.tmNode.key===t.key:!1});function m(t){let{tmNode:n}=e;n.disabled||d(t,n)}function h(t){let{tmNode:n}=e;n.disabled||f(t,n)}function g(t){let{tmNode:n}=e,{value:r}=p;n.disabled||r||f(t,n)}return{multiple:r,isGrouped:G(()=>{let{tmNode:t}=e,{parent:n}=t;return n&&n.rawNode.type===`group`}),showCheckmark:l,nodeProps:u,isPending:p,isSelected:G(()=>{let{value:n}=t,{value:a}=r;if(n===null)return!1;let o=e.tmNode.rawNode[c.value];if(a){let{value:e}=i;return e.has(o)}return n===o}),labelField:s,renderLabel:a,renderOption:o,handleMouseMove:g,handleMouseEnter:h,handleClick:m}},render(){let{clsPrefix:e,tmNode:{rawNode:t},isSelected:n,isPending:r,isGrouped:i,showCheckmark:a,nodeProps:o,renderOption:s,renderLabel:c,handleClick:l,handleMouseEnter:u,handleMouseMove:d}=this,f=et(n,e),p=c?[c(t,n),a&&f]:[be(t[this.labelField],t,n),a&&f],m=o?.(t),h=F(`div`,Object.assign({},m,{class:[`${e}-base-select-option`,t.class,m?.class,{[`${e}-base-select-option--disabled`]:t.disabled,[`${e}-base-select-option--selected`]:n,[`${e}-base-select-option--grouped`]:i,[`${e}-base-select-option--pending`]:r,[`${e}-base-select-option--show-checkmark`]:a}],style:[m?.style||``,t.style||``],onClick:We([l,m?.onClick]),onMouseenter:We([u,m?.onMouseenter]),onMousemove:We([d,m?.onMousemove])}),F(`div`,{class:`${e}-base-select-option__content`},p));return t.render?t.render({node:h,option:t,selected:n}):s?s({node:h,option:t,selected:n}):h}}),nt=Z(`base-select-menu`,`
 line-height: 1.5;
 outline: none;
 z-index: 0;
 position: relative;
 border-radius: var(--n-border-radius);
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-color);
`,[Z(`scrollbar`,`
 max-height: var(--n-height);
 `),Z(`virtual-list`,`
 max-height: var(--n-height);
 `),Z(`base-select-option`,`
 min-height: var(--n-option-height);
 font-size: var(--n-option-font-size);
 display: flex;
 align-items: center;
 `,[f(`content`,`
 z-index: 1;
 white-space: nowrap;
 text-overflow: ellipsis;
 overflow: hidden;
 `)]),Z(`base-select-group-header`,`
 min-height: var(--n-option-height);
 font-size: .93em;
 display: flex;
 align-items: center;
 `),Z(`base-select-menu-option-wrapper`,`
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
 `),Z(`base-select-group-header`,`
 position: relative;
 cursor: default;
 padding: var(--n-option-padding);
 color: var(--n-group-header-text-color);
 `),Z(`base-select-option`,`
 cursor: pointer;
 position: relative;
 padding: var(--n-option-padding);
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 box-sizing: border-box;
 color: var(--n-option-text-color);
 opacity: 1;
 `,[j(`show-checkmark`,`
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
 `),j(`grouped`,`
 padding-left: calc(var(--n-option-padding-left) * 1.5);
 `),j(`pending`,[h(`&::before`,`
 background-color: var(--n-option-color-pending);
 `)]),j(`selected`,`
 color: var(--n-option-text-color-active);
 `,[h(`&::before`,`
 background-color: var(--n-option-color-active);
 `),j(`pending`,[h(`&::before`,`
 background-color: var(--n-option-color-active-pending);
 `)])]),j(`disabled`,`
 cursor: not-allowed;
 `,[k(`selected`,`
 color: var(--n-option-text-color-disabled);
 `),j(`selected`,`
 opacity: var(--n-option-opacity-disabled);
 `)]),f(`check`,`
 font-size: 16px;
 position: absolute;
 right: calc(var(--n-option-padding-right) - 4px);
 top: calc(50% - 7px);
 color: var(--n-option-check-color);
 transition: color .3s var(--n-bezier);
 `,[ye({enterScale:`0.5`})])])]),rt=$({name:`InternalSelectMenu`,props:Object.assign(Object.assign({},U.props),{clsPrefix:{type:String,required:!0},scrollable:{type:Boolean,default:!0},treeMate:{type:Object,required:!0},multiple:Boolean,size:{type:String,default:`medium`},value:{type:[String,Number,Array],default:null},autoPending:Boolean,virtualScroll:{type:Boolean,default:!0},show:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},loading:Boolean,focusable:Boolean,renderLabel:Function,renderOption:Function,nodeProps:Function,showCheckmark:{type:Boolean,default:!0},onMousedown:Function,onScroll:Function,onFocus:Function,onBlur:Function,onKeyup:Function,onKeydown:Function,onTabOut:Function,onMouseenter:Function,onMouseleave:Function,onResize:Function,resetMenuOnOptionsChange:{type:Boolean,default:!0},inlineThemeDisabled:Boolean,scrollbarProps:Object,onToggle:Function}),setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:r,mergedComponentPropsRef:i}=n(e),a=_(`InternalSelectMenu`,r,t),o=U(`InternalSelectMenu`,`-internal-select-menu`,nt,ve,e,A(e,`clsPrefix`)),c=m(null),l=m(null),u=m(null),d=R(()=>e.treeMate.getFlattenedNodes()),f=R(()=>Ee(d.value)),p=m(null);function h(){let{treeMate:t}=e,n=null,{value:r}=e;r===null?n=t.getFirstAvailableNode():(n=e.multiple?t.getNode((r||[])[(r||[]).length-1]):t.getNode(r),(!n||n.disabled)&&(n=t.getFirstAvailableNode())),H(n||null)}function y(){let{value:t}=p;t&&!e.treeMate.getNode(t.key)&&(p.value=null)}let b;g(()=>e.show,t=>{t?b=g(()=>e.treeMate,()=>{e.resetMenuOnOptionsChange?(e.autoPending?h():y(),oe(te)):y()},{immediate:!0}):b?.()},{immediate:!0}),s(()=>{b?.()});let x=R(()=>fe(o.value.self[M(`optionHeight`,e.size)])),C=R(()=>D(o.value.self[M(`padding`,e.size)])),ee=R(()=>e.multiple&&Array.isArray(e.value)?new Set(e.value):new Set),w=R(()=>{let e=d.value;return e&&e.length===0}),T=R(()=>i?.value?.Select?.renderEmpty);function E(t){let{onToggle:n}=e;n&&n(t)}function O(t){let{onScroll:n}=e;n&&n(t)}function k(e){var t;(t=u.value)==null||t.sync(),O(e)}function j(){var e;(e=u.value)==null||e.sync()}function N(){let{value:e}=p;return e||null}function P(e,t){t.disabled||H(t,!1)}function F(e,t){t.disabled||E(t)}function I(t){var n;De(t,`action`)||(n=e.onKeyup)==null||n.call(e,t)}function L(t){var n;De(t,`action`)||(n=e.onKeydown)==null||n.call(e,t)}function z(t){var n;(n=e.onMousedown)==null||n.call(e,t),!e.focusable&&t.preventDefault()}function B(){let{value:e}=p;e&&H(e.getNext({loop:!0}),!0)}function V(){let{value:e}=p;e&&H(e.getPrev({loop:!0}),!0)}function H(e,t=!1){p.value=e,t&&te()}function te(){var t,n;let r=p.value;if(!r)return;let i=f.value(r.key);i!==null&&(e.virtualScroll?(t=l.value)==null||t.scrollTo({index:i}):(n=u.value)==null||n.scrollTo({index:i,elSize:x.value}))}function G(t){var n;c.value?.contains(t.target)&&((n=e.onFocus)==null||n.call(e,t))}function K(t){var n;c.value?.contains(t.relatedTarget)||(n=e.onBlur)==null||n.call(e,t)}v(S,{handleOptionMouseEnter:P,handleOptionClick:F,valueSetRef:ee,pendingTmNodeRef:p,nodePropsRef:A(e,`nodeProps`),showCheckmarkRef:A(e,`showCheckmark`),multipleRef:A(e,`multiple`),valueRef:A(e,`value`),renderLabelRef:A(e,`renderLabel`),renderOptionRef:A(e,`renderOption`),labelFieldRef:A(e,`labelField`),valueFieldRef:A(e,`valueField`)}),v(le,c),W(()=>{let{value:e}=u;e&&e.sync()});let q=R(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{height:r,borderRadius:i,color:a,groupHeaderTextColor:s,actionDividerColor:c,optionTextColorPressed:l,optionTextColor:u,optionTextColorDisabled:d,optionTextColorActive:f,optionOpacityDisabled:p,optionCheckColor:m,actionTextColor:h,optionColorPending:g,optionColorActive:_,loadingColor:v,loadingSize:y,optionColorActivePending:b,[M(`optionFontSize`,t)]:x,[M(`optionHeight`,t)]:S,[M(`optionPadding`,t)]:C}}=o.value;return{"--n-height":r,"--n-action-divider-color":c,"--n-action-text-color":h,"--n-bezier":n,"--n-border-radius":i,"--n-color":a,"--n-option-font-size":x,"--n-group-header-text-color":s,"--n-option-check-color":m,"--n-option-color-pending":g,"--n-option-color-active":_,"--n-option-color-active-pending":b,"--n-option-height":S,"--n-option-opacity-disabled":p,"--n-option-text-color":u,"--n-option-text-color-active":f,"--n-option-text-color-disabled":d,"--n-option-text-color-pressed":l,"--n-option-padding":C,"--n-option-padding-left":D(C,`left`),"--n-option-padding-right":D(C,`right`),"--n-loading-color":v,"--n-loading-size":y}}),{inlineThemeDisabled:J}=e,Y=J?de(`internal-select-menu`,R(()=>e.size[0]),q,e):void 0,X={selfRef:c,next:B,prev:V,getPendingTmNode:N};return ze(c,e.onResize),Object.assign({mergedTheme:o,mergedClsPrefix:t,rtlEnabled:a,virtualListRef:l,scrollbarRef:u,itemSize:x,padding:C,flattenedNodes:d,empty:w,mergedRenderEmpty:T,virtualListContainer(){let{value:e}=l;return e?.listElRef},virtualListContent(){let{value:e}=l;return e?.itemsElRef},doScroll:O,handleFocusin:G,handleFocusout:K,handleKeyUp:I,handleKeyDown:L,handleMouseDown:z,handleVirtualListResize:j,handleVirtualListScroll:k,cssVars:J?void 0:q,themeClass:Y?.themeClass,onRender:Y?.onRender},X)},render(){let{$slots:e,virtualScroll:t,clsPrefix:n,mergedTheme:r,themeClass:i,onRender:a}=this;return a?.(),F(`div`,{ref:`selfRef`,tabindex:this.focusable?0:-1,class:[`${n}-base-select-menu`,`${n}-base-select-menu--${this.size}-size`,this.rtlEnabled&&`${n}-base-select-menu--rtl`,i,this.multiple&&`${n}-base-select-menu--multiple`],style:this.cssVars,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onKeyup:this.handleKeyUp,onKeydown:this.handleKeyDown,onMousedown:this.handleMouseDown,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},d(e.header,e=>e&&F(`div`,{class:`${n}-base-select-menu__header`,"data-header":!0,key:`header`},e)),this.loading?F(`div`,{class:`${n}-base-select-menu__loading`},F(P,{clsPrefix:n,strokeWidth:20})):this.empty?F(`div`,{class:`${n}-base-select-menu__empty`,"data-empty":!0},p(e.empty,()=>[this.mergedRenderEmpty?.call(this)||F(he,{theme:r.peers.Empty,themeOverrides:r.peerOverrides.Empty,size:this.size})])):F(q,Object.assign({ref:`scrollbarRef`,theme:r.peers.Scrollbar,themeOverrides:r.peerOverrides.Scrollbar,scrollable:this.scrollable,container:t?this.virtualListContainer:void 0,content:t?this.virtualListContent:void 0,onScroll:t?void 0:this.doScroll},this.scrollbarProps),{default:()=>t?F(Re,{ref:`virtualListRef`,class:`${n}-virtual-list`,items:this.flattenedNodes,itemSize:this.itemSize,showScrollbar:!1,paddingTop:this.padding.top,paddingBottom:this.padding.bottom,onResize:this.handleVirtualListResize,onScroll:this.handleVirtualListScroll,itemResizable:!0},{default:({item:e})=>e.isGroup?F($e,{key:e.key,clsPrefix:n,tmNode:e}):e.ignored?null:F(tt,{clsPrefix:n,key:e.key,tmNode:e})}):F(`div`,{class:`${n}-base-select-menu-option-wrapper`,style:{paddingTop:this.padding.top,paddingBottom:this.padding.bottom}},this.flattenedNodes.map(e=>e.isGroup?F($e,{key:e.key,clsPrefix:n,tmNode:e}):F(tt,{clsPrefix:n,key:e.key,tmNode:e})))}),d(e.action,e=>e&&[F(`div`,{class:`${n}-base-select-menu__action`,"data-action":!0,key:`action`},e),F(Qe,{onFocus:this.onTabOut,key:`focus-detector`})]))}}),it=$({name:`InternalSelectionSuffix`,props:{clsPrefix:{type:String,required:!0},showArrow:{type:Boolean,default:void 0},showClear:{type:Boolean,default:void 0},loading:{type:Boolean,default:!1},onClear:Function},setup(e,{slots:t}){return()=>{let{clsPrefix:n}=e;return F(P,{clsPrefix:n,class:`${n}-base-suffix`,strokeWidth:24,scale:.85,show:e.loading},{default:()=>e.showArrow?F(Ze,{clsPrefix:n,show:e.showClear,onClear:e.onClear},{placeholder:()=>F(o,{clsPrefix:n,class:`${n}-base-suffix__arrow`},{default:()=>p(t.default,()=>[F(Ke,null)])})}):null})}}}),at=h([Z(`base-selection`,`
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
 `,[Z(`base-loading`,`
 color: var(--n-loading-color);
 `),Z(`base-selection-tags`,`min-height: var(--n-height);`),f(`border, state-border`,`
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
 `),Z(`base-suffix`,`
 cursor: pointer;
 position: absolute;
 top: 50%;
 transform: translateY(-50%);
 right: 10px;
 `,[f(`arrow`,`
 font-size: var(--n-arrow-size);
 color: var(--n-arrow-color);
 transition: color .3s var(--n-bezier);
 `)]),Z(`base-selection-overlay`,`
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
 `)]),Z(`base-selection-placeholder`,`
 color: var(--n-placeholder-color);
 `,[f(`inner`,`
 max-width: 100%;
 overflow: hidden;
 `)]),Z(`base-selection-tags`,`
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
 `),Z(`base-selection-label`,`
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
 `,[Z(`base-selection-input`,`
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
 `)]),k(`disabled`,[h(`&:hover`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-hover);
 border: var(--n-border-hover);
 `)]),j(`focus`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus);
 border: var(--n-border-focus);
 `)]),j(`active`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-active);
 border: var(--n-border-active);
 `),Z(`base-selection-label`,`background-color: var(--n-color-active);`),Z(`base-selection-tags`,`background-color: var(--n-color-active);`)])]),j(`disabled`,`cursor: not-allowed;`,[f(`arrow`,`
 color: var(--n-arrow-color-disabled);
 `),Z(`base-selection-label`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[Z(`base-selection-input`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 `),f(`render-label`,`
 color: var(--n-text-color-disabled);
 `)]),Z(`base-selection-tags`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `),Z(`base-selection-placeholder`,`
 cursor: not-allowed;
 color: var(--n-placeholder-color-disabled);
 `)]),Z(`base-selection-input-tag`,`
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
 `)]),[`warning`,`error`].map(e=>j(`${e}-status`,[f(`state-border`,`border: var(--n-border-${e});`),k(`disabled`,[h(`&:hover`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-hover-${e});
 border: var(--n-border-hover-${e});
 `)]),j(`active`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-active-${e});
 border: var(--n-border-active-${e});
 `),Z(`base-selection-label`,`background-color: var(--n-color-active-${e});`),Z(`base-selection-tags`,`background-color: var(--n-color-active-${e});`)]),j(`focus`,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),Z(`base-selection-popover`,`
 margin-bottom: -3px;
 display: flex;
 flex-wrap: wrap;
 margin-right: -8px;
 `),Z(`base-selection-tag-wrapper`,`
 max-width: 100%;
 display: inline-flex;
 padding: 0 7px 3px 0;
 `,[h(`&:last-child`,`padding-right: 0;`),Z(`tag`,`
 font-size: 14px;
 max-width: 100%;
 `,[f(`content`,`
 line-height: 1.25;
 text-overflow: ellipsis;
 overflow: hidden;
 `)])])]),ot=$({name:`InternalSelection`,props:Object.assign(Object.assign({},U.props),{clsPrefix:{type:String,required:!0},bordered:{type:Boolean,default:void 0},active:Boolean,pattern:{type:String,default:``},placeholder:String,selectedOption:{type:Object,default:null},selectedOptions:{type:Array,default:null},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},multiple:Boolean,filterable:Boolean,clearable:Boolean,disabled:Boolean,size:{type:String,default:`medium`},loading:Boolean,autofocus:Boolean,showArrow:{type:Boolean,default:!0},inputProps:Object,focused:Boolean,renderTag:Function,onKeydown:Function,onClick:Function,onBlur:Function,onFocus:Function,onDeleteOption:Function,maxTagCount:[String,Number],ellipsisTagPopoverProps:Object,onClear:Function,onPatternInput:Function,onPatternFocus:Function,onPatternBlur:Function,renderLabel:Function,status:String,inlineThemeDisabled:Boolean,ignoreComposition:{type:Boolean,default:!0},onResize:Function}),setup(e){let{mergedClsPrefixRef:t,mergedRtlRef:r}=n(e),i=_(`InternalSelection`,r,t),a=m(null),o=m(null),s=m(null),c=m(null),l=m(null),u=m(null),d=m(null),f=m(null),p=m(null),h=m(null),v=m(!1),y=m(!1),b=m(!1),S=U(`InternalSelection`,`-internal-selection`,at,we,e,A(e,`clsPrefix`)),C=R(()=>e.clearable&&!e.disabled&&(b.value||e.active)),ee=R(()=>e.selectedOption?e.renderTag?e.renderTag({option:e.selectedOption,handleClose:()=>{}}):e.renderLabel?e.renderLabel(e.selectedOption,!0):be(e.selectedOption[e.labelField],e.selectedOption,!0):e.placeholder),w=R(()=>{let t=e.selectedOption;if(t)return t[e.labelField]}),T=R(()=>e.multiple?!!(Array.isArray(e.selectedOptions)&&e.selectedOptions.length):e.selectedOption!==null);function E(){var t;let{value:n}=a;if(n){let{value:r}=o;r&&(r.style.width=`${n.offsetWidth}px`,e.maxTagCount!==`responsive`&&((t=p.value)==null||t.sync({showAllItemsBeforeCalculate:!1})))}}function O(){let{value:e}=h;e&&(e.style.display=`none`)}function k(){let{value:e}=h;e&&(e.style.display=`inline-block`)}g(A(e,`active`),e=>{e||O()}),g(A(e,`pattern`),()=>{e.multiple&&oe(E)});function j(t){let{onFocus:n}=e;n&&n(t)}function N(t){let{onBlur:n}=e;n&&n(t)}function P(t){let{onDeleteOption:n}=e;n&&n(t)}function F(t){let{onClear:n}=e;n&&n(t)}function I(t){let{onPatternInput:n}=e;n&&n(t)}function L(e){(!e.relatedTarget||!s.value?.contains(e.relatedTarget))&&j(e)}function z(e){s.value?.contains(e.relatedTarget)||N(e)}function B(e){F(e)}function V(){b.value=!0}function H(){b.value=!1}function te(t){!e.active||!e.filterable||t.target!==o.value&&t.preventDefault()}function G(e){P(e)}let K=m(!1);function q(t){if(t.key===`Backspace`&&!K.value&&!e.pattern.length){let{selectedOptions:t}=e;t?.length&&G(t[t.length-1])}}let J=null;function Y(t){let{value:n}=a;n&&(n.textContent=t.target.value,E()),e.ignoreComposition&&K.value?J=t:I(t)}function X(){K.value=!0}function ne(){K.value=!1,e.ignoreComposition&&I(J),J=null}function Z(t){var n;y.value=!0,(n=e.onPatternFocus)==null||n.call(e,t)}function re(t){var n;y.value=!1,(n=e.onPatternBlur)==null||n.call(e,t)}function ie(){var t,n;if(e.filterable)y.value=!1,(t=u.value)==null||t.blur(),(n=o.value)==null||n.blur();else if(e.multiple){let{value:e}=c;e?.blur()}else{let{value:e}=l;e?.blur()}}function Q(){var t,n,r;e.filterable?(y.value=!1,(t=u.value)==null||t.focus()):e.multiple?(n=c.value)==null||n.focus():(r=l.value)==null||r.focus()}function $(){let{value:e}=o;e&&(k(),e.focus())}function ae(){let{value:e}=o;e&&e.blur()}function se(e){let{value:t}=d;t&&t.setTextContent(`+${e}`)}function ce(){let{value:e}=f;return e}function le(){return o.value}let ue=null;function fe(){ue!==null&&window.clearTimeout(ue)}function pe(){e.active||(fe(),ue=window.setTimeout(()=>{T.value&&(v.value=!0)},100))}function me(){fe()}function he(e){e||(fe(),v.value=!1)}g(T,e=>{e||(v.value=!1)}),W(()=>{x(()=>{let t=u.value;t&&(e.disabled?t.removeAttribute(`tabindex`):t.tabIndex=y.value?-1:0)})}),ze(s,e.onResize);let{inlineThemeDisabled:ge}=e,_e=R(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{fontWeight:r,borderRadius:i,color:a,placeholderColor:o,textColor:s,paddingSingle:c,paddingMultiple:l,caretColor:u,colorDisabled:d,textColorDisabled:f,placeholderColorDisabled:p,colorActive:m,boxShadowFocus:h,boxShadowActive:g,boxShadowHover:_,border:v,borderFocus:y,borderHover:b,borderActive:x,arrowColor:C,arrowColorDisabled:ee,loadingColor:w,colorActiveWarning:T,boxShadowFocusWarning:E,boxShadowActiveWarning:O,boxShadowHoverWarning:k,borderWarning:A,borderFocusWarning:j,borderHoverWarning:N,borderActiveWarning:P,colorActiveError:F,boxShadowFocusError:I,boxShadowActiveError:L,boxShadowHoverError:R,borderError:z,borderFocusError:B,borderHoverError:V,borderActiveError:H,clearColor:te,clearColorHover:U,clearColorPressed:W,clearSize:G,arrowSize:K,[M(`height`,t)]:q,[M(`fontSize`,t)]:J}}=S.value,Y=D(c),X=D(l);return{"--n-bezier":n,"--n-border":v,"--n-border-active":x,"--n-border-focus":y,"--n-border-hover":b,"--n-border-radius":i,"--n-box-shadow-active":g,"--n-box-shadow-focus":h,"--n-box-shadow-hover":_,"--n-caret-color":u,"--n-color":a,"--n-color-active":m,"--n-color-disabled":d,"--n-font-size":J,"--n-height":q,"--n-padding-single-top":Y.top,"--n-padding-multiple-top":X.top,"--n-padding-single-right":Y.right,"--n-padding-multiple-right":X.right,"--n-padding-single-left":Y.left,"--n-padding-multiple-left":X.left,"--n-padding-single-bottom":Y.bottom,"--n-padding-multiple-bottom":X.bottom,"--n-placeholder-color":o,"--n-placeholder-color-disabled":p,"--n-text-color":s,"--n-text-color-disabled":f,"--n-arrow-color":C,"--n-arrow-color-disabled":ee,"--n-loading-color":w,"--n-color-active-warning":T,"--n-box-shadow-focus-warning":E,"--n-box-shadow-active-warning":O,"--n-box-shadow-hover-warning":k,"--n-border-warning":A,"--n-border-focus-warning":j,"--n-border-hover-warning":N,"--n-border-active-warning":P,"--n-color-active-error":F,"--n-box-shadow-focus-error":I,"--n-box-shadow-active-error":L,"--n-box-shadow-hover-error":R,"--n-border-error":z,"--n-border-focus-error":B,"--n-border-hover-error":V,"--n-border-active-error":H,"--n-clear-size":G,"--n-clear-color":te,"--n-clear-color-hover":U,"--n-clear-color-pressed":W,"--n-arrow-size":K,"--n-font-weight":r}}),ve=ge?de(`internal-selection`,R(()=>e.size[0]),_e,e):void 0;return{mergedTheme:S,mergedClearable:C,mergedClsPrefix:t,rtlEnabled:i,patternInputFocused:y,filterablePlaceholder:ee,label:w,selected:T,showTagsPanel:v,isComposing:K,counterRef:d,counterWrapperRef:f,patternInputMirrorRef:a,patternInputRef:o,selfRef:s,multipleElRef:c,singleElRef:l,patternInputWrapperRef:u,overflowRef:p,inputTagElRef:h,handleMouseDown:te,handleFocusin:L,handleClear:B,handleMouseEnter:V,handleMouseLeave:H,handleDeleteOption:G,handlePatternKeyDown:q,handlePatternInputInput:Y,handlePatternInputBlur:re,handlePatternInputFocus:Z,handleMouseEnterCounter:pe,handleMouseLeaveCounter:me,handleFocusout:z,handleCompositionEnd:ne,handleCompositionStart:X,onPopoverUpdateShow:he,focus:Q,focusInput:$,blur:ie,blurInput:ae,updateCounter:se,getCounter:ce,getTail:le,renderLabel:e.renderLabel,cssVars:ge?void 0:_e,themeClass:ve?.themeClass,onRender:ve?.onRender}},render(){let{status:e,multiple:t,size:n,disabled:r,filterable:i,maxTagCount:a,bordered:o,clsPrefix:s,ellipsisTagPopoverProps:c,onRender:l,renderTag:u,renderLabel:d}=this;l?.();let f=a===`responsive`,p=typeof a==`number`,m=f||p,h=F(T,null,{default:()=>F(it,{clsPrefix:s,loading:this.loading,showArrow:this.showArrow,showClear:this.mergedClearable&&this.selected,onClear:this.handleClear},{default:()=>{var e;return(e=this.$slots).arrow?.call(e)}})}),g;if(t){let{labelField:e}=this,t=t=>F(`div`,{class:`${s}-base-selection-tag-wrapper`,key:t.value},u?u({option:t,handleClose:()=>{this.handleDeleteOption(t)}}):F(_e,{size:n,closable:!t.disabled,disabled:r,onClose:()=>{this.handleDeleteOption(t)},internalCloseIsButtonTag:!1,internalCloseFocusable:!1},{default:()=>d?d(t,!0):be(t[e],t,!0)})),o=()=>(p?this.selectedOptions.slice(0,a):this.selectedOptions).map(t),l=i?F(`div`,{class:`${s}-base-selection-input-tag`,ref:`inputTagElRef`,key:`__input-tag__`},F(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,tabindex:-1,disabled:r,value:this.pattern,autofocus:this.autofocus,class:`${s}-base-selection-input-tag__input`,onBlur:this.handlePatternInputBlur,onFocus:this.handlePatternInputFocus,onKeydown:this.handlePatternKeyDown,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),F(`span`,{ref:`patternInputMirrorRef`,class:`${s}-base-selection-input-tag__mirror`},this.pattern)):null,_=f?()=>F(`div`,{class:`${s}-base-selection-tag-wrapper`,ref:`counterWrapperRef`},F(_e,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,onMouseleave:this.handleMouseLeaveCounter,disabled:r})):void 0,v;if(p){let e=this.selectedOptions.length-a;e>0&&(v=F(`div`,{class:`${s}-base-selection-tag-wrapper`,key:`__counter__`},F(_e,{size:n,ref:`counterRef`,onMouseenter:this.handleMouseEnterCounter,disabled:r},{default:()=>`+${e}`})))}let y=f?i?F(Se,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,getTail:this.getTail,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:_,tail:()=>l}):F(Se,{ref:`overflowRef`,updateCounter:this.updateCounter,getCounter:this.getCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:o,counter:_}):p&&v?o().concat(v):o(),b=m?()=>F(`div`,{class:`${s}-base-selection-popover`},f?o():this.selectedOptions.map(t)):void 0,x=m?Object.assign({show:this.showTagsPanel,trigger:`hover`,overlap:!0,placement:`top`,width:`trigger`,onUpdateShow:this.onPopoverUpdateShow,theme:this.mergedTheme.peers.Popover,themeOverrides:this.mergedTheme.peerOverrides.Popover},c):null,S=!this.selected&&(!this.active||!this.pattern&&!this.isComposing)?F(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`},F(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):null,C=i?F(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-tags`},y,f?null:l,h):F(`div`,{ref:`multipleElRef`,class:`${s}-base-selection-tags`,tabindex:r?void 0:0},y,h);g=F(I,null,m?F(re,Object.assign({},x,{scrollable:!0,style:`max-height: calc(var(--v-target-height) * 6.6);`}),{trigger:()=>C,default:b}):C,S)}else if(i){let e=this.pattern||this.isComposing,t=this.active?!e:!this.selected,n=!this.active&&this.selected;g=F(`div`,{ref:`patternInputWrapperRef`,class:`${s}-base-selection-label`,title:this.patternInputFocused?void 0:Ue(this.label)},F(`input`,Object.assign({},this.inputProps,{ref:`patternInputRef`,class:`${s}-base-selection-input`,value:this.active?this.pattern:``,placeholder:``,readonly:r,disabled:r,tabindex:-1,autofocus:this.autofocus,onFocus:this.handlePatternInputFocus,onBlur:this.handlePatternInputBlur,onInput:this.handlePatternInputInput,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd})),n?F(`div`,{class:`${s}-base-selection-label__render-label ${s}-base-selection-overlay`,key:`input`},F(`div`,{class:`${s}-base-selection-overlay__wrapper`},u?u({option:this.selectedOption,handleClose:()=>{}}):d?d(this.selectedOption,!0):be(this.label,this.selectedOption,!0))):null,t?F(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},F(`div`,{class:`${s}-base-selection-overlay__wrapper`},this.filterablePlaceholder)):null,h)}else g=F(`div`,{ref:`singleElRef`,class:`${s}-base-selection-label`,tabindex:this.disabled?void 0:0},this.label===void 0?F(`div`,{class:`${s}-base-selection-placeholder ${s}-base-selection-overlay`,key:`placeholder`},F(`div`,{class:`${s}-base-selection-placeholder__inner`},this.placeholder)):F(`div`,{class:`${s}-base-selection-input`,title:Ue(this.label),key:`input`},F(`div`,{class:`${s}-base-selection-input__content`},u?u({option:this.selectedOption,handleClose:()=>{}}):d?d(this.selectedOption,!0):be(this.label,this.selectedOption,!0))),h);return F(`div`,{ref:`selfRef`,class:[`${s}-base-selection`,this.rtlEnabled&&`${s}-base-selection--rtl`,this.themeClass,e&&`${s}-base-selection--${e}-status`,{[`${s}-base-selection--active`]:this.active,[`${s}-base-selection--selected`]:this.selected||this.active&&this.pattern,[`${s}-base-selection--disabled`]:this.disabled,[`${s}-base-selection--multiple`]:this.multiple,[`${s}-base-selection--focus`]:this.focused}],style:this.cssVars,onClick:this.onClick,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onKeydown:this.onKeydown,onFocusin:this.handleFocusin,onFocusout:this.handleFocusout,onMousedown:this.handleMouseDown},g,o?F(`div`,{class:`${s}-base-selection__border`}):null,o?F(`div`,{class:`${s}-base-selection__state-border`}):null)}}),st=a(`n-input`),ct=Z(`input`,`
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
 `,[h(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `),h(`&::placeholder`,`
 color: #0000;
 -webkit-text-fill-color: transparent !important;
 `),h(`&:-webkit-autofill ~`,[f(`placeholder`,`display: none;`)])]),j(`round`,[k(`textarea`,`border-radius: calc(var(--n-height) / 2);`)]),f(`placeholder`,`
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
 `)]),j(`textarea`,[f(`placeholder`,`overflow: visible;`)]),k(`autosize`,`width: 100%;`),j(`autosize`,[f(`textarea-el, input-el`,`
 position: absolute;
 top: 0;
 left: 0;
 height: 100%;
 `)]),Z(`input-wrapper`,`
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
 `,[h(`&[type=password]::-ms-reveal`,`display: none;`),h(`+`,[f(`placeholder`,`
 display: flex;
 align-items: center; 
 `)])]),k(`textarea`,[f(`placeholder`,`white-space: nowrap;`)]),f(`eye`,`
 display: flex;
 align-items: center;
 justify-content: center;
 transition: color .3s var(--n-bezier);
 `),j(`textarea`,`width: 100%;`,[Z(`input-word-count`,`
 position: absolute;
 right: var(--n-padding-right);
 bottom: var(--n-padding-vertical);
 `),j(`resizable`,[Z(`input-wrapper`,`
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
 `)]),j(`pair`,[f(`input-el, placeholder`,`text-align: center;`),f(`separator`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 white-space: nowrap;
 `,[Z(`icon`,`
 color: var(--n-icon-color);
 `),Z(`base-icon`,`
 color: var(--n-icon-color);
 `)])]),j(`disabled`,`
 cursor: not-allowed;
 background-color: var(--n-color-disabled);
 `,[f(`border`,`border: var(--n-border-disabled);`),f(`input-el, textarea-el`,`
 cursor: not-allowed;
 color: var(--n-text-color-disabled);
 text-decoration-color: var(--n-text-color-disabled);
 `),f(`placeholder`,`color: var(--n-placeholder-color-disabled);`),f(`separator`,`color: var(--n-text-color-disabled);`,[Z(`icon`,`
 color: var(--n-icon-color-disabled);
 `),Z(`base-icon`,`
 color: var(--n-icon-color-disabled);
 `)]),Z(`input-word-count`,`
 color: var(--n-count-text-color-disabled);
 `),f(`suffix, prefix`,`color: var(--n-text-color-disabled);`,[Z(`icon`,`
 color: var(--n-icon-color-disabled);
 `),Z(`internal-icon`,`
 color: var(--n-icon-color-disabled);
 `)])]),k(`disabled`,[f(`eye`,`
 color: var(--n-icon-color);
 cursor: pointer;
 `,[h(`&:hover`,`
 color: var(--n-icon-color-hover);
 `),h(`&:active`,`
 color: var(--n-icon-color-pressed);
 `)]),h(`&:hover`,[f(`state-border`,`border: var(--n-border-hover);`)]),j(`focus`,`background-color: var(--n-color-focus);`,[f(`state-border`,`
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
 `,[Z(`base-loading`,`
 font-size: var(--n-icon-size);
 margin: 0 2px;
 color: var(--n-loading-color);
 `),Z(`base-clear`,`
 font-size: var(--n-icon-size);
 `,[f(`placeholder`,[Z(`base-icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)])]),h(`>`,[Z(`icon`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-icon-color);
 font-size: var(--n-icon-size);
 `)]),Z(`base-icon`,`
 font-size: var(--n-icon-size);
 `)]),Z(`input-word-count`,`
 pointer-events: none;
 line-height: 1.5;
 font-size: .85em;
 color: var(--n-count-text-color);
 transition: color .3s var(--n-bezier);
 margin-left: 4px;
 font-variant: tabular-nums;
 `),[`warning`,`error`].map(e=>j(`${e}-status`,[k(`disabled`,[Z(`base-loading`,`
 color: var(--n-loading-color-${e})
 `),f(`input-el, textarea-el`,`
 caret-color: var(--n-caret-color-${e});
 `),f(`state-border`,`
 border: var(--n-border-${e});
 `),h(`&:hover`,[f(`state-border`,`
 border: var(--n-border-hover-${e});
 `)]),h(`&:focus`,`
 background-color: var(--n-color-focus-${e});
 `,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)]),j(`focus`,`
 background-color: var(--n-color-focus-${e});
 `,[f(`state-border`,`
 box-shadow: var(--n-box-shadow-focus-${e});
 border: var(--n-border-focus-${e});
 `)])])]))]),lt=Z(`input`,[j(`disabled`,[f(`input-el, textarea-el`,`
 -webkit-text-fill-color: var(--n-text-color-disabled);
 `)])]);function ut(e){let t=0;for(let n of e)t++;return t}function dt(e){return e===``||e==null}function ft(e){let t=m(null);function n(){let{value:n}=e;if(!n?.focus){i();return}let{selectionStart:r,selectionEnd:a,value:o}=n;if(r==null||a==null){i();return}t.value={start:r,end:a,beforeText:o.slice(0,r),afterText:o.slice(a)}}function r(){var n;let{value:r}=t,{value:i}=e;if(!r||!i)return;let{value:a}=i,{start:o,beforeText:s,afterText:c}=r,l=a.length;if(a.endsWith(c))l=a.length-c.length;else if(a.startsWith(s))l=s.length;else{let e=s[o-1],t=a.indexOf(e,o-1);t!==-1&&(l=t+1)}(n=i.setSelectionRange)==null||n.call(i,l,l)}function i(){t.value=null}return g(e,i),{recordCursor:n,restoreCursor:r}}var pt=$({name:`InputWordCount`,setup(e,{slots:t}){let{mergedValueRef:n,maxlengthRef:r,mergedClsPrefixRef:i,countGraphemesRef:a}=ce(st),o=R(()=>{let{value:e}=n;return e===null||Array.isArray(e)?0:(a.value||ut)(e)});return()=>{let{value:e}=r,{value:a}=n;return F(`span`,{class:`${i.value}-input-word-count`},ne(t.default,{value:a===null||Array.isArray(a)?``:a},()=>[e===void 0?o.value:`${o.value} / ${e}`]))}}}),mt=Object.assign(Object.assign({},U.props),{bordered:{type:Boolean,default:void 0},type:{type:String,default:`text`},placeholder:[Array,String],defaultValue:{type:[String,Array],default:null},value:[String,Array],disabled:{type:Boolean,default:void 0},size:String,rows:{type:[Number,String],default:3},round:Boolean,minlength:[String,Number],maxlength:[String,Number],clearable:Boolean,autosize:{type:[Boolean,Object],default:!1},pair:Boolean,separator:String,readonly:{type:[String,Boolean],default:!1},passivelyActivated:Boolean,showPasswordOn:String,stateful:{type:Boolean,default:!0},autofocus:Boolean,inputProps:Object,resizable:{type:Boolean,default:!0},showCount:Boolean,loading:{type:Boolean,default:void 0},allowInput:Function,renderCount:Function,onMousedown:Function,onKeydown:Function,onKeyup:[Function,Array],onInput:[Function,Array],onFocus:[Function,Array],onBlur:[Function,Array],onClick:[Function,Array],onChange:[Function,Array],onClear:[Function,Array],countGraphemes:Function,status:String,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],textDecoration:[String,Array],attrSize:{type:Number,default:20},onInputBlur:[Function,Array],onInputFocus:[Function,Array],onDeactivate:[Function,Array],onActivate:[Function,Array],onWrapperFocus:[Function,Array],onWrapperBlur:[Function,Array],internalDeactivateOnEnter:Boolean,internalForceFocus:Boolean,internalLoadingBeforeSuffix:{type:Boolean,default:!0},showPasswordToggle:Boolean}),ht=$({name:`Input`,props:mt,slots:Object,setup(r){let{mergedClsPrefixRef:i,mergedBorderedRef:a,inlineThemeDisabled:o,mergedRtlRef:s,mergedComponentPropsRef:c}=n(r),u=U(`Input`,`-input`,ct,Ce,r,i);me&&t(`-input-safari`,lt,i);let d=m(null),f=m(null),p=m(null),h=m(null),b=m(null),S=m(null),C=m(null),ee=ft(C),w=m(null),{localeRef:T}=pe(`Input`),E=m(r.defaultValue),O=A(r,`value`),k=l(O,E),j=ge(r,{mergedSize:e=>{let{size:t}=r;if(t)return t;let{mergedSize:n}=e||{};return n?.value?n.value:c?.value?.Input?.size||`medium`}}),{mergedSizeRef:N,mergedDisabledRef:P,mergedStatusRef:F}=j,I=m(!1),L=m(!1),z=m(!1),B=m(!1),V=null,H=R(()=>{let{placeholder:e,pair:t}=r;return t?Array.isArray(e)?e:e===void 0?[``,``]:[e,e]:e===void 0?[T.value.placeholder]:[e]}),K=R(()=>{let{value:e}=z,{value:t}=k,{value:n}=H;return!e&&(dt(t)||Array.isArray(t)&&dt(t[0]))&&n[0]}),q=R(()=>{let{value:e}=z,{value:t}=k,{value:n}=H;return!e&&n[1]&&(dt(t)||Array.isArray(t)&&dt(t[1]))}),J=G(()=>r.internalForceFocus||I.value),Y=G(()=>{if(P.value||r.readonly||!r.clearable||!J.value&&!L.value)return!1;let{value:e}=k,{value:t}=J;return r.pair?!!(Array.isArray(e)&&(e[0]||e[1]))&&(L.value||t):!!e&&(L.value||t)}),X=R(()=>{let{showPasswordOn:e}=r;if(e)return e;if(r.showPasswordToggle)return`click`}),ne=m(!1),Z=R(()=>{let{textDecoration:e}=r;return e?Array.isArray(e)?e.map(e=>({textDecoration:e})):[{textDecoration:e}]:[``,``]}),re=m(void 0),ie=()=>{if(r.type===`textarea`){let{autosize:e}=r;if(e&&(re.value=w.value?.$el?.offsetWidth),!f.value||typeof e==`boolean`)return;let{paddingTop:t,paddingBottom:n,lineHeight:i}=window.getComputedStyle(f.value),a=Number(t.slice(0,-2)),o=Number(n.slice(0,-2)),s=Number(i.slice(0,-2)),{value:c}=p;if(!c)return;if(e.minRows){let t=Math.max(e.minRows,1),n=`${a+o+s*t}px`;c.style.minHeight=n}if(e.maxRows){let t=`${a+o+s*e.maxRows}px`;c.style.maxHeight=t}}},Q=R(()=>{let{maxlength:e}=r;return e===void 0?void 0:Number(e)});W(()=>{let{value:e}=k;Array.isArray(e)||Qe(e)});let $=ue().proxy;function ae(t,n){let{onUpdateValue:i,"onUpdate:value":a,onInput:o}=r,{nTriggerFormInput:s}=j;i&&e(i,t,n),a&&e(a,t,n),o&&e(o,t,n),E.value=t,s()}function se(t,n){let{onChange:i}=r,{nTriggerFormChange:a}=j;i&&e(i,t,n),E.value=t,a()}function ce(t){let{onBlur:n}=r,{nTriggerFormBlur:i}=j;n&&e(n,t),i()}function le(t){let{onFocus:n}=r,{nTriggerFormFocus:i}=j;n&&e(n,t),i()}function fe(t){let{onClear:n}=r;n&&e(n,t)}function he(t){let{onInputBlur:n}=r;n&&e(n,t)}function _e(t){let{onInputFocus:n}=r;n&&e(n,t)}function ve(){let{onDeactivate:t}=r;t&&e(t)}function ye(){let{onActivate:t}=r;t&&e(t)}function be(t){let{onClick:n}=r;n&&e(n,t)}function xe(t){let{onWrapperFocus:n}=r;n&&e(n,t)}function Se(t){let{onWrapperBlur:n}=r;n&&e(n,t)}function we(){z.value=!0}function Te(e){z.value=!1,e.target===S.value?Ee(e,1):Ee(e,0)}function Ee(e,t=0,n=`input`){let i=e.target.value;if(Qe(i),e instanceof InputEvent&&!e.isComposing&&(z.value=!1),r.type===`textarea`){let{value:e}=w;e&&e.syncUnifiedContainer()}if(V=i,z.value)return;ee.recordCursor();let a=De(i);if(a)if(!r.pair)n===`input`?ae(i,{source:t}):se(i,{source:t});else{let{value:e}=k;e=Array.isArray(e)?[e[0],e[1]]:[``,``],e[t]=i,n===`input`?ae(e,{source:t}):se(e,{source:t})}$.$forceUpdate(),a||oe(ee.restoreCursor)}function De(e){let{countGraphemes:t,maxlength:n,minlength:i}=r;if(t){let r;if(n!==void 0&&(r===void 0&&(r=t(e)),r>Number(n))||i!==void 0&&(r===void 0&&(r=t(e)),r<Number(n)))return!1}let{allowInput:a}=r;return typeof a!=`function`||a(e)}function Oe(e){he(e),e.relatedTarget===d.value&&ve(),(e.relatedTarget===null||e.relatedTarget!==b.value&&e.relatedTarget!==S.value&&e.relatedTarget!==f.value)&&(B.value=!1),Me(e,`blur`),C.value=null}function ke(e,t){_e(e),I.value=!0,B.value=!0,ye(),Me(e,`focus`),t===0?C.value=b.value:t===1?C.value=S.value:t===2&&(C.value=f.value)}function Ae(e){r.passivelyActivated&&(Se(e),Me(e,`blur`))}function je(e){r.passivelyActivated&&(I.value=!0,xe(e),Me(e,`focus`))}function Me(e,t){e.relatedTarget!==null&&(e.relatedTarget===b.value||e.relatedTarget===S.value||e.relatedTarget===f.value||e.relatedTarget===d.value)||(t===`focus`?(le(e),I.value=!0):t===`blur`&&(ce(e),I.value=!1))}function Ne(e,t){Ee(e,t,`change`)}function Pe(e){be(e)}function Fe(e){fe(e),Ie()}function Ie(){r.pair?(ae([``,``],{source:`clear`}),se([``,``],{source:`clear`})):(ae(``,{source:`clear`}),se(``,{source:`clear`}))}function Le(e){let{onMousedown:t}=r;t&&t(e);let{tagName:n}=e.target;if(n!==`INPUT`&&n!==`TEXTAREA`){if(r.resizable){let{value:t}=d;if(t){let{left:n,top:r,width:i,height:a}=t.getBoundingClientRect();if(n+i-14<e.clientX&&e.clientX<n+i&&r+a-14<e.clientY&&e.clientY<r+a)return}}e.preventDefault(),I.value||Ke()}}function Re(){var e;L.value=!0,r.type===`textarea`&&((e=w.value)==null||e.handleMouseEnterWrapper())}function ze(){var e;L.value=!1,r.type===`textarea`&&((e=w.value)==null||e.handleMouseLeaveWrapper())}function Be(){P.value||X.value===`click`&&(ne.value=!ne.value)}function Ve(e){if(P.value)return;e.preventDefault();let t=e=>{e.preventDefault(),te(`mouseup`,document,t)};if(y(`mouseup`,document,t),X.value!==`mousedown`)return;ne.value=!0;let n=()=>{ne.value=!1,te(`mouseup`,document,n)};y(`mouseup`,document,n)}function He(t){r.onKeyup&&e(r.onKeyup,t)}function Ue(t){switch(r.onKeydown&&e(r.onKeydown,t),t.key){case`Escape`:Ge();break;case`Enter`:We(t)}}function We(e){var t,n;if(r.passivelyActivated){let{value:i}=B;if(i){r.internalDeactivateOnEnter&&Ge();return}e.preventDefault(),r.type===`textarea`?(t=f.value)==null||t.focus():(n=b.value)==null||n.focus()}}function Ge(){r.passivelyActivated&&(B.value=!1,oe(()=>{var e;(e=d.value)==null||e.focus()}))}function Ke(){var e,t,n;P.value||(r.passivelyActivated?(e=d.value)==null||e.focus():((t=f.value)==null||t.focus(),(n=b.value)==null||n.focus()))}function qe(){d.value?.contains(document.activeElement)&&document.activeElement.blur()}function Je(){var e,t;(e=f.value)==null||e.select(),(t=b.value)==null||t.select()}function Ye(){P.value||(f.value?f.value.focus():b.value&&b.value.focus())}function Xe(){let{value:e}=d;e?.contains(document.activeElement)&&e!==document.activeElement&&Ge()}function Ze(e){if(r.type===`textarea`){let{value:t}=f;t?.scrollTo(e)}else{let{value:t}=b;t?.scrollTo(e)}}function Qe(e){let{type:t,pair:n,autosize:i}=r;if(!n&&i)if(t===`textarea`){let{value:t}=p;t&&(t.textContent=`${e??``}\r\n`)}else{let{value:t}=h;t&&(e?t.textContent=e:t.innerHTML=`&nbsp;`)}}function $e(){ie()}let et=m({top:`0`});function tt(e){var t;let{scrollTop:n}=e.target;et.value.top=`${-n}px`,(t=w.value)==null||t.syncUnifiedContainer()}let nt=null;x(()=>{let{autosize:e,type:t}=r;e&&t===`textarea`?nt=g(k,e=>{!Array.isArray(e)&&e!==V&&Qe(e)}):nt?.()});let rt=null;x(()=>{r.type===`textarea`?rt=g(k,e=>{var t;!Array.isArray(e)&&e!==V&&((t=w.value)==null||t.syncUnifiedContainer())}):rt?.()}),v(st,{mergedValueRef:k,maxlengthRef:Q,mergedClsPrefixRef:i,countGraphemesRef:A(r,`countGraphemes`)});let it={wrapperElRef:d,inputElRef:b,textareaElRef:f,isCompositing:z,clear:Ie,focus:Ke,blur:qe,select:Je,deactivate:Xe,activate:Ye,scrollTo:Ze},at=_(`Input`,s,i),ot=R(()=>{let{value:e}=N,{common:{cubicBezierEaseInOut:t},self:{color:n,borderRadius:r,textColor:i,caretColor:a,caretColorError:o,caretColorWarning:s,textDecorationColor:c,border:l,borderDisabled:d,borderHover:f,borderFocus:p,placeholderColor:m,placeholderColorDisabled:h,lineHeightTextarea:g,colorDisabled:_,colorFocus:v,textColorDisabled:y,boxShadowFocus:b,iconSize:x,colorFocusWarning:S,boxShadowFocusWarning:C,borderWarning:ee,borderFocusWarning:w,borderHoverWarning:T,colorFocusError:E,boxShadowFocusError:O,borderError:k,borderFocusError:A,borderHoverError:j,clearSize:P,clearColor:F,clearColorHover:I,clearColorPressed:L,iconColor:R,iconColorDisabled:z,suffixTextColor:B,countTextColor:V,countTextColorDisabled:H,iconColorHover:te,iconColorPressed:U,loadingColor:W,loadingColorError:G,loadingColorWarning:K,fontWeight:q,[M(`padding`,e)]:J,[M(`fontSize`,e)]:Y,[M(`height`,e)]:X}}=u.value,{left:ne,right:Z}=D(J);return{"--n-bezier":t,"--n-count-text-color":V,"--n-count-text-color-disabled":H,"--n-color":n,"--n-font-size":Y,"--n-font-weight":q,"--n-border-radius":r,"--n-height":X,"--n-padding-left":ne,"--n-padding-right":Z,"--n-text-color":i,"--n-caret-color":a,"--n-text-decoration-color":c,"--n-border":l,"--n-border-disabled":d,"--n-border-hover":f,"--n-border-focus":p,"--n-placeholder-color":m,"--n-placeholder-color-disabled":h,"--n-icon-size":x,"--n-line-height-textarea":g,"--n-color-disabled":_,"--n-color-focus":v,"--n-text-color-disabled":y,"--n-box-shadow-focus":b,"--n-loading-color":W,"--n-caret-color-warning":s,"--n-color-focus-warning":S,"--n-box-shadow-focus-warning":C,"--n-border-warning":ee,"--n-border-focus-warning":w,"--n-border-hover-warning":T,"--n-loading-color-warning":K,"--n-caret-color-error":o,"--n-color-focus-error":E,"--n-box-shadow-focus-error":O,"--n-border-error":k,"--n-border-focus-error":A,"--n-border-hover-error":j,"--n-loading-color-error":G,"--n-clear-color":F,"--n-clear-size":P,"--n-clear-color-hover":I,"--n-clear-color-pressed":L,"--n-icon-color":R,"--n-icon-color-hover":te,"--n-icon-color-pressed":U,"--n-icon-color-disabled":z,"--n-suffix-text-color":B}}),ut=o?de(`input`,R(()=>{let{value:e}=N;return e[0]}),ot,r):void 0;return Object.assign(Object.assign({},it),{wrapperElRef:d,inputElRef:b,inputMirrorElRef:h,inputEl2Ref:S,textareaElRef:f,textareaMirrorElRef:p,textareaScrollbarInstRef:w,rtlEnabled:at,uncontrolledValue:E,mergedValue:k,passwordVisible:ne,mergedPlaceholder:H,showPlaceholder1:K,showPlaceholder2:q,mergedFocus:J,isComposing:z,activated:B,showClearButton:Y,mergedSize:N,mergedDisabled:P,textDecorationStyle:Z,mergedClsPrefix:i,mergedBordered:a,mergedShowPasswordOn:X,placeholderStyle:et,mergedStatus:F,textAreaScrollContainerWidth:re,handleTextAreaScroll:tt,handleCompositionStart:we,handleCompositionEnd:Te,handleInput:Ee,handleInputBlur:Oe,handleInputFocus:ke,handleWrapperBlur:Ae,handleWrapperFocus:je,handleMouseEnter:Re,handleMouseLeave:ze,handleMouseDown:Le,handleChange:Ne,handleClick:Pe,handleClear:Fe,handlePasswordToggleClick:Be,handlePasswordToggleMousedown:Ve,handleWrapperKeydown:Ue,handleWrapperKeyup:He,handleTextAreaMirrorResize:$e,getTextareaScrollContainer:()=>f.value,mergedTheme:u,cssVars:o?void 0:ot,themeClass:ut?.themeClass,onRender:ut?.onRender})},render(){let{mergedClsPrefix:e,mergedStatus:t,themeClass:n,type:r,countGraphemes:i,onRender:a}=this,s=this.$slots;return a?.(),F(`div`,{ref:`wrapperElRef`,class:[`${e}-input`,`${e}-input--${this.mergedSize}-size`,n,t&&`${e}-input--${t}-status`,{[`${e}-input--rtl`]:this.rtlEnabled,[`${e}-input--disabled`]:this.mergedDisabled,[`${e}-input--textarea`]:r===`textarea`,[`${e}-input--resizable`]:this.resizable&&!this.autosize,[`${e}-input--autosize`]:this.autosize,[`${e}-input--round`]:this.round&&r!==`textarea`,[`${e}-input--pair`]:this.pair,[`${e}-input--focus`]:this.mergedFocus,[`${e}-input--stateful`]:this.stateful}],style:this.cssVars,tabindex:!this.mergedDisabled&&this.passivelyActivated&&!this.activated?0:void 0,onFocus:this.handleWrapperFocus,onBlur:this.handleWrapperBlur,onClick:this.handleClick,onMousedown:this.handleMouseDown,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onCompositionstart:this.handleCompositionStart,onCompositionend:this.handleCompositionEnd,onKeyup:this.handleWrapperKeyup,onKeydown:this.handleWrapperKeydown},F(`div`,{class:`${e}-input-wrapper`},d(s.prefix,t=>t&&F(`div`,{class:`${e}-input__prefix`},t)),r===`textarea`?F(q,{ref:`textareaScrollbarInstRef`,class:`${e}-input__textarea`,container:this.getTextareaScrollContainer,theme:this.theme?.peers?.Scrollbar,themeOverrides:this.themeOverrides?.peers?.Scrollbar,triggerDisplayManually:!0,useUnifiedContainer:!0,internalHoistYRail:!0},{default:()=>{let{textAreaScrollContainerWidth:t}=this,n={width:this.autosize&&t&&`${t}px`};return F(I,null,F(`textarea`,Object.assign({},this.inputProps,{ref:`textareaElRef`,class:[`${e}-input__textarea-el`,this.inputProps?.class],autofocus:this.autofocus,rows:Number(this.rows),placeholder:this.placeholder,value:this.mergedValue,disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,readonly:this.readonly,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,style:[this.textDecorationStyle[0],this.inputProps?.style,n],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,2)},onInput:this.handleInput,onChange:this.handleChange,onScroll:this.handleTextAreaScroll})),this.showPlaceholder1?F(`div`,{class:`${e}-input__placeholder`,style:[this.placeholderStyle,n],key:`placeholder`},this.mergedPlaceholder[0]):null,this.autosize?F(H,{onResize:this.handleTextAreaMirrorResize},{default:()=>F(`div`,{ref:`textareaMirrorElRef`,class:`${e}-input__textarea-mirror`,key:`mirror`})}):null)}}):F(`div`,{class:`${e}-input__input`},F(`input`,Object.assign({type:r===`password`&&this.mergedShowPasswordOn&&this.passwordVisible?`text`:r},this.inputProps,{ref:`inputElRef`,class:[`${e}-input__input-el`,this.inputProps?.class],style:[this.textDecorationStyle[0],this.inputProps?.style],tabindex:this.passivelyActivated&&!this.activated?-1:this.inputProps?.tabindex,placeholder:this.mergedPlaceholder[0],disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[0]:this.mergedValue,readonly:this.readonly,autofocus:this.autofocus,size:this.attrSize,onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,0)},onInput:e=>{this.handleInput(e,0)},onChange:e=>{this.handleChange(e,0)}})),this.showPlaceholder1?F(`div`,{class:`${e}-input__placeholder`},F(`span`,null,this.mergedPlaceholder[0])):null,this.autosize?F(`div`,{class:`${e}-input__input-mirror`,key:`mirror`,ref:`inputMirrorElRef`},`\xA0`):null),!this.pair&&d(s.suffix,t=>t||this.clearable||this.showCount||this.mergedShowPasswordOn||this.loading!==void 0?F(`div`,{class:`${e}-input__suffix`},[d(s[`clear-icon-placeholder`],t=>(this.clearable||t)&&F(Ze,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{placeholder:()=>t,icon:()=>{var e;return(e=this.$slots)[`clear-icon`]?.call(e)}})),this.internalLoadingBeforeSuffix?null:t,this.loading===void 0?null:F(it,{clsPrefix:e,loading:this.loading,showArrow:!1,showClear:!1,style:this.cssVars}),this.internalLoadingBeforeSuffix?t:null,this.showCount&&this.type!==`textarea`?F(pt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):s.count?.call(s,e)}}):null,this.mergedShowPasswordOn&&this.type===`password`?F(`div`,{class:`${e}-input__eye`,onMousedown:this.handlePasswordToggleMousedown,onClick:this.handlePasswordToggleClick},this.passwordVisible?p(s[`password-visible-icon`],()=>[F(o,{clsPrefix:e},{default:()=>F(Je,null)})]):p(s[`password-invisible-icon`],()=>[F(o,{clsPrefix:e},{default:()=>F(Ye,null)})])):null]):null)),this.pair?F(`span`,{class:`${e}-input__separator`},p(s.separator,()=>[this.separator])):null,this.pair?F(`div`,{class:`${e}-input-wrapper`},F(`div`,{class:`${e}-input__input`},F(`input`,{ref:`inputEl2Ref`,type:this.type,class:`${e}-input__input-el`,tabindex:this.passivelyActivated&&!this.activated?-1:void 0,placeholder:this.mergedPlaceholder[1],disabled:this.mergedDisabled,maxlength:i?void 0:this.maxlength,minlength:i?void 0:this.minlength,value:Array.isArray(this.mergedValue)?this.mergedValue[1]:void 0,readonly:this.readonly,style:this.textDecorationStyle[1],onBlur:this.handleInputBlur,onFocus:e=>{this.handleInputFocus(e,1)},onInput:e=>{this.handleInput(e,1)},onChange:e=>{this.handleChange(e,1)}}),this.showPlaceholder2?F(`div`,{class:`${e}-input__placeholder`},F(`span`,null,this.mergedPlaceholder[1])):null),d(s.suffix,t=>(this.clearable||t)&&F(`div`,{class:`${e}-input__suffix`},[this.clearable&&F(Ze,{clsPrefix:e,show:this.showClearButton,onClear:this.handleClear},{icon:()=>s[`clear-icon`]?.call(s),placeholder:()=>s[`clear-icon-placeholder`]?.call(s)}),t]))):null,this.mergedBordered?F(`div`,{class:`${e}-input__border`}):null,this.mergedBordered?F(`div`,{class:`${e}-input__state-border`}):null,this.showCount&&r===`textarea`?F(pt,null,{default:e=>{let{renderCount:t}=this;return t?t(e):s.count?.call(s,e)}}):null)}});function gt(e){return e.type===`group`}function _t(e){return e.type===`ignored`}function vt(e,t){try{return!!(1+t.toString().toLowerCase().indexOf(e.trim().toLowerCase()))}catch{return!1}}function yt(e,t){return{getIsGroup:gt,getIgnored:_t,getKey(t){return gt(t)?t.name||t.key||`key-required`:t[e]},getChildren(e){return e[t]}}}function bt(e,t,n,r){if(!t)return e;function i(e){if(!Array.isArray(e))return[];let a=[];for(let o of e)if(gt(o)){let e=i(o[r]);e.length&&a.push(Object.assign({},o,{[r]:e}))}else if(_t(o))continue;else t(n,o)&&a.push(o);return a}return i(e)}function xt(e,t,n){let r=new Map;return e.forEach(e=>{gt(e)?e[n].forEach(e=>{r.set(e[t],e)}):r.set(e[t],e)}),r}var St=h([Z(`select`,`
 z-index: auto;
 outline: none;
 width: 100%;
 position: relative;
 font-weight: var(--n-font-weight);
 `),Z(`select-menu`,`
 margin: 4px 0;
 box-shadow: var(--n-menu-box-shadow);
 `,[ye({originalTransition:`background-color .3s var(--n-bezier), box-shadow .3s var(--n-bezier)`})])]),Ct=Object.assign(Object.assign({},U.props),{to:B.propTo,bordered:{type:Boolean,default:void 0},clearable:Boolean,clearCreatedOptionsOnClear:{type:Boolean,default:!0},clearFilterAfterSelect:{type:Boolean,default:!0},options:{type:Array,default:()=>[]},defaultValue:{type:[String,Number,Array],default:null},keyboard:{type:Boolean,default:!0},value:[String,Number,Array],placeholder:String,menuProps:Object,multiple:Boolean,size:String,menuSize:{type:String},filterable:Boolean,disabled:{type:Boolean,default:void 0},remote:Boolean,loading:Boolean,filter:Function,placement:{type:String,default:`bottom-start`},widthMode:{type:String,default:`trigger`},tag:Boolean,onCreate:Function,fallbackOption:{type:[Function,Boolean],default:void 0},show:{type:Boolean,default:void 0},showArrow:{type:Boolean,default:!0},maxTagCount:[Number,String],ellipsisTagPopoverProps:Object,consistentMenuWidth:{type:Boolean,default:!0},virtualScroll:{type:Boolean,default:!0},labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},childrenField:{type:String,default:`children`},renderLabel:Function,renderOption:Function,renderTag:Function,"onUpdate:value":[Function,Array],inputProps:Object,nodeProps:Function,ignoreComposition:{type:Boolean,default:!0},showOnFocus:Boolean,onUpdateValue:[Function,Array],onBlur:[Function,Array],onClear:[Function,Array],onFocus:[Function,Array],onScroll:[Function,Array],onSearch:[Function,Array],onUpdateShow:[Function,Array],"onUpdate:show":[Function,Array],displayDirective:{type:String,default:`show`},resetMenuOnOptionsChange:{type:Boolean,default:!0},status:String,showCheckmark:{type:Boolean,default:!0},scrollbarProps:Object,onChange:[Function,Array],items:Array}),wt=$({name:`Select`,props:Ct,slots:Object,setup(t){let{mergedClsPrefixRef:r,mergedBorderedRef:i,namespaceRef:a,inlineThemeDisabled:o,mergedComponentPropsRef:s}=n(t),c=U(`Select`,`-select`,St,Te,t,r),u=m(t.defaultValue),d=A(t,`value`),f=l(d,u),p=m(!1),h=m(``),_=se(t,[`items`,`options`]),v=m([]),y=m([]),b=R(()=>y.value.concat(v.value).concat(_.value)),x=R(()=>{let{filter:e}=t;if(e)return e;let{labelField:n,valueField:r}=t;return(e,t)=>{if(!t)return!1;let i=t[n];if(typeof i==`string`)return vt(e,i);let a=t[r];return typeof a==`string`?vt(e,a):typeof a==`number`&&vt(e,String(a))}}),S=R(()=>{if(t.remote)return _.value;{let{value:e}=b,{value:n}=h;return!n.length||!t.filterable?e:bt(e,x.value,n,t.childrenField)}}),C=R(()=>{let{valueField:e,childrenField:n}=t,r=yt(e,n);return xe(S.value,r)}),ee=R(()=>xt(b.value,t.valueField,t.childrenField)),T=m(!1),D=l(A(t,`show`),T),O=m(null),k=m(null),j=m(null),{localeRef:M}=pe(`Select`),N=R(()=>t.placeholder??M.value.placeholder),P=[],F=m(new Map),I=R(()=>{let{fallbackOption:e}=t;if(e===void 0){let{labelField:e,valueField:n}=t;return t=>({[e]:String(t),[n]:t})}return e===!1?!1:t=>Object.assign(e(t),{value:t})});function L(e){let n=t.remote,{value:r}=F,{value:i}=ee,{value:a}=I,o=[];return e.forEach(e=>{if(i.has(e))o.push(i.get(e));else if(n&&r.has(e))o.push(r.get(e));else if(a){let t=a(e);t&&o.push(t)}}),o}let z=R(()=>{if(t.multiple){let{value:e}=f;return Array.isArray(e)?L(e):[]}return null}),V=R(()=>{let{value:e}=f;return!t.multiple&&!Array.isArray(e)?e===null?null:L([e])[0]||null:null}),H=ge(t,{mergedSize:e=>{let{size:n}=t;if(n)return n;let{mergedSize:r}=e||{};return r?.value?r.value:s?.value?.Select?.size||`medium`}}),{mergedSizeRef:te,mergedDisabledRef:W,mergedStatusRef:G}=H;function K(n,r){let{onChange:i,"onUpdate:value":a,onUpdateValue:o}=t,{nTriggerFormChange:s,nTriggerFormInput:c}=H;i&&e(i,n,r),o&&e(o,n,r),a&&e(a,n,r),u.value=n,s(),c()}function q(n){let{onBlur:r}=t,{nTriggerFormBlur:i}=H;r&&e(r,n),i()}function J(){let{onClear:n}=t;n&&e(n)}function Y(n){let{onFocus:r,showOnFocus:i}=t,{nTriggerFormFocus:a}=H;r&&e(r,n),a(),i&&ie()}function X(n){let{onSearch:r}=t;r&&e(r,n)}function ne(n){let{onScroll:r}=t;r&&e(r,n)}function Z(){var e;let{remote:n,multiple:r}=t;if(n){let{value:n}=F;if(r){let{valueField:r}=t;(e=z.value)==null||e.forEach(e=>{n.set(e[r],e)})}else{let e=V.value;e&&n.set(e[t.valueField],e)}}}function re(n){let{onUpdateShow:r,"onUpdate:show":i}=t;r&&e(r,n),i&&e(i,n),T.value=n}function ie(){W.value||(re(!0),T.value=!0,t.filterable&&Me())}function Q(){re(!1)}function $(){h.value=``,y.value=P}let ae=m(!1);function oe(){t.filterable&&(ae.value=!0)}function ce(){t.filterable&&(ae.value=!1,D.value||$())}function le(){W.value||(D.value?t.filterable?Me():Q():ie())}function ue(e){(j.value?.selfRef)?.contains(e.relatedTarget)||(p.value=!1,q(e),Q())}function fe(e){Y(e),p.value=!0}function me(){p.value=!0}function he(e){O.value?.$el.contains(e.relatedTarget)||(p.value=!1,q(e),Q())}function _e(){var e;(e=O.value)==null||e.focus(),Q()}function ve(e){D.value&&(O.value?.$el.contains(E(e))||Q())}function ye(e){if(!Array.isArray(e))return[];if(I.value)return Array.from(e);{let{remote:n}=t,{value:r}=ee;if(n){let{value:t}=F;return e.filter(e=>r.has(e)||t.has(e))}return e.filter(e=>r.has(e))}}function be(e){Se(e.rawNode)}function Se(e){if(W.value)return;let{tag:n,remote:r,clearFilterAfterSelect:i,valueField:a}=t;if(n&&!r){let{value:e}=y,t=e[0]||null;if(t){let e=v.value;e.length?e.push(t):v.value=[t],y.value=P}}if(r&&F.value.set(e[a],e),t.multiple){let t=ye(f.value),o=t.findIndex(t=>t===e[a]);if(~o){if(t.splice(o,1),n&&!r){let t=Ce(e[a]);~t&&(v.value.splice(t,1),i&&(h.value=``))}}else t.push(e[a]),i&&(h.value=``);K(t,L(t))}else{if(n&&!r){let t=Ce(e[a]);~t?v.value=[v.value[t]]:v.value=P}je(),Q(),K(e[a],e)}}function Ce(e){return v.value.findIndex(n=>n[t.valueField]===e)}function we(e){D.value||ie();let{value:n}=e.target;h.value=n;let{tag:r,remote:i}=t;if(X(n),r&&!i){if(!n){y.value=P;return}let{onCreate:e}=t,r=e?e(n):{[t.labelField]:n,[t.valueField]:n},{valueField:i,labelField:a}=t;_.value.some(e=>e[i]===r[i]||e[a]===r[a])||v.value.some(e=>e[i]===r[i]||e[a]===r[a])?y.value=P:y.value=[r]}}function Ee(e){e.stopPropagation();let{multiple:n,tag:r,remote:i,clearCreatedOptionsOnClear:a}=t;!n&&t.filterable&&Q(),r&&!i&&a&&(v.value=P),J(),n?K([],[]):K(null,null)}function Oe(e){!De(e,`action`)&&!De(e,`empty`)&&!De(e,`header`)&&e.preventDefault()}function ke(e){ne(e)}function Ae(e){var n,r,i;if(!t.keyboard){e.preventDefault();return}switch(e.key){case` `:if(t.filterable)break;e.preventDefault();case`Enter`:if(!O.value?.isComposing){if(D.value){let e=j.value?.getPendingTmNode();e?be(e):t.filterable||(Q(),je())}else if(ie(),t.tag&&ae.value){let e=y.value[0];if(e){let n=e[t.valueField],{value:r}=f;t.multiple&&Array.isArray(r)&&r.includes(n)||Se(e)}}}e.preventDefault();break;case`ArrowUp`:if(e.preventDefault(),t.loading)return;D.value&&((n=j.value)==null||n.prev());break;case`ArrowDown`:if(e.preventDefault(),t.loading)return;D.value?(r=j.value)==null||r.next():ie();break;case`Escape`:D.value&&(Ve(e),Q()),(i=O.value)==null||i.focus()}}function je(){var e;(e=O.value)==null||e.focus()}function Me(){var e;(e=O.value)==null||e.focusInput()}function Ne(){var e;D.value&&((e=k.value)==null||e.syncPosition())}Z(),g(A(t,`options`),Z);let Pe={focus:()=>{var e;(e=O.value)==null||e.focus()},focusInput:()=>{var e;(e=O.value)==null||e.focusInput()},blur:()=>{var e;(e=O.value)==null||e.blur()},blurInput:()=>{var e;(e=O.value)==null||e.blurInput()}},Fe=R(()=>{let{self:{menuBoxShadow:e}}=c.value;return{"--n-menu-box-shadow":e}}),Ie=o?de(`select`,void 0,Fe,t):void 0;return Object.assign(Object.assign({},Pe),{mergedStatus:G,mergedClsPrefix:r,mergedBordered:i,namespace:a,treeMate:C,isMounted:w(),triggerRef:O,menuRef:j,pattern:h,uncontrolledShow:T,mergedShow:D,adjustedTo:B(t),uncontrolledValue:u,mergedValue:f,followerRef:k,localizedPlaceholder:N,selectedOption:V,selectedOptions:z,mergedSize:te,mergedDisabled:W,focused:p,activeWithoutMenuOpen:ae,inlineThemeDisabled:o,onTriggerInputFocus:oe,onTriggerInputBlur:ce,handleTriggerOrMenuResize:Ne,handleMenuFocus:me,handleMenuBlur:he,handleMenuTabOut:_e,handleTriggerClick:le,handleToggle:be,handleDeleteOption:Se,handlePatternInput:we,handleClear:Ee,handleTriggerBlur:ue,handleTriggerFocus:fe,handleKeydown:Ae,handleMenuAfterLeave:$,handleMenuClickOutside:ve,handleMenuScroll:ke,handleMenuKeydown:Ae,handleMenuMousedown:Oe,mergedTheme:c,cssVars:o?void 0:Fe,themeClass:Ie?.themeClass,onRender:Ie?.onRender})},render(){return F(`div`,{class:`${this.mergedClsPrefix}-select`},F(J,null,{default:()=>[F(X,null,{default:()=>F(ot,{ref:`triggerRef`,inlineThemeDisabled:this.inlineThemeDisabled,status:this.mergedStatus,inputProps:this.inputProps,clsPrefix:this.mergedClsPrefix,showArrow:this.showArrow,maxTagCount:this.maxTagCount,ellipsisTagPopoverProps:this.ellipsisTagPopoverProps,bordered:this.mergedBordered,active:this.activeWithoutMenuOpen||this.mergedShow,pattern:this.pattern,placeholder:this.localizedPlaceholder,selectedOption:this.selectedOption,selectedOptions:this.selectedOptions,multiple:this.multiple,renderTag:this.renderTag,renderLabel:this.renderLabel,filterable:this.filterable,clearable:this.clearable,disabled:this.mergedDisabled,size:this.mergedSize,theme:this.mergedTheme.peers.InternalSelection,labelField:this.labelField,valueField:this.valueField,themeOverrides:this.mergedTheme.peerOverrides.InternalSelection,loading:this.loading,focused:this.focused,onClick:this.handleTriggerClick,onDeleteOption:this.handleDeleteOption,onPatternInput:this.handlePatternInput,onClear:this.handleClear,onBlur:this.handleTriggerBlur,onFocus:this.handleTriggerFocus,onKeydown:this.handleKeydown,onPatternBlur:this.onTriggerInputBlur,onPatternFocus:this.onTriggerInputFocus,onResize:this.handleTriggerOrMenuResize,ignoreComposition:this.ignoreComposition},{arrow:()=>{var e;return[(e=this.$slots).arrow?.call(e)]}})}),F(Y,{ref:`followerRef`,show:this.mergedShow,to:this.adjustedTo,teleportDisabled:this.adjustedTo===B.tdkey,containerClass:this.namespace,width:this.consistentMenuWidth?`target`:void 0,minWidth:`target`,placement:this.placement},{default:()=>F(ie,{name:`fade-in-scale-up-transition`,appear:this.isMounted,onAfterLeave:this.handleMenuAfterLeave},{default:()=>{var e;return this.mergedShow||this.displayDirective===`show`?((e=this.onRender)==null||e.call(this),r(F(rt,Object.assign({},this.menuProps,{ref:`menuRef`,onResize:this.handleTriggerOrMenuResize,inlineThemeDisabled:this.inlineThemeDisabled,virtualScroll:this.consistentMenuWidth&&this.virtualScroll,class:[`${this.mergedClsPrefix}-select-menu`,this.themeClass,this.menuProps?.class],clsPrefix:this.mergedClsPrefix,focusable:!0,labelField:this.labelField,valueField:this.valueField,autoPending:!0,nodeProps:this.nodeProps,theme:this.mergedTheme.peers.InternalSelectMenu,themeOverrides:this.mergedTheme.peerOverrides.InternalSelectMenu,treeMate:this.treeMate,multiple:this.multiple,size:this.menuSize,renderOption:this.renderOption,renderLabel:this.renderLabel,value:this.mergedValue,style:[this.menuProps?.style,this.cssVars],onToggle:this.handleToggle,onScroll:this.handleMenuScroll,onFocus:this.handleMenuFocus,onBlur:this.handleMenuBlur,onKeydown:this.handleMenuKeydown,onTabOut:this.handleMenuTabOut,onMousedown:this.handleMenuMousedown,show:this.mergedShow,showCheckmark:this.showCheckmark,resetMenuOnOptionsChange:this.resetMenuOnOptionsChange,scrollbarProps:this.scrollbarProps}),{empty:()=>{var e;return[(e=this.$slots).empty?.call(e)]},header:()=>{var e;return[(e=this.$slots).header?.call(e)]},action:()=>{var e;return[(e=this.$slots).action?.call(e)]}}),this.displayDirective===`show`?[[V,this.mergedShow],[z,this.handleMenuClickOutside,void 0,{capture:!0}]]:[[z,this.handleMenuClickOutside,void 0,{capture:!0}]])):null}})})]}))}});export{Ke as a,Re as c,rt as i,yt as n,We as o,ht as r,He as s,wt as t};