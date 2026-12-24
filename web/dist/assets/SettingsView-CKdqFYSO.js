import{$ as e,$t as t,An as n,Bn as r,D as i,Dn as a,E as o,En as s,Fn as c,Ft as l,Hn as u,It as d,Kt as f,Ln as p,Lt as m,Mn as h,Mt as g,Nt as _,O as v,On as y,Rn as b,Rt as x,Sn as S,St as C,Wt as w,Xt as T,an as E,bn as D,ct as O,en as k,fn as A,gn as j,gt as M,i as N,in as P,kn as F,ln as I,lt as L,m as R,nn as z,nt as ee,o as B,on as V,ot as H,pn as U,qt as te,rn as W,sn as G,st as ne,t as K,tn as q,un as J,v as re,vn as ie,vt as Y,wt as ae,xn as oe,yt as se,zn as X}from"./_plugin-vue_export-helper-6BoHutgM.js";import{C as ce,d as le,u as ue}from"./Popover-rSHrE633.js";import{a as de,d as fe,g as pe,i as me,n as Z,p as he,r as ge,t as _e,v as ve}from"./Spin-DDX6xpdg.js";import{n as ye,r as be}from"./get-slot-Dqr9Qs1B.js";import{r as Q,t as $}from"./Select-C00wGq1s.js";import{r as xe,t as Se}from"./Radio-DeGzeAPY.js";import{n as Ce,t as we}from"./Empty-DgOSKDMd.js";import{n as Te,t as Ee}from"./InputNumber-C7JklRGC.js";import{n as De,r as Oe,t as ke}from"./Table-CtjDFC6J.js";import{n as Ae,t as je}from"./Checkbox-CeoQioS5.js";import{t as Me}from"./use-message-CnTmtm1F.js";import{n as Ne,t as Pe}from"./Space-BPbW7dVt.js";import{t as Fe}from"./Switch-DwAiZB0c.js";import{t as Ie}from"./Popconfirm-ihsIe0Uz.js";import{C as Le,N as Re,O as ze,k as Be,t as Ve}from"./index-51VasWR8.js";import{Q as He,S as Ue,i as We,j as Ge,n as Ke,nt as qe,tt as Je,v as Ye,y as Xe}from"./api-Bxs6mn7x.js";import{a as Ze,i as Qe,n as $e,o as et,r as tt,s as nt,t as rt,u as it}from"./archive-C-Oz_1if.js";var at=ue(`.v-x-scroll`,{overflow:`auto`,scrollbarWidth:`none`},[ue(`&::-webkit-scrollbar`,{width:0,height:0})]),ot=G({name:`XScroll`,props:{disabled:Boolean,onScroll:Function},setup(){let e=c(null);function t(e){!(e.currentTarget.offsetWidth<e.currentTarget.scrollWidth)||e.deltaY===0||(e.currentTarget.scrollLeft+=e.deltaY+e.deltaX,e.preventDefault())}let n=C();return at.mount({id:`vueuc/x-scroll`,head:!0,anchorMetaName:le,ssr:n}),Object.assign({selfRef:e,handleWheel:t},{scrollTo(...t){var n;(n=e.value)==null||n.scrollTo(...t)}})},render(){return I(`div`,{ref:`selfRef`,onScroll:this.onScroll,onWheel:this.disabled?void 0:this.handleWheel,class:`v-x-scroll`},this.$slots)}}),st=/\s/;function ct(e){for(var t=e.length;t--&&st.test(e.charAt(t)););return t}var lt=/^\s+/;function ut(e){return e&&e.slice(0,ct(e)+1).replace(lt,``)}var dt=NaN,ft=/^[-+]0x[0-9a-f]+$/i,pt=/^0b[01]+$/i,mt=/^0o[0-7]+$/i,ht=parseInt;function gt(t){if(typeof t==`number`)return t;if(ee(t))return dt;if(e(t)){var n=typeof t.valueOf==`function`?t.valueOf():t;t=e(n)?n+``:n}if(typeof t!=`string`)return t===0?t:+t;t=ut(t);var r=pt.test(t);return r||mt.test(t)?ht(t.slice(2),r?2:8):ft.test(t)?dt:+t}var _t=function(){return H.Date.now()},vt=`Expected a function`,yt=Math.max,bt=Math.min;function xt(t,n,r){var i,a,o,s,c,l,u=0,d=!1,f=!1,p=!0;if(typeof t!=`function`)throw TypeError(vt);n=gt(n)||0,e(r)&&(d=!!r.leading,f=`maxWait`in r,o=f?yt(gt(r.maxWait)||0,n):o,p=`trailing`in r?!!r.trailing:p);function m(e){var n=i,r=a;return i=a=void 0,u=e,s=t.apply(r,n),s}function h(e){return u=e,c=setTimeout(v,n),d?m(e):s}function g(e){var t=e-l,r=e-u,i=n-t;return f?bt(i,o-r):i}function _(e){var t=e-l,r=e-u;return l===void 0||t>=n||t<0||f&&r>=o}function v(){var e=_t();if(_(e))return y(e);c=setTimeout(v,g(e))}function y(e){return c=void 0,p&&i?m(e):(i=a=void 0,s)}function b(){c!==void 0&&clearTimeout(c),u=0,i=l=a=c=void 0}function x(){return c===void 0?s:y(_t())}function S(){var e=_t(),t=_(e);if(i=arguments,a=this,l=e,t){if(c===void 0)return h(l);if(f)return clearTimeout(c),c=setTimeout(v,n),m(l)}return c===void 0&&(c=setTimeout(v,n)),s}return S.cancel=b,S.flush=x,S}var St=`Expected a function`;function Ct(t,n,r){var i=!0,a=!0;if(typeof t!=`function`)throw TypeError(St);return e(r)&&(i=`leading`in r?!!r.leading:i,a=`trailing`in r?!!r.trailing:a),xt(t,n,{leading:i,maxWait:n,trailing:a})}var wt=i({name:`DynamicTags`,common:R,peers:{Input:Le,Button:B,Tag:de,Space:Ne},self(){return{inputWidth:`64px`}}}),Tt=_(`dynamic-tags`,[_(`input`,{minWidth:`var(--n-input-width)`})]),Et=Object.assign(Object.assign(Object.assign({},v.props),me),{size:String,closable:{type:Boolean,default:!0},defaultValue:{type:Array,default:()=>[]},value:Array,inputClass:String,inputStyle:[String,Object],inputProps:Object,max:Number,tagClass:String,tagStyle:[String,Object],renderTag:Function,onCreate:{type:Function,default:e=>e},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]}),Dt=G({name:`DynamicTags`,props:Et,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=L(e),i=k(()=>e.size||r?.value?.DynamicTags?.size||`medium`),{localeRef:a}=Ce(`DynamicTags`),o=ne(e),{mergedDisabledRef:s}=o,l=c(``),u=c(!1),d=c(!0),f=c(null),p=v(`DynamicTags`,`-dynamic-tags`,Tt,wt,e,t),m=c(e.defaultValue),h=b(e,`value`),g=be(h,m),_=k(()=>a.value.add),y=k(()=>xe(i.value)),x=k(()=>s.value||!!e.max&&g.value.length>=e.max);function S(t){let{onChange:n,"onUpdate:value":r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:s}=o;n&&Y(n,t),i&&Y(i,t),r&&Y(r,t),m.value=t,a(),s()}function C(e){let t=g.value.slice(0);t.splice(e,1),S(t)}function w(e){e.key===`Enter`&&T()}function T(t){let n=t??l.value;if(n){let t=g.value.slice(0);t.push(e.onCreate(n)),S(t)}u.value=!1,d.value=!0,l.value=``}function E(){T()}function D(){u.value=!0,U(()=>{var e;(e=f.value)==null||e.focus(),d.value=!1})}let A=k(()=>{let{self:{inputWidth:e}}=p.value;return{"--n-input-width":e}}),j=n?O(`dynamic-tags`,void 0,A,e):void 0;return{mergedClsPrefix:t,inputInstRef:f,localizedAdd:_,inputSize:y,mergedSize:i,inputValue:l,showInput:u,inputForceFocused:d,mergedValue:g,mergedDisabled:s,triggerDisabled:x,handleInputKeyDown:w,handleAddClick:D,handleInputBlur:E,handleCloseClick:C,handleInputConfirm:T,mergedTheme:p,cssVars:n?void 0:A,themeClass:j?.themeClass,onRender:j?.onRender}},render(){let{mergedTheme:e,cssVars:t,mergedClsPrefix:n,onRender:r,renderTag:i}=this;return r?.(),I(Pe,{class:[`${n}-dynamic-tags`,this.themeClass],size:`small`,style:t,theme:e.peers.Space,themeOverrides:e.peerOverrides.Space,itemStyle:`display: flex;`},{default:()=>{let{mergedTheme:e,tagClass:t,tagStyle:r,type:a,round:s,mergedSize:c,color:l,closable:u,mergedDisabled:d,showInput:f,inputValue:p,inputClass:m,inputStyle:h,inputSize:g,inputForceFocused:_,triggerDisabled:v,handleInputKeyDown:y,handleInputBlur:b,handleAddClick:x,handleCloseClick:S,handleInputConfirm:C,$slots:w}=this;return this.mergedValue.map((n,o)=>i?i(n,o):I(ge,{key:o,theme:e.peers.Tag,themeOverrides:e.peerOverrides.Tag,class:t,style:r,type:a,round:s,size:c,color:l,closable:u,disabled:d,onClose:()=>{S(o)}},{default:()=>typeof n==`string`?n:n.label})).concat(f?w.input?w.input({submit:C,deactivate:b}):I(Q,Object.assign({placeholder:``,size:g,style:h,class:m,autosize:!0},this.inputProps,{ref:`inputInstRef`,value:p,onUpdateValue:e=>{this.inputValue=e},theme:e.peers.Input,themeOverrides:e.peerOverrides.Input,onKeydown:y,onBlur:b,internalForceFocus:_})):w.trigger?w.trigger({activate:x,disabled:v}):I(N,{dashed:!0,disabled:v,theme:e.peers.Button,themeOverrides:e.peerOverrides.Button,size:g,onClick:x},{icon:()=>I(o,{clsPrefix:n},{default:()=>I(Te,null)})}))}})}}),Ot=ae(`n-tabs`),kt={tab:[String,Number,Object,Function],name:{type:[String,Number],required:!0},disabled:Boolean,displayDirective:{type:String,default:`if`},closable:{type:Boolean,default:void 0},tabProps:Object,label:[String,Number,Object,Function]},At=G({__TAB_PANE__:!0,name:`TabPane`,alias:[`TabPanel`],props:kt,slots:Object,setup(e){let t=J(Ot,null);return t||se(`tab-pane`,"`n-tab-pane` must be placed inside `n-tabs`."),{style:t.paneStyleRef,class:t.paneClassRef,mergedClsPrefix:t.mergedClsPrefixRef}},render(){return I(`div`,{class:[`${this.mergedClsPrefix}-tab-pane`,this.class],style:this.style},this.$slots)}}),jt=Object.assign({internalLeftPadded:Boolean,internalAddable:Boolean,internalCreatedByPane:Boolean},Be(kt,[`displayDirective`])),Mt=G({__TAB__:!0,inheritAttrs:!1,name:`Tab`,props:jt,setup(e){let{mergedClsPrefixRef:t,valueRef:n,typeRef:r,closableRef:i,tabStyleRef:a,addTabStyleRef:o,tabClassRef:s,addTabClassRef:c,tabChangeIdRef:l,onBeforeLeaveRef:u,triggerRef:d,handleAdd:f,activateTab:p,handleClose:m}=J(Ot);return{trigger:d,mergedClosable:k(()=>{if(e.internalAddable)return!1;let{closable:t}=e;return t===void 0?i.value:t}),style:a,addStyle:o,tabClass:s,addTabClass:c,clsPrefix:t,value:n,type:r,handleClose(t){t.stopPropagation(),!e.disabled&&m(e.name)},activateTab(){if(e.disabled)return;if(e.internalAddable){f();return}let{name:t}=e,r=++l.id;if(t!==n.value){let{value:i}=u;i?Promise.resolve(i(e.name,n.value)).then(e=>{e&&l.id===r&&p(t)}):p(t)}}}},render(){let{internalAddable:e,clsPrefix:t,name:n,disabled:r,label:i,tab:a,value:s,mergedClosable:c,trigger:l,$slots:{default:u}}=this,d=i??a;return I(`div`,{class:`${t}-tabs-tab-wrapper`},this.internalLeftPadded?I(`div`,{class:`${t}-tabs-tab-pad`}):null,I(`div`,Object.assign({key:n,"data-name":n,"data-disabled":r?!0:void 0},A({class:[`${t}-tabs-tab`,s===n&&`${t}-tabs-tab--active`,r&&`${t}-tabs-tab--disabled`,c&&`${t}-tabs-tab--closable`,e&&`${t}-tabs-tab--addable`,e?this.addTabClass:this.tabClass],onClick:l===`click`?this.activateTab:void 0,onMouseenter:l===`hover`?this.activateTab:void 0,style:e?this.addStyle:this.style},this.internalCreatedByPane?this.tabProps||{}:this.$attrs)),I(`span`,{class:`${t}-tabs-tab__label`},e?I(T,null,I(`div`,{class:`${t}-tabs-tab__height-placeholder`},`\xA0`),I(o,{clsPrefix:t},{default:()=>I(Te,null)})):u?u():typeof d==`object`?d:ze(d??n)),c&&this.type===`card`?I(re,{clsPrefix:t,class:`${t}-tabs-tab__close`,onClick:this.handleClose,disabled:r}):null))}}),Nt=_(`tabs`,`
 box-sizing: border-box;
 width: 100%;
 display: flex;
 flex-direction: column;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
`,[d(`segment-type`,[_(`tabs-rail`,[g(`&.transition-disabled`,[_(`tabs-capsule`,`
 transition: none;
 `)])])]),d(`top`,[_(`tab-pane`,`
 padding: var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left);
 `)]),d(`left`,[_(`tab-pane`,`
 padding: var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left) var(--n-pane-padding-top);
 `)]),d(`left, right`,`
 flex-direction: row;
 `,[_(`tabs-bar`,`
 width: 2px;
 right: 0;
 transition:
 top .2s var(--n-bezier),
 max-height .2s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `),_(`tabs-tab`,`
 padding: var(--n-tab-padding-vertical); 
 `)]),d(`right`,`
 flex-direction: row-reverse;
 `,[_(`tab-pane`,`
 padding: var(--n-pane-padding-left) var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom);
 `),_(`tabs-bar`,`
 left: 0;
 `)]),d(`bottom`,`
 flex-direction: column-reverse;
 justify-content: flex-end;
 `,[_(`tab-pane`,`
 padding: var(--n-pane-padding-bottom) var(--n-pane-padding-right) var(--n-pane-padding-top) var(--n-pane-padding-left);
 `),_(`tabs-bar`,`
 top: 0;
 `)]),_(`tabs-rail`,`
 position: relative;
 padding: 3px;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 background-color: var(--n-color-segment);
 transition: background-color .3s var(--n-bezier);
 display: flex;
 align-items: center;
 `,[_(`tabs-capsule`,`
 border-radius: var(--n-tab-border-radius);
 position: absolute;
 pointer-events: none;
 background-color: var(--n-tab-color-segment);
 box-shadow: 0 1px 3px 0 rgba(0, 0, 0, .08);
 transition: transform 0.3s var(--n-bezier);
 `),_(`tabs-tab-wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[_(`tabs-tab`,`
 overflow: hidden;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[d(`active`,`
 font-weight: var(--n-font-weight-strong);
 color: var(--n-tab-text-color-active);
 `),g(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])])]),d(`flex`,[_(`tabs-nav`,`
 width: 100%;
 position: relative;
 `,[_(`tabs-wrapper`,`
 width: 100%;
 `,[_(`tabs-tab`,`
 margin-right: 0;
 `)])])]),_(`tabs-nav`,`
 box-sizing: border-box;
 line-height: 1.5;
 display: flex;
 transition: border-color .3s var(--n-bezier);
 `,[l(`prefix, suffix`,`
 display: flex;
 align-items: center;
 `),l(`prefix`,`padding-right: 16px;`),l(`suffix`,`padding-left: 16px;`)]),d(`top, bottom`,[g(`>`,[_(`tabs-nav`,[_(`tabs-nav-scroll-wrapper`,[g(`&::before`,`
 top: 0;
 bottom: 0;
 left: 0;
 width: 20px;
 `),g(`&::after`,`
 top: 0;
 bottom: 0;
 right: 0;
 width: 20px;
 `),d(`shadow-start`,[g(`&::before`,`
 box-shadow: inset 10px 0 8px -8px rgba(0, 0, 0, .12);
 `)]),d(`shadow-end`,[g(`&::after`,`
 box-shadow: inset -10px 0 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),d(`left, right`,[_(`tabs-nav-scroll-content`,`
 flex-direction: column;
 `),g(`>`,[_(`tabs-nav`,[_(`tabs-nav-scroll-wrapper`,[g(`&::before`,`
 top: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),g(`&::after`,`
 bottom: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),d(`shadow-start`,[g(`&::before`,`
 box-shadow: inset 0 10px 8px -8px rgba(0, 0, 0, .12);
 `)]),d(`shadow-end`,[g(`&::after`,`
 box-shadow: inset 0 -10px 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),_(`tabs-nav-scroll-wrapper`,`
 flex: 1;
 position: relative;
 overflow: hidden;
 `,[_(`tabs-nav-y-scroll`,`
 height: 100%;
 width: 100%;
 overflow-y: auto; 
 scrollbar-width: none;
 `,[g(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `)]),g(`&::before, &::after`,`
 transition: box-shadow .3s var(--n-bezier);
 pointer-events: none;
 content: "";
 position: absolute;
 z-index: 1;
 `)]),_(`tabs-nav-scroll-content`,`
 display: flex;
 position: relative;
 min-width: 100%;
 min-height: 100%;
 width: fit-content;
 box-sizing: border-box;
 `),_(`tabs-wrapper`,`
 display: inline-flex;
 flex-wrap: nowrap;
 position: relative;
 `),_(`tabs-tab-wrapper`,`
 display: flex;
 flex-wrap: nowrap;
 flex-shrink: 0;
 flex-grow: 0;
 `),_(`tabs-tab`,`
 cursor: pointer;
 white-space: nowrap;
 flex-wrap: nowrap;
 display: inline-flex;
 align-items: center;
 color: var(--n-tab-text-color);
 font-size: var(--n-tab-font-size);
 background-clip: padding-box;
 padding: var(--n-tab-padding);
 transition:
 box-shadow .3s var(--n-bezier),
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[d(`disabled`,{cursor:`not-allowed`}),l(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),l(`label`,`
 display: flex;
 align-items: center;
 z-index: 1;
 `)]),_(`tabs-bar`,`
 position: absolute;
 bottom: 0;
 height: 2px;
 border-radius: 1px;
 background-color: var(--n-bar-color);
 transition:
 left .2s var(--n-bezier),
 max-width .2s var(--n-bezier),
 opacity .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `,[g(`&.transition-disabled`,`
 transition: none;
 `),d(`disabled`,`
 background-color: var(--n-tab-text-color-disabled)
 `)]),_(`tabs-pane-wrapper`,`
 position: relative;
 overflow: hidden;
 transition: max-height .2s var(--n-bezier);
 `),_(`tab-pane`,`
 color: var(--n-pane-text-color);
 width: 100%;
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 opacity .2s var(--n-bezier);
 left: 0;
 right: 0;
 top: 0;
 `,[g(`&.next-transition-leave-active, &.prev-transition-leave-active, &.next-transition-enter-active, &.prev-transition-enter-active`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 transform .2s var(--n-bezier),
 opacity .2s var(--n-bezier);
 `),g(`&.next-transition-leave-active, &.prev-transition-leave-active`,`
 position: absolute;
 `),g(`&.next-transition-enter-from, &.prev-transition-leave-to`,`
 transform: translateX(32px);
 opacity: 0;
 `),g(`&.next-transition-leave-to, &.prev-transition-enter-from`,`
 transform: translateX(-32px);
 opacity: 0;
 `),g(`&.next-transition-leave-from, &.next-transition-enter-to, &.prev-transition-leave-from, &.prev-transition-enter-to`,`
 transform: translateX(0);
 opacity: 1;
 `)]),_(`tabs-tab-pad`,`
 box-sizing: border-box;
 width: var(--n-tab-gap);
 flex-grow: 0;
 flex-shrink: 0;
 `),d(`line-type, bar-type`,[_(`tabs-tab`,`
 font-weight: var(--n-tab-font-weight);
 box-sizing: border-box;
 vertical-align: bottom;
 `,[g(`&:hover`,{color:`var(--n-tab-text-color-hover)`}),d(`active`,`
 color: var(--n-tab-text-color-active);
 font-weight: var(--n-tab-font-weight-active);
 `),d(`disabled`,{color:`var(--n-tab-text-color-disabled)`})])]),_(`tabs-nav`,[d(`line-type`,[d(`top`,[l(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 bottom: -1px;
 `)]),d(`left`,[l(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 right: -1px;
 `)]),d(`right`,[l(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 left: -1px;
 `)]),d(`bottom`,[l(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 top: -1px;
 `)]),l(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),_(`tabs-nav-scroll-content`,`
 transition: border-color .3s var(--n-bezier);
 `),_(`tabs-bar`,`
 border-radius: 0;
 `)]),d(`card-type`,[l(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),_(`tabs-pad`,`
 flex-grow: 1;
 transition: border-color .3s var(--n-bezier);
 `),_(`tabs-tab-pad`,`
 transition: border-color .3s var(--n-bezier);
 `),_(`tabs-tab`,`
 font-weight: var(--n-tab-font-weight);
 border: 1px solid var(--n-tab-border-color);
 background-color: var(--n-tab-color);
 box-sizing: border-box;
 position: relative;
 vertical-align: bottom;
 display: flex;
 justify-content: space-between;
 font-size: var(--n-tab-font-size);
 color: var(--n-tab-text-color);
 `,[d(`addable`,`
 padding-left: 8px;
 padding-right: 8px;
 font-size: 16px;
 justify-content: center;
 `,[l(`height-placeholder`,`
 width: 0;
 font-size: var(--n-tab-font-size);
 `),m(`disabled`,[g(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])]),d(`closable`,`padding-right: 8px;`),d(`active`,`
 background-color: #0000;
 font-weight: var(--n-tab-font-weight-active);
 color: var(--n-tab-text-color-active);
 `),d(`disabled`,`color: var(--n-tab-text-color-disabled);`)])]),d(`left, right`,`
 flex-direction: column; 
 `,[l(`prefix, suffix`,`
 padding: var(--n-tab-padding-vertical);
 `),_(`tabs-wrapper`,`
 flex-direction: column;
 `),_(`tabs-tab-wrapper`,`
 flex-direction: column;
 `,[_(`tabs-tab-pad`,`
 height: var(--n-tab-gap-vertical);
 width: 100%;
 `)])]),d(`top`,[d(`card-type`,[_(`tabs-scroll-padding`,`border-bottom: 1px solid var(--n-tab-border-color);`),l(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-top-right-radius: var(--n-tab-border-radius);
 `,[d(`active`,`
 border-bottom: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `)])]),d(`left`,[d(`card-type`,[_(`tabs-scroll-padding`,`border-right: 1px solid var(--n-tab-border-color);`),l(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-bottom-left-radius: var(--n-tab-border-radius);
 `,[d(`active`,`
 border-right: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `)])]),d(`right`,[d(`card-type`,[_(`tabs-scroll-padding`,`border-left: 1px solid var(--n-tab-border-color);`),l(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-top-right-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[d(`active`,`
 border-left: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `)])]),d(`bottom`,[d(`card-type`,[_(`tabs-scroll-padding`,`border-top: 1px solid var(--n-tab-border-color);`),l(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-bottom-left-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[d(`active`,`
 border-top: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `)])])])]),Pt=Ct,Ft=Object.assign(Object.assign({},v.props),{value:[String,Number],defaultValue:[String,Number],trigger:{type:String,default:`click`},type:{type:String,default:`bar`},closable:Boolean,justifyContent:String,size:String,placement:{type:String,default:`top`},tabStyle:[String,Object],tabClass:String,addTabStyle:[String,Object],addTabClass:String,barWidth:Number,paneClass:String,paneStyle:[String,Object],paneWrapperClass:String,paneWrapperStyle:[String,Object],addable:[Boolean,Object],tabsPadding:{type:Number,default:0},animated:Boolean,onBeforeLeave:Function,onAdd:Function,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onClose:[Function,Array],labelSize:String,activeName:[String,Number],onActiveNameChange:[Function,Array]}),It=G({name:`Tabs`,props:Ft,slots:Object,setup(e,{slots:t}){let{mergedClsPrefixRef:n,inlineThemeDisabled:r,mergedComponentPropsRef:i}=L(e),o=v(`Tabs`,`-tabs`,Nt,Ve,e,n),l=c(null),u=c(null),d=c(null),f=c(null),p=c(null),m=c(null),h=c(!0),g=c(!0),_=he(e,[`labelSize`,`size`]),y=k(()=>_.value?_.value:i?.value?.Tabs?.size||`medium`),S=he(e,[`activeName`,`value`]),C=c(S.value??e.defaultValue??(t.default?ye(t.default())[0]?.props?.name:null)),w=be(S,C),T={id:0},E=k(()=>{if(!(!e.justifyContent||e.type===`card`))return{display:`flex`,justifyContent:e.justifyContent}});s(w,()=>{T.id=0,N(),P()});function D(){let{value:e}=w;return e===null?null:l.value?.querySelector(`[data-name="${e}"]`)}function A(t){if(e.type===`card`)return;let{value:r}=u;if(!r)return;let i=r.style.opacity===`0`;if(t){let a=`${n.value}-tabs-bar--disabled`,{barWidth:o,placement:s}=e;if(t.dataset.disabled===`true`?r.classList.add(a):r.classList.remove(a),[`top`,`bottom`].includes(s)){if(M([`top`,`maxHeight`,`height`]),typeof o==`number`&&t.offsetWidth>=o){let e=Math.floor((t.offsetWidth-o)/2)+t.offsetLeft;r.style.left=`${e}px`,r.style.maxWidth=`${o}px`}else r.style.left=`${t.offsetLeft}px`,r.style.maxWidth=`${t.offsetWidth}px`;r.style.width=`8192px`,i&&(r.style.transition=`none`),r.offsetWidth,i&&(r.style.transition=``,r.style.opacity=`1`)}else{if(M([`left`,`maxWidth`,`width`]),typeof o==`number`&&t.offsetHeight>=o){let e=Math.floor((t.offsetHeight-o)/2)+t.offsetTop;r.style.top=`${e}px`,r.style.maxHeight=`${o}px`}else r.style.top=`${t.offsetTop}px`,r.style.maxHeight=`${t.offsetHeight}px`;r.style.height=`8192px`,i&&(r.style.transition=`none`),r.offsetHeight,i&&(r.style.transition=``,r.style.opacity=`1`)}}}function j(){if(e.type===`card`)return;let{value:t}=u;t&&(t.style.opacity=`0`)}function M(e){let{value:t}=u;if(t)for(let n of e)t.style[n]=``}function N(){if(e.type===`card`)return;let t=D();t?A(t):j()}function P(){let e=p.value?.$el;if(!e)return;let t=D();if(!t)return;let{scrollLeft:n,offsetWidth:r}=e,{offsetLeft:i,offsetWidth:a}=t;n>i?e.scrollTo({top:0,left:i,behavior:`smooth`}):i+a>n+r&&e.scrollTo({top:0,left:i+a-r,behavior:`smooth`})}let F=c(null),I=0,R=null;function z(e){let t=F.value;if(t){I=e.getBoundingClientRect().height;let n=`${I}px`,r=()=>{t.style.height=n,t.style.maxHeight=n};R?(r(),R(),R=null):R=r}}function ee(e){let t=F.value;if(t){let n=e.getBoundingClientRect().height,r=()=>{document.body.offsetHeight,t.style.maxHeight=`${n}px`,t.style.height=`${Math.max(I,n)}px`};R?(R(),R=null,r()):R=r}}function B(){let t=F.value;if(t){t.style.maxHeight=``,t.style.height=``;let{paneWrapperStyle:n}=e;if(typeof n==`string`)t.style.cssText=n;else if(n){let{maxHeight:e,height:r}=n;e!==void 0&&(t.style.maxHeight=e),r!==void 0&&(t.style.height=r)}}}let V={value:[]},H=c(`next`);function te(e){let t=w.value,n=`next`;for(let r of V.value){if(r===t)break;if(r===e){n=`prev`;break}}H.value=n,W(e)}function W(t){let{onActiveNameChange:n,onUpdateValue:r,"onUpdate:value":i}=e;n&&Y(n,t),r&&Y(r,t),i&&Y(i,t),C.value=t}function G(t){let{onClose:n}=e;n&&Y(n,t)}let ne=!0;function K(){let{value:e}=u;if(!e)return;ne||=!1;let t=`transition-disabled`;e.classList.add(t),N(),e.classList.remove(t)}let q=c(null);function J({transitionDisabled:e}){let t=l.value;if(!t)return;e&&t.classList.add(`transition-disabled`);let n=D();n&&q.value&&(q.value.style.width=`${n.offsetWidth}px`,q.value.style.height=`${n.offsetHeight}px`,q.value.style.transform=`translateX(${n.offsetLeft-pe(getComputedStyle(t).paddingLeft)}px)`,e&&q.value.offsetWidth),e&&t.classList.remove(`transition-disabled`)}s([w],()=>{e.type===`segment`&&U(()=>{J({transitionDisabled:!1})})}),ie(()=>{e.type===`segment`&&J({transitionDisabled:!0})});let re=0;function ae(t){if(t.contentRect.width===0&&t.contentRect.height===0||re===t.contentRect.width)return;re=t.contentRect.width;let{type:n}=e;if((n===`line`||n===`bar`)&&(ne||e.justifyContent?.startsWith(`space`))&&K(),n!==`segment`){let{placement:t}=e;fe((t===`top`||t===`bottom`?p.value?.$el:m.value)||null)}}let se=Pt(ae,64);s([()=>e.justifyContent,()=>e.size],()=>{U(()=>{let{type:t}=e;(t===`line`||t===`bar`)&&K()})});let X=c(!1);function le(t){let{target:n,contentRect:{width:r,height:i}}=t,a=n.parentElement.parentElement.offsetWidth,o=n.parentElement.parentElement.offsetHeight,{placement:s}=e;if(!X.value)s===`top`||s===`bottom`?a<r&&(X.value=!0):o<i&&(X.value=!0);else{let{value:e}=f;if(!e)return;s===`top`||s===`bottom`?a-r>e.$el.offsetWidth&&(X.value=!1):o-i>e.$el.offsetHeight&&(X.value=!1)}fe(p.value?.$el||null)}let ue=Pt(le,64);function de(){let{onAdd:t}=e;t&&t(),U(()=>{let e=D(),{value:t}=p;!e||!t||t.scrollTo({left:e.offsetLeft,top:0,behavior:`smooth`})})}function fe(t){if(!t)return;let{placement:n}=e;if(n===`top`||n===`bottom`){let{scrollLeft:e,scrollWidth:n,offsetWidth:r}=t;h.value=e<=0,g.value=e+r>=n}else{let{scrollTop:e,scrollHeight:n,offsetHeight:r}=t;h.value=e<=0,g.value=e+r>=n}}let me=Pt(e=>{fe(e.target)},64);oe(Ot,{triggerRef:b(e,`trigger`),tabStyleRef:b(e,`tabStyle`),tabClassRef:b(e,`tabClass`),addTabStyleRef:b(e,`addTabStyle`),addTabClassRef:b(e,`addTabClass`),paneClassRef:b(e,`paneClass`),paneStyleRef:b(e,`paneStyle`),mergedClsPrefixRef:n,typeRef:b(e,`type`),closableRef:b(e,`closable`),valueRef:w,tabChangeIdRef:T,onBeforeLeaveRef:b(e,`onBeforeLeave`),activateTab:te,handleClose:G,handleAdd:de}),ce(()=>{N(),P()}),a(()=>{let{value:e}=d;if(!e)return;let{value:t}=n,r=`${t}-tabs-nav-scroll-wrapper--shadow-start`,i=`${t}-tabs-nav-scroll-wrapper--shadow-end`;h.value?e.classList.remove(r):e.classList.add(r),g.value?e.classList.remove(i):e.classList.add(i)});let Z={syncBarPosition:()=>{N()}},ge=()=>{J({transitionDisabled:!0})},_e=k(()=>{let{value:t}=y,{type:n}=e,r=`${t}${{card:`Card`,bar:`Bar`,line:`Line`,segment:`Segment`}[n]}`,{self:{barColor:i,closeIconColor:a,closeIconColorHover:s,closeIconColorPressed:c,tabColor:l,tabBorderColor:u,paneTextColor:d,tabFontWeight:f,tabBorderRadius:p,tabFontWeightActive:m,colorSegment:h,fontWeightStrong:g,tabColorSegment:_,closeSize:v,closeIconSize:b,closeColorHover:S,closeColorPressed:C,closeBorderRadius:w,[x(`panePadding`,t)]:T,[x(`tabPadding`,r)]:E,[x(`tabPaddingVertical`,r)]:D,[x(`tabGap`,r)]:O,[x(`tabGap`,`${r}Vertical`)]:k,[x(`tabTextColor`,n)]:A,[x(`tabTextColorActive`,n)]:j,[x(`tabTextColorHover`,n)]:M,[x(`tabTextColorDisabled`,n)]:N,[x(`tabFontSize`,t)]:P},common:{cubicBezierEaseInOut:F}}=o.value;return{"--n-bezier":F,"--n-color-segment":h,"--n-bar-color":i,"--n-tab-font-size":P,"--n-tab-text-color":A,"--n-tab-text-color-active":j,"--n-tab-text-color-disabled":N,"--n-tab-text-color-hover":M,"--n-pane-text-color":d,"--n-tab-border-color":u,"--n-tab-border-radius":p,"--n-close-size":v,"--n-close-icon-size":b,"--n-close-color-hover":S,"--n-close-color-pressed":C,"--n-close-border-radius":w,"--n-close-icon-color":a,"--n-close-icon-color-hover":s,"--n-close-icon-color-pressed":c,"--n-tab-color":l,"--n-tab-font-weight":f,"--n-tab-font-weight-active":m,"--n-tab-padding":E,"--n-tab-padding-vertical":D,"--n-tab-gap":O,"--n-tab-gap-vertical":k,"--n-pane-padding-left":ve(T,`left`),"--n-pane-padding-right":ve(T,`right`),"--n-pane-padding-top":ve(T,`top`),"--n-pane-padding-bottom":ve(T,`bottom`),"--n-font-weight-strong":g,"--n-tab-color-segment":_}}),Q=r?O(`tabs`,k(()=>`${y.value[0]}${e.type[0]}`),_e,e):void 0;return Object.assign({mergedClsPrefix:n,mergedValue:w,renderedNames:new Set,segmentCapsuleElRef:q,tabsPaneWrapperRef:F,tabsElRef:l,barElRef:u,addTabInstRef:f,xScrollInstRef:p,scrollWrapperElRef:d,addTabFixed:X,tabWrapperStyle:E,handleNavResize:se,mergedSize:y,handleScroll:me,handleTabsResize:ue,cssVars:r?void 0:_e,themeClass:Q?.themeClass,animationDirection:H,renderNameListRef:V,yScrollElRef:m,handleSegmentResize:ge,onAnimationBeforeLeave:z,onAnimationEnter:ee,onAnimationAfterEnter:B,onRender:Q?.onRender},Z)},render(){let{mergedClsPrefix:e,type:t,placement:n,addTabFixed:r,addable:i,mergedSize:a,renderNameListRef:o,onRender:s,paneWrapperClass:c,paneWrapperStyle:l,$slots:{default:u,prefix:d,suffix:f}}=this;s?.();let p=u?ye(u()).filter(e=>e.type.__TAB_PANE__===!0):[],m=u?ye(u()).filter(e=>e.type.__TAB__===!0):[],h=!m.length,g=t===`card`,_=t===`segment`,v=!g&&!_&&this.justifyContent;o.value=[];let y=()=>{let t=I(`div`,{style:this.tabWrapperStyle,class:`${e}-tabs-wrapper`},v?null:I(`div`,{class:`${e}-tabs-scroll-padding`,style:n===`top`||n===`bottom`?{width:`${this.tabsPadding}px`}:{height:`${this.tabsPadding}px`}}),h?p.map((e,t)=>(o.value.push(e.props.name),Bt(I(Mt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0&&(!v||v===`center`||v===`start`||v===`end`)}),e.children?{default:e.children.tab}:void 0)))):m.map((e,t)=>(o.value.push(e.props.name),Bt(t!==0&&!v?zt(e):e))),!r&&i&&g?Rt(i,(h?p.length:m.length)!==0):null,v?null:I(`div`,{class:`${e}-tabs-scroll-padding`,style:{width:`${this.tabsPadding}px`}}));return I(`div`,{ref:`tabsElRef`,class:`${e}-tabs-nav-scroll-content`},g&&i?I(fe,{onResize:this.handleTabsResize},{default:()=>t}):t,g?I(`div`,{class:`${e}-tabs-pad`}):null,g?null:I(`div`,{ref:`barElRef`,class:`${e}-tabs-bar`}))},b=_?`top`:n;return I(`div`,{class:[`${e}-tabs`,this.themeClass,`${e}-tabs--${t}-type`,`${e}-tabs--${a}-size`,v&&`${e}-tabs--flex`,`${e}-tabs--${b}`],style:this.cssVars},I(`div`,{class:[`${e}-tabs-nav--${t}-type`,`${e}-tabs-nav--${b}`,`${e}-tabs-nav`]},M(d,t=>t&&I(`div`,{class:`${e}-tabs-nav__prefix`},t)),_?I(fe,{onResize:this.handleSegmentResize},{default:()=>I(`div`,{class:`${e}-tabs-rail`,ref:`tabsElRef`},I(`div`,{class:`${e}-tabs-capsule`,ref:`segmentCapsuleElRef`},I(`div`,{class:`${e}-tabs-wrapper`},I(`div`,{class:`${e}-tabs-tab`}))),h?p.map((e,t)=>(o.value.push(e.props.name),I(Mt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0}),e.children?{default:e.children.tab}:void 0))):m.map((e,t)=>(o.value.push(e.props.name),t===0?e:zt(e))))}):I(fe,{onResize:this.handleNavResize},{default:()=>I(`div`,{class:`${e}-tabs-nav-scroll-wrapper`,ref:`scrollWrapperElRef`},[`top`,`bottom`].includes(b)?I(ot,{ref:`xScrollInstRef`,onScroll:this.handleScroll},{default:y}):I(`div`,{class:`${e}-tabs-nav-y-scroll`,onScroll:this.handleScroll,ref:`yScrollElRef`},y()))}),r&&i&&g?Rt(i,!0):null,M(f,t=>t&&I(`div`,{class:`${e}-tabs-nav__suffix`},t))),h&&(this.animated&&(b===`top`||b===`bottom`)?I(`div`,{ref:`tabsPaneWrapperRef`,style:l,class:[`${e}-tabs-pane-wrapper`,c]},Lt(p,this.mergedValue,this.renderedNames,this.onAnimationBeforeLeave,this.onAnimationEnter,this.onAnimationAfterEnter,this.animationDirection)):Lt(p,this.mergedValue,this.renderedNames)))}});function Lt(e,t,n,r,i,a,o){let s=[];return e.forEach(e=>{let{name:r,displayDirective:i,"display-directive":a}=e.props,o=e=>i===e||a===e,c=t===r;if(e.key!==void 0&&(e.key=r),c||o(`show`)||o(`show:lazy`)&&n.has(r)){n.has(r)||n.add(r);let t=!o(`if`);s.push(t?F(e,[[f,c]]):e)}}),o?I(w,{name:`${o}-transition`,onBeforeLeave:r,onEnter:i,onAfterEnter:a},{default:()=>s}):s}function Rt(e,t){return I(Mt,{ref:`addTabInstRef`,key:`__addable`,name:`__addable`,internalCreatedByPane:!0,internalAddable:!0,internalLeftPadded:t,disabled:typeof e==`object`&&e.disabled})}function zt(e){let n=t(e);return n.props?n.props.internalLeftPadded=!0:n.props={internalLeftPadded:!0},n}function Bt(e){return Array.isArray(e.dynamicProps)?e.dynamicProps.includes(`internalLeftPadded`)||e.dynamicProps.push(`internalLeftPadded`):e.dynamicProps=[`internalLeftPadded`],e}var Vt={key:0,class:`rag-muted`},Ht={key:2,class:`rag-muted`},Ut=K(G({__name:`AdminLifecycle`,props:{disabled:{type:Boolean}},setup(e){let t=e,n=c(),r=c(``),i=c(!1),a=c(``),o=Me(),s=k(()=>n.value?.mode===`trusted_local`&&n.value.available),l=k(()=>!!n.value?.available&&(s.value||!!r.value.trim())),d=k(()=>t.disabled||i.value||!l.value);Ye().then(e=>{n.value=e}).catch(e=>{a.value=e.message}),h(()=>{r.value=``});async function f(e){if(!d.value){i.value=!0;try{let t=await Ke(e,r.value,n.value);if(!t.ok||t.action!==e)throw Error(`服务响应不符合预期`);o.success(`已发送`+(e===`restart`?`重启`:`关闭`)+`请求；服务断开后请检查运行状态。`),r.value=``}catch(e){o.error(`管理请求未确认：`+e.message)}finally{i.value=!1}}}return(t,o)=>(D(),z(X(Oe),{class:`lifecycle`,"default-expanded-names":[]},{default:y(()=>[V(X(De),{title:`高级管理 · 服务生命周期`,name:`lifecycle`},{default:y(()=>[a.value||n.value&&!n.value.available?(D(),z(X(Z),{key:0,type:`warning`},{default:y(()=>[E(u(a.value||`管理权限不可用，请检查部署配置。`),1)]),_:1})):(D(),z(X(Pe),{key:1,vertical:``},{default:y(()=>[s.value?(D(),P(`span`,Vt,`可信自用`)):n.value?.mode===`token`?(D(),z(X(Q),{key:1,value:r.value,"onUpdate:value":o[0]||=e=>r.value=e,placeholder:`ADMIN_TOKEN`,type:`password`,"show-password-on":`click`,clearable:``,"input-props":{autocomplete:`off`,"aria-label":`服务管理令牌`}},null,8,[`value`])):W(``,!0),e.disabled?(D(),P(`span`,Ht,`请先保存或撤销未保存的配置。`)):W(``,!0),V(X(Pe),{align:`center`,wrap:``},{default:y(()=>[V(X(Ie),{onPositiveClick:o[1]||=e=>f(`restart`)},{trigger:y(()=>[V(X(N),{secondary:``,disabled:d.value,loading:i.value},{default:y(()=>[...o[3]||=[E(`重启后端`,-1)]]),_:1},8,[`disabled`,`loading`])]),default:y(()=>[o[4]||=E(` 正在使用的 MCP 与 Web 请求将中断，确认重启？ `,-1)]),_:1}),V(X(Ie),{onPositiveClick:o[2]||=e=>f(`shutdown`)},{trigger:y(()=>[V(X(N),{secondary:``,type:`error`,disabled:d.value,loading:i.value},{default:y(()=>[...o[5]||=[E(`请求关闭后端`,-1)]]),_:1},8,[`disabled`,`loading`])]),default:y(()=>[o[6]||=E(` 所有请求将中断；容器的自动重启策略仍可能拉起服务。确认关闭？ `,-1)]),_:1})]),_:1})]),_:1}))]),_:1})]),_:1}))}}),[[`__scopeId`,`data-v-54b710aa`]]);function Wt(){let e=c(``),t=p(),n=p(),r=c(),i=c(``),a=c(``),o=c(``),l=k(()=>n.value&&JSON.stringify(rt(n.value.rules))),u=k(()=>l.value!==JSON.stringify(r.value)),d=c(null),f=c([]),m=c([]),h=c(``);s(h,()=>{m.value=[]},{flush:`sync`});let g=p(),_=k(()=>{let e=n.value?.rules;if(!(u.value||!e||!d.value||!(f.value.length||m.value.length))&&!(!e.locations.some(e=>e.id===d.value)||!f.value.every(t=>e.categories.some(e=>e.id===t))))return{location:d.value,ids:[...f.value],catalogs:m.value.map(Number),provider:h.value||void 0}});s(_,()=>{g.value=void 0},{flush:`sync`});function v(){r.value=n.value&&rt(n.value.rules),d.value=null,f.value=[],m.value=[],a.value=o.value=``}function y(){i.value||u.value||(e.value=``,n.value=void 0,v())}async function b(s){if(!(i.value||(s===`load`?u.value:!u.value))){i.value=s,o.value=a.value=``;try{let i=s===`load`?await Xe(e.value,void 0,t.value):await Je(e.value,$e(r.value,n.value.roots),t.value);n.value=Qe(i),v(),s===`save`&&(o.value=`已保存归档规则`)}catch(e){a.value=e.message}finally{i.value=``}}}async function x(n){let r=_.value;if(!(i.value||!r||!n&&!g.value?.directories.length)){i.value=n?`preview`:`create`,a.value=o.value=``,g.value=void 0;try{let i=await We(e.value,r.location,r.ids,n,r.catalogs,r.provider,t.value);if(_.value!==r)return;if(i.directories.some(e=>!nt(e)))throw Error(`未收到有效的相对目录，请检查服务端配置`);n?g.value=i:o.value=`已创建 ${i.created} 个目录`}catch(e){_.value===r&&(a.value=e.message)}finally{i.value=``}}}return{token:e,adminAccess:t,config:n,draft:r,busy:i,dirty:u,error:a,notice:o,apply:b,revert:v,close:y,location:d,categoryIds:f,catalogIds:m,catalogProvider:h,selection:_,directories:g,prepare:x}}var Gt={class:`archive`,"aria-label":`手册归档`},Kt={class:`access`},qt={key:2,class:`rag-muted`},Jt={key:3,class:`rag-muted`},Yt=[`inert`],Xt={class:`options`},Zt={class:`toggle`},Qt={class:`toggle`},$t={class:`layout`},en={key:0},tn={id:`archive-manufacturers`},nn=[`value`],rn={class:`scroll`},an={key:0},on={key:0,class:`scroll`},sn={key:0,class:`scroll`},cn={key:0,class:`scroll`},ln={key:0},un={key:0},dn={key:4},fn={class:`paths`,role:`status`},pn={key:6},mn={class:`status`},hn={key:1,class:`save-bar`},gn={role:`status`},_n=K(G({__name:`ArchiveSettings`,emits:[`dirty`],setup(e,{emit:t}){let r=t,{token:i,adminAccess:a,config:o,draft:l,busy:d,dirty:f,error:p,notice:m,apply:h,close:g,revert:_,location:v,categoryIds:b,catalogIds:x,catalogProvider:C,selection:w,directories:O,prepare:A}=Wt(),j=c([]),M=k(()=>a.value?.mode===`trusted_local`&&a.value.available),F=k(()=>!!a.value?.available&&(M.value||!!i.value.trim())),I=k(()=>j.value.map(({name:e})=>({label:e,value:e}))),L=k(()=>j.value.filter(e=>e.enabled&&e.capabilities?.includes(`catalogs`)).map(({name:e})=>({label:e,value:e}))),{match:R,options:ee,cursor:B,loading:H,error:U,load:G}=it(()=>C.value);ie(async()=>{try{a.value=await Ye(),M.value&&await h(`load`)}catch(e){p.value=`未能加载管理权限：`+e.message}try{j.value=(await Ge()).providers,C.value=L.value[0]?.value??``}catch(e){p.value=`未能加载数据源列表：`+e.message}}),s(f,e=>r(`dirty`,e),{flush:`sync`});let ne=k(()=>o.value?.roots.map(e=>({label:e,value:e}))??[]),K=k(()=>o.value?Ze(o.value.rules):[]),J=k(()=>o.value?tt(o.value.rules):[]),re=k(()=>[`一级分类`,l.value?.second_level&&`二级分类`,l.value?.by_manufacturer&&`厂家`,`手册.pdf`].filter(Boolean).join(` / `)),Y=[{label:`原厂`,value:`original`},{label:`首发时归属`,value:`historical`},{label:`当前归属`,value:`current`}],ae=[{label:`商品编号`,value:`product_id`},{label:`型号`,value:`model_no`},{label:`文件`,value:`file`}];function oe(){l.value?.locations.push({id:et(`loc`),root:`default`,path:``})}function se(){l.value?.categories.push({id:et(`cat`),primary:``,secondary:``,catalog_ids:``,catalog_provider:C.value||void 0})}return(e,t)=>(D(),P(`section`,Gt,[q(`div`,Kt,[t[22]||=q(`div`,null,[q(`h3`,null,`手册归档`),q(`p`,null,`目录规则只影响新导入，厂家别名和归属修正也可用于查找旧手册。`)],-1),V(X(Pe),{align:`center`,size:`small`},{default:y(()=>[!X(o)&&X(a)?.mode===`token`&&X(a).available?(D(),z(X(Q),{key:0,value:X(i),"onUpdate:value":t[0]||=e=>n(i)?i.value=e:null,type:`password`,"show-password-on":`click`,disabled:!!X(d),placeholder:`ADMIN_TOKEN`,"input-props":{autocomplete:`off`,"aria-label":`归档管理令牌`},onKeyup:t[1]||=te(e=>X(h)(`load`),[`enter`])},null,8,[`value`,`disabled`])):W(``,!0),V(X(N),{type:X(o)?`default`:`primary`,loading:X(d)===`load`,disabled:X(f)||!!X(d)||!F.value,onClick:t[2]||=e=>X(h)(`load`)},{default:y(()=>[E(u(X(o)?`重新加载`:`加载归档规则`),1)]),_:1},8,[`type`,`loading`,`disabled`]),X(o)&&!M.value?(D(),z(X(N),{key:1,disabled:X(f)||!!X(d),onClick:X(g)},{default:y(()=>[...t[21]||=[E(`清除令牌`,-1)]]),_:1},8,[`disabled`,`onClick`])):W(``,!0),M.value?(D(),P(`span`,qt,`可信自用`)):X(a)&&!X(a).available?(D(),P(`span`,Jt,`管理权限未配置`)):W(``,!0)]),_:1})]),X(l)&&X(o)?(D(),P(`div`,{key:0,inert:!!X(d)},[q(`div`,Xt,[q(`label`,null,[t[23]||=E(`分类来源 `,-1),V(X($),{value:X(l).classification,"onUpdate:value":t[3]||=e=>X(l).classification=e,"aria-label":`分类来源`,options:[{label:`来源分类（兼容旧值）`,value:`lcsc`},{label:`来源分类`,value:`provider`},{label:`预设分类`,value:`preset`}]},null,8,[`value`])]),q(`label`,null,[t[24]||=E(`厂家归属`,-1),V(X($),{value:X(l).ownership,"onUpdate:value":t[4]||=e=>X(l).ownership=e,options:Y,"aria-label":`厂家归属`},null,8,[`value`])]),q(`label`,Zt,[t[25]||=E(`二级分类`,-1),V(X(Fe),{value:X(l).second_level,"onUpdate:value":t[5]||=e=>X(l).second_level=e,"aria-label":`二级分类`},null,8,[`value`])]),q(`label`,Qt,[t[26]||=E(`按厂家分目录`,-1),V(X(Fe),{value:X(l).by_manufacturer,"onUpdate:value":t[6]||=e=>X(l).by_manufacturer=e,"aria-label":`按厂家分目录`},null,8,[`value`])])]),q(`p`,$t,[t[27]||=E(`目录结构 `,-1),q(`code`,null,u(re.value),1)]),X(l).ownership===`historical`?(D(),P(`p`,en,`按型号首发日期与收购日期判断归属。可在「单项修正」补充首发日期。`)):W(``,!0),q(`datalist`,tn,[(D(!0),P(T,null,S(X(l).manufacturers,(e,t)=>(D(),P(`option`,{key:t,value:e.name},null,8,nn))),128))]),V(X(Oe),{class:`sections`,"default-expanded-names":[`locations`]},{default:y(()=>[V(X(De),{name:`locations`,title:`存储位置 · ${X(l).locations.length}`},{default:y(()=>[t[31]||=q(`p`,null,`选择部署时登记的根名，前缀相对于该根目录。内置位置不可删除；要删除当前默认位置，请先改选默认项。`,-1),q(`div`,rn,[V(X(ke),{size:`small`,class:`locations`},{default:y(()=>[t[29]||=q(`thead`,null,[q(`tr`,null,[q(`th`,null,`默认`),q(`th`,null,`根名`),q(`th`,null,`相对前缀`),q(`th`,null,`操作`)])],-1),q(`tbody`,null,[(D(!0),P(T,null,S(X(l).locations,(e,n)=>(D(),P(`tr`,{key:e.id},[q(`td`,null,[V(X(Se),{name:`default-location`,checked:X(l).default_location===e.id,"aria-label":`设位置 ${n+1} 为默认`,"onUpdate:checked":t=>X(l).default_location=e.id},null,8,[`checked`,`aria-label`,`onUpdate:checked`])]),q(`td`,null,[V(X($),{value:e.root,"onUpdate:value":t=>e.root=t,size:`small`,options:ne.value,disabled:e.id==="default","aria-label":`存储根名`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),q(`td`,null,[V(X(Q),{value:e.path,"onUpdate:value":t=>e.path=t,size:`small`,disabled:e.id==="default","input-props":{"aria-label":`相对前缀`},placeholder:e.id==="default"?`根目录`:`如 研发/手册，留空使用根目录`},null,8,[`value`,`onUpdate:value`,`disabled`,`placeholder`])]),q(`td`,null,[e.id==="default"?(D(),P(`span`,an,`内置`)):(D(),z(X(N),{key:1,text:``,type:`error`,disabled:X(l).default_location===e.id,onClick:e=>X(l).locations.splice(n,1)},{default:y(()=>[...t[28]||=[E(`删除`,-1)]]),_:1},8,[`disabled`,`onClick`]))])]))),128))])]),_:1})]),V(X(N),{size:`small`,secondary:``,onClick:oe},{default:y(()=>[...t[30]||=[E(`添加位置`,-1)]]),_:1})]),_:1},8,[`title`]),V(X(De),{name:`categories`,title:`预设分类 · ${X(l).categories.length}`},{default:y(()=>[t[35]||=q(`p`,null,`使用预设分类时按所选数据源及其分类 ID 匹配。旧规则未指定来源时仍绑定立创。也可不填 ID，在导入时手动指定。关闭二级分类时保留已填的二级名称。`,-1),X(l).categories.length?(D(),P(`div`,on,[V(X(ke),{size:`small`},{default:y(()=>[t[33]||=q(`thead`,null,[q(`tr`,null,[q(`th`,null,`一级分类`),q(`th`,null,`二级分类（可选）`),q(`th`,null,`分类来源`),q(`th`,null,`来源分类 ID（可选）`),q(`th`,null,`操作`)])],-1),q(`tbody`,null,[(D(!0),P(T,null,S(X(l).categories,(e,n)=>(D(),P(`tr`,{key:e.id},[q(`td`,null,[V(X(Q),{value:e.primary,"onUpdate:value":t=>e.primary=t,size:`small`,placeholder:`如 模拟芯片`,"input-props":{"aria-label":`一级分类`}},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(Q),{value:e.secondary,"onUpdate:value":t=>e.secondary=t,size:`small`,placeholder:`如 运放`,disabled:!X(l).second_level,"input-props":{"aria-label":`二级分类`}},null,8,[`value`,`onUpdate:value`,`disabled`])]),q(`td`,null,[V(X($),{value:e.catalog_provider??null,"onUpdate:value":t=>e.catalog_provider=t,options:I.value,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`分类来源`},null,8,[`value`,`onUpdate:value`,`options`])]),q(`td`,null,[V(X(Q),{value:e.catalog_ids,"onUpdate:value":t=>e.catalog_ids=t,size:`small`,placeholder:`多个用逗号分隔`,"input-props":{"aria-label":`来源分类 ID`}},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(N),{text:``,type:`error`,onClick:e=>X(l).categories.splice(n,1)},{default:y(()=>[...t[32]||=[E(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):W(``,!0),V(X(N),{size:`small`,secondary:``,onClick:se},{default:y(()=>[...t[34]||=[E(`添加分类`,-1)]]),_:1})]),_:1},8,[`title`]),V(X(De),{name:`manufacturers`,title:`厂家别名与收购 · ${X(l).manufacturers.length}`},{default:y(()=>[t[40]||=q(`p`,null,`每行一个厂家，别名逐个添加，按回车确认。发生收购时，填写收购方名称和收购日期。`,-1),X(l).manufacturers.length?(D(),P(`div`,sn,[V(X(ke),{size:`small`,class:`wide`},{default:y(()=>[t[38]||=q(`thead`,null,[q(`tr`,null,[q(`th`,null,`厂家名称`),q(`th`,null,`别名`),q(`th`,null,`收购方`),q(`th`,null,`收购日期`),q(`th`,null,`操作`)])],-1),q(`tbody`,null,[(D(!0),P(T,null,S(X(l).manufacturers,(e,n)=>(D(),P(`tr`,{key:n},[q(`td`,null,[V(X(Q),{value:e.name,"onUpdate:value":t=>e.name=t,size:`small`,placeholder:`标准名称`,"input-props":{"aria-label":`厂家名称`}},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(Dt),{value:e.aliases,"onUpdate:value":t=>e.aliases=t,"input-props":{placeholder:`输入别名`}},{trigger:y(({activate:e})=>[V(X(N),{size:`tiny`,secondary:``,onClick:e},{default:y(()=>[...t[36]||=[E(`添加别名`,-1)]]),_:1},8,[`onClick`])]),_:1},8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(Q),{value:e.successor,"onUpdate:value":t=>e.successor=t,size:`small`,placeholder:`可选`,"input-props":{"aria-label":`收购方`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(Q),{value:e.acquired_on,"onUpdate:value":t=>e.acquired_on=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`收购日期`}},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(N),{text:``,type:`error`,onClick:e=>X(l).manufacturers.splice(n,1)},{default:y(()=>[...t[37]||=[E(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):W(``,!0),V(X(N),{size:`small`,secondary:``,onClick:t[7]||=e=>X(l).manufacturers.push({name:``,aliases:[],successor:``,acquired_on:``})},{default:y(()=>[...t[39]||=[E(`添加厂家`,-1)]]),_:1})]),_:1},8,[`title`]),V(X(De),{name:`overrides`,title:`单项修正 · ${X(l).overrides.length}`},{default:y(()=>[t[44]||=q(`p`,null,`每行只匹配一个条件。填写型号原厂或首发日期，也可两项都填。`,-1),X(l).overrides.length?(D(),P(`div`,cn,[V(X(ke),{size:`small`,class:`wide`},{default:y(()=>[t[42]||=q(`thead`,null,[q(`tr`,null,[q(`th`,null,`匹配条件`),q(`th`,null,`商品来源`),q(`th`,null,`匹配值`),q(`th`,null,`型号原厂`),q(`th`,null,`首发日期`),q(`th`,null,`操作`)])],-1),q(`tbody`,null,[(D(!0),P(T,null,S(X(l).overrides,(e,n)=>(D(),P(`tr`,{key:n},[q(`td`,null,[V(X($),{value:e.field,"onUpdate:value":t=>e.field=t,size:`small`,options:ae,"aria-label":`匹配条件`},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X($),{value:e.provider??null,"onUpdate:value":t=>e.provider=t,options:I.value,disabled:e.field!==`product_id`,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`商品来源`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),q(`td`,null,[V(X(Q),{value:e.value,"onUpdate:value":t=>e.value=t,size:`small`,placeholder:e.field===`file`?`文件相对路径`:`完整编号或型号`,"input-props":{"aria-label":`匹配值`}},null,8,[`value`,`onUpdate:value`,`placeholder`])]),q(`td`,null,[V(X(Q),{value:e.manufacturer,"onUpdate:value":t=>e.manufacturer=t,size:`small`,placeholder:`原厂名称`,"input-props":{"aria-label":`型号原厂`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(Q),{value:e.release_date,"onUpdate:value":t=>e.release_date=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`首发日期`}},null,8,[`value`,`onUpdate:value`])]),q(`td`,null,[V(X(N),{text:``,type:`error`,onClick:e=>X(l).overrides.splice(n,1)},{default:y(()=>[...t[41]||=[E(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):W(``,!0),V(X(N),{size:`small`,secondary:``,onClick:t[8]||=e=>X(l).overrides.push({field:`product_id`,value:``,provider:X(C)||void 0,manufacturer:``,release_date:``})},{default:y(()=>[...t[43]||=[E(`添加修正`,-1)]]),_:1})]),_:1},8,[`title`]),V(X(De),{name:`directories`,title:`预建目录`},{default:y(()=>[X(f)?(D(),P(`p`,ln,`请先保存或撤销归档规则改动，再预览目录。`)):(D(),z(X(Pe),{key:1,vertical:``,size:12},{default:y(()=>[V(X($),{value:X(v),"onUpdate:value":t[9]||=e=>n(v)?v.value=e:null,clearable:``,options:K.value,placeholder:`选择要预建目录的存储位置`,"aria-label":`预建位置`},null,8,[`value`,`options`]),J.value.length?(D(),P(`strong`,un,`本地预设`)):W(``,!0),J.value.length?(D(),z(X(Ae),{key:1,value:X(b),"onUpdate:value":t[10]||=e=>n(b)?b.value=e:null},{default:y(()=>[V(X(Pe),null,{default:y(()=>[(D(!0),P(T,null,S(J.value,e=>(D(),z(X(je),{key:e.value,value:e.value,label:e.label},null,8,[`value`,`label`]))),128))]),_:1})]),_:1},8,[`value`])):W(``,!0),V(X($),{value:X(C),"onUpdate:value":t[11]||=e=>n(C)?C.value=e:null,options:L.value,placeholder:`选择分类来源`,"aria-label":`预建分类来源`},null,8,[`value`,`options`]),V(X(Pe),{align:`center`,size:`small`},{default:y(()=>[V(X(Q),{value:X(R),"onUpdate:value":t[12]||=e=>n(R)?R.value=e:null,clearable:``,maxlength:200,placeholder:`来源分类名，如 MCU`,onKeyup:t[13]||=te(e=>X(C)&&X(G)(),[`enter`])},null,8,[`value`]),V(X(N),{loading:X(H),disabled:!X(C),onClick:t[14]||=e=>X(G)()},{default:y(()=>[...t[45]||=[E(`联网查来源分类`,-1)]]),_:1},8,[`loading`,`disabled`]),X(B)?(D(),z(X(N),{key:0,size:`small`,disabled:X(H),onClick:t[15]||=e=>X(G)(!0)},{default:y(()=>[...t[46]||=[E(`加载更多`,-1)]]),_:1},8,[`disabled`])):W(``,!0)]),_:1}),X(U)?(D(),z(X(Z),{key:2,type:`warning`},{default:y(()=>[E(u(X(U)),1)]),_:1})):W(``,!0),X(ee).length||X(x).length?(D(),z(X($),{key:3,value:X(x),"onUpdate:value":t[16]||=e=>n(x)?x.value=e:null,options:X(ee),multiple:``,filterable:``,clearable:``,placeholder:`选择要预建的来源分类`,"aria-label":`来源分类目录`},null,8,[`value`,`options`])):W(``,!0),X(x).length?(D(),P(`p`,dn,`预览和创建时会查询来源分类树，按首、末级建目录，不下载手册。`)):W(``,!0),V(X(N),{size:`small`,disabled:!X(w)||!!X(d),loading:X(d)===`preview`,onClick:t[17]||=e=>X(A)(!0)},{default:y(()=>[...t[47]||=[E(`预览目录`,-1)]]),_:1},8,[`disabled`,`loading`]),X(O)?(D(),P(T,{key:5},[q(`div`,fn,[q(`p`,null,`相对目录 · `+u(X(O).directories.length)+` 个`,1),(D(!0),P(T,null,S(X(O).directories,e=>(D(),P(`code`,{key:e},u(e),1))),128))]),X(O).directories.length?(D(),z(X(N),{key:0,type:`primary`,size:`small`,onClick:t[18]||=e=>X(A)(!1)},{default:y(()=>[...t[48]||=[E(`确认批量创建`,-1)]]),_:1})):W(``,!0)],64)):W(``,!0),X(d)===`create`?(D(),P(`span`,pn,`正在创建目录…`)):W(``,!0)]),_:1}))]),_:1})]),_:1})],8,Yt)):W(``,!0),q(`div`,mn,[X(p)?(D(),z(X(Z),{key:0,type:`error`,closable:``,onClose:t[19]||=e=>p.value=``},{default:y(()=>[E(u(X(p)),1)]),_:1})):W(``,!0),X(o)?(D(),P(`footer`,hn,[q(`div`,gn,u(X(f)?`归档规则有未保存改动`:X(m)||`已加载归档规则`),1),V(X(Pe),null,{default:y(()=>[V(X(N),{disabled:!X(f)||!!X(d),onClick:X(_)},{default:y(()=>[...t[49]||=[E(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),V(X(N),{type:`primary`,disabled:!X(f)||!!X(d),loading:X(d)===`save`,onClick:t[20]||=e=>X(h)(`save`)},{default:y(()=>[...t[50]||=[E(`保存归档规则`,-1)]]),_:1},8,[`disabled`,`loading`])]),_:1})])):W(``,!0)])]))}}),[[`__scopeId`,`data-v-0cb8f4bc`]]),vn={class:`setting-info`},yn={class:`setting-title`},bn=[`for`],xn={key:4,class:`category-label`},Sn={key:0,class:`variable`},Cn={class:`description`},wn={key:1,class:`disabled-reason`},Tn={class:`metadata`},En={key:0},Dn={key:1},On={key:2},kn={key:3,class:`risk`},An={key:4,class:`risk`},jn={key:5,class:`risk`},Mn={key:6},Nn=K(G({__name:`SettingField`,props:{name:{},spec:{},value:{type:[Number,Boolean,String]},dirty:{type:Boolean},disabled:{type:Boolean},disabledReason:{},busy:{type:Boolean},showVariables:{type:Boolean},category:{}},emits:[`change`,`reset`],setup(e,{emit:t}){let n=e,i=t,a=[{label:`本地 OCR 服务`,value:`local`},{label:`远程视觉模型`,value:`remote`}],o=k(()=>n.spec.choices??(n.name===`ocr_backend`?a:void 0)),s=k(()=>n.spec.lo!==null||n.spec.hi!==null?`${n.spec.lo??`不限`}–${n.spec.hi??`不限`}`:``),c=k(()=>n.spec.risk===`model_contract`||n.spec.risk===void 0&&[`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`].includes(n.name)),l=k(()=>n.spec.effect?{inactive:`当前已停用`,immediate:`保存后即时读取`,next_ingest:`下一轮索引生效`,query_and_ingest:`影响查询及后续索引`}[n.spec.effect]:n.spec.group===`索引吞吐`||n.spec.group===`文档提取`?`下一轮索引生效`:``),d=k(()=>n.spec.source?{override:`运行时覆盖`,environment:`环境配置`,default:`内置默认`}[n.spec.source]:``),f=k(()=>n.dirty?`撤销该项`:n.spec.automatic_on_reset?`恢复自动`:`恢复环境/默认`);return(t,n)=>(D(),P(`div`,{class:r([`setting-row`,{dirty:e.dirty,inactive:e.disabled}])},[q(`div`,vn,[q(`div`,yn,[q(`label`,{for:`setting-${e.name}`},u(e.spec.label),9,bn),e.dirty?(D(),z(X(ge),{key:0,size:`small`,type:`warning`,bordered:!1},{default:y(()=>[...n[5]||=[E(`未保存`,-1)]]),_:1})):e.spec.deprecated?(D(),z(X(ge),{key:1,size:`small`,type:`warning`,bordered:!1},{default:y(()=>[...n[6]||=[E(`兼容保留，已停用`,-1)]]),_:1})):e.spec.automatic?(D(),z(X(ge),{key:2,size:`small`,type:`info`,bordered:!1},{default:y(()=>[...n[7]||=[E(`自动`,-1)]]),_:1})):e.spec.overridden?(D(),z(X(ge),{key:3,size:`small`,bordered:!1},{default:y(()=>[...n[8]||=[E(`已自定义`,-1)]]),_:1})):W(``,!0),e.category?(D(),P(`span`,xn,u(e.category),1)):W(``,!0)]),e.showVariables?(D(),P(`code`,Sn,[E(u(e.name),1),e.spec.env_key?(D(),P(T,{key:0},[E(` · `+u(e.spec.env_key),1)],64)):W(``,!0)])):W(``,!0),q(`div`,Cn,u(e.spec.desc),1),e.disabled?(D(),P(`div`,wn,u(e.disabledReason),1)):W(``,!0),q(`div`,Tn,[q(`span`,null,`默认：`+u(e.spec.default===``?`留空`:e.spec.default),1),d.value?(D(),P(`span`,En,`来源：`+u(d.value),1)):W(``,!0),e.spec.automatic_workers===void 0?W(``,!0):(D(),P(`span`,Dn,`自动推荐：`+u(e.spec.automatic_workers)+` 路（逻辑 CPU / 配额）`,1)),s.value?(D(),P(`span`,On,`范围：`+u(s.value),1)):W(``,!0),c.value?(D(),P(`span`,kn,`须与已有向量匹配`)):W(``,!0),e.spec.risk===`external_address`?(D(),P(`span`,An,`实际请求目标，修改前确认可信`)):W(``,!0),e.spec.risk===`index_contract`?(D(),P(`span`,jn,`已有文档不会自动重建`)):W(``,!0),l.value?(D(),P(`span`,Mn,u(l.value),1)):W(``,!0)])]),q(`div`,{class:r([`setting-control`,{wide:e.spec.kind===`str`}])},[e.spec.kind===`bool`?(D(),z(X(Fe),{key:0,value:!!e.value,disabled:e.disabled||e.busy,"aria-label":e.spec.label,"onUpdate:value":n[0]||=e=>i(`change`,e)},null,8,[`value`,`disabled`,`aria-label`])):o.value?(D(),z(X($),{key:1,value:String(e.value),options:o.value,disabled:e.disabled||e.busy,to:`.settings-page`,"aria-label":e.spec.label,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":n[1]||=e=>i(`change`,e)},null,8,[`value`,`options`,`disabled`,`aria-label`,`input-props`])):e.spec.kind===`int`||e.spec.kind===`float`?(D(),z(X(Ee),{key:2,value:Number(e.value),min:e.spec.lo??void 0,max:e.spec.hi??void 0,step:e.spec.kind===`int`?1:.1,precision:e.spec.kind===`int`?0:2,disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":n[2]||=e=>e!==null&&i(`change`,e)},null,8,[`value`,`min`,`max`,`step`,`precision`,`disabled`,`input-props`])):(D(),z(X(Q),{key:3,value:String(e.value??``),disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},placeholder:`留空使用默认行为`,"onUpdate:value":n[3]||=e=>i(`change`,e)},null,8,[`value`,`disabled`,`input-props`])),e.spec.overridden||e.dirty?(D(),z(X(N),{key:4,text:``,size:`small`,disabled:e.busy,class:`reset-button`,"aria-label":`${f.value}：${e.spec.label}`,onClick:n[4]||=e=>i(`reset`)},{default:y(()=>[E(u(f.value),1)]),_:1},8,[`disabled`,`aria-label`])):W(``,!0)],2)],2))}}),[[`__scopeId`,`data-v-15ef0374`]]),Pn=[{id:`services`,title:`服务与模型`,description:`接入服务、选择嵌入和重排模型。`,hint:`嵌入模型、维度和输入类型必须与已有向量分区匹配。切换不会自动重建索引；密钥仍由环境变量提供。`,primary:[`embed_base_url`,`embed_model`,`embed_dimensions`,`reranker_model`],advanced:[`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`,`vector_models_exclude`,`vector_coverage_min`]},{id:`index`,title:`索引与并发`,description:`调整本地解析、OCR 请求和向量化吞吐。`,hint:`本地解析进程可同时处理不同文档；OCR 通路为整轮共用，两者不相乘。高性能机器可提高解析并发，OCR 还受服务端算力和限流约束。保存后下一轮索引生效。`,primary:[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`],advanced:[`chunk_max_chars`,`chunk_overlap_chars`,`embed_attempts`]},{id:`ocr`,title:`OCR 与提取`,description:`配置识别后端、低文本页筛选和提取质量。`,hint:`优先配置后端与内容筛选；提高 DPI 会增加渲染、传输和识别成本。已有文档不会因改配置而自动重新索引。`,primary:[`ocr_backend`,`ocr_url`,`ocr_api_base`,`ocr_model`,`ocr_smart_filter`,`ocr_min_chars`],advanced:[`ocr_timeout`,`ocr_dpi`,`ocr_prompt`,`min_chars_per_page`,`table_min_ratio`,`table_regions`]},{id:`retrieval`,title:`检索效果`,description:`调整返回片段、候选深度和结果排序。`,hint:`先改常用项并到“检索测试”复核。融合权重和去重阈值属于高级调参，不建议无对照地批量修改。`,primary:[`snippet_width`,`max_per_doc`,`rerank_pool_floor`,`cand_floor`,`rerank_on_window`,`rerank_meta`],advanced:[`page_peak_per_channel`,`display_top_width`,`rrf_k`,`substring_bonus_rank`,`cand_mult`,`cand_mult_category`,`rerank_pool_mult`,`rerank_rank_weight`,`rerank_tie_tolerance`,`window_stride_div`,`num_unit_bonus`,`toc_scan_chars`,`penalty_cover`,`penalty_toc_rev`,`block_sim_threshold`]},{id:`performance`,title:`性能与连接`,description:`设置缓存、接口超时和连接池。`,primary:[`query_cache_ttl`,`query_cache_size`,`http_timeout`,`http_connect_timeout`],advanced:[`embed_cache_size`,`http_keepalive`,`http_max_conn`,`retry_attempts`,`retry_base_delay`,`page_max_chars`]}],Fn=[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`,`ocr_smart_filter`,`ocr_backend`,`embed_base_url`,`embed_model`,`reranker_model`,`snippet_width`,`max_per_doc`,`query_cache_ttl`];function In(e){return Pn.find(t=>[...t.primary,...t.advanced].includes(e))}function Ln(e,t,n){let r=In(e),i=[e,t.label,t.desc,t.env_key,t.group,r?.title??``].join(` `).toLowerCase();return n.trim().toLowerCase().split(/\s+/).every(e=>i.includes(e))}function Rn(){let e=Me(),t=c(null),n=c({}),r=p(!1),i=p(!1),a=p(``),o=k(()=>t.value?.specs??{}),s=k(()=>Object.keys(n.value).filter(e=>o.value[e]&&n.value[e]!==o.value[e].value));function l(e,t){!i.value&&o.value[e]&&(n.value[e]=t)}function u(){n.value=Object.fromEntries(Object.entries(o.value).map(([e,t])=>[e,t.value]))}async function d(){r.value=!0,a.value=``;try{t.value=await Ue(),u()}catch(e){a.value=e.message}finally{r.value=!1}}async function f(){if(i.value)return;let r=Object.fromEntries(s.value.map(e=>[e,n.value[e]]));if(Object.keys(r).length){i.value=!0;try{let i=await qe(r);t.value&&(t.value.specs=i.specs);for(let e of Object.keys(r))n.value[e]=i.specs[e].value;e.success(`已保存 ${Object.keys(r).length} 项；索引设置在下一轮任务生效`)}catch(t){e.error(`保存失败：${t.message}`)}finally{i.value=!1}}}async function m(r){if(!i.value){i.value=!0;try{let i=await He(r);if(t.value&&(t.value.specs=i.specs),r)for(let e of r)n.value[e]=i.specs[e].value;else u();e.success(r?`该项已恢复默认`:`全部已恢复默认`)}catch(t){e.error(`重置失败：${t.message}`)}finally{i.value=!1}}}return ie(d),{payload:t,specs:o,draft:n,loading:r,saving:i,error:a,dirtyNames:s,update:l,revert:u,load:d,save:f,reset:m}}var zn={class:`page-header`},Bn={key:0,class:`header-tools`},Vn={class:`search-bar`},Hn={key:0,class:`settings-layout`},Un={class:`category-nav`,"aria-label":`配置分类`},Wn=[`aria-current`,`onClick`],Gn={class:`category-heading`},Kn={key:0,class:`modified-dot`},qn={class:`category-description`},Jn={class:`settings-content`},Yn={class:`section-header`},Xn={class:`field-list`},Zn={key:1,class:`save-bar`},Qn={class:`save-actions`},$n={key:0,class:`deployment-status`},er={class:`rag-muted`},tr={class:`deployment-status`},nr=K(G({__name:`SettingsView`,setup(e){let{payload:t,specs:n,draft:i,loading:a,saving:o,error:s,dirtyNames:l,update:d,revert:f,load:m,save:h,reset:g}=Rn(),_=Me(),v=c(null),b=c(`general`),x=c(!1),C=k(()=>x.value||!!l.value.length),w=p(`common`),O=p(``),A=p(!1),M=c([]),F=p(localStorage.getItem(`settings_show_var`)===`1`),I=k(()=>O.value.trim().length>0),L=k(()=>Pn.find(e=>e.id===w.value)),R=k(()=>{let e=Pn.flatMap(e=>[...e.primary,...e.advanced]);return[...e.filter(e=>n.value[e]),...Object.keys(n.value).filter(t=>!e.includes(t))]}),ee=k(()=>R.value.filter(e=>(!A.value||l.value.includes(e))&&Ln(e,n.value[e],O.value))),B=k(()=>I.value||A.value||w.value===`common`||w.value===`other`),H=k(()=>I.value||A.value?ee.value:w.value===`common`?Fn.filter(e=>n.value[e]):w.value===`other`?R.value.filter(e=>!In(e)):L.value?.primary.filter(e=>n.value[e])??[]),U=k(()=>L.value?.advanced.filter(e=>n.value[e])??[]),te=k(()=>R.value.filter(e=>!In(e))),G=k(()=>[{id:`common`,title:`常用设置`,description:`并发、模型和返回结果`,names:Fn.filter(e=>n.value[e])},...Pn.map(e=>({...e,names:[...e.primary,...e.advanced].filter(e=>n.value[e])})),...te.value.length?[{id:`other`,title:`其他设置`,description:`尚未分类的参数`,names:te.value}]:[]]),ne=k(()=>I.value?`搜索结果（${H.value.length}）`:A.value?`未保存的改动`:w.value===`common`?`常用设置`:w.value===`other`?`其他设置`:L.value?.title),K=k(()=>I.value?`已跨所有分类搜索，包含高级设置。支持中文名称、说明和变量名。`:A.value?`集中检查即将保存的值。切换分类不会丢失草稿。`:w.value===`common`?`先从最常调整的项目开始，其余参数按任务分类。`:L.value?.description);function J(e){w.value=e,O.value=``,A.value=!1,M.value=[],v.value?.scrollIntoView({block:`start`})}async function re(){let e=[`embed_base_url`,`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`];l.value.some(t=>n.value[t]?.risk&&n.value[t]?.risk!==`normal`||e.includes(t))&&!window.confirm(`将修改服务地址、模型或索引契约。请核对目标服务可信，文档与配置的凭据可能在后续请求中发送；已有分区须匹配模型契约。保存不会自动重建索引，确认保存吗？`)||await h()}function Y(e){if(l.value.includes(e)){i.value[e]=n.value[e].value,_.info(`已撤销该项未保存的改动。`);return}return g([e])}function ae(){A.value=!A.value,A.value&&(O.value=``)}function oe(e){return e.filter(e=>l.value.includes(e)).length}function se(e){let t=n.value[e];if(t?.deprecated)return`仅保留旧配置兼容，当前已不参与运行。`;if(t?.requires){let e=Object.entries(t.requires).filter(([e,t])=>i.value[e]!==t);return e.length?`仅在 ${e.map(([e,t])=>`${n.value[e]?.label??e} = ${t}`).join(`、`)} 时生效。`:``}let r=String(i.value.ocr_backend??``).toLowerCase();return e===`ocr_url`&&r!==`local`?`当前选择远程后端，本机 OCR 地址不参与请求。`:[`ocr_api_base`,`ocr_model`,`ocr_prompt`].includes(e)&&r!==`remote`?`当前选择本地后端，切换为远程后可编辑。`:``}function ce(e){F.value=e,localStorage.setItem(`settings_show_var`,e?`1`:`0`)}function le(e){C.value&&(e.preventDefault(),e.returnValue=``)}return ie(()=>window.addEventListener(`beforeunload`,le)),j(()=>window.removeEventListener(`beforeunload`,le)),Re(()=>!C.value||window.confirm(`有未保存的配置改动，确定离开并丢弃草稿吗？`)),(e,c)=>(D(),P(`div`,{ref_key:`page`,ref:v,class:`settings-page`},[q(`header`,zn,[c[6]||=q(`div`,null,[q(`h2`,null,`配置中心`),q(`p`,null,`按任务查找设置，不必逐项翻阅参数。`)],-1),b.value===`general`?(D(),P(`div`,Bn,[c[5]||=q(`span`,null,`显示变量名`,-1),V(X(Fe),{value:F.value,size:`small`,"aria-label":`显示变量名`,"onUpdate:value":ce},null,8,[`value`])])):W(``,!0)]),V(X(It),{value:b.value,"onUpdate:value":c[4]||=e=>b.value=e,type:`line`,"pane-style":`padding-top: 18px`},{default:y(()=>[V(X(At),{name:`general`,tab:X(l).length?`运行参数（${X(l).length} 项未保存）`:`运行参数`,"display-directive":`show`},{default:y(()=>[q(`div`,Vn,[V(X(Q),{value:O.value,"onUpdate:value":c[0]||=e=>O.value=e,clearable:``,placeholder:`搜索设置，例如：并发、OCR、模型、超时…`,"input-props":{"aria-label":`搜索配置`}},null,8,[`value`]),V(X(N),{type:A.value?`primary`:`default`,secondary:A.value,onClick:ae},{default:y(()=>[E(`未保存 `+u(X(l).length),1)]),_:1},8,[`type`,`secondary`])]),X(s)?(D(),z(X(Z),{key:0,type:`error`,class:`notice`},{default:y(()=>[E(`读取配置失败：`+u(X(s))+` `,1),V(X(N),{text:``,onClick:X(m)},{default:y(()=>[...c[7]||=[E(`重试`,-1)]]),_:1},8,[`onClick`])]),_:1})):W(``,!0),V(X(_e),{show:X(a)},{default:y(()=>[X(t)?(D(),P(`div`,Hn,[q(`nav`,Un,[(D(!0),P(T,null,S(G.value,e=>(D(),P(`button`,{key:e.id,type:`button`,class:r([`category-button`,{selected:w.value===e.id&&!I.value&&!A.value}]),"aria-current":w.value===e.id&&!I.value&&!A.value?`page`:void 0,onClick:t=>J(e.id)},[q(`span`,Gn,[E(u(e.title),1),oe(e.names)?(D(),P(`span`,Kn,u(oe(e.names)),1)):W(``,!0)]),q(`span`,qn,u(e.description),1)],10,Wn))),128)),c[8]||=q(`div`,{class:`nav-note`},[E(`检索参数保存后即时生效。`),q(`br`),E(`索引设置由下一轮任务使用。`)],-1)]),q(`main`,Jn,[q(`div`,Yn,[q(`div`,null,[q(`h3`,null,u(ne.value),1),q(`p`,null,u(K.value),1)]),V(X(ge),{bordered:!1},{default:y(()=>[E(u(H.value.length+(B.value?0:U.value.length))+` 项`,1)]),_:1})]),!B.value&&L.value?.hint?(D(),z(X(Z),{key:0,type:`info`,"show-icon":!1,class:`section-hint`},{default:y(()=>[E(u(L.value.hint),1)]),_:1})):W(``,!0),w.value===`common`&&!I.value&&!A.value?(D(),z(X(Z),{key:1,type:`info`,"show-icon":!1,class:`section-hint`},{default:y(()=>[...c[9]||=[E(`本地解析与 OCR 请求并发可独立设置。更换嵌入模型前，请确认已有向量分区与模型、维度匹配。`,-1)]]),_:1})):W(``,!0),q(`div`,Xn,[(D(!0),P(T,null,S(H.value,e=>(D(),z(Nn,{key:e,name:e,spec:X(n)[e],value:X(i)[e],dirty:X(l).includes(e),disabled:!!se(e),"disabled-reason":se(e),busy:X(o),"show-variables":F.value,category:B.value?X(In)(e)?.title:void 0,onChange:t=>X(d)(e,t),onReset:t=>Y(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`category`,`onChange`,`onReset`]))),128))]),!H.value.length&&B.value?(D(),z(X(we),{key:2,description:`没有匹配的设置。试试“并发”“OCR”或参数变量名。`,class:`empty-state`})):W(``,!0),!B.value&&U.value.length?(D(),z(X(Oe),{key:3,"expanded-names":M.value,"onUpdate:expandedNames":c[1]||=e=>M.value=e,class:`advanced`},{default:y(()=>[V(X(De),{name:`advanced`,title:`高级设置 · ${U.value.length} 项`},{default:y(()=>[c[10]||=q(`p`,{class:`advanced-note`},`通常无需修改；展开后仍保留原有说明、取值范围和默认值。`,-1),(D(!0),P(T,null,S(U.value,e=>(D(),z(Nn,{key:e,name:e,spec:X(n)[e],value:X(i)[e],dirty:X(l).includes(e),disabled:!!se(e),"disabled-reason":se(e),busy:X(o),"show-variables":F.value,onChange:t=>X(d)(e,t),onReset:t=>Y(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`onChange`,`onReset`]))),128))]),_:1},8,[`title`])]),_:1},8,[`expanded-names`])):W(``,!0)])])):W(``,!0)]),_:1},8,[`show`]),X(t)?(D(),P(`footer`,Zn,[q(`div`,null,[q(`strong`,null,u(X(l).length?`${X(l).length} 项未保存`:`所有改动已保存`),1),c[11]||=q(`span`,{class:`save-hint`},`切换分类保留草稿；保存作用于全部分类。`,-1)]),q(`div`,Qn,[V(X(Ie),{to:`.settings-page`,onPositiveClick:c[2]||=e=>X(g)()},{trigger:y(()=>[V(X(N),{quaternary:``,disabled:X(o)},{default:y(()=>[...c[12]||=[E(`全部恢复默认`,-1)]]),_:1},8,[`disabled`])]),default:y(()=>[c[13]||=E(`恢复全部设置为环境变量或内置默认值，并立即保存？`,-1)]),_:1}),V(X(N),{disabled:!X(l).length||X(o),onClick:X(f)},{default:y(()=>[...c[14]||=[E(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),V(X(N),{type:`primary`,loading:X(o),disabled:!X(l).length,onClick:re},{default:y(()=>[...c[15]||=[E(`保存全部改动`,-1)]]),_:1},8,[`loading`,`disabled`])])])):W(``,!0)]),_:1},8,[`tab`]),V(X(At),{name:`archive`,tab:x.value?`手册归档（未保存）`:`手册归档`,"display-directive":`show:lazy`},{default:y(()=>[V(_n,{onDirty:c[3]||=e=>x.value=e})]),_:1},8,[`tab`]),V(X(At),{name:`deployment`,tab:`部署与管理`},{default:y(()=>[V(X(Z),{type:`info`},{default:y(()=>[...c[16]||=[E(`部署参数由运行环境决定；密钥和物理路径不在网页显示。服务管理操作位于下方。`,-1)]]),_:1}),X(t)?.deployment?(D(),P(`dl`,$n,[c[17]||=q(`dt`,null,`索引模式`,-1),q(`dd`,null,u(X(t).deployment.index_profile),1),c[18]||=q(`dt`,null,`外部存储根`,-1),q(`dd`,null,u(X(t).deployment.external_roots?.join(`、`)||`未知（请检查部署配置）`),1),c[19]||=q(`dt`,null,`单份下载上限`,-1),q(`dd`,null,u((X(t).deployment.external_max_bytes/1048576).toFixed(1))+` MiB`,1),c[20]||=q(`dt`,null,`跨进程模型预算`,-1),q(`dd`,null,u(X(t).deployment.model_max_concurrency||`不启用全局限额`)+u(X(t).deployment.model_max_concurrency?` 路`:``)+`；排队超时 `+u(X(t).deployment.model_queue_timeout)+` 秒`,1),c[21]||=q(`dt`,null,`MCP 进程`,-1),q(`dd`,null,u(X(t).deployment.mcp_inproc?`内嵌`:`独立部署`),1),c[22]||=q(`dt`,null,`嵌入／重排凭据`,-1),q(`dd`,null,u(X(t).deployment.credentials.embed?`已配置`:`未配置`),1),c[23]||=q(`dt`,null,`OCR 凭据`,-1),q(`dd`,null,u(X(t).deployment.credentials.ocr?`已配置`:`未配置`),1),c[24]||=q(`dt`,null,`管理模式`,-1),q(`dd`,null,u(X(t).deployment.admin_access?.mode===`trusted_local`?`可信自用（免令牌）`:X(t).deployment.admin_access?.mode===`unavailable`?`配置无效`:X(t).deployment.credentials.admin?`令牌模式`:`未配置令牌`),1),c[25]||=q(`dt`,null,`独立手册令牌`,-1),q(`dd`,null,u(X(t).deployment.credentials.manual?`已配置`:`未配置`),1)])):(D(),z(X(we),{key:1,description:`当前后端未提供部署状态`})),V(Ut,{disabled:C.value||X(o)},null,8,[`disabled`]),X(t)?.deployment?.providers?.length?(D(),z(X(Oe),{key:2,class:`advanced`},{default:y(()=>[V(X(De),{name:`provider-budgets`,title:`数据源部署预算（修改环境后重启）`},{default:y(()=>[(D(!0),P(T,null,S(X(t).deployment.providers,e=>(D(),P(`section`,{key:e.name},[q(`h3`,null,u(e.name)+` · `+u(e.enabled?`启用`:`未启用`),1),q(`p`,er,u(e.enabled_setting)+`；这些仅是安全的有界预算，不包括凭据或 URL 白名单。`,1),q(`dl`,tr,[(D(!0),P(T,null,S(e.budgets,e=>(D(),P(T,{key:e.key},[q(`dt`,null,[q(`code`,null,u(e.key),1)]),q(`dd`,null,u(e.value)+`（默认 `+u(e.default)+`，范围 `+u(e.lo)+`–`+u(e.hi)+`）`,1)],64))),128))])]))),128))]),_:1})]),_:1})):W(``,!0)]),_:1})]),_:1},8,[`value`])],512))}}),[[`__scopeId`,`data-v-b1e07439`]]);export{nr as default};