import{A as e,Bn as t,Bt as n,Cn as r,Et as i,Ft as a,Ht as o,Jt as s,Ln as c,Lt as l,N as u,O as d,On as f,Ot as p,Pt as m,Rt as h,Vt as g,_t as _,bt as v,dn as y,dt as b,fn as x,jn as S,l as C,ln as w,nn as T,ut as E,xt as ee,y as te,yt as D,zn as O,zt as k}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{O as ne,T as re}from"./Popover-CLf0UyIH.js";import{d as A}from"./Select-D-Uwe0bA.js";import{r as j}from"./light-ox5xDTvR.js";import{t as M}from"./ChevronRight-DiM5QZOD.js";import{b as N,n as P}from"./index-DPDOUZEf.js";import{E as F,i as I}from"./api-BN0A-rzX.js";var L=w({name:`ChevronLeft`,render(){return y(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},y(`path`,{d:`M10.3536 3.14645C10.5488 3.34171 10.5488 3.65829 10.3536 3.85355L6.20711 8L10.3536 12.1464C10.5488 12.3417 10.5488 12.6583 10.3536 12.8536C10.1583 13.0488 9.84171 13.0488 9.64645 12.8536L5.14645 8.35355C4.95118 8.15829 4.95118 7.84171 5.14645 7.64645L9.64645 3.14645C9.84171 2.95118 10.1583 2.95118 10.3536 3.14645Z`,fill:`currentColor`}))}}),R=a(`collapse`,`width: 100%;`,[a(`collapse-item`,`
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition:
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 margin: var(--n-item-margin);
 `,[h(`disabled`,[l(`header`,`cursor: not-allowed;`,[l(`header-main`,`
 color: var(--n-title-text-color-disabled);
 `),a(`collapse-item-arrow`,`
 color: var(--n-arrow-color-disabled);
 `)])]),a(`collapse-item`,`margin-left: 32px;`),m(`&:first-child`,`margin-top: 0;`),m(`&:first-child >`,[l(`header`,`padding-top: 0;`)]),h(`left-arrow-placement`,[l(`header`,[a(`collapse-item-arrow`,`margin-right: 4px;`)])]),h(`right-arrow-placement`,[l(`header`,[a(`collapse-item-arrow`,`margin-left: 4px;`)])]),l(`content-wrapper`,[l(`content-inner`,`padding-top: 16px;`),C({duration:`0.15s`})]),h(`active`,[l(`header`,[h(`active`,[a(`collapse-item-arrow`,`transform: rotate(90deg);`)])])]),m(`&:not(:first-child)`,`border-top: 1px solid var(--n-divider-color);`),k(`disabled`,[h(`trigger-area-main`,[l(`header`,[l(`header-main`,`cursor: pointer;`),a(`collapse-item-arrow`,`cursor: default;`)])]),h(`trigger-area-arrow`,[l(`header`,[a(`collapse-item-arrow`,`cursor: pointer;`)])]),h(`trigger-area-extra`,[l(`header`,[l(`header-extra`,`cursor: pointer;`)])])]),l(`header`,`
 font-size: var(--n-title-font-size);
 display: flex;
 flex-wrap: nowrap;
 align-items: center;
 transition: color .3s var(--n-bezier);
 position: relative;
 padding: var(--n-title-padding);
 color: var(--n-title-text-color);
 `,[l(`header-main`,`
 display: flex;
 flex-wrap: nowrap;
 align-items: center;
 font-weight: var(--n-title-font-weight);
 transition: color .3s var(--n-bezier);
 flex: 1;
 color: var(--n-title-text-color);
 `),l(`header-extra`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 `),a(`collapse-item-arrow`,`
 display: flex;
 transition:
 transform .15s var(--n-bezier),
 color .3s var(--n-bezier);
 font-size: 18px;
 color: var(--n-arrow-color);
 `)])])]),z=Object.assign(Object.assign({},e.props),{defaultExpandedNames:{type:[Array,String],default:null},expandedNames:[Array,String],arrowPlacement:{type:String,default:`left`},accordion:{type:Boolean,default:!1},displayDirective:{type:String,default:`if`},triggerAreas:{type:Array,default:()=>[`main`,`extra`,`arrow`]},onItemHeaderClick:[Function,Array],"onUpdate:expandedNames":[Function,Array],onUpdateExpandedNames:[Function,Array],onExpandedNamesChange:{type:[Function,Array],validator:()=>!0,default:void 0}}),B=i(`n-collapse`),V=w({name:`Collapse`,props:z,slots:Object,setup(t,{slots:n}){let{mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedRtlRef:o}=b(t),s=c(t.defaultExpandedNames),l=T(()=>t.expandedNames),d=re(l,s),f=e(`Collapse`,`-collapse`,R,N,t,i);function p(e){let{"onUpdate:expandedNames":n,onUpdateExpandedNames:r,onExpandedNamesChange:i}=t;r&&v(r,e),n&&v(n,e),i&&v(i,e),s.value=e}function m(e){let{onItemHeaderClick:n}=t;n&&v(n,e)}function h(e,n,r){let{accordion:i}=t,{value:a}=d;if(i)e?(p([n]),m({name:n,expanded:!0,event:r})):(p([]),m({name:n,expanded:!1,event:r}));else if(!Array.isArray(a))p([n]),m({name:n,expanded:!0,event:r});else{let e=a.slice(),t=e.findIndex(e=>n===e);~t?(e.splice(t,1),p(e),m({name:n,expanded:!1,event:r})):(e.push(n),p(e),m({name:n,expanded:!0,event:r}))}}r(B,{props:t,mergedClsPrefixRef:i,expandedNamesRef:d,slots:n,toggleItem:h});let g=u(`Collapse`,o,i),_=T(()=>{let{common:{cubicBezierEaseInOut:e},self:{titleFontWeight:t,dividerColor:n,titlePadding:r,titleTextColor:i,titleTextColorDisabled:a,textColor:o,arrowColor:s,fontSize:c,titleFontSize:l,arrowColorDisabled:u,itemMargin:d}}=f.value;return{"--n-font-size":c,"--n-bezier":e,"--n-text-color":o,"--n-divider-color":n,"--n-title-padding":r,"--n-title-font-size":l,"--n-title-text-color":i,"--n-title-text-color-disabled":a,"--n-title-font-weight":t,"--n-arrow-color":s,"--n-arrow-color-disabled":u,"--n-item-margin":d}}),y=a?E(`collapse`,void 0,_,t):void 0;return{rtlEnabled:g,mergedTheme:f,mergedClsPrefix:i,cssVars:a?void 0:_,themeClass:y?.themeClass,onRender:y?.onRender}},render(){var e;return(e=this.onRender)==null||e.call(this),y(`div`,{class:[`${this.mergedClsPrefix}-collapse`,this.rtlEnabled&&`${this.mergedClsPrefix}-collapse--rtl`,this.themeClass],style:this.cssVars},this.$slots)}}),H=w({name:`CollapseItemContent`,props:{displayDirective:{type:String,required:!0},show:Boolean,clsPrefix:{type:String,required:!0}},setup(e){return{onceTrue:ne(t(e,`show`))}},render(){return y(te,null,{default:()=>{let{show:e,displayDirective:t,onceTrue:n,clsPrefix:r}=this,i=t===`show`&&n,a=y(`div`,{class:`${r}-collapse-item__content-wrapper`},y(`div`,{class:`${r}-collapse-item__content-inner`},this.$slots));return i?S(a,[[s,e]]):e?a:null}})}}),U=w({name:`CollapseItem`,props:{title:String,name:[String,Number],disabled:Boolean,displayDirective:String},setup(e){let{mergedRtlRef:n}=b(e),r=j(),i=p(()=>e.name??r),a=x(B);a||ee(`collapse-item`,"`n-collapse-item` must be placed inside `n-collapse`.");let{expandedNamesRef:o,props:s,mergedClsPrefixRef:c,slots:l}=a,d=T(()=>{let{value:e}=o;if(Array.isArray(e)){let{value:t}=i;return!~e.findIndex(e=>e===t)}if(e){let{value:t}=i;return t!==e}return!0});return{rtlEnabled:u(`Collapse`,n,c),collapseSlots:l,randomName:r,mergedClsPrefix:c,collapsed:d,triggerAreas:t(s,`triggerAreas`),mergedDisplayDirective:T(()=>{let{displayDirective:t}=e;return t||s.displayDirective}),arrowPlacement:T(()=>s.arrowPlacement),handleClick(t){let n=`main`;A(t,`arrow`)&&(n=`arrow`),A(t,`extra`)&&(n=`extra`),s.triggerAreas.includes(n)&&a&&!e.disabled&&a.toggleItem(d.value,i.value,t)}}},render(){let{collapseSlots:e,$slots:t,arrowPlacement:n,collapsed:r,mergedDisplayDirective:i,mergedClsPrefix:a,disabled:o,triggerAreas:s}=this,c=_(t.header,{collapsed:r},()=>[this.title]),l=t[`header-extra`]||e[`header-extra`],u=t.arrow||e.arrow;return y(`div`,{class:[`${a}-collapse-item`,`${a}-collapse-item--${n}-arrow-placement`,o&&`${a}-collapse-item--disabled`,!r&&`${a}-collapse-item--active`,s.map(e=>`${a}-collapse-item--trigger-area-${e}`)]},y(`div`,{class:[`${a}-collapse-item__header`,!r&&`${a}-collapse-item__header--active`]},y(`div`,{class:`${a}-collapse-item__header-main`,onClick:this.handleClick},n===`right`&&c,y(`div`,{class:`${a}-collapse-item-arrow`,key:+!this.rtlEnabled,"data-arrow":!0},_(u,{collapsed:r},()=>[y(d,{clsPrefix:a},{default:()=>this.rtlEnabled?y(L,null):y(M,null)})])),n===`left`&&c),D(l,{collapsed:r},e=>y(`div`,{class:`${a}-collapse-item__header-extra`,onClick:this.handleClick,"data-extra":!0},e))),y(H,{clsPrefix:a,displayDirective:i,show:!r},t))}}),W=m([a(`table`,`
 font-size: var(--n-font-size);
 font-variant-numeric: tabular-nums;
 line-height: var(--n-line-height);
 width: 100%;
 border-radius: var(--n-border-radius) var(--n-border-radius) 0 0;
 text-align: left;
 border-collapse: separate;
 border-spacing: 0;
 overflow: hidden;
 background-color: var(--n-td-color);
 border-color: var(--n-merged-border-color);
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 --n-merged-border-color: var(--n-border-color);
 `,[m(`th`,`
 white-space: nowrap;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 text-align: inherit;
 padding: var(--n-th-padding);
 vertical-align: inherit;
 text-transform: none;
 border: 0px solid var(--n-merged-border-color);
 font-weight: var(--n-th-font-weight);
 color: var(--n-th-text-color);
 background-color: var(--n-th-color);
 border-bottom: 1px solid var(--n-merged-border-color);
 border-right: 1px solid var(--n-merged-border-color);
 `,[m(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),m(`td`,`
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 padding: var(--n-td-padding);
 color: var(--n-td-text-color);
 background-color: var(--n-td-color);
 border: 0px solid var(--n-merged-border-color);
 border-right: 1px solid var(--n-merged-border-color);
 border-bottom: 1px solid var(--n-merged-border-color);
 `,[m(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),h(`bordered`,`
 border: 1px solid var(--n-merged-border-color);
 border-radius: var(--n-border-radius);
 `,[m(`tr`,[m(`&:last-child`,[m(`td`,`
 border-bottom: 0 solid var(--n-merged-border-color);
 `)])])]),h(`single-line`,[m(`th`,`
 border-right: 0px solid var(--n-merged-border-color);
 `),m(`td`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),h(`single-column`,[m(`tr`,[m(`&:not(:last-child)`,[m(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])]),h(`striped`,[m(`tr:nth-of-type(even)`,[m(`td`,`background-color: var(--n-td-color-striped)`)])]),k(`bottom-bordered`,[m(`tr`,[m(`&:last-child`,[m(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])])]),g(a(`table`,`
 background-color: var(--n-td-color-modal);
 --n-merged-border-color: var(--n-border-color-modal);
 `,[m(`th`,`
 background-color: var(--n-th-color-modal);
 `),m(`td`,`
 background-color: var(--n-td-color-modal);
 `)])),o(a(`table`,`
 background-color: var(--n-td-color-popover);
 --n-merged-border-color: var(--n-border-color-popover);
 `,[m(`th`,`
 background-color: var(--n-th-color-popover);
 `),m(`td`,`
 background-color: var(--n-td-color-popover);
 `)]))]),G=Object.assign(Object.assign({},e.props),{bordered:{type:Boolean,default:!0},bottomBordered:{type:Boolean,default:!0},singleLine:{type:Boolean,default:!0},striped:Boolean,singleColumn:Boolean,size:String}),K=w({name:`Table`,props:G,setup(t){let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedRtlRef:a,mergedComponentPropsRef:o}=b(t),s=T(()=>t.size||o?.value?.Table?.size||`medium`),c=e(`Table`,`-table`,W,P,t,r),l=u(`Table`,a,r),d=T(()=>{let e=s.value,{self:{borderColor:t,tdColor:r,tdColorModal:i,tdColorPopover:a,thColor:o,thColorModal:l,thColorPopover:u,thTextColor:d,tdTextColor:f,borderRadius:p,thFontWeight:m,lineHeight:h,borderColorModal:g,borderColorPopover:_,tdColorStriped:v,tdColorStripedModal:y,tdColorStripedPopover:b,[n(`fontSize`,e)]:x,[n(`tdPadding`,e)]:S,[n(`thPadding`,e)]:C},common:{cubicBezierEaseInOut:w}}=c.value;return{"--n-bezier":w,"--n-td-color":r,"--n-td-color-modal":i,"--n-td-color-popover":a,"--n-td-text-color":f,"--n-border-color":t,"--n-border-color-modal":g,"--n-border-color-popover":_,"--n-border-radius":p,"--n-font-size":x,"--n-th-color":o,"--n-th-color-modal":l,"--n-th-color-popover":u,"--n-th-font-weight":m,"--n-th-text-color":d,"--n-line-height":h,"--n-td-padding":S,"--n-th-padding":C,"--n-td-color-striped":v,"--n-td-color-striped-modal":y,"--n-td-color-striped-popover":b}}),f=i?E(`table`,T(()=>s.value[0]),d,t):void 0;return{rtlEnabled:l,mergedClsPrefix:r,cssVars:i?void 0:d,themeClass:f?.themeClass,onRender:f?.onRender}},render(){var e;let{mergedClsPrefix:t}=this;return(e=this.onRender)==null||e.call(this),y(`table`,{class:[`${t}-table`,this.themeClass,{[`${t}-table--rtl`]:this.rtlEnabled,[`${t}-table--bottom-bordered`]:this.bottomBordered,[`${t}-table--bordered`]:this.bordered,[`${t}-table--single-line`]:this.singleLine,[`${t}-table--single-column`]:this.singleColumn,[`${t}-table--striped`]:this.striped}],style:this.cssVars},this.$slots)}});function q(){return{catalog:null,brands:[],packages:[],arrange:null,params:[],minPrice:``,maxPrice:``,preorder:!1,facets:!0}}function J(e,t){let n=Number(e);if(!/^\d+$/.test(e.trim())||!Number.isSafeInteger(n)||n<=0)throw Error(`${t}需为正整数`);return n}function Y(e){let t=e.catalog?J(e.catalog,`分类 ID`):void 0,n=e.brands.map(e=>J(e,`品牌 ID`)),r=e.packages.map(e=>e.trim()),i=e.params.map(e=>e.trim());if([n,r,i].some(e=>e.length>30))throw Error(`品牌、封装和参数各最多 30 项`);if([...r,...i].some(e=>!e||e.length>200))throw Error(`封装或参数每项需为 1–200 个字符`);if(i.some(e=>!/^.+(?:[<>=]|@param_).+$/.test(e)))throw Error(`参数请使用“名称=值”、“名称>=数值单位”或“值@param_编码”`);let a=e.minPrice.trim(),o=e.maxPrice.trim();if([a,o].some(e=>e&&!/^(?:\d+|\d*\.\d+)$/.test(e)))throw Error(`价格需为非负十进制数`);if(a&&o&&Number(a)>Number(o))throw Error(`最低价不能高于最高价`);return{catalog_id:t,brands:n,packages:r,arrange:e.arrange?.trim(),params:i,min_price:a,max_price:o,preorder:e.preorder,facets:e.facets}}function ie(e){let t=c(``),n=c(!1),r=O([]),i=c(null),a=c(``),o=c(!1),s=c(``),l=T(()=>r.value.map(e=>({label:`${e.path||e.name} · ${e.catalog_id}`,value:String(e.catalog_id)}))),u;f([e,t,n],(e,t,n)=>{r.value=[],i.value=null,a.value=s.value=``,o.value=!1,n(()=>u?.abort())},{immediate:!0,flush:`sync`});async function d(c=!1){if(o.value||c&&!a.value)return;let l=new AbortController;u=l,o.value=!0,s.value=``;try{let o=await F(e(),t.value.trim(),n.value,30,c?a.value:``,l.signal);if(l.signal.aborted)return;r.value=c?[...r.value,...o.catalogs]:o.catalogs,i.value=o.total,a.value=o.truncated?o.next_cursor??``:``}catch(e){l.signal.aborted||(s.value=`读取分类失败：${e.message}`)}finally{l.signal.aborted||(o.value=!1)}}return{match:t,leaf:n,options:l,total:i,cursor:a,loading:o,error:s,load:d}}function ae(e){return e.locations.map(t=>{let n=typeof t==`string`?t:t.id;return{label:(typeof t==`string`?t:`${t.root} · ${t.path||`根目录`}`)+(n===e.default_location?`（默认）`:``),value:n}})}function oe(e){return e.categories.map(({id:e,primary:t,secondary:n})=>({label:[t,n].filter(Boolean).join(` / `),value:e}))}function X(e){return!!e&&!/^(?:[a-z]+:)|[\\\x00-\x1f]/i.test(e)&&e.split(`/`).every(e=>e&&e!==`.`&&e!==`..`)}function se(e){let{roots:t,rules:n}=e;if(t.some(e=>!X(e)||e.includes(`/`))||n.locations.some(e=>!t.includes(e.root)||e.path&&!X(e.path))||n.overrides.some(e=>e.file&&!X(e.file)))throw Error(`归档配置含无效根名或路径，请检查服务端配置`);return e}function ce(e){return`${e}-${crypto.getRandomValues(new Uint32Array(2)).join(`-`)}`}function Z(e){return{...e,locations:e.locations.map(e=>({...e})),categories:e.categories.map(e=>({...e,catalog_ids:e.catalog_ids.join(`, `)})),manufacturers:e.manufacturers.map(e=>({...e,aliases:[...e.aliases]})),overrides:e.overrides.map(e=>{let t=e.file?`file`:e.model_no?`model_no`:`product_id`;return{field:t,value:e[t],...e.provider?{provider:e.provider}:{},manufacturer:e.manufacturer,release_date:e.release_date}})}}function Q(e,t){let n=e.trim();if(!n)return``;let r=new Date(n);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n.startsWith(`0000`)||!Number.isFinite(r.getTime())||r.toISOString().slice(0,10)!==n)throw Error(`${t}请填写有效日期（YYYY-MM-DD）或留空`);return n}function $(e,t){let n=e.trim();if(!X(n)||n.includes(`/`))throw Error(`${t}请填写单个目录名`);return n}function le(e,t){let{classification:n,second_level:r,by_manufacturer:i,ownership:a,default_location:o}=e;for(let t of[e.locations,e.categories])if(t.some(e=>!I.test(e.id))||new Set(t.map(e=>e.id)).size!==t.length)throw Error(`位置或分类 ID 无效或重复`);if(!e.locations.some(e=>e.id==="default"&&e.root==="default"&&!e.path)||!e.locations.some(e=>e.id===o))throw Error(`请保留内置位置并选择默认位置`);return{classification:n,second_level:r,by_manufacturer:i,ownership:a,default_location:o,locations:e.locations.map(({id:e,root:n,path:r},i)=>{if(r=r.trim(),!t.includes(n)||r&&!X(r))throw Error(`存储位置第 ${i+1} 行：请选择登记的根名，前缀请用相对路径，如 研发/手册`);return{id:e,root:n,path:r}}),categories:e.categories.map(({id:e,primary:t,secondary:n,catalog_ids:r,catalog_provider:i},a)=>{let o=`预设分类第 ${a+1} 行：`,s=r.trim().split(/[\s,，、]+/).filter(Boolean).map(e=>{if(!/^\d+$/.test(e)||!Number.isSafeInteger(Number(e))||Number(e)<1)throw Error(`${o}来源分类 ID 应为正整数，多个用逗号分隔`);return Number(e)});return{id:e,primary:$(t,`${o}一级分类`),secondary:n.trim()?$(n,`${o}二级分类`):``,catalog_ids:[...new Set(s)],...i?{catalog_provider:i}:{}}}),manufacturers:e.manufacturers.map(({name:e,aliases:t,successor:n,acquired_on:r},i)=>{let a=`厂家第 ${i+1} 行：`;if(!e.trim())throw Error(`${a}请填写厂家名称`);return{name:e.trim(),aliases:[...new Set(t.map(e=>e.trim()).filter(Boolean))],successor:n.trim(),acquired_on:Q(r,`${a}收购日期`)}}),overrides:e.overrides.map(({field:e,value:t,provider:n,manufacturer:r,release_date:i},a)=>{let o=`单项修正第 ${a+1} 行：`;if(!t.trim())throw Error(`${o}请填写匹配值`);if(e===`file`&&!X(t.trim()))throw Error(`${o}文件请填写相对路径`);if(!r.trim()&&!i.trim())throw Error(`${o}请填写原厂或首发日期`);return{product_id:``,model_no:``,file:``,[e]:t.trim(),...n?{provider:n}:{},manufacturer:r.trim(),release_date:Q(i,`${o}首发日期`)}})}}export{ae as a,q as c,K as d,U as f,se as i,Y as l,le as n,ce as o,V as p,oe as r,X as s,Z as t,ie as u};