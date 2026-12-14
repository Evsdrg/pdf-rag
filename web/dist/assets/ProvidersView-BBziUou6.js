import{At as e,Bn as t,En as n,Fn as r,Gn as i,Gt as a,Hn as o,Ht as s,I as c,Jt as l,Kt as u,L as d,M as f,Nn as p,Rn as m,Ut as h,Wt as g,Y as _,Yt as v,an as y,cn as b,dn as x,en as S,fn as C,jn as w,k as T,kn as E,ln as D,mn as O,on as k,qt as A,rn as j,sn as M,t as N,un as P,wn as F,xt as I,zn as L}from"./_plugin-vue_export-helper-Bw7n2zJo.js";import{B as R,C as z,L as B,R as ee,U as V,_ as H,g as U,k as te,v as ne,z as re}from"./api-DWxxrIa7.js";import{r as W,t as ie}from"./Select-DYANUl9R.js";import{n as G,t as K}from"./Card-QT1sYr8F.js";import{n as ae,t as q}from"./CollapseItem-CLonkWTq.js";import{t as J}from"./Alert-QtR6kXJk.js";import{t as oe}from"./use-message-BOtwlwG3.js";import{t as Y}from"./Space-DqT9HKQR.js";import{V as se,l as X,t as ce}from"./index-D2ygGvH1.js";function Z(e,t=`default`,n=[]){let{children:r}=e;if(typeof r==`object`&&r&&!Array.isArray(r)){let e=r[t];if(typeof e==`function`)return e()}return n}var le=s([h(`descriptions`,{fontSize:`var(--n-font-size)`},[h(`descriptions-separator`,`
 display: inline-block;
 margin: 0 8px 0 2px;
 `),h(`descriptions-table-wrapper`,[h(`descriptions-table`,[h(`descriptions-table-row`,[h(`descriptions-table-header`,{padding:`var(--n-th-padding)`}),h(`descriptions-table-content`,{padding:`var(--n-td-padding)`})])])]),u(`bordered`,[h(`descriptions-table-wrapper`,[h(`descriptions-table`,[h(`descriptions-table-row`,[s(`&:last-child`,[h(`descriptions-table-content`,{paddingBottom:0})])])])])]),a(`left-label-placement`,[h(`descriptions-table-content`,[s(`> *`,{verticalAlign:`top`})])]),a(`left-label-align`,[s(`th`,{textAlign:`left`})]),a(`center-label-align`,[s(`th`,{textAlign:`center`})]),a(`right-label-align`,[s(`th`,{textAlign:`right`})]),a(`bordered`,[h(`descriptions-table-wrapper`,`
 border-radius: var(--n-border-radius);
 overflow: hidden;
 background: var(--n-merged-td-color);
 border: 1px solid var(--n-merged-border-color);
 `,[h(`descriptions-table`,[h(`descriptions-table-row`,[s(`&:not(:last-child)`,[h(`descriptions-table-content`,{borderBottom:`1px solid var(--n-merged-border-color)`}),h(`descriptions-table-header`,{borderBottom:`1px solid var(--n-merged-border-color)`})]),h(`descriptions-table-header`,`
 font-weight: 400;
 background-clip: padding-box;
 background-color: var(--n-merged-th-color);
 `,[s(`&:not(:last-child)`,{borderRight:`1px solid var(--n-merged-border-color)`})]),h(`descriptions-table-content`,[s(`&:not(:last-child)`,{borderRight:`1px solid var(--n-merged-border-color)`})])])])])]),h(`descriptions-header`,`
 font-weight: var(--n-th-font-weight);
 font-size: 18px;
 transition: color .3s var(--n-bezier);
 line-height: var(--n-line-height);
 margin-bottom: 16px;
 color: var(--n-title-text-color);
 `),h(`descriptions-table-wrapper`,`
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[h(`descriptions-table`,`
 width: 100%;
 border-collapse: separate;
 border-spacing: 0;
 box-sizing: border-box;
 `,[h(`descriptions-table-row`,`
 box-sizing: border-box;
 transition: border-color .3s var(--n-bezier);
 `,[h(`descriptions-table-header`,`
 font-weight: var(--n-th-font-weight);
 line-height: var(--n-line-height);
 display: table-cell;
 box-sizing: border-box;
 color: var(--n-th-text-color);
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `),h(`descriptions-table-content`,`
 vertical-align: top;
 line-height: var(--n-line-height);
 display: table-cell;
 box-sizing: border-box;
 color: var(--n-td-text-color);
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[g(`content`,`
 transition: color .3s var(--n-bezier);
 display: inline-block;
 color: var(--n-td-text-color);
 `)]),g(`label`,`
 font-weight: var(--n-th-font-weight);
 transition: color .3s var(--n-bezier);
 display: inline-block;
 margin-right: 14px;
 color: var(--n-th-text-color);
 `)])])])]),h(`descriptions-table-wrapper`,`
 --n-merged-th-color: var(--n-th-color);
 --n-merged-td-color: var(--n-td-color);
 --n-merged-border-color: var(--n-border-color);
 `),l(h(`descriptions-table-wrapper`,`
 --n-merged-th-color: var(--n-th-color-modal);
 --n-merged-td-color: var(--n-td-color-modal);
 --n-merged-border-color: var(--n-border-color-modal);
 `)),v(h(`descriptions-table-wrapper`,`
 --n-merged-th-color: var(--n-th-color-popover);
 --n-merged-td-color: var(--n-td-color-popover);
 --n-merged-border-color: var(--n-border-color-popover);
 `))]),ue=`DESCRIPTION_ITEM_FLAG`;function de(e){return typeof e==`object`&&e&&!Array.isArray(e)?e.type&&e.type.DESCRIPTION_ITEM_FLAG:!1}var fe=Object.assign(Object.assign({},T.props),{title:String,column:{type:Number,default:3},columns:Number,labelPlacement:{type:String,default:`top`},labelAlign:{type:String,default:`left`},separator:{type:String,default:`:`},size:String,bordered:Boolean,labelClass:String,labelStyle:[Object,String],contentClass:String,contentStyle:[Object,String]}),pe=C({name:`Descriptions`,props:fe,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=d(e),i=y(()=>e.size||r?.value?.Descriptions?.size||`medium`),a=T(`Descriptions`,`-descriptions`,le,X,e,t),o=y(()=>{let{bordered:t}=e,n=i.value,{common:{cubicBezierEaseInOut:r},self:{titleTextColor:o,thColor:s,thColorModal:c,thColorPopover:l,thTextColor:u,thFontWeight:d,tdTextColor:f,tdColor:p,tdColorModal:m,tdColorPopover:h,borderColor:g,borderColorModal:_,borderColorPopover:v,borderRadius:y,lineHeight:b,[A(`fontSize`,n)]:x,[A(t?`thPaddingBordered`:`thPadding`,n)]:S,[A(t?`tdPaddingBordered`:`tdPadding`,n)]:C}}=a.value;return{"--n-title-text-color":o,"--n-th-padding":S,"--n-td-padding":C,"--n-font-size":x,"--n-bezier":r,"--n-th-font-weight":d,"--n-line-height":b,"--n-th-text-color":u,"--n-td-text-color":f,"--n-th-color":s,"--n-th-color-modal":c,"--n-th-color-popover":l,"--n-td-color":p,"--n-td-color-modal":m,"--n-td-color-popover":h,"--n-border-radius":y,"--n-border-color":g,"--n-border-color-modal":_,"--n-border-color-popover":v}}),s=n?c(`descriptions`,y(()=>{let t=``,{bordered:n}=e;return n&&(t+=`a`),t+=i.value[0],t}),o,e):void 0;return{mergedClsPrefix:t,cssVars:n?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender,compitableColumn:I(e,[`columns`,`column`]),inlineThemeDisabled:n,mergedSize:i}},render(){let t=this.$slots.default,n=t?_(t()):[];n.length;let{contentClass:r,labelClass:i,compitableColumn:a,labelPlacement:o,labelAlign:s,mergedSize:c,bordered:l,title:u,cssVars:d,mergedClsPrefix:f,separator:p,onRender:m}=this;m?.();let h=n.filter(e=>de(e)),g=h.reduce((e,t,n)=>{let s=t.props||{},c=h.length-1===n,u=[`label`in s?s.label:Z(t,`label`)],d=[Z(t)],m=s.span||1,g=e.span;e.span+=m;let _=s.labelStyle||s[`label-style`]||this.labelStyle,v=s.contentStyle||s[`content-style`]||this.contentStyle;if(o===`left`)l?e.row.push(O(`th`,{class:[`${f}-descriptions-table-header`,i],colspan:1,style:_},u),O(`td`,{class:[`${f}-descriptions-table-content`,r],colspan:c?(a-g)*2+1:m*2-1,style:v},d)):e.row.push(O(`td`,{class:`${f}-descriptions-table-content`,colspan:c?(a-g)*2:m*2},O(`span`,{class:[`${f}-descriptions-table-content__label`,i],style:_},[...u,p&&O(`span`,{class:`${f}-descriptions-separator`},p)]),O(`span`,{class:[`${f}-descriptions-table-content__content`,r],style:v},d)));else{let t=c?(a-g)*2:m*2;e.row.push(O(`th`,{class:[`${f}-descriptions-table-header`,i],colspan:t,style:_},u)),e.secondRow.push(O(`td`,{class:[`${f}-descriptions-table-content`,r],colspan:t,style:v},d))}return(e.span>=a||c)&&(e.span=0,e.row.length&&(e.rows.push(e.row),e.row=[]),o!==`left`&&e.secondRow.length&&(e.rows.push(e.secondRow),e.secondRow=[])),e},{span:0,row:[],secondRow:[],rows:[]}).rows.map(e=>O(`tr`,{class:`${f}-descriptions-table-row`},e));return O(`div`,{style:d,class:[`${f}-descriptions`,this.themeClass,`${f}-descriptions--${o}-label-placement`,`${f}-descriptions--${s}-label-align`,`${f}-descriptions--${c}-size`,l&&`${f}-descriptions--bordered`]},u||this.$slots.header?O(`div`,{class:`${f}-descriptions-header`},u||G(this,`header`)):null,O(`div`,{class:`${f}-descriptions-table-wrapper`},O(`table`,{class:`${f}-descriptions-table`},O(`tbody`,null,o===`top`&&O(`tr`,{class:`${f}-descriptions-table-row`,style:{visibility:`collapse`}},e(a*2,O(`td`,null))),g))))}}),me={label:String,span:{type:Number,default:1},labelClass:String,labelStyle:[Object,String],contentClass:String,contentStyle:[Object,String]},Q=C({name:`DescriptionsItem`,[ue]:!0,props:me,slots:Object,render(){return null}}),he=s([h(`table`,`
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
 `,[s(`th`,`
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
 `,[s(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),s(`td`,`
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
 `,[s(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),a(`bordered`,`
 border: 1px solid var(--n-merged-border-color);
 border-radius: var(--n-border-radius);
 `,[s(`tr`,[s(`&:last-child`,[s(`td`,`
 border-bottom: 0 solid var(--n-merged-border-color);
 `)])])]),a(`single-line`,[s(`th`,`
 border-right: 0px solid var(--n-merged-border-color);
 `),s(`td`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),a(`single-column`,[s(`tr`,[s(`&:not(:last-child)`,[s(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])]),a(`striped`,[s(`tr:nth-of-type(even)`,[s(`td`,`background-color: var(--n-td-color-striped)`)])]),u(`bottom-bordered`,[s(`tr`,[s(`&:last-child`,[s(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])])]),l(h(`table`,`
 background-color: var(--n-td-color-modal);
 --n-merged-border-color: var(--n-border-color-modal);
 `,[s(`th`,`
 background-color: var(--n-th-color-modal);
 `),s(`td`,`
 background-color: var(--n-td-color-modal);
 `)])),v(h(`table`,`
 background-color: var(--n-td-color-popover);
 --n-merged-border-color: var(--n-border-color-popover);
 `,[s(`th`,`
 background-color: var(--n-th-color-popover);
 `),s(`td`,`
 background-color: var(--n-td-color-popover);
 `)]))]),ge=Object.assign(Object.assign({},T.props),{bordered:{type:Boolean,default:!0},bottomBordered:{type:Boolean,default:!0},singleLine:{type:Boolean,default:!0},striped:Boolean,singleColumn:Boolean,size:String}),_e=C({name:`Table`,props:ge,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedRtlRef:r,mergedComponentPropsRef:i}=d(e),a=y(()=>e.size||i?.value?.Table?.size||`medium`),o=T(`Table`,`-table`,he,ce,e,t),s=f(`Table`,r,t),l=y(()=>{let e=a.value,{self:{borderColor:t,tdColor:n,tdColorModal:r,tdColorPopover:i,thColor:s,thColorModal:c,thColorPopover:l,thTextColor:u,tdTextColor:d,borderRadius:f,thFontWeight:p,lineHeight:m,borderColorModal:h,borderColorPopover:g,tdColorStriped:_,tdColorStripedModal:v,tdColorStripedPopover:y,[A(`fontSize`,e)]:b,[A(`tdPadding`,e)]:x,[A(`thPadding`,e)]:S},common:{cubicBezierEaseInOut:C}}=o.value;return{"--n-bezier":C,"--n-td-color":n,"--n-td-color-modal":r,"--n-td-color-popover":i,"--n-td-text-color":d,"--n-border-color":t,"--n-border-color-modal":h,"--n-border-color-popover":g,"--n-border-radius":f,"--n-font-size":b,"--n-th-color":s,"--n-th-color-modal":c,"--n-th-color-popover":l,"--n-th-font-weight":p,"--n-th-text-color":u,"--n-line-height":m,"--n-td-padding":x,"--n-th-padding":S,"--n-td-color-striped":_,"--n-td-color-striped-modal":v,"--n-td-color-striped-popover":y}}),u=n?c(`table`,y(()=>a.value[0]),l,e):void 0;return{rtlEnabled:s,mergedClsPrefix:t,cssVars:n?void 0:l,themeClass:u?.themeClass,onRender:u?.onRender}},render(){var e;let{mergedClsPrefix:t}=this;return(e=this.onRender)==null||e.call(this),O(`table`,{class:[`${t}-table`,this.themeClass,{[`${t}-table--rtl`]:this.rtlEnabled,[`${t}-table--bottom-bordered`]:this.bottomBordered,[`${t}-table--bordered`]:this.bordered,[`${t}-table--single-line`]:this.singleLine,[`${t}-table--single-column`]:this.singleColumn,[`${t}-table--striped`]:this.striped}],style:this.cssVars},this.$slots)}});function $(e,t){return t.provider===e.provider&&t.product_id===e.provider_product_id&&t.local_documents.every(t=>(!t.provider||t.provider===e.provider)&&(!t.external_id||t.external_id===e.provider_product_id))}function ve(e){let n=m(`lcsc`),i=t(null),a=y(()=>i.value?.candidates??[]),o=t(null),s=m(!1),c=m(``),l=m(``),u=m(!1),d=0;function f(){d++,o.value=null,c.value=``,l.value=``,u.value=!1}function p(){f(),i.value=null,s.value=!1}E(n,p,{flush:`sync`}),r(p);async function h(t){p();let r=t.trim();if(!r)return e.warning(`请输入型号或商品编号`);let a=d;s.value=!0;try{let t=await B(n.value,r);if(a!==d)return;i.value=t,t.candidates.length||e.info(`没有候选商品`)}catch(t){a===d&&e.error(`查询失败:${t.message}`)}finally{a===d&&(s.value=!1)}}async function g(e){let{provider:t,provider_product_id:n}=e.item;try{let r=await H(t,n);if(o.value!==e)return;if(r.detail.provider!==t||r.detail.provider_product_id!==n)throw Error(`商品详情与当前选择不一致`);e.detail=r.detail,e.productWarnings=r.warnings??[];let i=r.price_stock;i?.provider&&i.provider!==t||i?.provider_product_id&&i.provider_product_id!==n?e.productWarnings=[...e.productWarnings,{code:`PRICE_MISMATCH`,message:`价格与库存不属于当前商品，已隐藏`}]:e.price_stock=i}catch(t){o.value===e&&(e.detailError=`读取商品详情失败：${t.message}`)}}async function _(e){let{item:t}=e;try{let n=await U(t.provider,t.provider_product_id);if(o.value!==e)return;if(!$(t,n)){e.documentsError=`附件与当前选择不一致`;return}e.documents=n}catch(t){if(o.value!==e)return;e.documentsError=`读取附件失败：${t.message}`,await S(e)}}function v(e,t,n){return L({item:e,localOnly:t,detail:null,price_stock:null,productWarnings:[],documents:n??{provider:e.provider,product_id:e.provider_product_id,attachments:[],local_documents:[]},get warnings(){return[...this.productWarnings,...this.documents.warnings??[]]},detailError:``,documentsError:``,localError:``})}async function b(t){p();let r=t.trim();if(!r)return e.warning(`仅查本地时请输入完整商品编号`);let i=d;u.value=!0;try{let t=await U(n.value,r,!0);if(i!==d)return;let a={provider:n.value,provider_product_id:t.product_id,manufacturer_part_number:t.local_documents[0]?.model_no||null,manufacturer:null,description:null,package:null,product_url:null,datasheet_url:null};if(t.product_id.toLowerCase()!==r.toLowerCase()||!$(a,t))throw Error(`本地绑定与当前编号不一致`);o.value=v(a,!0,t),!t.local_documents.length&&!t.warnings?.length&&e.info(`该编号暂无本地关联手册`)}catch(t){i===d&&e.error(`本地查询失败：${t.message}`)}finally{i===d&&(u.value=!1)}}async function x(e,t=!1,r){if(e.provider!==n.value||!a.value.includes(e)||!e.provider_product_id?.trim())return;if(t&&o.value?.item===e)return o.value.localOnly=!0,C();f();let i=v(e,t);if(o.value=i,t)return S(i);c.value=e.provider_product_id,await Promise.all([!r||r.includes(`product`)?g(i):null,!r||r.includes(`attachments`)?_(i):S(i)]),o.value===i&&(c.value=``)}async function S(e){if(!(o.value!==e||u.value)){u.value=!0,e.localError=``;try{let{item:t,documents:n}=e,r=await U(t.provider,t.provider_product_id,!0);if(o.value!==e)return;if(!$(t,r))throw Error(`本地绑定与当前选择不一致`);let i=r.warnings??[],a=i.some(e=>e.code===`BINDINGS_UNAVAILABLE`),s=a?n.local_documents:r.local_documents,c=new Set(s.filter(e=>e.exists!==!1).map(e=>e.document_id));e.documents={...n,local_documents:s,attachments:a?n.attachments:n.attachments.map(e=>{let t=c.has(e.document_id);return t===!!e.already_imported?e:{...e,already_imported:t}}),warnings:[...(n.warnings??[]).filter(e=>e.code!==`BINDINGS_UNAVAILABLE`),...i]}}catch(t){o.value===e&&(e.localError=`刷新本地绑定失败：${t.message}`)}finally{o.value===e&&(u.value=!1)}}}async function C(){o.value&&!c.value&&!l.value&&await S(o.value)}let w=y(()=>{let e=o.value;if(!e)return null;let t=e.documents.local_documents.filter(e=>e.indexed&&e.exists!==!1).map(e=>e.file);if(!t.length)return null;let n=new Set(e.documents.local_documents.filter(e=>e.indexed&&e.exists!==!1&&e.model_no).map(e=>e.model_no));return{query:(n.size===1?[...n][0]:void 0)||e.detail?.manufacturer_part_number||e.item.manufacturer_part_number||i.value?.query||e.item.provider_product_id,files:JSON.stringify([...new Set(t)]),...e.localOnly?{local_only:`true`}:{}}});async function T(t,n){let r=o.value;if(!r||l.value||u.value||!t.document_id)return;let{attachments:i,local_documents:a}=r.documents;if(`indexed`in t){if(!a.includes(t)||!t.exists||t.indexed)return}else{if(!i.includes(t))return;if(t.external)return e.info(`原厂外链不会自动下载`);let n=a.find(e=>e.document_id===t.document_id);if(n?.indexed||t.already_imported&&!n)return}if(!n)return e.warning(`导入需要填写 ADMIN_TOKEN`);l.value=t.document_id;try{let{provider:i,provider_product_id:a}=r.item,s=await z(i,a,t.document_id,n);if(o.value!==r)return;if(!s.ok)return e.error(`导入失败`);if(s.provider&&s.provider!==i||s.product_id&&s.product_id!==a||s.document_id&&s.document_id!==t.document_id)return e.error(`导入结果与当前选择不一致`);s.indexed?e.success(`手册已关联且已索引，可直接检索`):s.ingest_started?e.success(`手册已关联，已启动定向索引`):s.pending_indexing?e.warning(`手册已关联，待索引。请稍后刷新状态或重试索引。`):e.info(`手册已关联，索引状态尚未确认`),await S(r)}catch(t){o.value===r&&e.error(`导入失败:${t.message}`)}finally{o.value===r&&(l.value=``)}}return{provider:n,candidates:a,selected:o,localQuery:w,searching:s,selecting:c,importing:l,refreshing:u,search:h,lookupLocal:b,selectProduct:x,importDocument:T,refreshLocalDocuments:C}}var ye={class:`parameters`},be=N(C({__name:`ProvidersView`,setup(e){let t=oe(),r=se(),a=m(``),s=m([]),c=y(()=>s.value.map(({name:e,enabled:t})=>({label:t?e:`${e}（仅本地）`,value:e}))),l=m(``),{provider:u,candidates:d,selected:f,localQuery:h,searching:g,selecting:_,importing:v,refreshing:C,search:T,lookupLocal:E,selectProduct:O,importDocument:A,refreshLocalDocuments:N}=ve(t),I=y(()=>f.value?.detail??f.value?.item),L=y(()=>f.value?.documents.attachments.map(e=>({item:e,href:te(e)}))),z=y(()=>s.value.find(e=>e.name===u.value)),B=e=>!!z.value&&(z.value.capabilities?.includes(e)??!0),H=y(()=>z.value?.enabled&&B(`search`));async function U(){try{let e=await ne();s.value=e.providers;let t=s.value.find(e=>e.enabled)??s.value[0];!z.value?.enabled&&t&&(u.value=t.name)}catch(e){t.error(`读取数据源失败:${e.message}`)}}U();async function G(){if(!l.value)return t.warning(`同步索引需要填写 ADMIN_TOKEN`);let e=u.value;try{await ee(e,l.value),t.success(`已启动 ${e} 外部手册目录同步`)}catch(n){t.error(`${e} 同步失败:${n.message}`)}}function X(){if(!h.value)return t.info(`该商品尚无已索引的关联手册`);r.push({name:`search`,query:h.value})}return(e,t)=>(F(),M(o(K),{title:`元器件数据源`},{default:w(()=>[x(o(Y),{vertical:``,size:14},{default:w(()=>[z.value&&!z.value.enabled?(F(),M(o(J),{key:0,type:`info`},{default:w(()=>[...t[6]||=[P(`当前数据源未启用在线查询。输入完整商品编号仍可查询本地关联手册。`,-1)]]),_:1})):b(``,!0),x(o(Y),null,{default:w(()=>[x(o(ie),{value:o(u),"onUpdate:value":t[0]||=e=>p(u)?u.value=e:null,options:c.value,style:{width:`170px`},disabled:!c.value.length},null,8,[`value`,`options`,`disabled`]),x(o(W),{value:a.value,"onUpdate:value":t[1]||=e=>a.value=e,placeholder:H.value?`型号或商品编号，如 STM32F103C8T6 / C8734`:`完整商品编号，如 C8734`,style:{width:`340px`},onKeyup:t[2]||=S(e=>z.value&&(H.value?o(T)(a.value):o(E)(a.value)),[`enter`])},null,8,[`value`,`placeholder`]),x(o(R),{type:`primary`,loading:o(g),disabled:!H.value,onClick:t[3]||=e=>o(T)(a.value)},{default:w(()=>[...t[7]||=[P(`在线查询`,-1)]]),_:1},8,[`loading`,`disabled`]),x(o(R),{disabled:!z.value||!!o(v),loading:o(C)&&!o(f),onClick:t[4]||=e=>o(E)(a.value)},{default:w(()=>[...t[8]||=[P(`按编号仅查本地`,-1)]]),_:1},8,[`disabled`,`loading`])]),_:1}),B(`import`)||B(`sync`)?(F(),M(o(Y),{key:1},{default:w(()=>[x(o(W),{value:l.value,"onUpdate:value":t[5]||=e=>l.value=e,type:`password`,"show-password-on":`click`,placeholder:`仅导入或同步索引时需要 ADMIN_TOKEN`,style:{width:`340px`}},null,8,[`value`]),B(`sync`)?(F(),M(o(R),{key:0,secondary:``,disabled:!z.value?.enabled,onClick:G},{default:w(()=>[...t[9]||=[P(`同步外部手册索引`,-1)]]),_:1},8,[`disabled`])):b(``,!0)]),_:1})):b(``,!0),x(o(re),{show:o(g)},{default:w(()=>[o(d).length>1?(F(),M(o(J),{key:0,type:`info`,style:{"margin-bottom":`12px`}},{default:w(()=>[...t[10]||=[P(` 找到多个候选，请按品牌、封装和商品编号确认，系统不会自动选择。 `,-1)]]),_:1})):b(``,!0),o(d).length?(F(),M(o(_e),{key:1,"single-line":!1,size:`small`},{default:w(()=>[t[13]||=k(`thead`,null,[k(`tr`,null,[k(`th`,null,`商品编号`),k(`th`,null,`型号`),k(`th`,null,`品牌`),k(`th`,null,`封装`),k(`th`,null,`分类`),k(`th`)])],-1),k(`tbody`,null,[(F(!0),D(j,null,n(o(d),e=>(F(),D(`tr`,{key:e.provider_product_id},[k(`td`,null,[x(o(V),{size:`small`,type:`info`},{default:w(()=>[P(i(e.provider_product_id),1)]),_:2},1024)]),k(`td`,null,i(e.manufacturer_part_number),1),k(`td`,null,i(e.manufacturer),1),k(`td`,null,i(e.package),1),k(`td`,null,i(e.catalog_name),1),k(`td`,null,[x(o(Y),{size:`small`},{default:w(()=>[x(o(R),{size:`small`,loading:o(_)===e.provider_product_id,onClick:t=>o(O)(e,!1,z.value?.capabilities)},{default:w(()=>[...t[11]||=[P(`查看`,-1)]]),_:1},8,[`loading`,`onClick`]),x(o(R),{size:`small`,secondary:``,loading:o(C)&&o(f)?.item===e,disabled:o(f)?.item===e&&(!!o(_)||!!o(v)),onClick:t=>o(O)(e,!0)},{default:w(()=>[...t[12]||=[P(`仅查本地`,-1)]]),_:1},8,[`loading`,`disabled`,`onClick`])]),_:2},1024)])]))),128))])]),_:1})):b(``,!0)]),_:1},8,[`show`]),o(f)&&I.value?(F(),M(o(K),{key:2,size:`small`,title:`${I.value.provider_product_id} · ${I.value.manufacturer_part_number||`型号未知`}`},{default:w(()=>[o(f).detailError?(F(),M(o(J),{key:0,type:`warning`,class:`notice`},{default:w(()=>[P(i(o(f).detailError),1)]),_:1})):b(``,!0),o(f).documentsError?(F(),M(o(J),{key:1,type:`warning`,class:`notice`},{default:w(()=>[P(i(o(f).documentsError),1)]),_:1})):b(``,!0),o(f).localError?(F(),M(o(J),{key:2,type:`warning`,class:`notice`},{default:w(()=>[P(i(o(f).localError),1)]),_:1})):b(``,!0),o(f).warnings.length?(F(),M(o(J),{key:3,type:`warning`,class:`notice`},{default:w(()=>[P(i(o(f).warnings.map(e=>e.message).join(`；`)),1)]),_:1})):b(``,!0),o(f).localOnly?b(``,!0):(F(),M(o(pe),{key:4,bordered:``,column:2,size:`small`},{default:w(()=>[x(o(Q),{label:`品牌`},{default:w(()=>[P(i(I.value.manufacturer),1)]),_:1}),x(o(Q),{label:`封装`},{default:w(()=>[P(i(I.value.package),1)]),_:1}),x(o(Q),{label:`库存`},{default:w(()=>[P(i(o(f).price_stock?.stock_quantity??`未知`),1)]),_:1}),x(o(Q),{label:`价格档位`},{default:w(()=>[P(i(o(f).price_stock?`${o(f).price_stock.price_tiers.length} 档`:`未知`),1)]),_:1})]),_:1})),x(o(Y),{style:{"margin-top":`12px`}},{default:w(()=>[x(o(R),{size:`small`,disabled:!o(h),onClick:X},{default:w(()=>[...t[14]||=[P(`检索关联手册`,-1)]]),_:1},8,[`disabled`]),x(o(R),{size:`small`,loading:o(C),disabled:!!o(_)||!!o(v),onClick:o(N)},{default:w(()=>[...t[15]||=[P(`刷新本地状态`,-1)]]),_:1},8,[`loading`,`disabled`,`onClick`])]),_:1}),x(o(ae),{style:{"margin-top":`14px`}},{default:w(()=>[o(f).detail?(F(),M(o(q),{key:0,title:`商品参数`,name:`parameters`},{default:w(()=>[k(`pre`,ye,i(JSON.stringify(o(f).detail.attributes.param??{},null,2)),1)]),_:1})):b(``,!0),o(f).price_stock?.price_tiers.length?(F(),M(o(q),{key:1,title:`阶梯价格`,name:`prices`},{default:w(()=>[(F(!0),D(j,null,n(o(f).price_stock.price_tiers,e=>(F(),D(`div`,{key:e.minimum_quantity},i(e.minimum_quantity)+` 件起 · 单价 `+i(e.unit_price)+` `+i(o(f).price_stock.currency),1))),128))]),_:1})):b(``,!0),x(o(q),{title:`数据手册与附件（本地 ${o(f).documents.local_documents.length} 份）`,name:`documents`},{default:w(()=>[x(o(Y),{vertical:``},{default:w(()=>[(F(!0),D(j,null,n(L.value,({item:e,href:n})=>(F(),D(`div`,{key:e.document_id},[x(o(Y),{align:`center`},{default:w(()=>[k(`span`,null,i(e.name||e.url),1),n?(F(),M(o(R),{key:0,size:`small`,tag:`a`,href:n,target:`_blank`,rel:`noopener noreferrer`},{default:w(()=>[...t[16]||=[P(`打开原厂链接`,-1)]]),_:1},8,[`href`])):e.external?(F(),M(o(V),{key:1,type:`warning`,size:`small`},{default:w(()=>[...t[17]||=[P(`原厂链接无效`,-1)]]),_:1})):e.already_imported?(F(),M(o(V),{key:2,type:`info`,size:`small`},{default:w(()=>[...t[18]||=[P(`已关联`,-1)]]),_:1})):B(`import`)?(F(),M(o(R),{key:3,size:`small`,loading:o(v)===e.document_id,disabled:!!o(v)||o(C),onClick:t=>o(A)(e,l.value)},{default:w(()=>[...t[19]||=[P(`下载并索引`,-1)]]),_:1},8,[`loading`,`disabled`,`onClick`])):b(``,!0)]),_:2},1024)]))),128)),(F(!0),D(j,null,n(o(f).documents.local_documents,e=>(F(),D(`div`,{key:e.document_id,class:`local-doc`},[P(i(e.file)+` `,1),e.exists?(F(),M(o(V),{key:1,size:`small`,type:e.indexed?`success`:`warning`},{default:w(()=>[P(i(e.indexed?`已索引`:`待索引`),1)]),_:2},1032,[`type`])):(F(),M(o(V),{key:0,size:`small`,type:`error`},{default:w(()=>[...t[20]||=[P(`原件缺失`,-1)]]),_:1})),B(`import`)&&e.exists&&!e.indexed?(F(),M(o(R),{key:2,size:`tiny`,loading:o(v)===e.document_id,disabled:!!o(v)||o(C),onClick:t=>o(A)(e,l.value)},{default:w(()=>[...t[21]||=[P(`重试索引`,-1)]]),_:1},8,[`loading`,`disabled`,`onClick`])):b(``,!0)]))),128))]),_:1})]),_:1},8,[`title`])]),_:1})]),_:1},8,[`title`])):b(``,!0)]),_:1})]),_:1}))}}),[[`__scopeId`,`data-v-a5f30714`]]);export{be as default};