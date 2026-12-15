import{$ as e,$t as t,At as n,B as r,Bn as i,Ct as a,D as o,Et as s,Jn as c,Jt as l,Kn as u,Kt as d,Ln as f,M as p,Mn as m,Nt as h,Qt as g,S as _,Xt as v,Y as y,Yn as b,Yt as x,Zt as S,bn as C,dn as w,et as T,in as ee,k as E,kt as D,q as O,qt as k,vn as A,xn as j,z as M}from"./_plugin-vue_export-helper-De7gl354.js";import{C as te,i as ne}from"./api-D6mV0UpR.js";import{C as re,P as N,n as P,y as F,z as I}from"./index-DZhXScz4.js";var L=A({name:`ChevronLeft`,render(){return C(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},C(`path`,{d:`M10.3536 3.14645C10.5488 3.34171 10.5488 3.65829 10.3536 3.85355L6.20711 8L10.3536 12.1464C10.5488 12.3417 10.5488 12.6583 10.3536 12.8536C10.1583 13.0488 9.84171 13.0488 9.64645 12.8536L5.14645 8.35355C4.95118 8.15829 4.95118 7.84171 5.14645 7.64645L9.64645 3.14645C9.84171 2.95118 10.1583 2.95118 10.3536 3.14645Z`,fill:`currentColor`}))}}),R=k(`collapse`,`width: 100%;`,[k(`collapse-item`,`
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition:
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 margin: var(--n-item-margin);
 `,[x(`disabled`,[l(`header`,`cursor: not-allowed;`,[l(`header-main`,`
 color: var(--n-title-text-color-disabled);
 `),k(`collapse-item-arrow`,`
 color: var(--n-arrow-color-disabled);
 `)])]),k(`collapse-item`,`margin-left: 32px;`),d(`&:first-child`,`margin-top: 0;`),d(`&:first-child >`,[l(`header`,`padding-top: 0;`)]),x(`left-arrow-placement`,[l(`header`,[k(`collapse-item-arrow`,`margin-right: 4px;`)])]),x(`right-arrow-placement`,[l(`header`,[k(`collapse-item-arrow`,`margin-left: 4px;`)])]),l(`content-wrapper`,[l(`content-inner`,`padding-top: 16px;`),re({duration:`0.15s`})]),x(`active`,[l(`header`,[x(`active`,[k(`collapse-item-arrow`,`transform: rotate(90deg);`)])])]),d(`&:not(:first-child)`,`border-top: 1px solid var(--n-divider-color);`),v(`disabled`,[x(`trigger-area-main`,[l(`header`,[l(`header-main`,`cursor: pointer;`),k(`collapse-item-arrow`,`cursor: default;`)])]),x(`trigger-area-arrow`,[l(`header`,[k(`collapse-item-arrow`,`cursor: pointer;`)])]),x(`trigger-area-extra`,[l(`header`,[l(`header-extra`,`cursor: pointer;`)])])]),l(`header`,`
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
 `),k(`collapse-item-arrow`,`
 display: flex;
 transition:
 transform .15s var(--n-bezier),
 color .3s var(--n-bezier);
 font-size: 18px;
 color: var(--n-arrow-color);
 `)])])]),z=Object.assign(Object.assign({},E.props),{defaultExpandedNames:{type:[Array,String],default:null},expandedNames:[Array,String],arrowPlacement:{type:String,default:`left`},accordion:{type:Boolean,default:!1},displayDirective:{type:String,default:`if`},triggerAreas:{type:Array,default:()=>[`main`,`extra`,`arrow`]},onItemHeaderClick:[Function,Array],"onUpdate:expandedNames":[Function,Array],onUpdateExpandedNames:[Function,Array],onExpandedNamesChange:{type:[Function,Array],validator:()=>!0,default:void 0}}),B=a(`n-collapse`),V=A({name:`Collapse`,props:z,slots:Object,setup(t,{slots:n}){let{mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedRtlRef:o}=r(t),c=u(t.defaultExpandedNames),l=w(()=>t.expandedNames),d=s(l,c),f=E(`Collapse`,`-collapse`,R,F,t,i);function h(n){let{"onUpdate:expandedNames":r,onUpdateExpandedNames:i,onExpandedNamesChange:a}=t;i&&e(i,n),r&&e(r,n),a&&e(a,n),c.value=n}function g(n){let{onItemHeaderClick:r}=t;r&&e(r,n)}function _(e,n,r){let{accordion:i}=t,{value:a}=d;if(i)e?(h([n]),g({name:n,expanded:!0,event:r})):(h([]),g({name:n,expanded:!1,event:r}));else if(!Array.isArray(a))h([n]),g({name:n,expanded:!0,event:r});else{let e=a.slice(),t=e.findIndex(e=>n===e);~t?(e.splice(t,1),h(e),g({name:n,expanded:!1,event:r})):(e.push(n),h(e),g({name:n,expanded:!0,event:r}))}}m(B,{props:t,mergedClsPrefixRef:i,expandedNamesRef:d,slots:n,toggleItem:_});let v=p(`Collapse`,o,i),y=w(()=>{let{common:{cubicBezierEaseInOut:e},self:{titleFontWeight:t,dividerColor:n,titlePadding:r,titleTextColor:i,titleTextColorDisabled:a,textColor:o,arrowColor:s,fontSize:c,titleFontSize:l,arrowColorDisabled:u,itemMargin:d}}=f.value;return{"--n-font-size":c,"--n-bezier":e,"--n-text-color":o,"--n-divider-color":n,"--n-title-padding":r,"--n-title-font-size":l,"--n-title-text-color":i,"--n-title-text-color-disabled":a,"--n-title-font-weight":t,"--n-arrow-color":s,"--n-arrow-color-disabled":u,"--n-item-margin":d}}),b=a?M(`collapse`,void 0,y,t):void 0;return{rtlEnabled:v,mergedTheme:f,mergedClsPrefix:i,cssVars:a?void 0:y,themeClass:b?.themeClass,onRender:b?.onRender}},render(){var e;return(e=this.onRender)==null||e.call(this),C(`div`,{class:[`${this.mergedClsPrefix}-collapse`,this.rtlEnabled&&`${this.mergedClsPrefix}-collapse--rtl`,this.themeClass],style:this.cssVars},this.$slots)}}),H=A({name:`CollapseItemContent`,props:{displayDirective:{type:String,required:!0},show:Boolean,clsPrefix:{type:String,required:!0}},setup(e){return{onceTrue:n(b(e,`show`))}},render(){return C(_,null,{default:()=>{let{show:e,displayDirective:t,onceTrue:n,clsPrefix:r}=this,a=t===`show`&&n,o=C(`div`,{class:`${r}-collapse-item__content-wrapper`},C(`div`,{class:`${r}-collapse-item__content-inner`},this.$slots));return a?i(o,[[ee,e]]):e?o:null}})}}),U=A({name:`CollapseItem`,props:{title:String,name:[String,Number],disabled:Boolean,displayDirective:String},setup(e){let{mergedRtlRef:t}=r(e),n=h(),i=D(()=>e.name??n),a=j(B);a||T(`collapse-item`,"`n-collapse-item` must be placed inside `n-collapse`.");let{expandedNamesRef:o,props:s,mergedClsPrefixRef:c,slots:l}=a,u=w(()=>{let{value:e}=o;if(Array.isArray(e)){let{value:t}=i;return!~e.findIndex(e=>e===t)}if(e){let{value:t}=i;return t!==e}return!0});return{rtlEnabled:p(`Collapse`,t,c),collapseSlots:l,randomName:n,mergedClsPrefix:c,collapsed:u,triggerAreas:b(s,`triggerAreas`),mergedDisplayDirective:w(()=>{let{displayDirective:t}=e;return t||s.displayDirective}),arrowPlacement:w(()=>s.arrowPlacement),handleClick(t){let n=`main`;I(t,`arrow`)&&(n=`arrow`),I(t,`extra`)&&(n=`extra`),s.triggerAreas.includes(n)&&a&&!e.disabled&&a.toggleItem(u.value,i.value,t)}}},render(){let{collapseSlots:e,$slots:t,arrowPlacement:n,collapsed:r,mergedDisplayDirective:i,mergedClsPrefix:a,disabled:s,triggerAreas:c}=this,l=O(t.header,{collapsed:r},()=>[this.title]),u=t[`header-extra`]||e[`header-extra`],d=t.arrow||e.arrow;return C(`div`,{class:[`${a}-collapse-item`,`${a}-collapse-item--${n}-arrow-placement`,s&&`${a}-collapse-item--disabled`,!r&&`${a}-collapse-item--active`,c.map(e=>`${a}-collapse-item--trigger-area-${e}`)]},C(`div`,{class:[`${a}-collapse-item__header`,!r&&`${a}-collapse-item__header--active`]},C(`div`,{class:`${a}-collapse-item__header-main`,onClick:this.handleClick},n===`right`&&l,C(`div`,{class:`${a}-collapse-item-arrow`,key:+!this.rtlEnabled,"data-arrow":!0},O(d,{collapsed:r},()=>[C(o,{clsPrefix:a},{default:()=>this.rtlEnabled?C(L,null):C(N,null)})])),n===`left`&&l),y(u,{collapsed:r},e=>C(`div`,{class:`${a}-collapse-item__header-extra`,onClick:this.handleClick,"data-extra":!0},e))),C(H,{clsPrefix:a,displayDirective:i,show:!r},t))}}),W=d([k(`table`,`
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
 `,[d(`th`,`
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
 `,[d(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),d(`td`,`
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
 `,[d(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),x(`bordered`,`
 border: 1px solid var(--n-merged-border-color);
 border-radius: var(--n-border-radius);
 `,[d(`tr`,[d(`&:last-child`,[d(`td`,`
 border-bottom: 0 solid var(--n-merged-border-color);
 `)])])]),x(`single-line`,[d(`th`,`
 border-right: 0px solid var(--n-merged-border-color);
 `),d(`td`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),x(`single-column`,[d(`tr`,[d(`&:not(:last-child)`,[d(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])]),x(`striped`,[d(`tr:nth-of-type(even)`,[d(`td`,`background-color: var(--n-td-color-striped)`)])]),v(`bottom-bordered`,[d(`tr`,[d(`&:last-child`,[d(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])])]),g(k(`table`,`
 background-color: var(--n-td-color-modal);
 --n-merged-border-color: var(--n-border-color-modal);
 `,[d(`th`,`
 background-color: var(--n-th-color-modal);
 `),d(`td`,`
 background-color: var(--n-td-color-modal);
 `)])),t(k(`table`,`
 background-color: var(--n-td-color-popover);
 --n-merged-border-color: var(--n-border-color-popover);
 `,[d(`th`,`
 background-color: var(--n-th-color-popover);
 `),d(`td`,`
 background-color: var(--n-td-color-popover);
 `)]))]),G=Object.assign(Object.assign({},E.props),{bordered:{type:Boolean,default:!0},bottomBordered:{type:Boolean,default:!0},singleLine:{type:Boolean,default:!0},striped:Boolean,singleColumn:Boolean,size:String}),K=A({name:`Table`,props:G,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedRtlRef:i,mergedComponentPropsRef:a}=r(e),o=w(()=>e.size||a?.value?.Table?.size||`medium`),s=E(`Table`,`-table`,W,P,e,t),c=p(`Table`,i,t),l=w(()=>{let e=o.value,{self:{borderColor:t,tdColor:n,tdColorModal:r,tdColorPopover:i,thColor:a,thColorModal:c,thColorPopover:l,thTextColor:u,tdTextColor:d,borderRadius:f,thFontWeight:p,lineHeight:m,borderColorModal:h,borderColorPopover:g,tdColorStriped:_,tdColorStripedModal:v,tdColorStripedPopover:y,[S(`fontSize`,e)]:b,[S(`tdPadding`,e)]:x,[S(`thPadding`,e)]:C},common:{cubicBezierEaseInOut:w}}=s.value;return{"--n-bezier":w,"--n-td-color":n,"--n-td-color-modal":r,"--n-td-color-popover":i,"--n-td-text-color":d,"--n-border-color":t,"--n-border-color-modal":h,"--n-border-color-popover":g,"--n-border-radius":f,"--n-font-size":b,"--n-th-color":a,"--n-th-color-modal":c,"--n-th-color-popover":l,"--n-th-font-weight":p,"--n-th-text-color":u,"--n-line-height":m,"--n-td-padding":x,"--n-th-padding":C,"--n-td-color-striped":_,"--n-td-color-striped-modal":v,"--n-td-color-striped-popover":y}}),u=n?M(`table`,w(()=>o.value[0]),l,e):void 0;return{rtlEnabled:c,mergedClsPrefix:t,cssVars:n?void 0:l,themeClass:u?.themeClass,onRender:u?.onRender}},render(){var e;let{mergedClsPrefix:t}=this;return(e=this.onRender)==null||e.call(this),C(`table`,{class:[`${t}-table`,this.themeClass,{[`${t}-table--rtl`]:this.rtlEnabled,[`${t}-table--bottom-bordered`]:this.bottomBordered,[`${t}-table--bordered`]:this.bordered,[`${t}-table--single-line`]:this.singleLine,[`${t}-table--single-column`]:this.singleColumn,[`${t}-table--striped`]:this.striped}],style:this.cssVars},this.$slots)}});function q(){return{catalog:null,brands:[],packages:[],arrange:null,params:[],minPrice:``,maxPrice:``,preorder:!1,facets:!0}}function J(e,t){let n=Number(e);if(!/^\d+$/.test(e.trim())||!Number.isSafeInteger(n)||n<=0)throw Error(`${t}需为正整数`);return n}function Y(e){let t=e.catalog?J(e.catalog,`分类 ID`):void 0,n=e.brands.map(e=>J(e,`品牌 ID`)),r=e.packages.map(e=>e.trim()),i=e.params.map(e=>e.trim());if([n,r,i].some(e=>e.length>30))throw Error(`品牌、封装和参数各最多 30 项`);if([...r,...i].some(e=>!e||e.length>200))throw Error(`封装或参数每项需为 1–200 个字符`);if(i.some(e=>!/^.+(?:[<>=]|@param_).+$/.test(e)))throw Error(`参数请使用“名称=值”、“名称>=数值单位”或“值@param_编码”`);let a=e.minPrice.trim(),o=e.maxPrice.trim();if([a,o].some(e=>e&&!/^(?:\d+|\d*\.\d+)$/.test(e)))throw Error(`价格需为非负十进制数`);if(a&&o&&Number(a)>Number(o))throw Error(`最低价不能高于最高价`);return{catalog_id:t,brands:n,packages:r,arrange:e.arrange?.trim(),params:i,min_price:a,max_price:o,preorder:e.preorder,facets:e.facets}}function ie(e){let t=u(``),n=u(!1),r=c([]),i=u(null),a=u(``),o=u(!1),s=u(``),l=w(()=>r.value.map(e=>({label:`${e.path||e.name} · ${e.catalog_id}`,value:String(e.catalog_id)}))),d;f([e,t,n],(e,t,n)=>{r.value=[],i.value=null,a.value=s.value=``,o.value=!1,n(()=>d?.abort())},{immediate:!0,flush:`sync`});async function p(c=!1){if(o.value||c&&!a.value)return;let l=new AbortController;d=l,o.value=!0,s.value=``;try{let o=await te(e(),t.value.trim(),n.value,30,c?a.value:``,l.signal);if(l.signal.aborted)return;r.value=c?[...r.value,...o.catalogs]:o.catalogs,i.value=o.total,a.value=o.truncated?o.next_cursor??``:``}catch(e){l.signal.aborted||(s.value=`读取分类失败：${e.message}`)}finally{l.signal.aborted||(o.value=!1)}}return{match:t,leaf:n,options:l,total:i,cursor:a,loading:o,error:s,load:p}}function ae(e){return e.locations.map(t=>{let n=typeof t==`string`?t:t.id;return{label:(typeof t==`string`?t:`${t.root} · ${t.path||`根目录`}`)+(n===e.default_location?`（默认）`:``),value:n}})}function oe(e){return e.categories.map(({id:e,primary:t,secondary:n})=>({label:[t,n].filter(Boolean).join(` / `),value:e}))}function X(e){return!!e&&!/^(?:[a-z]+:)|[\\\x00-\x1f]/i.test(e)&&e.split(`/`).every(e=>e&&e!==`.`&&e!==`..`)}function se(e){let{roots:t,rules:n}=e;if(t.some(e=>!X(e)||e.includes(`/`))||n.locations.some(e=>!t.includes(e.root)||e.path&&!X(e.path))||n.overrides.some(e=>e.file&&!X(e.file)))throw Error(`归档配置含无效根名或路径，请检查服务端配置`);return e}function ce(e){return`${e}-${crypto.getRandomValues(new Uint32Array(2)).join(`-`)}`}function Z(e){return{...e,locations:e.locations.map(e=>({...e})),categories:e.categories.map(e=>({...e,catalog_ids:e.catalog_ids.join(`, `)})),manufacturers:e.manufacturers.map(e=>({...e,aliases:[...e.aliases]})),overrides:e.overrides.map(e=>{let t=e.file?`file`:e.model_no?`model_no`:`product_id`;return{field:t,value:e[t],manufacturer:e.manufacturer,release_date:e.release_date}})}}function Q(e,t){let n=e.trim();if(!n)return``;let r=new Date(n);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n.startsWith(`0000`)||!Number.isFinite(r.getTime())||r.toISOString().slice(0,10)!==n)throw Error(`${t}请填写有效日期（YYYY-MM-DD）或留空`);return n}function $(e,t){let n=e.trim();if(!X(n)||n.includes(`/`))throw Error(`${t}请填写单个目录名`);return n}function le(e,t){let{classification:n,second_level:r,by_manufacturer:i,ownership:a,default_location:o}=e;for(let t of[e.locations,e.categories])if(t.some(e=>!ne.test(e.id))||new Set(t.map(e=>e.id)).size!==t.length)throw Error(`位置或分类 ID 无效或重复`);if(!e.locations.some(e=>e.id==="default"&&e.root==="default"&&!e.path)||!e.locations.some(e=>e.id===o))throw Error(`请保留内置位置并选择默认位置`);return{classification:n,second_level:r,by_manufacturer:i,ownership:a,default_location:o,locations:e.locations.map(({id:e,root:n,path:r},i)=>{if(r=r.trim(),!t.includes(n)||r&&!X(r))throw Error(`存储位置第 ${i+1} 行：请选择登记的根名，前缀请用相对路径，如 研发/手册`);return{id:e,root:n,path:r}}),categories:e.categories.map(({id:e,primary:t,secondary:n,catalog_ids:r},i)=>{let a=`预设分类第 ${i+1} 行：`,o=r.trim().split(/[\s,，、]+/).filter(Boolean).map(e=>{if(!/^\d+$/.test(e)||!Number.isSafeInteger(Number(e))||Number(e)<1)throw Error(`${a}立创分类 ID 应为正整数，多个用逗号分隔`);return Number(e)});return{id:e,primary:$(t,`${a}一级分类`),secondary:n.trim()?$(n,`${a}二级分类`):``,catalog_ids:[...new Set(o)]}}),manufacturers:e.manufacturers.map(({name:e,aliases:t,successor:n,acquired_on:r},i)=>{let a=`厂家第 ${i+1} 行：`;if(!e.trim())throw Error(`${a}请填写厂家名称`);return{name:e.trim(),aliases:[...new Set(t.map(e=>e.trim()).filter(Boolean))],successor:n.trim(),acquired_on:Q(r,`${a}收购日期`)}}),overrides:e.overrides.map(({field:e,value:t,manufacturer:n,release_date:r},i)=>{let a=`单项修正第 ${i+1} 行：`;if(!t.trim())throw Error(`${a}请填写匹配值`);if(e===`file`&&!X(t.trim()))throw Error(`${a}文件请填写相对路径`);if(!n.trim()&&!r.trim())throw Error(`${a}请填写原厂或首发日期`);return{product_id:``,model_no:``,file:``,[e]:t.trim(),manufacturer:n.trim(),release_date:Q(r,`${a}首发日期`)}})}}export{ae as a,q as c,K as d,U as f,se as i,Y as l,le as n,ce as o,V as p,oe as r,X as s,Z as t,ie as u};