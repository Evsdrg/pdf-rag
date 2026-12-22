import{$ as e,$n as t,B as n,Bn as r,C as i,Cn as a,Ct as o,D as s,Dn as c,Dt as l,Et as u,I as d,J as f,Jn as p,Jt as m,Kn as h,Kt as g,L as _,Ln as v,Mn as y,Nn as b,O as x,Q as S,R as C,Rn as w,Vn as T,Vt as E,Xn as D,Xt as O,Yn as k,Yt as A,Zn as j,Zt as M,_n as N,an as ee,bn as P,cn as F,ct as I,dn as L,et as R,fn as z,gn as B,hn as V,i as te,in as ne,it as re,jn as H,k as ie,kn as ae,lt as oe,mn as U,nn as se,pn as W,qt as G,t as ce,un as K,ut as q,v as le,vn as J,wn as ue,wt as de,xn as fe,z as pe,zn as Y,zt as me}from"./_plugin-vue_export-helper-De7gl354.js";import{$ as X,G as he,H as ge,Q as _e,W as ve,at as ye,h as be,it as xe,nt as Se,ot as Ce,r as we,rt as Te,st as Ee,v as De}from"./api-DW0TpGAn.js";import{r as Z,t as Q}from"./Select-_j5T-GdM.js";import{r as Oe,t as ke}from"./Radio-1j--RAFT.js";import{n as Ae,t as je}from"./InputNumber-B9ntgIRR.js";import{a as Me,d as Ne,f as Pe,i as Fe,n as Ie,o as Le,p as Re,r as ze,s as Be,t as Ve,u as He}from"./archive-CJEMbniu.js";import{t as Ue}from"./Alert-9fEzgwyf.js";import{n as We,t as Ge}from"./Checkbox-B6LnlabH.js";import{n as Ke,r as qe,t as $}from"./Space-Ntnoll8D.js";import{t as Je}from"./Switch-D1xw5hev.js";import{t as Ye}from"./Popconfirm-BEG2rBbx.js";import{B as Xe,F as Ze,I as Qe,S as $e,t as et}from"./index-CQ8Qe3CB.js";var tt=I(`.v-x-scroll`,{overflow:`auto`,scrollbarWidth:`none`},[I(`&::-webkit-scrollbar`,{width:0,height:0})]),nt=J({name:`XScroll`,props:{disabled:Boolean,onScroll:Function},setup(){let e=h(null);function t(e){!(e.currentTarget.offsetWidth<e.currentTarget.scrollWidth)||e.deltaY===0||(e.currentTarget.scrollLeft+=e.deltaY+e.deltaX,e.preventDefault())}let n=q();return tt.mount({id:`vueuc/x-scroll`,head:!0,anchorMetaName:oe,ssr:n}),Object.assign({selfRef:e,handleWheel:t},{scrollTo(...t){var n;(n=e.value)==null||n.scrollTo(...t)}})},render(){return P(`div`,{ref:`selfRef`,onScroll:this.onScroll,onWheel:this.disabled?void 0:this.handleWheel,class:`v-x-scroll`},this.$slots)}}),rt=/\s/;function it(e){for(var t=e.length;t--&&rt.test(e.charAt(t)););return t}var at=/^\s+/;function ot(e){return e&&e.slice(0,it(e)+1).replace(at,``)}var st=NaN,ct=/^[-+]0x[0-9a-f]+$/i,lt=/^0b[01]+$/i,ut=/^0o[0-7]+$/i,dt=parseInt;function ft(e){if(typeof e==`number`)return e;if(_(e))return st;if(d(e)){var t=typeof e.valueOf==`function`?e.valueOf():e;e=d(t)?t+``:t}if(typeof e!=`string`)return e===0?e:+e;e=ot(e);var n=lt.test(e);return n||ut.test(e)?dt(e.slice(2),n?2:8):ct.test(e)?st:+e}var pt=function(){return C.Date.now()},mt=`Expected a function`,ht=Math.max,gt=Math.min;function _t(e,t,n){var r,i,a,o,s,c,l=0,u=!1,f=!1,p=!0;if(typeof e!=`function`)throw TypeError(mt);t=ft(t)||0,d(n)&&(u=!!n.leading,f=`maxWait`in n,a=f?ht(ft(n.maxWait)||0,t):a,p=`trailing`in n?!!n.trailing:p);function m(t){var n=r,a=i;return r=i=void 0,l=t,o=e.apply(a,n),o}function h(e){return l=e,s=setTimeout(v,t),u?m(e):o}function g(e){var n=e-c,r=e-l,i=t-n;return f?gt(i,a-r):i}function _(e){var n=e-c,r=e-l;return c===void 0||n>=t||n<0||f&&r>=a}function v(){var e=pt();if(_(e))return y(e);s=setTimeout(v,g(e))}function y(e){return s=void 0,p&&r?m(e):(r=i=void 0,o)}function b(){s!==void 0&&clearTimeout(s),l=0,r=c=i=s=void 0}function x(){return s===void 0?o:y(pt())}function S(){var e=pt(),n=_(e);if(r=arguments,i=this,c=e,n){if(s===void 0)return h(c);if(f)return clearTimeout(s),s=setTimeout(v,t),m(c)}return s===void 0&&(s=setTimeout(v,t)),o}return S.cancel=b,S.flush=x,S}var vt=`Expected a function`;function yt(e,t,n){var r=!0,i=!0;if(typeof e!=`function`)throw TypeError(vt);return d(n)&&(r=`leading`in n?!!n.leading:r,i=`trailing`in n?!!n.trailing:i),_t(e,t,{leading:r,maxWait:t,trailing:i})}var bt=x({name:`DynamicTags`,common:le,peers:{Input:$e,Button:te,Tag:xe,Space:Ke},self(){return{inputWidth:`64px`}}}),xt=G(`dynamic-tags`,[G(`input`,{minWidth:`var(--n-input-width)`})]),St=Object.assign(Object.assign(Object.assign({},ie.props),Te),{size:String,closable:{type:Boolean,default:!0},defaultValue:{type:Array,default:()=>[]},value:Array,inputClass:String,inputStyle:[String,Object],inputProps:Object,max:Number,tagClass:String,tagStyle:[String,Object],renderTag:Function,onCreate:{type:Function,default:e=>e},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]}),Ct=J({name:`DynamicTags`,props:St,slots:Object,setup(t){let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedComponentPropsRef:a}=n(t),o=L(()=>t.size||a?.value?.DynamicTags?.size||`medium`),{localeRef:s}=Ce(`DynamicTags`),c=Ee(t),{mergedDisabledRef:l}=c,d=h(``),f=h(!1),p=h(!0),m=h(null),g=ie(`DynamicTags`,`-dynamic-tags`,xt,bt,t,r),_=h(t.defaultValue),v=k(t,`value`),y=u(v,_),b=L(()=>s.value.add),x=L(()=>Oe(o.value)),S=L(()=>l.value||!!t.max&&y.value.length>=t.max);function C(n){let{onChange:r,"onUpdate:value":i,onUpdateValue:a}=t,{nTriggerFormInput:o,nTriggerFormChange:s}=c;r&&e(r,n),a&&e(a,n),i&&e(i,n),_.value=n,o(),s()}function w(e){let t=y.value.slice(0);t.splice(e,1),C(t)}function T(e){e.key===`Enter`&&E()}function E(e){let n=e??d.value;if(n){let e=y.value.slice(0);e.push(t.onCreate(n)),C(e)}f.value=!1,p.value=!0,d.value=``}function D(){E()}function O(){f.value=!0,ue(()=>{var e;(e=m.value)==null||e.focus(),p.value=!1})}let A=L(()=>{let{self:{inputWidth:e}}=g.value;return{"--n-input-width":e}}),j=i?pe(`dynamic-tags`,void 0,A,t):void 0;return{mergedClsPrefix:r,inputInstRef:m,localizedAdd:b,inputSize:x,mergedSize:o,inputValue:d,showInput:f,inputForceFocused:p,mergedValue:y,mergedDisabled:l,triggerDisabled:S,handleInputKeyDown:T,handleAddClick:O,handleInputBlur:D,handleCloseClick:w,handleInputConfirm:E,mergedTheme:g,cssVars:i?void 0:A,themeClass:j?.themeClass,onRender:j?.onRender}},render(){let{mergedTheme:e,cssVars:t,mergedClsPrefix:n,onRender:r,renderTag:i}=this;return r?.(),P($,{class:[`${n}-dynamic-tags`,this.themeClass],size:`small`,style:t,theme:e.peers.Space,themeOverrides:e.peerOverrides.Space,itemStyle:`display: flex;`},{default:()=>{let{mergedTheme:e,tagClass:t,tagStyle:r,type:a,round:o,mergedSize:c,color:l,closable:u,mergedDisabled:d,showInput:f,inputValue:p,inputClass:m,inputStyle:h,inputSize:g,inputForceFocused:_,triggerDisabled:v,handleInputKeyDown:y,handleInputBlur:b,handleAddClick:x,handleCloseClick:S,handleInputConfirm:C,$slots:w}=this;return this.mergedValue.map((n,s)=>i?i(n,s):P(Se,{key:s,theme:e.peers.Tag,themeOverrides:e.peerOverrides.Tag,class:t,style:r,type:a,round:o,size:c,color:l,closable:u,disabled:d,onClose:()=>{S(s)}},{default:()=>typeof n==`string`?n:n.label})).concat(f?w.input?w.input({submit:C,deactivate:b}):P(Z,Object.assign({placeholder:``,size:g,style:h,class:m,autosize:!0},this.inputProps,{ref:`inputInstRef`,value:p,onUpdateValue:e=>{this.inputValue=e},theme:e.peers.Input,themeOverrides:e.peerOverrides.Input,onKeydown:y,onBlur:b,internalForceFocus:_})):w.trigger?w.trigger({activate:x,disabled:v}):P(X,{dashed:!0,disabled:v,theme:e.peers.Button,themeOverrides:e.peerOverrides.Button,size:g,onClick:x},{icon:()=>P(s,{clsPrefix:n},{default:()=>P(Ae,null)})}))}})}}),wt=o(`n-tabs`),Tt={tab:[String,Number,Object,Function],name:{type:[String,Number],required:!0},disabled:Boolean,displayDirective:{type:String,default:`if`},closable:{type:Boolean,default:void 0},tabProps:Object,label:[String,Number,Object,Function]},Et=J({__TAB_PANE__:!0,name:`TabPane`,alias:[`TabPanel`],props:Tt,slots:Object,setup(e){let t=fe(wt,null);return t||R(`tab-pane`,"`n-tab-pane` must be placed inside `n-tabs`."),{style:t.paneStyleRef,class:t.paneClassRef,mergedClsPrefix:t.mergedClsPrefixRef}},render(){return P(`div`,{class:[`${this.mergedClsPrefix}-tab-pane`,this.class],style:this.style},this.$slots)}}),Dt=Object.assign({internalLeftPadded:Boolean,internalAddable:Boolean,internalCreatedByPane:Boolean},Qe(Tt,[`displayDirective`])),Ot=J({__TAB__:!0,inheritAttrs:!1,name:`Tab`,props:Dt,setup(e){let{mergedClsPrefixRef:t,valueRef:n,typeRef:r,closableRef:i,tabStyleRef:a,addTabStyleRef:o,tabClassRef:s,addTabClassRef:c,tabChangeIdRef:l,onBeforeLeaveRef:u,triggerRef:d,handleAdd:f,activateTab:p,handleClose:m}=fe(wt);return{trigger:d,mergedClosable:L(()=>{if(e.internalAddable)return!1;let{closable:t}=e;return t===void 0?i.value:t}),style:a,addStyle:o,tabClass:s,addTabClass:c,clsPrefix:t,value:n,type:r,handleClose(t){t.stopPropagation(),!e.disabled&&m(e.name)},activateTab(){if(e.disabled)return;if(e.internalAddable){f();return}let{name:t}=e,r=++l.id;if(t!==n.value){let{value:i}=u;i?Promise.resolve(i(e.name,n.value)).then(e=>{e&&l.id===r&&p(t)}):p(t)}}}},render(){let{internalAddable:e,clsPrefix:t,name:n,disabled:r,label:o,tab:c,value:l,mergedClosable:u,trigger:d,$slots:{default:f}}=this,p=o??c;return P(`div`,{class:`${t}-tabs-tab-wrapper`},this.internalLeftPadded?P(`div`,{class:`${t}-tabs-tab-pad`}):null,P(`div`,Object.assign({key:n,"data-name":n,"data-disabled":r?!0:void 0},a({class:[`${t}-tabs-tab`,l===n&&`${t}-tabs-tab--active`,r&&`${t}-tabs-tab--disabled`,u&&`${t}-tabs-tab--closable`,e&&`${t}-tabs-tab--addable`,e?this.addTabClass:this.tabClass],onClick:d===`click`?this.activateTab:void 0,onMouseenter:d===`hover`?this.activateTab:void 0,style:e?this.addStyle:this.style},this.internalCreatedByPane?this.tabProps||{}:this.$attrs)),P(`span`,{class:`${t}-tabs-tab__label`},e?P(F,null,P(`div`,{class:`${t}-tabs-tab__height-placeholder`},`\xA0`),P(s,{clsPrefix:t},{default:()=>P(Ae,null)})):f?f():typeof p==`object`?p:Ze(p??n)),u&&this.type===`card`?P(i,{clsPrefix:t,class:`${t}-tabs-tab__close`,onClick:this.handleClose,disabled:r}):null))}}),kt=G(`tabs`,`
 box-sizing: border-box;
 width: 100%;
 display: flex;
 flex-direction: column;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
`,[A(`segment-type`,[G(`tabs-rail`,[g(`&.transition-disabled`,[G(`tabs-capsule`,`
 transition: none;
 `)])])]),A(`top`,[G(`tab-pane`,`
 padding: var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left);
 `)]),A(`left`,[G(`tab-pane`,`
 padding: var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left) var(--n-pane-padding-top);
 `)]),A(`left, right`,`
 flex-direction: row;
 `,[G(`tabs-bar`,`
 width: 2px;
 right: 0;
 transition:
 top .2s var(--n-bezier),
 max-height .2s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `),G(`tabs-tab`,`
 padding: var(--n-tab-padding-vertical); 
 `)]),A(`right`,`
 flex-direction: row-reverse;
 `,[G(`tab-pane`,`
 padding: var(--n-pane-padding-left) var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom);
 `),G(`tabs-bar`,`
 left: 0;
 `)]),A(`bottom`,`
 flex-direction: column-reverse;
 justify-content: flex-end;
 `,[G(`tab-pane`,`
 padding: var(--n-pane-padding-bottom) var(--n-pane-padding-right) var(--n-pane-padding-top) var(--n-pane-padding-left);
 `),G(`tabs-bar`,`
 top: 0;
 `)]),G(`tabs-rail`,`
 position: relative;
 padding: 3px;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 background-color: var(--n-color-segment);
 transition: background-color .3s var(--n-bezier);
 display: flex;
 align-items: center;
 `,[G(`tabs-capsule`,`
 border-radius: var(--n-tab-border-radius);
 position: absolute;
 pointer-events: none;
 background-color: var(--n-tab-color-segment);
 box-shadow: 0 1px 3px 0 rgba(0, 0, 0, .08);
 transition: transform 0.3s var(--n-bezier);
 `),G(`tabs-tab-wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[G(`tabs-tab`,`
 overflow: hidden;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[A(`active`,`
 font-weight: var(--n-font-weight-strong);
 color: var(--n-tab-text-color-active);
 `),g(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])])]),A(`flex`,[G(`tabs-nav`,`
 width: 100%;
 position: relative;
 `,[G(`tabs-wrapper`,`
 width: 100%;
 `,[G(`tabs-tab`,`
 margin-right: 0;
 `)])])]),G(`tabs-nav`,`
 box-sizing: border-box;
 line-height: 1.5;
 display: flex;
 transition: border-color .3s var(--n-bezier);
 `,[m(`prefix, suffix`,`
 display: flex;
 align-items: center;
 `),m(`prefix`,`padding-right: 16px;`),m(`suffix`,`padding-left: 16px;`)]),A(`top, bottom`,[g(`>`,[G(`tabs-nav`,[G(`tabs-nav-scroll-wrapper`,[g(`&::before`,`
 top: 0;
 bottom: 0;
 left: 0;
 width: 20px;
 `),g(`&::after`,`
 top: 0;
 bottom: 0;
 right: 0;
 width: 20px;
 `),A(`shadow-start`,[g(`&::before`,`
 box-shadow: inset 10px 0 8px -8px rgba(0, 0, 0, .12);
 `)]),A(`shadow-end`,[g(`&::after`,`
 box-shadow: inset -10px 0 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),A(`left, right`,[G(`tabs-nav-scroll-content`,`
 flex-direction: column;
 `),g(`>`,[G(`tabs-nav`,[G(`tabs-nav-scroll-wrapper`,[g(`&::before`,`
 top: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),g(`&::after`,`
 bottom: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),A(`shadow-start`,[g(`&::before`,`
 box-shadow: inset 0 10px 8px -8px rgba(0, 0, 0, .12);
 `)]),A(`shadow-end`,[g(`&::after`,`
 box-shadow: inset 0 -10px 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),G(`tabs-nav-scroll-wrapper`,`
 flex: 1;
 position: relative;
 overflow: hidden;
 `,[G(`tabs-nav-y-scroll`,`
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
 `)]),G(`tabs-nav-scroll-content`,`
 display: flex;
 position: relative;
 min-width: 100%;
 min-height: 100%;
 width: fit-content;
 box-sizing: border-box;
 `),G(`tabs-wrapper`,`
 display: inline-flex;
 flex-wrap: nowrap;
 position: relative;
 `),G(`tabs-tab-wrapper`,`
 display: flex;
 flex-wrap: nowrap;
 flex-shrink: 0;
 flex-grow: 0;
 `),G(`tabs-tab`,`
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
 `,[A(`disabled`,{cursor:`not-allowed`}),m(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),m(`label`,`
 display: flex;
 align-items: center;
 z-index: 1;
 `)]),G(`tabs-bar`,`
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
 `),A(`disabled`,`
 background-color: var(--n-tab-text-color-disabled)
 `)]),G(`tabs-pane-wrapper`,`
 position: relative;
 overflow: hidden;
 transition: max-height .2s var(--n-bezier);
 `),G(`tab-pane`,`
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
 `)]),G(`tabs-tab-pad`,`
 box-sizing: border-box;
 width: var(--n-tab-gap);
 flex-grow: 0;
 flex-shrink: 0;
 `),A(`line-type, bar-type`,[G(`tabs-tab`,`
 font-weight: var(--n-tab-font-weight);
 box-sizing: border-box;
 vertical-align: bottom;
 `,[g(`&:hover`,{color:`var(--n-tab-text-color-hover)`}),A(`active`,`
 color: var(--n-tab-text-color-active);
 font-weight: var(--n-tab-font-weight-active);
 `),A(`disabled`,{color:`var(--n-tab-text-color-disabled)`})])]),G(`tabs-nav`,[A(`line-type`,[A(`top`,[m(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),G(`tabs-nav-scroll-content`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),G(`tabs-bar`,`
 bottom: -1px;
 `)]),A(`left`,[m(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),G(`tabs-nav-scroll-content`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),G(`tabs-bar`,`
 right: -1px;
 `)]),A(`right`,[m(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),G(`tabs-nav-scroll-content`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),G(`tabs-bar`,`
 left: -1px;
 `)]),A(`bottom`,[m(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),G(`tabs-nav-scroll-content`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),G(`tabs-bar`,`
 top: -1px;
 `)]),m(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),G(`tabs-nav-scroll-content`,`
 transition: border-color .3s var(--n-bezier);
 `),G(`tabs-bar`,`
 border-radius: 0;
 `)]),A(`card-type`,[m(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),G(`tabs-pad`,`
 flex-grow: 1;
 transition: border-color .3s var(--n-bezier);
 `),G(`tabs-tab-pad`,`
 transition: border-color .3s var(--n-bezier);
 `),G(`tabs-tab`,`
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
 `,[A(`addable`,`
 padding-left: 8px;
 padding-right: 8px;
 font-size: 16px;
 justify-content: center;
 `,[m(`height-placeholder`,`
 width: 0;
 font-size: var(--n-tab-font-size);
 `),O(`disabled`,[g(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])]),A(`closable`,`padding-right: 8px;`),A(`active`,`
 background-color: #0000;
 font-weight: var(--n-tab-font-weight-active);
 color: var(--n-tab-text-color-active);
 `),A(`disabled`,`color: var(--n-tab-text-color-disabled);`)])]),A(`left, right`,`
 flex-direction: column; 
 `,[m(`prefix, suffix`,`
 padding: var(--n-tab-padding-vertical);
 `),G(`tabs-wrapper`,`
 flex-direction: column;
 `),G(`tabs-tab-wrapper`,`
 flex-direction: column;
 `,[G(`tabs-tab-pad`,`
 height: var(--n-tab-gap-vertical);
 width: 100%;
 `)])]),A(`top`,[A(`card-type`,[G(`tabs-scroll-padding`,`border-bottom: 1px solid var(--n-tab-border-color);`),m(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),G(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-top-right-radius: var(--n-tab-border-radius);
 `,[A(`active`,`
 border-bottom: 1px solid #0000;
 `)]),G(`tabs-tab-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),G(`tabs-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `)])]),A(`left`,[A(`card-type`,[G(`tabs-scroll-padding`,`border-right: 1px solid var(--n-tab-border-color);`),m(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),G(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-bottom-left-radius: var(--n-tab-border-radius);
 `,[A(`active`,`
 border-right: 1px solid #0000;
 `)]),G(`tabs-tab-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),G(`tabs-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `)])]),A(`right`,[A(`card-type`,[G(`tabs-scroll-padding`,`border-left: 1px solid var(--n-tab-border-color);`),m(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),G(`tabs-tab`,`
 border-top-right-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[A(`active`,`
 border-left: 1px solid #0000;
 `)]),G(`tabs-tab-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),G(`tabs-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `)])]),A(`bottom`,[A(`card-type`,[G(`tabs-scroll-padding`,`border-top: 1px solid var(--n-tab-border-color);`),m(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),G(`tabs-tab`,`
 border-bottom-left-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[A(`active`,`
 border-top: 1px solid #0000;
 `)]),G(`tabs-tab-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),G(`tabs-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `)])])])]),At=yt,jt=Object.assign(Object.assign({},ie.props),{value:[String,Number],defaultValue:[String,Number],trigger:{type:String,default:`click`},type:{type:String,default:`bar`},closable:Boolean,justifyContent:String,size:String,placement:{type:String,default:`top`},tabStyle:[String,Object],tabClass:String,addTabStyle:[String,Object],addTabClass:String,barWidth:Number,paneClass:String,paneStyle:[String,Object],paneWrapperClass:String,paneWrapperStyle:[String,Object],addable:[Boolean,Object],tabsPadding:{type:Number,default:0},animated:Boolean,onBeforeLeave:Function,onAdd:Function,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onClose:[Function,Array],labelSize:String,activeName:[String,Number],onActiveNameChange:[Function,Array]}),Mt=J({name:`Tabs`,props:jt,slots:Object,setup(t,{slots:r}){let{mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedComponentPropsRef:o}=n(t),s=ie(`Tabs`,`-tabs`,kt,et,t,i),c=h(null),d=h(null),f=h(null),p=h(null),m=h(null),g=h(null),_=h(!0),b=h(!0),x=de(t,[`labelSize`,`size`]),C=L(()=>x.value?x.value:o?.value?.Tabs?.size||`medium`),T=de(t,[`activeName`,`value`]),D=h(T.value??t.defaultValue??(r.default?S(r.default())[0]?.props?.name:null)),O=u(T,D),A={id:0},j=L(()=>{if(!(!t.justifyContent||t.type===`card`))return{display:`flex`,justifyContent:t.justifyContent}});v(O,()=>{A.id=0,I(),R()});function N(){let{value:e}=O;return e===null?null:c.value?.querySelector(`[data-name="${e}"]`)}function ee(e){if(t.type===`card`)return;let{value:n}=d;if(!n)return;let r=n.style.opacity===`0`;if(e){let a=`${i.value}-tabs-bar--disabled`,{barWidth:o,placement:s}=t;if(e.dataset.disabled===`true`?n.classList.add(a):n.classList.remove(a),[`top`,`bottom`].includes(s)){if(F([`top`,`maxHeight`,`height`]),typeof o==`number`&&e.offsetWidth>=o){let t=Math.floor((e.offsetWidth-o)/2)+e.offsetLeft;n.style.left=`${t}px`,n.style.maxWidth=`${o}px`}else n.style.left=`${e.offsetLeft}px`,n.style.maxWidth=`${e.offsetWidth}px`;n.style.width=`8192px`,r&&(n.style.transition=`none`),n.offsetWidth,r&&(n.style.transition=``,n.style.opacity=`1`)}else{if(F([`left`,`maxWidth`,`width`]),typeof o==`number`&&e.offsetHeight>=o){let t=Math.floor((e.offsetHeight-o)/2)+e.offsetTop;n.style.top=`${t}px`,n.style.maxHeight=`${o}px`}else n.style.top=`${e.offsetTop}px`,n.style.maxHeight=`${e.offsetHeight}px`;n.style.height=`8192px`,r&&(n.style.transition=`none`),n.offsetHeight,r&&(n.style.transition=``,n.style.opacity=`1`)}}}function P(){if(t.type===`card`)return;let{value:e}=d;e&&(e.style.opacity=`0`)}function F(e){let{value:t}=d;if(t)for(let n of e)t.style[n]=``}function I(){if(t.type===`card`)return;let e=N();e?ee(e):P()}function R(){let e=m.value?.$el;if(!e)return;let t=N();if(!t)return;let{scrollLeft:n,offsetWidth:r}=e,{offsetLeft:i,offsetWidth:a}=t;n>i?e.scrollTo({top:0,left:i,behavior:`smooth`}):i+a>n+r&&e.scrollTo({top:0,left:i+a-r,behavior:`smooth`})}let z=h(null),B=0,V=null;function te(e){let t=z.value;if(t){B=e.getBoundingClientRect().height;let n=`${B}px`,r=()=>{t.style.height=n,t.style.maxHeight=n};V?(r(),V(),V=null):V=r}}function ne(e){let t=z.value;if(t){let n=e.getBoundingClientRect().height,r=()=>{document.body.offsetHeight,t.style.maxHeight=`${n}px`,t.style.height=`${Math.max(B,n)}px`};V?(V(),V=null,r()):V=r}}function re(){let e=z.value;if(e){e.style.maxHeight=``,e.style.height=``;let{paneWrapperStyle:n}=t;if(typeof n==`string`)e.style.cssText=n;else if(n){let{maxHeight:t,height:r}=n;t!==void 0&&(e.style.maxHeight=t),r!==void 0&&(e.style.height=r)}}}let H={value:[]},oe=h(`next`);function U(e){let t=O.value,n=`next`;for(let r of H.value){if(r===t)break;if(r===e){n=`prev`;break}}oe.value=n,se(e)}function se(n){let{onActiveNameChange:r,onUpdateValue:i,"onUpdate:value":a}=t;r&&e(r,n),i&&e(i,n),a&&e(a,n),D.value=n}function W(n){let{onClose:r}=t;r&&e(r,n)}let G=!0;function ce(){let{value:e}=d;if(!e)return;G||=!1;let t=`transition-disabled`;e.classList.add(t),I(),e.classList.remove(t)}let K=h(null);function q({transitionDisabled:e}){let t=c.value;if(!t)return;e&&t.classList.add(`transition-disabled`);let n=N();n&&K.value&&(K.value.style.width=`${n.offsetWidth}px`,K.value.style.height=`${n.offsetHeight}px`,K.value.style.transform=`translateX(${n.offsetLeft-me(getComputedStyle(t).paddingLeft)}px)`,e&&K.value.offsetWidth),e&&t.classList.remove(`transition-disabled`)}v([O],()=>{t.type===`segment`&&ue(()=>{q({transitionDisabled:!1})})}),ae(()=>{t.type===`segment`&&q({transitionDisabled:!0})});let le=0;function J(e){if(e.contentRect.width===0&&e.contentRect.height===0||le===e.contentRect.width)return;le=e.contentRect.width;let{type:n}=t;if((n===`line`||n===`bar`)&&(G||t.justifyContent?.startsWith(`space`))&&ce(),n!==`segment`){let{placement:e}=t;_e((e===`top`||e===`bottom`?m.value?.$el:g.value)||null)}}let fe=At(J,64);v([()=>t.justifyContent,()=>t.size],()=>{ue(()=>{let{type:e}=t;(e===`line`||e===`bar`)&&ce()})});let Y=h(!1);function X(e){let{target:n,contentRect:{width:r,height:i}}=e,a=n.parentElement.parentElement.offsetWidth,o=n.parentElement.parentElement.offsetHeight,{placement:s}=t;if(!Y.value)s===`top`||s===`bottom`?a<r&&(Y.value=!0):o<i&&(Y.value=!0);else{let{value:e}=p;if(!e)return;s===`top`||s===`bottom`?a-r>e.$el.offsetWidth&&(Y.value=!1):o-i>e.$el.offsetHeight&&(Y.value=!1)}_e(m.value?.$el||null)}let he=At(X,64);function ge(){let{onAdd:e}=t;e&&e(),ue(()=>{let e=N(),{value:t}=m;!e||!t||t.scrollTo({left:e.offsetLeft,top:0,behavior:`smooth`})})}function _e(e){if(!e)return;let{placement:n}=t;if(n===`top`||n===`bottom`){let{scrollLeft:t,scrollWidth:n,offsetWidth:r}=e;_.value=t<=0,b.value=t+r>=n}else{let{scrollTop:t,scrollHeight:n,offsetHeight:r}=e;_.value=t<=0,b.value=t+r>=n}}let ve=At(e=>{_e(e.target)},64);y(wt,{triggerRef:k(t,`trigger`),tabStyleRef:k(t,`tabStyle`),tabClassRef:k(t,`tabClass`),addTabStyleRef:k(t,`addTabStyle`),addTabClassRef:k(t,`addTabClass`),paneClassRef:k(t,`paneClass`),paneStyleRef:k(t,`paneStyle`),mergedClsPrefixRef:i,typeRef:k(t,`type`),closableRef:k(t,`closable`),valueRef:O,tabChangeIdRef:A,onBeforeLeaveRef:k(t,`onBeforeLeave`),activateTab:U,handleClose:W,handleAdd:ge}),l(()=>{I(),R()}),w(()=>{let{value:e}=f;if(!e)return;let{value:t}=i,n=`${t}-tabs-nav-scroll-wrapper--shadow-start`,r=`${t}-tabs-nav-scroll-wrapper--shadow-end`;_.value?e.classList.remove(n):e.classList.add(n),b.value?e.classList.remove(r):e.classList.add(r)});let ye={syncBarPosition:()=>{I()}},be=()=>{q({transitionDisabled:!0})},xe=L(()=>{let{value:e}=C,{type:n}=t,r=`${e}${{card:`Card`,bar:`Bar`,line:`Line`,segment:`Segment`}[n]}`,{self:{barColor:i,closeIconColor:a,closeIconColorHover:o,closeIconColorPressed:c,tabColor:l,tabBorderColor:u,paneTextColor:d,tabFontWeight:f,tabBorderRadius:p,tabFontWeightActive:m,colorSegment:h,fontWeightStrong:g,tabColorSegment:_,closeSize:v,closeIconSize:y,closeColorHover:b,closeColorPressed:x,closeBorderRadius:S,[M(`panePadding`,e)]:w,[M(`tabPadding`,r)]:T,[M(`tabPaddingVertical`,r)]:D,[M(`tabGap`,r)]:O,[M(`tabGap`,`${r}Vertical`)]:k,[M(`tabTextColor`,n)]:A,[M(`tabTextColorActive`,n)]:j,[M(`tabTextColorHover`,n)]:N,[M(`tabTextColorDisabled`,n)]:ee,[M(`tabFontSize`,e)]:P},common:{cubicBezierEaseInOut:F}}=s.value;return{"--n-bezier":F,"--n-color-segment":h,"--n-bar-color":i,"--n-tab-font-size":P,"--n-tab-text-color":A,"--n-tab-text-color-active":j,"--n-tab-text-color-disabled":ee,"--n-tab-text-color-hover":N,"--n-pane-text-color":d,"--n-tab-border-color":u,"--n-tab-border-radius":p,"--n-close-size":v,"--n-close-icon-size":y,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-border-radius":S,"--n-close-icon-color":a,"--n-close-icon-color-hover":o,"--n-close-icon-color-pressed":c,"--n-tab-color":l,"--n-tab-font-weight":f,"--n-tab-font-weight-active":m,"--n-tab-padding":T,"--n-tab-padding-vertical":D,"--n-tab-gap":O,"--n-tab-gap-vertical":k,"--n-pane-padding-left":E(w,`left`),"--n-pane-padding-right":E(w,`right`),"--n-pane-padding-top":E(w,`top`),"--n-pane-padding-bottom":E(w,`bottom`),"--n-font-weight-strong":g,"--n-tab-color-segment":_}}),Se=a?pe(`tabs`,L(()=>`${C.value[0]}${t.type[0]}`),xe,t):void 0;return Object.assign({mergedClsPrefix:i,mergedValue:O,renderedNames:new Set,segmentCapsuleElRef:K,tabsPaneWrapperRef:z,tabsElRef:c,barElRef:d,addTabInstRef:p,xScrollInstRef:m,scrollWrapperElRef:f,addTabFixed:Y,tabWrapperStyle:j,handleNavResize:fe,mergedSize:C,handleScroll:ve,handleTabsResize:he,cssVars:a?void 0:xe,themeClass:Se?.themeClass,animationDirection:oe,renderNameListRef:H,yScrollElRef:g,handleSegmentResize:be,onAnimationBeforeLeave:te,onAnimationEnter:ne,onAnimationAfterEnter:re,onRender:Se?.onRender},ye)},render(){let{mergedClsPrefix:e,type:t,placement:n,addTabFixed:r,addable:i,mergedSize:a,renderNameListRef:o,onRender:s,paneWrapperClass:c,paneWrapperStyle:l,$slots:{default:u,prefix:d,suffix:p}}=this;s?.();let m=u?S(u()).filter(e=>e.type.__TAB_PANE__===!0):[],h=u?S(u()).filter(e=>e.type.__TAB__===!0):[],g=!h.length,_=t===`card`,v=t===`segment`,y=!_&&!v&&this.justifyContent;o.value=[];let b=()=>{let t=P(`div`,{style:this.tabWrapperStyle,class:`${e}-tabs-wrapper`},y?null:P(`div`,{class:`${e}-tabs-scroll-padding`,style:n===`top`||n===`bottom`?{width:`${this.tabsPadding}px`}:{height:`${this.tabsPadding}px`}}),g?m.map((e,t)=>(o.value.push(e.props.name),It(P(Ot,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0&&(!y||y===`center`||y===`start`||y===`end`)}),e.children?{default:e.children.tab}:void 0)))):h.map((e,t)=>(o.value.push(e.props.name),It(t!==0&&!y?Ft(e):e))),!r&&i&&_?Pt(i,(g?m.length:h.length)!==0):null,y?null:P(`div`,{class:`${e}-tabs-scroll-padding`,style:{width:`${this.tabsPadding}px`}}));return P(`div`,{ref:`tabsElRef`,class:`${e}-tabs-nav-scroll-content`},_&&i?P(re,{onResize:this.handleTabsResize},{default:()=>t}):t,_?P(`div`,{class:`${e}-tabs-pad`}):null,_?null:P(`div`,{ref:`barElRef`,class:`${e}-tabs-bar`}))},x=v?`top`:n;return P(`div`,{class:[`${e}-tabs`,this.themeClass,`${e}-tabs--${t}-type`,`${e}-tabs--${a}-size`,y&&`${e}-tabs--flex`,`${e}-tabs--${x}`],style:this.cssVars},P(`div`,{class:[`${e}-tabs-nav--${t}-type`,`${e}-tabs-nav--${x}`,`${e}-tabs-nav`]},f(d,t=>t&&P(`div`,{class:`${e}-tabs-nav__prefix`},t)),v?P(re,{onResize:this.handleSegmentResize},{default:()=>P(`div`,{class:`${e}-tabs-rail`,ref:`tabsElRef`},P(`div`,{class:`${e}-tabs-capsule`,ref:`segmentCapsuleElRef`},P(`div`,{class:`${e}-tabs-wrapper`},P(`div`,{class:`${e}-tabs-tab`}))),g?m.map((e,t)=>(o.value.push(e.props.name),P(Ot,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0}),e.children?{default:e.children.tab}:void 0))):h.map((e,t)=>(o.value.push(e.props.name),t===0?e:Ft(e))))}):P(re,{onResize:this.handleNavResize},{default:()=>P(`div`,{class:`${e}-tabs-nav-scroll-wrapper`,ref:`scrollWrapperElRef`},[`top`,`bottom`].includes(x)?P(nt,{ref:`xScrollInstRef`,onScroll:this.handleScroll},{default:b}):P(`div`,{class:`${e}-tabs-nav-y-scroll`,onScroll:this.handleScroll,ref:`yScrollElRef`},b()))}),r&&i&&_?Pt(i,!0):null,f(p,t=>t&&P(`div`,{class:`${e}-tabs-nav__suffix`},t))),g&&(this.animated&&(x===`top`||x===`bottom`)?P(`div`,{ref:`tabsPaneWrapperRef`,style:l,class:[`${e}-tabs-pane-wrapper`,c]},Nt(m,this.mergedValue,this.renderedNames,this.onAnimationBeforeLeave,this.onAnimationEnter,this.onAnimationAfterEnter,this.animationDirection)):Nt(m,this.mergedValue,this.renderedNames)))}});function Nt(e,t,n,i,a,o,s){let c=[];return e.forEach(e=>{let{name:i,displayDirective:a,"display-directive":o}=e.props,s=e=>a===e||o===e,l=t===i;if(e.key!==void 0&&(e.key=i),l||s(`show`)||s(`show:lazy`)&&n.has(i)){n.has(i)||n.add(i);let t=!s(`if`);c.push(t?r(e,[[ne,l]]):e)}}),s?P(se,{name:`${s}-transition`,onBeforeLeave:i,onEnter:a,onAfterEnter:o},{default:()=>c}):c}function Pt(e,t){return P(Ot,{ref:`addTabInstRef`,key:`__addable`,name:`__addable`,internalCreatedByPane:!0,internalAddable:!0,internalLeftPadded:t,disabled:typeof e==`object`&&e.disabled})}function Ft(e){let t=K(e);return t.props?t.props.internalLeftPadded=!0:t.props={internalLeftPadded:!0},t}function It(e){return Array.isArray(e.dynamicProps)?e.dynamicProps.includes(`internalLeftPadded`)||e.dynamicProps.push(`internalLeftPadded`):e.dynamicProps=[`internalLeftPadded`],e}function Lt(){let e=h(``),t=p(),n=h(),r=h(``),i=h(``),a=h(``),o=L(()=>t.value&&JSON.stringify(Ve(t.value.rules))),s=L(()=>o.value!==JSON.stringify(n.value)),c=h(null),l=h([]),u=h([]),d=p(),f=L(()=>{let e=t.value?.rules;if(!(s.value||!e||!c.value||!(l.value.length||u.value.length))&&!(!e.locations.some(e=>e.id===c.value)||!l.value.every(t=>e.categories.some(e=>e.id===t))))return{location:c.value,ids:[...l.value],catalogs:u.value.map(Number)}});v(f,()=>{d.value=void 0},{flush:`sync`});function m(){n.value=t.value&&Ve(t.value.rules),c.value=null,l.value=[],u.value=[],i.value=a.value=``}function g(){r.value||s.value||(e.value=``,t.value=void 0,m())}async function _(o){if(!(r.value||(o===`load`?s.value:!s.value))){r.value=o,a.value=i.value=``;try{let r=o===`load`?await be(e.value):await ve(e.value,Ie(n.value,t.value.roots));t.value=Fe(r),m(),o===`save`&&(a.value=`已保存归档规则`)}catch(e){i.value=e.message}finally{r.value=``}}}async function y(t){let n=f.value;if(!(r.value||!n||!t&&!d.value?.directories.length)){r.value=t?`preview`:`create`,i.value=a.value=``,d.value=void 0;try{let r=await we(e.value,n.location,n.ids,t,n.catalogs);if(f.value!==n)return;if(r.directories.some(e=>!Be(e)))throw Error(`未收到有效的相对目录，请检查服务端配置`);t?d.value=r:a.value=`已创建 ${r.created} 个目录`}catch(e){f.value===n&&(i.value=e.message)}finally{r.value=``}}}return{token:e,config:t,draft:n,busy:r,dirty:s,error:i,notice:a,apply:_,revert:m,close:g,location:c,categoryIds:l,catalogIds:u,selection:f,directories:d,prepare:y}}var Rt={class:`archive`,"aria-label":`立创手册归档`},zt={class:`access`},Bt=[`inert`],Vt={class:`options`},Ht={class:`toggle`},Ut={class:`toggle`},Wt={class:`layout`},Gt={key:0},Kt={id:`archive-manufacturers`},qt=[`value`],Jt={class:`scroll`},Yt={key:0},Xt={key:0,class:`scroll`},Zt={key:0,class:`scroll`},Qt={key:0,class:`scroll`},$t={key:0},en={key:0},tn={key:4},nn={class:`paths`,role:`status`},rn={key:6},an={class:`status`},on={key:1,class:`save-bar`},sn={role:`status`},cn=ce(J({__name:`ArchiveSettings`,emits:[`dirty`],setup(e,{emit:n}){let{match:r,options:i,cursor:a,loading:o,error:s,load:c}=He(()=>`lcsc`),l=n,{token:u,config:d,draft:f,busy:p,dirty:m,error:h,notice:g,apply:_,close:y,revert:x,location:S,categoryIds:C,catalogIds:w,selection:E,directories:O,prepare:k}=Lt();v(m,e=>l(`dirty`,e),{flush:`sync`});let A=L(()=>d.value?.roots.map(e=>({label:e,value:e}))??[]),j=L(()=>d.value?Me(d.value.rules):[]),M=L(()=>d.value?ze(d.value.rules):[]),P=L(()=>[`一级分类`,f.value?.second_level&&`二级分类`,f.value?.by_manufacturer&&`厂家`,`手册.pdf`].filter(Boolean).join(` / `)),I=[{label:`原厂`,value:`original`},{label:`首发时归属`,value:`historical`},{label:`当前归属`,value:`current`}],R=[{label:`商品编号`,value:`product_id`},{label:`型号`,value:`model_no`},{label:`文件`,value:`file`}];function te(){f.value?.locations.push({id:Le(`loc`),root:`default`,path:``})}function ne(){f.value?.categories.push({id:Le(`cat`),primary:``,secondary:``,catalog_ids:``})}return(e,n)=>(H(),V(`section`,Rt,[z(`div`,zt,[n[21]||=z(`div`,null,[z(`h3`,null,`立创手册归档`),z(`p`,null,`目录规则只影响新导入，厂家别名和归属修正也可用于查找旧手册。管理令牌不写入本地存储。`)],-1),N(D($),{align:`center`,size:`small`},{default:Y(()=>[D(d)?U(``,!0):(H(),W(D(Z),{key:0,value:D(u),"onUpdate:value":n[0]||=e=>T(u)?u.value=e:null,type:`password`,"show-password-on":`click`,disabled:!!D(p),placeholder:`ADMIN_TOKEN`,"input-props":{autocomplete:`off`,"aria-label":`归档管理令牌`},onKeyup:n[1]||=ee(e=>D(_)(`load`),[`enter`])},null,8,[`value`,`disabled`])),N(D(X),{type:D(d)?`default`:`primary`,loading:D(p)===`load`,disabled:D(m)||!!D(p)||!D(u).trim(),onClick:n[2]||=e=>D(_)(`load`)},{default:Y(()=>[B(t(D(d)?`重新加载`:`加载归档规则`),1)]),_:1},8,[`type`,`loading`,`disabled`]),D(d)?(H(),W(D(X),{key:1,disabled:D(m)||!!D(p),onClick:D(y)},{default:Y(()=>[...n[20]||=[B(`清除令牌`,-1)]]),_:1},8,[`disabled`,`onClick`])):U(``,!0)]),_:1})]),D(f)&&D(d)?(H(),V(`div`,{key:0,inert:!!D(p)},[z(`div`,Vt,[z(`label`,null,[n[22]||=B(`分类来源 `,-1),N(D(Q),{value:D(f).classification,"onUpdate:value":n[3]||=e=>D(f).classification=e,"aria-label":`分类来源`,options:[{label:`立创分类`,value:`lcsc`},{label:`预设分类`,value:`preset`}]},null,8,[`value`])]),z(`label`,null,[n[23]||=B(`厂家归属`,-1),N(D(Q),{value:D(f).ownership,"onUpdate:value":n[4]||=e=>D(f).ownership=e,options:I,"aria-label":`厂家归属`},null,8,[`value`])]),z(`label`,Ht,[n[24]||=B(`二级分类`,-1),N(D(Je),{value:D(f).second_level,"onUpdate:value":n[5]||=e=>D(f).second_level=e,"aria-label":`二级分类`},null,8,[`value`])]),z(`label`,Ut,[n[25]||=B(`按厂家分目录`,-1),N(D(Je),{value:D(f).by_manufacturer,"onUpdate:value":n[6]||=e=>D(f).by_manufacturer=e,"aria-label":`按厂家分目录`},null,8,[`value`])])]),z(`p`,Wt,[n[26]||=B(`目录结构 `,-1),z(`code`,null,t(P.value),1)]),D(f).ownership===`historical`?(H(),V(`p`,Gt,`按型号首发日期与收购日期判断归属。可在「单项修正」补充首发日期。`)):U(``,!0),z(`datalist`,Kt,[(H(!0),V(F,null,b(D(f).manufacturers,(e,t)=>(H(),V(`option`,{key:t,value:e.name},null,8,qt))),128))]),N(D(Re),{class:`sections`,"default-expanded-names":[`locations`]},{default:Y(()=>[N(D(Pe),{name:`locations`,title:`存储位置 · ${D(f).locations.length}`},{default:Y(()=>[n[30]||=z(`p`,null,`选择部署时登记的根名，前缀相对于该根目录。内置位置不可删除；要删除当前默认位置，请先改选默认项。`,-1),z(`div`,Jt,[N(D(Ne),{size:`small`,class:`locations`},{default:Y(()=>[n[28]||=z(`thead`,null,[z(`tr`,null,[z(`th`,null,`默认`),z(`th`,null,`根名`),z(`th`,null,`相对前缀`),z(`th`,null,`操作`)])],-1),z(`tbody`,null,[(H(!0),V(F,null,b(D(f).locations,(e,t)=>(H(),V(`tr`,{key:e.id},[z(`td`,null,[N(D(ke),{name:`default-location`,checked:D(f).default_location===e.id,"aria-label":`设位置 ${t+1} 为默认`,"onUpdate:checked":t=>D(f).default_location=e.id},null,8,[`checked`,`aria-label`,`onUpdate:checked`])]),z(`td`,null,[N(D(Q),{value:e.root,"onUpdate:value":t=>e.root=t,size:`small`,options:A.value,disabled:e.id==="default","aria-label":`存储根名`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),z(`td`,null,[N(D(Z),{value:e.path,"onUpdate:value":t=>e.path=t,size:`small`,disabled:e.id==="default","input-props":{"aria-label":`相对前缀`},placeholder:e.id==="default"?`根目录`:`如 研发/手册，留空使用根目录`},null,8,[`value`,`onUpdate:value`,`disabled`,`placeholder`])]),z(`td`,null,[e.id==="default"?(H(),V(`span`,Yt,`内置`)):(H(),W(D(X),{key:1,text:``,type:`error`,disabled:D(f).default_location===e.id,onClick:e=>D(f).locations.splice(t,1)},{default:Y(()=>[...n[27]||=[B(`删除`,-1)]]),_:1},8,[`disabled`,`onClick`]))])]))),128))])]),_:1})]),N(D(X),{size:`small`,secondary:``,onClick:te},{default:Y(()=>[...n[29]||=[B(`添加位置`,-1)]]),_:1})]),_:1},8,[`title`]),N(D(Pe),{name:`categories`,title:`预设分类 · ${D(f).categories.length}`},{default:Y(()=>[n[34]||=z(`p`,null,`使用预设分类时按立创分类 ID 匹配。也可不填 ID，在导入时手动指定。关闭二级分类时保留已填的二级名称。`,-1),D(f).categories.length?(H(),V(`div`,Xt,[N(D(Ne),{size:`small`},{default:Y(()=>[n[32]||=z(`thead`,null,[z(`tr`,null,[z(`th`,null,`一级分类`),z(`th`,null,`二级分类（可选）`),z(`th`,null,`立创分类 ID（可选）`),z(`th`,null,`操作`)])],-1),z(`tbody`,null,[(H(!0),V(F,null,b(D(f).categories,(e,t)=>(H(),V(`tr`,{key:e.id},[z(`td`,null,[N(D(Z),{value:e.primary,"onUpdate:value":t=>e.primary=t,size:`small`,placeholder:`如 模拟芯片`,"input-props":{"aria-label":`一级分类`}},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(Z),{value:e.secondary,"onUpdate:value":t=>e.secondary=t,size:`small`,placeholder:`如 运放`,disabled:!D(f).second_level,"input-props":{"aria-label":`二级分类`}},null,8,[`value`,`onUpdate:value`,`disabled`])]),z(`td`,null,[N(D(Z),{value:e.catalog_ids,"onUpdate:value":t=>e.catalog_ids=t,size:`small`,placeholder:`多个用逗号分隔`,"input-props":{"aria-label":`立创分类 ID`}},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(X),{text:``,type:`error`,onClick:e=>D(f).categories.splice(t,1)},{default:Y(()=>[...n[31]||=[B(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):U(``,!0),N(D(X),{size:`small`,secondary:``,onClick:ne},{default:Y(()=>[...n[33]||=[B(`添加分类`,-1)]]),_:1})]),_:1},8,[`title`]),N(D(Pe),{name:`manufacturers`,title:`厂家别名与收购 · ${D(f).manufacturers.length}`},{default:Y(()=>[n[39]||=z(`p`,null,`每行一个厂家，别名逐个添加，按回车确认。发生收购时，填写收购方名称和收购日期。`,-1),D(f).manufacturers.length?(H(),V(`div`,Zt,[N(D(Ne),{size:`small`,class:`wide`},{default:Y(()=>[n[37]||=z(`thead`,null,[z(`tr`,null,[z(`th`,null,`厂家名称`),z(`th`,null,`别名`),z(`th`,null,`收购方`),z(`th`,null,`收购日期`),z(`th`,null,`操作`)])],-1),z(`tbody`,null,[(H(!0),V(F,null,b(D(f).manufacturers,(e,t)=>(H(),V(`tr`,{key:t},[z(`td`,null,[N(D(Z),{value:e.name,"onUpdate:value":t=>e.name=t,size:`small`,placeholder:`标准名称`,"input-props":{"aria-label":`厂家名称`}},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(Ct),{value:e.aliases,"onUpdate:value":t=>e.aliases=t,"input-props":{placeholder:`输入别名`}},{trigger:Y(({activate:e})=>[N(D(X),{size:`tiny`,secondary:``,onClick:e},{default:Y(()=>[...n[35]||=[B(`添加别名`,-1)]]),_:1},8,[`onClick`])]),_:1},8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(Z),{value:e.successor,"onUpdate:value":t=>e.successor=t,size:`small`,placeholder:`可选`,"input-props":{"aria-label":`收购方`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(Z),{value:e.acquired_on,"onUpdate:value":t=>e.acquired_on=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`收购日期`}},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(X),{text:``,type:`error`,onClick:e=>D(f).manufacturers.splice(t,1)},{default:Y(()=>[...n[36]||=[B(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):U(``,!0),N(D(X),{size:`small`,secondary:``,onClick:n[7]||=e=>D(f).manufacturers.push({name:``,aliases:[],successor:``,acquired_on:``})},{default:Y(()=>[...n[38]||=[B(`添加厂家`,-1)]]),_:1})]),_:1},8,[`title`]),N(D(Pe),{name:`overrides`,title:`单项修正 · ${D(f).overrides.length}`},{default:Y(()=>[n[43]||=z(`p`,null,`每行只匹配一个条件。填写型号原厂或首发日期，也可两项都填。`,-1),D(f).overrides.length?(H(),V(`div`,Qt,[N(D(Ne),{size:`small`,class:`wide`},{default:Y(()=>[n[41]||=z(`thead`,null,[z(`tr`,null,[z(`th`,null,`匹配条件`),z(`th`,null,`匹配值`),z(`th`,null,`型号原厂`),z(`th`,null,`首发日期`),z(`th`,null,`操作`)])],-1),z(`tbody`,null,[(H(!0),V(F,null,b(D(f).overrides,(e,t)=>(H(),V(`tr`,{key:t},[z(`td`,null,[N(D(Q),{value:e.field,"onUpdate:value":t=>e.field=t,size:`small`,options:R,"aria-label":`匹配条件`},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(Z),{value:e.value,"onUpdate:value":t=>e.value=t,size:`small`,placeholder:e.field===`file`?`文件相对路径`:`完整编号或型号`,"input-props":{"aria-label":`匹配值`}},null,8,[`value`,`onUpdate:value`,`placeholder`])]),z(`td`,null,[N(D(Z),{value:e.manufacturer,"onUpdate:value":t=>e.manufacturer=t,size:`small`,placeholder:`原厂名称`,"input-props":{"aria-label":`型号原厂`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(Z),{value:e.release_date,"onUpdate:value":t=>e.release_date=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`首发日期`}},null,8,[`value`,`onUpdate:value`])]),z(`td`,null,[N(D(X),{text:``,type:`error`,onClick:e=>D(f).overrides.splice(t,1)},{default:Y(()=>[...n[40]||=[B(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):U(``,!0),N(D(X),{size:`small`,secondary:``,onClick:n[8]||=e=>D(f).overrides.push({field:`product_id`,value:``,manufacturer:``,release_date:``})},{default:Y(()=>[...n[42]||=[B(`添加修正`,-1)]]),_:1})]),_:1},8,[`title`]),N(D(Pe),{name:`directories`,title:`预建目录`},{default:Y(()=>[D(m)?(H(),V(`p`,$t,`请先保存或撤销归档规则改动，再预览目录。`)):(H(),W(D($),{key:1,vertical:``,size:12},{default:Y(()=>[N(D(Q),{value:D(S),"onUpdate:value":n[9]||=e=>T(S)?S.value=e:null,clearable:``,options:j.value,placeholder:`选择要预建目录的存储位置`,"aria-label":`预建位置`},null,8,[`value`,`options`]),M.value.length?(H(),V(`strong`,en,`本地预设`)):U(``,!0),M.value.length?(H(),W(D(We),{key:1,value:D(C),"onUpdate:value":n[10]||=e=>T(C)?C.value=e:null},{default:Y(()=>[N(D($),null,{default:Y(()=>[(H(!0),V(F,null,b(M.value,e=>(H(),W(D(Ge),{key:e.value,value:e.value,label:e.label},null,8,[`value`,`label`]))),128))]),_:1})]),_:1},8,[`value`])):U(``,!0),N(D($),{align:`center`,size:`small`},{default:Y(()=>[N(D(Z),{value:D(r),"onUpdate:value":n[11]||=e=>T(r)?r.value=e:null,clearable:``,maxlength:200,placeholder:`立创分类名，如 MCU`,onKeyup:n[12]||=ee(e=>D(c)(),[`enter`])},null,8,[`value`]),N(D(X),{loading:D(o),onClick:n[13]||=e=>D(c)()},{default:Y(()=>[...n[44]||=[B(`联网查立创分类`,-1)]]),_:1},8,[`loading`]),D(a)?(H(),W(D(X),{key:0,size:`small`,disabled:D(o),onClick:n[14]||=e=>D(c)(!0)},{default:Y(()=>[...n[45]||=[B(`加载更多`,-1)]]),_:1},8,[`disabled`])):U(``,!0)]),_:1}),D(s)?(H(),W(D(Ue),{key:2,type:`warning`},{default:Y(()=>[B(t(D(s)),1)]),_:1})):U(``,!0),D(i).length||D(w).length?(H(),W(D(Q),{key:3,value:D(w),"onUpdate:value":n[15]||=e=>T(w)?w.value=e:null,options:D(i),multiple:``,filterable:``,clearable:``,placeholder:`选择要预建的立创分类`,"aria-label":`立创分类目录`},null,8,[`value`,`options`])):U(``,!0),D(w).length?(H(),V(`p`,tn,`预览和创建时会查询立创分类树，按首、末级建目录，不下载手册。`)):U(``,!0),N(D(X),{size:`small`,disabled:!D(E)||!!D(p),loading:D(p)===`preview`,onClick:n[16]||=e=>D(k)(!0)},{default:Y(()=>[...n[46]||=[B(`预览目录`,-1)]]),_:1},8,[`disabled`,`loading`]),D(O)?(H(),V(F,{key:5},[z(`div`,nn,[z(`p`,null,`相对目录 · `+t(D(O).directories.length)+` 个`,1),(H(!0),V(F,null,b(D(O).directories,e=>(H(),V(`code`,{key:e},t(e),1))),128))]),D(O).directories.length?(H(),W(D(X),{key:0,type:`primary`,size:`small`,onClick:n[17]||=e=>D(k)(!1)},{default:Y(()=>[...n[47]||=[B(`确认批量创建`,-1)]]),_:1})):U(``,!0)],64)):U(``,!0),D(p)===`create`?(H(),V(`span`,rn,`正在创建目录…`)):U(``,!0)]),_:1}))]),_:1})]),_:1})],8,Bt)):U(``,!0),z(`div`,an,[D(h)?(H(),W(D(Ue),{key:0,type:`error`,closable:``,onClose:n[18]||=e=>h.value=``},{default:Y(()=>[B(t(D(h)),1)]),_:1})):U(``,!0),D(d)?(H(),V(`footer`,on,[z(`div`,sn,t(D(m)?`归档规则有未保存改动`:D(g)||`已加载归档规则`),1),N(D($),null,{default:Y(()=>[N(D(X),{disabled:!D(m)||!!D(p),onClick:D(x)},{default:Y(()=>[...n[48]||=[B(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),N(D(X),{type:`primary`,disabled:!D(m)||!!D(p),loading:D(p)===`save`,onClick:n[19]||=e=>D(_)(`save`)},{default:Y(()=>[...n[49]||=[B(`保存归档规则`,-1)]]),_:1},8,[`disabled`,`loading`])]),_:1})])):U(``,!0)])]))}}),[[`__scopeId`,`data-v-1dd989b1`]]),ln={class:`setting-info`},un={class:`setting-title`},dn=[`for`],fn={key:2,class:`category-label`},pn={key:0,class:`variable`},mn={class:`description`},hn={key:1,class:`disabled-reason`},gn={class:`metadata`},_n={key:0},vn={key:1,class:`risk`},yn={key:2},bn=ce(J({__name:`SettingField`,props:{name:{},spec:{},value:{type:[Number,Boolean,String]},dirty:{type:Boolean},disabled:{type:Boolean},disabledReason:{},busy:{type:Boolean},showVariables:{type:Boolean},category:{}},emits:[`change`,`reset`],setup(e,{emit:n}){let r=e,i=n,a=[{label:`本地 OCR 服务`,value:`local`},{label:`远程视觉模型`,value:`remote`}],o=L(()=>r.spec.lo!==null||r.spec.hi!==null?`${r.spec.lo??`不限`}–${r.spec.hi??`不限`}`:``),s=L(()=>[`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`].includes(r.name)),c=L(()=>r.spec.group===`索引吞吐`||r.spec.group===`文档提取`);return(n,r)=>(H(),V(`div`,{class:j([`setting-row`,{dirty:e.dirty,inactive:e.disabled}])},[z(`div`,ln,[z(`div`,un,[z(`label`,{for:`setting-${e.name}`},t(e.spec.label),9,dn),e.dirty?(H(),W(D(Se),{key:0,size:`small`,type:`warning`,bordered:!1},{default:Y(()=>[...r[5]||=[B(`未保存`,-1)]]),_:1})):e.spec.overridden?(H(),W(D(Se),{key:1,size:`small`,bordered:!1},{default:Y(()=>[...r[6]||=[B(`已自定义`,-1)]]),_:1})):U(``,!0),e.category?(H(),V(`span`,fn,t(e.category),1)):U(``,!0)]),e.showVariables?(H(),V(`code`,pn,[B(t(e.name),1),e.spec.env_key?(H(),V(F,{key:0},[B(` · `+t(e.spec.env_key),1)],64)):U(``,!0)])):U(``,!0),z(`div`,mn,t(e.spec.desc),1),e.disabled?(H(),V(`div`,hn,t(e.disabledReason),1)):U(``,!0),z(`div`,gn,[z(`span`,null,`默认：`+t(e.spec.default===``?`留空`:e.spec.default),1),o.value?(H(),V(`span`,_n,`范围：`+t(o.value),1)):U(``,!0),s.value?(H(),V(`span`,vn,`须与已有向量匹配`)):c.value?(H(),V(`span`,yn,`下一轮索引生效`)):U(``,!0)])]),z(`div`,{class:j([`setting-control`,{wide:e.spec.kind===`str`}])},[e.spec.kind===`bool`?(H(),W(D(Je),{key:0,value:!!e.value,disabled:e.disabled||e.busy,"aria-label":e.spec.label,"onUpdate:value":r[0]||=e=>i(`change`,e)},null,8,[`value`,`disabled`,`aria-label`])):e.name===`ocr_backend`?(H(),W(D(Q),{key:1,value:String(e.value),options:a,disabled:e.busy,to:`.settings-page`,"aria-label":e.spec.label,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":r[1]||=e=>i(`change`,e)},null,8,[`value`,`disabled`,`aria-label`,`input-props`])):e.spec.kind===`int`||e.spec.kind===`float`?(H(),W(D(je),{key:2,value:Number(e.value),min:e.spec.lo??void 0,max:e.spec.hi??void 0,step:e.spec.kind===`int`?1:.1,precision:e.spec.kind===`int`?0:2,disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":r[2]||=e=>e!==null&&i(`change`,e)},null,8,[`value`,`min`,`max`,`step`,`precision`,`disabled`,`input-props`])):(H(),W(D(Z),{key:3,value:String(e.value??``),disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},placeholder:`留空使用默认行为`,"onUpdate:value":r[3]||=e=>i(`change`,e)},null,8,[`value`,`disabled`,`input-props`])),e.spec.overridden||e.dirty?(H(),W(D(X),{key:4,text:``,size:`small`,disabled:e.busy,class:`reset-button`,"aria-label":`${e.dirty?`撤销该项`:`恢复默认`}：${e.spec.label}`,onClick:r[4]||=e=>i(`reset`)},{default:Y(()=>[B(t(e.dirty?`撤销该项`:`恢复默认`),1)]),_:1},8,[`disabled`,`aria-label`])):U(``,!0)],2)],2))}}),[[`__scopeId`,`data-v-1e146923`]]),xn=[{id:`services`,title:`服务与模型`,description:`接入服务、选择嵌入和重排模型。`,hint:`嵌入模型、维度和输入类型必须与已有向量分区匹配。切换不会自动重建索引；密钥仍由环境变量提供。`,primary:[`embed_base_url`,`embed_model`,`embed_dimensions`,`reranker_model`],advanced:[`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`,`vector_models_exclude`,`vector_coverage_min`]},{id:`index`,title:`索引与并发`,description:`调整本地解析、OCR 请求和向量化吞吐。`,hint:`本地解析进程可同时处理不同文档；OCR 通路为整轮共用，两者不相乘。高性能机器可提高解析并发，OCR 还受服务端算力和限流约束。保存后下一轮索引生效。`,primary:[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`],advanced:[`chunk_max_chars`,`chunk_overlap_chars`,`embed_attempts`]},{id:`ocr`,title:`OCR 与提取`,description:`配置识别后端、低文本页筛选和提取质量。`,hint:`优先配置后端与内容筛选；提高 DPI 会增加渲染、传输和识别成本。已有文档不会因改配置而自动重新索引。`,primary:[`ocr_backend`,`ocr_url`,`ocr_api_base`,`ocr_model`,`ocr_smart_filter`,`ocr_min_chars`],advanced:[`ocr_timeout`,`ocr_dpi`,`ocr_prompt`,`min_chars_per_page`,`table_min_ratio`,`table_regions`]},{id:`retrieval`,title:`检索效果`,description:`调整返回片段、候选深度和结果排序。`,hint:`先改常用项并到“检索测试”复核。融合权重和去重阈值属于高级调参，不建议无对照地批量修改。`,primary:[`snippet_width`,`max_per_doc`,`rerank_pool_floor`,`cand_floor`,`rerank_on_window`,`rerank_meta`],advanced:[`page_peak_per_channel`,`display_top_width`,`rrf_k`,`substring_bonus_rank`,`cand_mult`,`cand_mult_category`,`rerank_pool_mult`,`rerank_rank_weight`,`rerank_tie_tolerance`,`window_stride_div`,`num_unit_bonus`,`toc_scan_chars`,`penalty_cover`,`penalty_toc_rev`,`block_sim_threshold`]},{id:`performance`,title:`性能与连接`,description:`设置缓存、接口超时和连接池。`,primary:[`query_cache_ttl`,`query_cache_size`,`http_timeout`,`http_connect_timeout`],advanced:[`embed_cache_size`,`http_keepalive`,`http_max_conn`,`retry_attempts`,`retry_base_delay`,`page_max_chars`]}],Sn=[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`,`ocr_smart_filter`,`ocr_backend`,`embed_base_url`,`embed_model`,`reranker_model`,`snippet_width`,`max_per_doc`,`query_cache_ttl`];function Cn(e){return xn.find(t=>[...t.primary,...t.advanced].includes(e))}function wn(e,t,n){let r=Cn(e),i=[e,t.label,t.desc,t.env_key,t.group,r?.title??``].join(` `).toLowerCase();return n.trim().toLowerCase().split(/\s+/).every(e=>i.includes(e))}function Tn(){let e=qe(),t=h(null),n=h({}),r=p(!1),i=p(!1),a=p(``),o=L(()=>t.value?.specs??{}),s=L(()=>Object.keys(n.value).filter(e=>o.value[e]&&n.value[e]!==o.value[e].value));function c(e,t){!i.value&&o.value[e]&&(n.value[e]=t)}function l(){n.value=Object.fromEntries(Object.entries(o.value).map(([e,t])=>[e,t.value]))}async function u(){r.value=!0,a.value=``;try{t.value=await De(),l()}catch(e){a.value=e.message}finally{r.value=!1}}async function d(){if(i.value)return;let r=Object.fromEntries(s.value.map(e=>[e,n.value[e]]));if(Object.keys(r).length){i.value=!0;try{let i=await he(r);t.value&&(t.value.specs=i.specs);for(let e of Object.keys(r))n.value[e]=i.specs[e].value;e.success(`已保存 ${Object.keys(r).length} 项；索引设置在下一轮任务生效`)}catch(t){e.error(`保存失败：${t.message}`)}finally{i.value=!1}}}async function f(r){if(!i.value){i.value=!0;try{let i=await ge(r);if(t.value&&(t.value.specs=i.specs),r)for(let e of r)n.value[e]=i.specs[e].value;else l();e.success(r?`该项已恢复默认`:`全部已恢复默认`)}catch(t){e.error(`重置失败：${t.message}`)}finally{i.value=!1}}}return ae(u),{payload:t,specs:o,draft:n,loading:r,saving:i,error:a,dirtyNames:s,update:c,revert:l,load:u,save:d,reset:f}}var En={class:`page-header`},Dn={key:0,class:`header-tools`},On={class:`search-bar`},kn={key:0,class:`settings-layout`},An={class:`category-nav`,"aria-label":`配置分类`},jn=[`aria-current`,`onClick`],Mn={class:`category-heading`},Nn={key:0,class:`modified-dot`},Pn={class:`category-description`},Fn={class:`settings-content`},In={class:`section-header`},Ln={class:`field-list`},Rn={key:1,class:`save-bar`},zn={class:`save-actions`},Bn=ce(J({__name:`SettingsView`,setup(e){let{payload:n,specs:r,draft:i,loading:a,saving:o,error:s,dirtyNames:l,update:u,revert:d,load:f,save:m,reset:g}=Tn(),_=qe(),v=h(null),y=h(`general`),x=h(!1),S=L(()=>x.value||!!l.value.length),C=p(`common`),w=p(``),T=p(!1),E=h([]),O=p(localStorage.getItem(`settings_show_var`)===`1`),k=L(()=>w.value.trim().length>0),A=L(()=>xn.find(e=>e.id===C.value)),M=L(()=>{let e=xn.flatMap(e=>[...e.primary,...e.advanced]);return[...e.filter(e=>r.value[e]),...Object.keys(r.value).filter(t=>!e.includes(t))]}),ee=L(()=>M.value.filter(e=>(!T.value||l.value.includes(e))&&wn(e,r.value[e],w.value))),P=L(()=>k.value||T.value||C.value===`common`||C.value===`other`),I=L(()=>k.value||T.value?ee.value:C.value===`common`?Sn.filter(e=>r.value[e]):C.value===`other`?M.value.filter(e=>!Cn(e)):A.value?.primary.filter(e=>r.value[e])??[]),R=L(()=>A.value?.advanced.filter(e=>r.value[e])??[]),te=L(()=>M.value.filter(e=>!Cn(e))),ne=L(()=>[{id:`common`,title:`常用设置`,description:`并发、模型和返回结果`,names:Sn.filter(e=>r.value[e])},...xn.map(e=>({...e,names:[...e.primary,...e.advanced].filter(e=>r.value[e])})),...te.value.length?[{id:`other`,title:`其他设置`,description:`尚未分类的参数`,names:te.value}]:[]]),re=L(()=>k.value?`搜索结果（${I.value.length}）`:T.value?`未保存的改动`:C.value===`common`?`常用设置`:C.value===`other`?`其他设置`:A.value?.title),ie=L(()=>k.value?`已跨所有分类搜索，包含高级设置。支持中文名称、说明和变量名。`:T.value?`集中检查即将保存的值。切换分类不会丢失草稿。`:C.value===`common`?`先从最常调整的项目开始，其余参数按任务分类。`:A.value?.description);function oe(e){C.value=e,w.value=``,T.value=!1,E.value=[],v.value?.scrollIntoView({block:`start`})}async function se(){let e=[`embed_base_url`,`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`];l.value.some(t=>e.includes(t))&&!window.confirm(`将修改嵌入服务、模型契约或分区选择。请先确认目标分区已建好且覆盖完整，服务地址和模型与建库时一致。保存不会自动重建索引，确认保存吗？`)||await m()}function G(e){if(l.value.includes(e)){i.value[e]=r.value[e].value,_.info(`已撤销该项未保存的改动。`);return}return g([e])}function ce(){T.value=!T.value,T.value&&(w.value=``)}function K(e){return e.filter(e=>l.value.includes(e)).length}function q(e){let t=String(i.value.ocr_backend??``).toLowerCase();return e===`ocr_url`&&t!==`local`?`当前选择远程后端，本机 OCR 地址不参与请求。`:[`ocr_api_base`,`ocr_model`,`ocr_prompt`].includes(e)&&t!==`remote`?`当前选择本地后端，切换为远程后可编辑。`:``}function le(e){O.value=e,localStorage.setItem(`settings_show_var`,e?`1`:`0`)}function J(e){S.value&&(e.preventDefault(),e.returnValue=``)}return ae(()=>window.addEventListener(`beforeunload`,J)),c(()=>window.removeEventListener(`beforeunload`,J)),Xe(()=>!S.value||window.confirm(`有未保存的配置改动，确定离开并丢弃草稿吗？`)),(e,c)=>(H(),V(`div`,{ref_key:`page`,ref:v,class:`settings-page`},[z(`header`,En,[c[6]||=z(`div`,null,[z(`h2`,null,`配置中心`),z(`p`,null,`按任务查找设置，不必逐项翻阅参数。`)],-1),y.value===`general`?(H(),V(`div`,Dn,[c[5]||=z(`span`,null,`显示变量名`,-1),N(D(Je),{value:O.value,size:`small`,"aria-label":`显示变量名`,"onUpdate:value":le},null,8,[`value`])])):U(``,!0)]),N(D(Mt),{value:y.value,"onUpdate:value":c[4]||=e=>y.value=e,type:`line`,"pane-style":`padding-top: 18px`},{default:Y(()=>[N(D(Et),{name:`general`,tab:D(l).length?`运行参数（${D(l).length} 项未保存）`:`运行参数`,"display-directive":`show`},{default:Y(()=>[z(`div`,On,[N(D(Z),{value:w.value,"onUpdate:value":c[0]||=e=>w.value=e,clearable:``,placeholder:`搜索设置，例如：并发、OCR、模型、超时…`,"input-props":{"aria-label":`搜索配置`}},null,8,[`value`]),N(D(X),{type:T.value?`primary`:`default`,secondary:T.value,onClick:ce},{default:Y(()=>[B(`未保存 `+t(D(l).length),1)]),_:1},8,[`type`,`secondary`])]),D(s)?(H(),W(D(Ue),{key:0,type:`error`,class:`notice`},{default:Y(()=>[B(`读取配置失败：`+t(D(s))+` `,1),N(D(X),{text:``,onClick:D(f)},{default:Y(()=>[...c[7]||=[B(`重试`,-1)]]),_:1},8,[`onClick`])]),_:1})):U(``,!0),N(D(_e),{show:D(a)},{default:Y(()=>[D(n)?(H(),V(`div`,kn,[z(`nav`,An,[(H(!0),V(F,null,b(ne.value,e=>(H(),V(`button`,{key:e.id,type:`button`,class:j([`category-button`,{selected:C.value===e.id&&!k.value&&!T.value}]),"aria-current":C.value===e.id&&!k.value&&!T.value?`page`:void 0,onClick:t=>oe(e.id)},[z(`span`,Mn,[B(t(e.title),1),K(e.names)?(H(),V(`span`,Nn,t(K(e.names)),1)):U(``,!0)]),z(`span`,Pn,t(e.description),1)],10,jn))),128)),c[8]||=z(`div`,{class:`nav-note`},[B(`检索参数保存后即时生效。`),z(`br`),B(`索引设置由下一轮任务使用。`)],-1)]),z(`main`,Fn,[z(`div`,In,[z(`div`,null,[z(`h3`,null,t(re.value),1),z(`p`,null,t(ie.value),1)]),N(D(Se),{bordered:!1},{default:Y(()=>[B(t(I.value.length+(P.value?0:R.value.length))+` 项`,1)]),_:1})]),!P.value&&A.value?.hint?(H(),W(D(Ue),{key:0,type:`info`,"show-icon":!1,class:`section-hint`},{default:Y(()=>[B(t(A.value.hint),1)]),_:1})):U(``,!0),C.value===`common`&&!k.value&&!T.value?(H(),W(D(Ue),{key:1,type:`info`,"show-icon":!1,class:`section-hint`},{default:Y(()=>[...c[9]||=[B(`本地解析与 OCR 请求并发可独立设置。更换嵌入模型前，请确认已有向量分区与模型、维度匹配。`,-1)]]),_:1})):U(``,!0),z(`div`,Ln,[(H(!0),V(F,null,b(I.value,e=>(H(),W(bn,{key:e,name:e,spec:D(r)[e],value:D(i)[e],dirty:D(l).includes(e),disabled:!!q(e),"disabled-reason":q(e),busy:D(o),"show-variables":O.value,category:P.value?D(Cn)(e)?.title:void 0,onChange:t=>D(u)(e,t),onReset:t=>G(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`category`,`onChange`,`onReset`]))),128))]),!I.value.length&&P.value?(H(),W(D(ye),{key:2,description:`没有匹配的设置。试试“并发”“OCR”或参数变量名。`,class:`empty-state`})):U(``,!0),!P.value&&R.value.length?(H(),W(D(Re),{key:3,"expanded-names":E.value,"onUpdate:expandedNames":c[1]||=e=>E.value=e,class:`advanced`},{default:Y(()=>[N(D(Pe),{name:`advanced`,title:`高级设置 · ${R.value.length} 项`},{default:Y(()=>[c[10]||=z(`p`,{class:`advanced-note`},`通常无需修改；展开后仍保留原有说明、取值范围和默认值。`,-1),(H(!0),V(F,null,b(R.value,e=>(H(),W(bn,{key:e,name:e,spec:D(r)[e],value:D(i)[e],dirty:D(l).includes(e),disabled:!!q(e),"disabled-reason":q(e),busy:D(o),"show-variables":O.value,onChange:t=>D(u)(e,t),onReset:t=>G(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`onChange`,`onReset`]))),128))]),_:1},8,[`title`])]),_:1},8,[`expanded-names`])):U(``,!0)])])):U(``,!0)]),_:1},8,[`show`]),D(n)?(H(),V(`footer`,Rn,[z(`div`,null,[z(`strong`,null,t(D(l).length?`${D(l).length} 项未保存`:`所有改动已保存`),1),c[11]||=z(`span`,{class:`save-hint`},`切换分类保留草稿；保存作用于全部分类。`,-1)]),z(`div`,zn,[N(D(Ye),{to:`.settings-page`,onPositiveClick:c[2]||=e=>D(g)()},{trigger:Y(()=>[N(D(X),{quaternary:``,disabled:D(o)},{default:Y(()=>[...c[12]||=[B(`全部恢复默认`,-1)]]),_:1},8,[`disabled`])]),default:Y(()=>[c[13]||=B(`恢复全部设置为环境变量或内置默认值，并立即保存？`,-1)]),_:1}),N(D(X),{disabled:!D(l).length||D(o),onClick:D(d)},{default:Y(()=>[...c[14]||=[B(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),N(D(X),{type:`primary`,loading:D(o),disabled:!D(l).length,onClick:se},{default:Y(()=>[...c[15]||=[B(`保存全部改动`,-1)]]),_:1},8,[`loading`,`disabled`])])])):U(``,!0)]),_:1},8,[`tab`]),N(D(Et),{name:`archive`,tab:x.value?`手册归档（未保存）`:`手册归档`,"display-directive":`show:lazy`},{default:Y(()=>[N(cn,{onDirty:c[3]||=e=>x.value=e})]),_:1},8,[`tab`])]),_:1},8,[`value`])],512))}}),[[`__scopeId`,`data-v-def02e99`]]);export{Bn as default};