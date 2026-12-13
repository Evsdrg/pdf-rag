import{At as e,Bn as t,En as n,Fn as r,Gn as i,Gt as a,Hn as o,Ht as s,I as c,Jt as l,Kt as u,L as d,M as f,Nn as p,Rn as m,Ut as h,Wt as g,Y as _,Yt as v,an as y,cn as b,dn as x,en as S,fn as C,jn as w,k as T,kn as E,ln as D,mn as O,on as k,qt as A,rn as j,sn as M,t as N,un as P,wn as F,xt as I}from"./_plugin-vue_export-helper-Bw7n2zJo.js";import{F as ee,I as L,N as R,P as z,g as B,h as te,m as ne,x as re,z as V}from"./api-C5yY8es4.js";import{r as H,t as U}from"./Select-i5Jq7i-Z.js";import{n as W,t as G}from"./Card-DNMjEsSD.js";import{n as K,t as q}from"./CollapseItem-2UN5N9-S.js";import{t as J}from"./Alert-CGD3Dslj.js";import{t as Y}from"./use-message-Bcpej7bU.js";import{t as X}from"./Space-fsKUEOMG.js";import{V as ie,l as ae,t as oe}from"./index-DI29zkrP.js";function Z(e,t=`default`,n=[]){let{children:r}=e;if(typeof r==`object`&&r&&!Array.isArray(r)){let e=r[t];if(typeof e==`function`)return e()}return n}var se=s([h(`descriptions`,{fontSize:`var(--n-font-size)`},[h(`descriptions-separator`,`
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
 `))]),ce=`DESCRIPTION_ITEM_FLAG`;function le(e){return typeof e==`object`&&e&&!Array.isArray(e)?e.type&&e.type.DESCRIPTION_ITEM_FLAG:!1}var ue=Object.assign(Object.assign({},T.props),{title:String,column:{type:Number,default:3},columns:Number,labelPlacement:{type:String,default:`top`},labelAlign:{type:String,default:`left`},separator:{type:String,default:`:`},size:String,bordered:Boolean,labelClass:String,labelStyle:[Object,String],contentClass:String,contentStyle:[Object,String]}),de=C({name:`Descriptions`,props:ue,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=d(e),i=y(()=>e.size||r?.value?.Descriptions?.size||`medium`),a=T(`Descriptions`,`-descriptions`,se,ae,e,t),o=y(()=>{let{bordered:t}=e,n=i.value,{common:{cubicBezierEaseInOut:r},self:{titleTextColor:o,thColor:s,thColorModal:c,thColorPopover:l,thTextColor:u,thFontWeight:d,tdTextColor:f,tdColor:p,tdColorModal:m,tdColorPopover:h,borderColor:g,borderColorModal:_,borderColorPopover:v,borderRadius:y,lineHeight:b,[A(`fontSize`,n)]:x,[A(t?`thPaddingBordered`:`thPadding`,n)]:S,[A(t?`tdPaddingBordered`:`tdPadding`,n)]:C}}=a.value;return{"--n-title-text-color":o,"--n-th-padding":S,"--n-td-padding":C,"--n-font-size":x,"--n-bezier":r,"--n-th-font-weight":d,"--n-line-height":b,"--n-th-text-color":u,"--n-td-text-color":f,"--n-th-color":s,"--n-th-color-modal":c,"--n-th-color-popover":l,"--n-td-color":p,"--n-td-color-modal":m,"--n-td-color-popover":h,"--n-border-radius":y,"--n-border-color":g,"--n-border-color-modal":_,"--n-border-color-popover":v}}),s=n?c(`descriptions`,y(()=>{let t=``,{bordered:n}=e;return n&&(t+=`a`),t+=i.value[0],t}),o,e):void 0;return{mergedClsPrefix:t,cssVars:n?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender,compitableColumn:I(e,[`columns`,`column`]),inlineThemeDisabled:n,mergedSize:i}},render(){let t=this.$slots.default,n=t?_(t()):[];n.length;let{contentClass:r,labelClass:i,compitableColumn:a,labelPlacement:o,labelAlign:s,mergedSize:c,bordered:l,title:u,cssVars:d,mergedClsPrefix:f,separator:p,onRender:m}=this;m?.();let h=n.filter(e=>le(e)),g=h.reduce((e,t,n)=>{let s=t.props||{},c=h.length-1===n,u=[`label`in s?s.label:Z(t,`label`)],d=[Z(t)],m=s.span||1,g=e.span;e.span+=m;let _=s.labelStyle||s[`label-style`]||this.labelStyle,v=s.contentStyle||s[`content-style`]||this.contentStyle;if(o===`left`)l?e.row.push(O(`th`,{class:[`${f}-descriptions-table-header`,i],colspan:1,style:_},u),O(`td`,{class:[`${f}-descriptions-table-content`,r],colspan:c?(a-g)*2+1:m*2-1,style:v},d)):e.row.push(O(`td`,{class:`${f}-descriptions-table-content`,colspan:c?(a-g)*2:m*2},O(`span`,{class:[`${f}-descriptions-table-content__label`,i],style:_},[...u,p&&O(`span`,{class:`${f}-descriptions-separator`},p)]),O(`span`,{class:[`${f}-descriptions-table-content__content`,r],style:v},d)));else{let t=c?(a-g)*2:m*2;e.row.push(O(`th`,{class:[`${f}-descriptions-table-header`,i],colspan:t,style:_},u)),e.secondRow.push(O(`td`,{class:[`${f}-descriptions-table-content`,r],colspan:t,style:v},d))}return(e.span>=a||c)&&(e.span=0,e.row.length&&(e.rows.push(e.row),e.row=[]),o!==`left`&&e.secondRow.length&&(e.rows.push(e.secondRow),e.secondRow=[])),e},{span:0,row:[],secondRow:[],rows:[]}).rows.map(e=>O(`tr`,{class:`${f}-descriptions-table-row`},e));return O(`div`,{style:d,class:[`${f}-descriptions`,this.themeClass,`${f}-descriptions--${o}-label-placement`,`${f}-descriptions--${s}-label-align`,`${f}-descriptions--${c}-size`,l&&`${f}-descriptions--bordered`]},u||this.$slots.header?O(`div`,{class:`${f}-descriptions-header`},u||W(this,`header`)):null,O(`div`,{class:`${f}-descriptions-table-wrapper`},O(`table`,{class:`${f}-descriptions-table`},O(`tbody`,null,o===`top`&&O(`tr`,{class:`${f}-descriptions-table-row`,style:{visibility:`collapse`}},e(a*2,O(`td`,null))),g))))}}),fe={label:String,span:{type:Number,default:1},labelClass:String,labelStyle:[Object,String],contentClass:String,contentStyle:[Object,String]},Q=C({name:`DescriptionsItem`,[ce]:!0,props:fe,slots:Object,render(){return null}}),pe=s([h(`table`,`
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
 `)]))]),$=Object.assign(Object.assign({},T.props),{bordered:{type:Boolean,default:!0},bottomBordered:{type:Boolean,default:!0},singleLine:{type:Boolean,default:!0},striped:Boolean,singleColumn:Boolean,size:String}),me=C({name:`Table`,props:$,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedRtlRef:r,mergedComponentPropsRef:i}=d(e),a=y(()=>e.size||i?.value?.Table?.size||`medium`),o=T(`Table`,`-table`,pe,oe,e,t),s=f(`Table`,r,t),l=y(()=>{let e=a.value,{self:{borderColor:t,tdColor:n,tdColorModal:r,tdColorPopover:i,thColor:s,thColorModal:c,thColorPopover:l,thTextColor:u,tdTextColor:d,borderRadius:f,thFontWeight:p,lineHeight:m,borderColorModal:h,borderColorPopover:g,tdColorStriped:_,tdColorStripedModal:v,tdColorStripedPopover:y,[A(`fontSize`,e)]:b,[A(`tdPadding`,e)]:x,[A(`thPadding`,e)]:S},common:{cubicBezierEaseInOut:C}}=o.value;return{"--n-bezier":C,"--n-td-color":n,"--n-td-color-modal":r,"--n-td-color-popover":i,"--n-td-text-color":d,"--n-border-color":t,"--n-border-color-modal":h,"--n-border-color-popover":g,"--n-border-radius":f,"--n-font-size":b,"--n-th-color":s,"--n-th-color-modal":c,"--n-th-color-popover":l,"--n-th-font-weight":p,"--n-th-text-color":u,"--n-line-height":m,"--n-td-padding":x,"--n-th-padding":S,"--n-td-color-striped":_,"--n-td-color-striped-modal":v,"--n-td-color-striped-popover":y}}),u=n?c(`table`,y(()=>a.value[0]),l,e):void 0;return{rtlEnabled:s,mergedClsPrefix:t,cssVars:n?void 0:l,themeClass:u?.themeClass,onRender:u?.onRender}},render(){var e;let{mergedClsPrefix:t}=this;return(e=this.onRender)==null||e.call(this),O(`table`,{class:[`${t}-table`,this.themeClass,{[`${t}-table--rtl`]:this.rtlEnabled,[`${t}-table--bottom-bordered`]:this.bottomBordered,[`${t}-table--bordered`]:this.bordered,[`${t}-table--single-line`]:this.singleLine,[`${t}-table--single-column`]:this.singleColumn,[`${t}-table--striped`]:this.striped}],style:this.cssVars},this.$slots)}});function he(e){let n=m(`lcsc`),i=t(null),a=y(()=>i.value?.candidates??[]),o=t(null),s=m(!1),c=m(``),l=m(``),u=0;function d(){u++,o.value=null,c.value=``,l.value=``}function f(){d(),i.value=null,s.value=!1}E(n,f,{flush:`sync`}),r(f);async function p(t){f();let r=t.trim();if(!r)return e.warning(`请输入型号或 C 编号`);let a=u;s.value=!0;try{let t=await R(n.value,r);if(a!==u)return;i.value=t,t.candidates.length||e.info(`没有候选商品`)}catch(t){a===u&&e.error(`查询失败:${t.message}`)}finally{a===u&&(s.value=!1)}}async function h(t){let r=n.value;if(t.provider!==r||!a.value.includes(t))return;d();let i=u,s=t.provider_product_id;c.value=s;try{let[e,n]=await Promise.all([te(r,s),ne(r,s)]);if(i!==u)return;if(e.detail.provider!==r||e.detail.provider_product_id!==s||n.provider!==r||n.product_id!==s)throw Error(`商品详情或附件与当前选择不一致`);o.value={...e,item:t,documents:n,warnings:[...e.warnings??[],...n.warnings??[]]}}catch(t){i===u&&e.error(`读取商品详情失败:${t.message}`)}finally{i===u&&(c.value=``)}}let g=y(()=>{let e=o.value;if(!e)return null;let t=e.documents.local_documents.filter(e=>e.indexed).map(e=>e.file);return t.length?{query:i.value?.query||e.detail.manufacturer_part_number||e.detail.provider_product_id,files:JSON.stringify([...new Set(t)])}:null});async function _(t,n){let r=o.value;if(!(!r||l.value||!r.documents.attachments.includes(t)||t.already_imported)){if(t.external)return e.info(`原厂外链不会自动下载`);if(!n)return e.warning(`导入需要填写 ADMIN_TOKEN`);l.value=t.document_id;try{let i=await re(r.item.provider,r.item.provider_product_id,t.document_id,n);if(o.value!==r)return;if(!i.ok)return e.error(`导入失败`);i.indexed?e.success(`手册已关联且已索引，可直接检索`):i.ingest_started?e.success(`手册已关联，已启动定向索引`):i.pending_indexing?e.warning(`手册已关联，待索引。请稍后同步外部手册索引。`):e.info(`手册已关联，索引状态尚未确认`),await h(r.item)}catch(t){o.value===r&&e.error(`导入失败:${t.message}`)}finally{o.value===r&&(l.value=``)}}}return{provider:n,candidates:a,selected:o,localQuery:g,searching:s,selecting:c,importing:l,search:p,selectProduct:h,importDocument:_}}var ge={class:`parameters`},_e=N(C({__name:`ProvidersView`,setup(e){let t=Y(),r=ie(),a=m(``),s=m([]),c=m(``),{provider:l,candidates:u,selected:d,localQuery:f,searching:h,selecting:g,importing:_,search:v,selectProduct:C,importDocument:T}=he(t),E=y(()=>s.value.some(e=>e.value===l.value));async function O(){try{let e=await B();s.value=e.providers.filter(e=>e.enabled).map(e=>({label:e.name,value:e.name})),!E.value&&s.value[0]&&(l.value=s.value[0].value)}catch(e){t.error(`读取数据源失败:${e.message}`)}}O();async function A(){if(!c.value)return t.warning(`同步索引需要填写 ADMIN_TOKEN`);let e=l.value;try{await z(e,c.value),t.success(`已启动 ${e} 外部手册目录同步`)}catch(n){t.error(`${e} 同步失败:${n.message}`)}}function N(){if(!f.value)return t.info(`该商品尚无已索引的关联手册`);r.push({name:`search`,query:f.value})}return(e,t)=>(F(),M(o(G),{title:`元器件数据源`},{default:w(()=>[x(o(X),{vertical:``,size:14},{default:w(()=>[E.value?b(``,!0):(F(),M(o(J),{key:0,type:`warning`},{default:w(()=>[...t[5]||=[P(`没有启用的数据源。设置 LCSC_ENABLED=1 后重启服务。`,-1)]]),_:1})),x(o(X),null,{default:w(()=>[x(o(U),{value:o(l),"onUpdate:value":t[0]||=e=>p(l)?l.value=e:null,options:s.value,style:{width:`150px`},disabled:!s.value.length},null,8,[`value`,`options`,`disabled`]),x(o(H),{value:a.value,"onUpdate:value":t[1]||=e=>a.value=e,placeholder:`型号或 C 编号,如 STM32F103C8T6 / C8734`,style:{width:`360px`},onKeyup:t[2]||=S(e=>E.value&&o(v)(a.value),[`enter`])},null,8,[`value`]),x(o(L),{type:`primary`,loading:o(h),disabled:!E.value,onClick:t[3]||=e=>o(v)(a.value)},{default:w(()=>[...t[6]||=[P(`查询`,-1)]]),_:1},8,[`loading`,`disabled`])]),_:1}),x(o(X),null,{default:w(()=>[x(o(H),{value:c.value,"onUpdate:value":t[4]||=e=>c.value=e,type:`password`,"show-password-on":`click`,placeholder:`仅导入或同步索引时需要 ADMIN_TOKEN`,style:{"max-width":`520px`}},null,8,[`value`]),x(o(L),{secondary:``,disabled:!E.value,onClick:A},{default:w(()=>[...t[7]||=[P(`同步外部手册索引`,-1)]]),_:1},8,[`disabled`])]),_:1}),x(o(ee),{show:o(h)},{default:w(()=>[o(u).length>1?(F(),M(o(J),{key:0,type:`info`,style:{"margin-bottom":`12px`}},{default:w(()=>[...t[8]||=[P(` 找到多个候选，请按品牌、封装和 C 编号确认，系统不会自动选择。 `,-1)]]),_:1})):b(``,!0),o(u).length?(F(),M(o(me),{key:1,"single-line":!1,size:`small`},{default:w(()=>[t[10]||=k(`thead`,null,[k(`tr`,null,[k(`th`,null,`C 编号`),k(`th`,null,`型号`),k(`th`,null,`品牌`),k(`th`,null,`封装`),k(`th`,null,`分类`),k(`th`)])],-1),k(`tbody`,null,[(F(!0),D(j,null,n(o(u),e=>(F(),D(`tr`,{key:e.provider_product_id},[k(`td`,null,[x(o(V),{size:`small`,type:`info`},{default:w(()=>[P(i(e.provider_product_id),1)]),_:2},1024)]),k(`td`,null,i(e.manufacturer_part_number),1),k(`td`,null,i(e.manufacturer),1),k(`td`,null,i(e.package),1),k(`td`,null,i(e.catalog_name),1),k(`td`,null,[x(o(L),{size:`small`,loading:o(g)===e.provider_product_id,onClick:t=>o(C)(e)},{default:w(()=>[...t[9]||=[P(`查看`,-1)]]),_:1},8,[`loading`,`onClick`])])]))),128))])]),_:1})):b(``,!0)]),_:1},8,[`show`]),o(d)?(F(),M(o(G),{key:1,size:`small`,title:`${o(d).detail.provider_product_id} · ${o(d).detail.manufacturer_part_number}`},{default:w(()=>[o(d).warnings.length?(F(),M(o(J),{key:0,type:`warning`,style:{"margin-bottom":`12px`}},{default:w(()=>[P(i(o(d).warnings.map(e=>e.message).join(`；`)),1)]),_:1})):b(``,!0),x(o(de),{bordered:``,column:2,size:`small`},{default:w(()=>[x(o(Q),{label:`品牌`},{default:w(()=>[P(i(o(d).detail.manufacturer),1)]),_:1}),x(o(Q),{label:`封装`},{default:w(()=>[P(i(o(d).detail.package),1)]),_:1}),x(o(Q),{label:`库存`},{default:w(()=>[P(i(o(d).price_stock?.stock_quantity??`未知`),1)]),_:1}),x(o(Q),{label:`价格档位`},{default:w(()=>[P(i(o(d).price_stock?`${o(d).price_stock.price_tiers.length} 档`:`未知`),1)]),_:1})]),_:1}),x(o(X),{style:{"margin-top":`12px`}},{default:w(()=>[x(o(L),{size:`small`,disabled:!o(f),onClick:N},{default:w(()=>[...t[11]||=[P(`检索关联手册`,-1)]]),_:1},8,[`disabled`])]),_:1}),x(o(K),{style:{"margin-top":`14px`}},{default:w(()=>[x(o(q),{title:`商品参数`,name:`parameters`},{default:w(()=>[k(`pre`,ge,i(JSON.stringify(o(d).detail.attributes.param??{},null,2)),1)]),_:1}),x(o(q),{title:`数据手册与附件`,name:`documents`},{default:w(()=>[x(o(X),{vertical:``},{default:w(()=>[(F(!0),D(j,null,n(o(d).documents.attachments,e=>(F(),D(`div`,{key:e.document_id},[x(o(X),{align:`center`},{default:w(()=>[k(`span`,null,i(e.name||e.url),1),e.external?(F(),M(o(V),{key:0,type:`warning`,size:`small`},{default:w(()=>[...t[12]||=[P(`原厂外链`,-1)]]),_:1})):e.already_imported?(F(),M(o(V),{key:1,type:`success`,size:`small`},{default:w(()=>[...t[13]||=[P(`已关联`,-1)]]),_:1})):(F(),M(o(L),{key:2,size:`small`,loading:o(_)===e.document_id,disabled:!!o(_),onClick:t=>o(T)(e,c.value)},{default:w(()=>[...t[14]||=[P(`下载并索引`,-1)]]),_:1},8,[`loading`,`disabled`,`onClick`]))]),_:2},1024)]))),128)),(F(!0),D(j,null,n(o(d).documents.local_documents,e=>(F(),D(`div`,{key:e.document_id,class:`local-doc`},[P(i(e.file)+` `,1),x(o(V),{size:`small`,type:e.indexed?`success`:`warning`},{default:w(()=>[P(i(e.indexed?`已索引`:`待索引`),1)]),_:2},1032,[`type`])]))),128))]),_:1})]),_:1})]),_:1})]),_:1},8,[`title`])):b(``,!0)]),_:1})]),_:1}))}}),[[`__scopeId`,`data-v-3bf1a4a5`]]);export{_e as default};