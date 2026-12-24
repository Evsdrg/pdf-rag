import{A as e,An as t,Bn as n,Bt as r,Cn as i,Et as a,Ft as o,Hn as s,Jt as c,Kt as l,Ln as u,Lt as d,Mn as f,O as p,On as m,Pt as h,Qt as g,Rt as _,Sn as v,Vn as y,Wn as b,Yt as x,an as S,b as C,bn as w,bt as T,cn as E,ct as D,dn as O,dt as k,fn as A,g as j,hn as M,i as N,in as P,it as F,jn as I,k as L,kn as ee,ln as R,lt as z,mn as B,nn as V,o as H,on as U,rn as W,sn as G,t as te,tn as ne,tt as K,ut as re,vn as ie,vt as ae,wn as q,wt as J,xt as oe,zn as Y,zt as se}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{T as ce,d as X,f as le,s as ue,w as de}from"./Popover-gKShwUvW.js";import{r as Z,t as Q}from"./Select-kGhbjo9F.js";import{a as fe,g as pe,i as me,m as he,n as ge,o as _e,r as $,t as ve,u as ye,x as be,y as xe}from"./Spin-DW1UF5bf.js";import{r as Se,t as Ce}from"./Radio-D4DUZljR.js";import{n as we,t as Te}from"./InputNumber-BUHe-2k0.js";import{a as Ee,d as De,f as Oe,i as ke,n as Ae,o as je,p as Me,r as Ne,s as Pe,t as Fe,u as Ie}from"./archive-CUYZVgrB.js";import{n as Le,t as Re}from"./Checkbox-B79-u6Xd.js";import{t as ze}from"./use-message-CujsrrA5.js";import{n as Be,t as Ve}from"./Space-BQHrr7zq.js";import{t as He}from"./Switch-DDnwIS_G.js";import{t as Ue}from"./Popconfirm-DvYABOR3.js";import{C as We,D as Ge,E as Ke,O as qe,t as Je}from"./index-CUgofuNH.js";import{$ as Ye,X as Xe,_ as Ze,b as Qe,et as $e,k as et,r as tt}from"./api-BN0A-rzX.js";var nt=X(`.v-x-scroll`,{overflow:`auto`,scrollbarWidth:`none`},[X(`&::-webkit-scrollbar`,{width:0,height:0})]),rt=R({name:`XScroll`,props:{disabled:Boolean,onScroll:Function},setup(){let e=u(null);function t(e){!(e.currentTarget.offsetWidth<e.currentTarget.scrollWidth)||e.deltaY===0||(e.currentTarget.scrollLeft+=e.deltaY+e.deltaX,e.preventDefault())}let n=J();return nt.mount({id:`vueuc/x-scroll`,head:!0,anchorMetaName:le,ssr:n}),Object.assign({selfRef:e,handleWheel:t},{scrollTo(...t){var n;(n=e.value)==null||n.scrollTo(...t)}})},render(){return O(`div`,{ref:`selfRef`,onScroll:this.onScroll,onWheel:this.disabled?void 0:this.handleWheel,class:`v-x-scroll`},this.$slots)}}),it=/\s/;function at(e){for(var t=e.length;t--&&it.test(e.charAt(t)););return t}var ot=/^\s+/;function st(e){return e&&e.slice(0,at(e)+1).replace(ot,``)}var ct=NaN,lt=/^[-+]0x[0-9a-f]+$/i,ut=/^0b[01]+$/i,dt=/^0o[0-7]+$/i,ft=parseInt;function pt(e){if(typeof e==`number`)return e;if(F(e))return ct;if(K(e)){var t=typeof e.valueOf==`function`?e.valueOf():e;e=K(t)?t+``:t}if(typeof e!=`string`)return e===0?e:+e;e=st(e);var n=ut.test(e);return n||dt.test(e)?ft(e.slice(2),n?2:8):lt.test(e)?ct:+e}var mt=function(){return D.Date.now()},ht=`Expected a function`,gt=Math.max,_t=Math.min;function vt(e,t,n){var r,i,a,o,s,c,l=0,u=!1,d=!1,f=!0;if(typeof e!=`function`)throw TypeError(ht);t=pt(t)||0,K(n)&&(u=!!n.leading,d=`maxWait`in n,a=d?gt(pt(n.maxWait)||0,t):a,f=`trailing`in n?!!n.trailing:f);function p(t){var n=r,a=i;return r=i=void 0,l=t,o=e.apply(a,n),o}function m(e){return l=e,s=setTimeout(_,t),u?p(e):o}function h(e){var n=e-c,r=e-l,i=t-n;return d?_t(i,a-r):i}function g(e){var n=e-c,r=e-l;return c===void 0||n>=t||n<0||d&&r>=a}function _(){var e=mt();if(g(e))return v(e);s=setTimeout(_,h(e))}function v(e){return s=void 0,f&&r?p(e):(r=i=void 0,o)}function y(){s!==void 0&&clearTimeout(s),l=0,r=c=i=s=void 0}function b(){return s===void 0?o:v(mt())}function x(){var e=mt(),n=g(e);if(r=arguments,i=this,c=e,n){if(s===void 0)return m(c);if(d)return clearTimeout(s),s=setTimeout(_,t),p(c)}return s===void 0&&(s=setTimeout(_,t)),o}return x.cancel=y,x.flush=b,x}var yt=`Expected a function`;function bt(e,t,n){var r=!0,i=!0;if(typeof e!=`function`)throw TypeError(yt);return K(n)&&(r=`leading`in n?!!n.leading:r,i=`trailing`in n?!!n.trailing:i),vt(e,t,{leading:r,maxWait:t,trailing:i})}var xt=L({name:`DynamicTags`,common:j,peers:{Input:We,Button:H,Tag:fe,Space:Be},self(){return{inputWidth:`64px`}}}),St=o(`dynamic-tags`,[o(`input`,{minWidth:`var(--n-input-width)`})]),Ct=Object.assign(Object.assign(Object.assign({},e.props),me),{size:String,closable:{type:Boolean,default:!0},defaultValue:{type:Array,default:()=>[]},value:Array,inputClass:String,inputStyle:[String,Object],inputProps:Object,max:Number,tagClass:String,tagStyle:[String,Object],renderTag:Function,onCreate:{type:Function,default:e=>e},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]}),wt=R({name:`DynamicTags`,props:Ct,slots:Object,setup(t){let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedComponentPropsRef:a}=k(t),o=V(()=>t.size||a?.value?.DynamicTags?.size||`medium`),{localeRef:s}=ye(`DynamicTags`),c=z(t),{mergedDisabledRef:l}=c,d=u(``),f=u(!1),p=u(!0),m=u(null),h=e(`DynamicTags`,`-dynamic-tags`,St,xt,t,r),g=u(t.defaultValue),_=n(t,`value`),v=de(_,g),y=V(()=>s.value.add),b=V(()=>Se(o.value)),x=V(()=>l.value||!!t.max&&v.value.length>=t.max);function S(e){let{onChange:n,"onUpdate:value":r,onUpdateValue:i}=t,{nTriggerFormInput:a,nTriggerFormChange:o}=c;n&&T(n,e),i&&T(i,e),r&&T(r,e),g.value=e,a(),o()}function C(e){let t=v.value.slice(0);t.splice(e,1),S(t)}function w(e){e.key===`Enter`&&E()}function E(e){let n=e??d.value;if(n){let e=v.value.slice(0);e.push(t.onCreate(n)),S(e)}f.value=!1,p.value=!0,d.value=``}function D(){E()}function O(){f.value=!0,M(()=>{var e;(e=m.value)==null||e.focus(),p.value=!1})}let A=V(()=>{let{self:{inputWidth:e}}=h.value;return{"--n-input-width":e}}),j=i?re(`dynamic-tags`,void 0,A,t):void 0;return{mergedClsPrefix:r,inputInstRef:m,localizedAdd:y,inputSize:b,mergedSize:o,inputValue:d,showInput:f,inputForceFocused:p,mergedValue:v,mergedDisabled:l,triggerDisabled:x,handleInputKeyDown:w,handleAddClick:O,handleInputBlur:D,handleCloseClick:C,handleInputConfirm:E,mergedTheme:h,cssVars:i?void 0:A,themeClass:j?.themeClass,onRender:j?.onRender}},render(){let{mergedTheme:e,cssVars:t,mergedClsPrefix:n,onRender:r,renderTag:i}=this;return r?.(),O(Ve,{class:[`${n}-dynamic-tags`,this.themeClass],size:`small`,style:t,theme:e.peers.Space,themeOverrides:e.peerOverrides.Space,itemStyle:`display: flex;`},{default:()=>{let{mergedTheme:e,tagClass:t,tagStyle:r,type:a,round:o,mergedSize:s,color:c,closable:l,mergedDisabled:u,showInput:d,inputValue:f,inputClass:m,inputStyle:h,inputSize:g,inputForceFocused:_,triggerDisabled:v,handleInputKeyDown:y,handleInputBlur:b,handleAddClick:x,handleCloseClick:S,handleInputConfirm:C,$slots:w}=this;return this.mergedValue.map((n,d)=>i?i(n,d):O($,{key:d,theme:e.peers.Tag,themeOverrides:e.peerOverrides.Tag,class:t,style:r,type:a,round:o,size:s,color:c,closable:l,disabled:u,onClose:()=>{S(d)}},{default:()=>typeof n==`string`?n:n.label})).concat(d?w.input?w.input({submit:C,deactivate:b}):O(Z,Object.assign({placeholder:``,size:g,style:h,class:m,autosize:!0},this.inputProps,{ref:`inputInstRef`,value:f,onUpdateValue:e=>{this.inputValue=e},theme:e.peers.Input,themeOverrides:e.peerOverrides.Input,onKeydown:y,onBlur:b,internalForceFocus:_})):w.trigger?w.trigger({activate:x,disabled:v}):O(N,{dashed:!0,disabled:v,theme:e.peers.Button,themeOverrides:e.peerOverrides.Button,size:g,onClick:x},{icon:()=>O(p,{clsPrefix:n},{default:()=>O(we,null)})}))}})}}),Tt=a(`n-tabs`),Et={tab:[String,Number,Object,Function],name:{type:[String,Number],required:!0},disabled:Boolean,displayDirective:{type:String,default:`if`},closable:{type:Boolean,default:void 0},tabProps:Object,label:[String,Number,Object,Function]},Dt=R({__TAB_PANE__:!0,name:`TabPane`,alias:[`TabPanel`],props:Et,slots:Object,setup(e){let t=A(Tt,null);return t||oe(`tab-pane`,"`n-tab-pane` must be placed inside `n-tabs`."),{style:t.paneStyleRef,class:t.paneClassRef,mergedClsPrefix:t.mergedClsPrefixRef}},render(){return O(`div`,{class:[`${this.mergedClsPrefix}-tab-pane`,this.class],style:this.style},this.$slots)}}),Ot=Object.assign({internalLeftPadded:Boolean,internalAddable:Boolean,internalCreatedByPane:Boolean},Ge(Et,[`displayDirective`])),kt=R({__TAB__:!0,inheritAttrs:!1,name:`Tab`,props:Ot,setup(e){let{mergedClsPrefixRef:t,valueRef:n,typeRef:r,closableRef:i,tabStyleRef:a,addTabStyleRef:o,tabClassRef:s,addTabClassRef:c,tabChangeIdRef:l,onBeforeLeaveRef:u,triggerRef:d,handleAdd:f,activateTab:p,handleClose:m}=A(Tt);return{trigger:d,mergedClosable:V(()=>{if(e.internalAddable)return!1;let{closable:t}=e;return t===void 0?i.value:t}),style:a,addStyle:o,tabClass:s,addTabClass:c,clsPrefix:t,value:n,type:r,handleClose(t){t.stopPropagation(),!e.disabled&&m(e.name)},activateTab(){if(e.disabled)return;if(e.internalAddable){f();return}let{name:t}=e,r=++l.id;if(t!==n.value){let{value:i}=u;i?Promise.resolve(i(e.name,n.value)).then(e=>{e&&l.id===r&&p(t)}):p(t)}}}},render(){let{internalAddable:e,clsPrefix:t,name:n,disabled:r,label:i,tab:a,value:o,mergedClosable:s,trigger:c,$slots:{default:l}}=this,u=i??a;return O(`div`,{class:`${t}-tabs-tab-wrapper`},this.internalLeftPadded?O(`div`,{class:`${t}-tabs-tab-pad`}):null,O(`div`,Object.assign({key:n,"data-name":n,"data-disabled":r?!0:void 0},B({class:[`${t}-tabs-tab`,o===n&&`${t}-tabs-tab--active`,r&&`${t}-tabs-tab--disabled`,s&&`${t}-tabs-tab--closable`,e&&`${t}-tabs-tab--addable`,e?this.addTabClass:this.tabClass],onClick:c===`click`?this.activateTab:void 0,onMouseenter:c===`hover`?this.activateTab:void 0,style:e?this.addStyle:this.style},this.internalCreatedByPane?this.tabProps||{}:this.$attrs)),O(`span`,{class:`${t}-tabs-tab__label`},e?O(g,null,O(`div`,{class:`${t}-tabs-tab__height-placeholder`},`\xA0`),O(p,{clsPrefix:t},{default:()=>O(we,null)})):l?l():typeof u==`object`?u:Ke(u??n)),s&&this.type===`card`?O(C,{clsPrefix:t,class:`${t}-tabs-tab__close`,onClick:this.handleClose,disabled:r}):null))}}),At=o(`tabs`,`
 box-sizing: border-box;
 width: 100%;
 display: flex;
 flex-direction: column;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
`,[_(`segment-type`,[o(`tabs-rail`,[h(`&.transition-disabled`,[o(`tabs-capsule`,`
 transition: none;
 `)])])]),_(`top`,[o(`tab-pane`,`
 padding: var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left);
 `)]),_(`left`,[o(`tab-pane`,`
 padding: var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left) var(--n-pane-padding-top);
 `)]),_(`left, right`,`
 flex-direction: row;
 `,[o(`tabs-bar`,`
 width: 2px;
 right: 0;
 transition:
 top .2s var(--n-bezier),
 max-height .2s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `),o(`tabs-tab`,`
 padding: var(--n-tab-padding-vertical); 
 `)]),_(`right`,`
 flex-direction: row-reverse;
 `,[o(`tab-pane`,`
 padding: var(--n-pane-padding-left) var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom);
 `),o(`tabs-bar`,`
 left: 0;
 `)]),_(`bottom`,`
 flex-direction: column-reverse;
 justify-content: flex-end;
 `,[o(`tab-pane`,`
 padding: var(--n-pane-padding-bottom) var(--n-pane-padding-right) var(--n-pane-padding-top) var(--n-pane-padding-left);
 `),o(`tabs-bar`,`
 top: 0;
 `)]),o(`tabs-rail`,`
 position: relative;
 padding: 3px;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 background-color: var(--n-color-segment);
 transition: background-color .3s var(--n-bezier);
 display: flex;
 align-items: center;
 `,[o(`tabs-capsule`,`
 border-radius: var(--n-tab-border-radius);
 position: absolute;
 pointer-events: none;
 background-color: var(--n-tab-color-segment);
 box-shadow: 0 1px 3px 0 rgba(0, 0, 0, .08);
 transition: transform 0.3s var(--n-bezier);
 `),o(`tabs-tab-wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[o(`tabs-tab`,`
 overflow: hidden;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[_(`active`,`
 font-weight: var(--n-font-weight-strong);
 color: var(--n-tab-text-color-active);
 `),h(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])])]),_(`flex`,[o(`tabs-nav`,`
 width: 100%;
 position: relative;
 `,[o(`tabs-wrapper`,`
 width: 100%;
 `,[o(`tabs-tab`,`
 margin-right: 0;
 `)])])]),o(`tabs-nav`,`
 box-sizing: border-box;
 line-height: 1.5;
 display: flex;
 transition: border-color .3s var(--n-bezier);
 `,[d(`prefix, suffix`,`
 display: flex;
 align-items: center;
 `),d(`prefix`,`padding-right: 16px;`),d(`suffix`,`padding-left: 16px;`)]),_(`top, bottom`,[h(`>`,[o(`tabs-nav`,[o(`tabs-nav-scroll-wrapper`,[h(`&::before`,`
 top: 0;
 bottom: 0;
 left: 0;
 width: 20px;
 `),h(`&::after`,`
 top: 0;
 bottom: 0;
 right: 0;
 width: 20px;
 `),_(`shadow-start`,[h(`&::before`,`
 box-shadow: inset 10px 0 8px -8px rgba(0, 0, 0, .12);
 `)]),_(`shadow-end`,[h(`&::after`,`
 box-shadow: inset -10px 0 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),_(`left, right`,[o(`tabs-nav-scroll-content`,`
 flex-direction: column;
 `),h(`>`,[o(`tabs-nav`,[o(`tabs-nav-scroll-wrapper`,[h(`&::before`,`
 top: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),h(`&::after`,`
 bottom: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),_(`shadow-start`,[h(`&::before`,`
 box-shadow: inset 0 10px 8px -8px rgba(0, 0, 0, .12);
 `)]),_(`shadow-end`,[h(`&::after`,`
 box-shadow: inset 0 -10px 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),o(`tabs-nav-scroll-wrapper`,`
 flex: 1;
 position: relative;
 overflow: hidden;
 `,[o(`tabs-nav-y-scroll`,`
 height: 100%;
 width: 100%;
 overflow-y: auto; 
 scrollbar-width: none;
 `,[h(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `)]),h(`&::before, &::after`,`
 transition: box-shadow .3s var(--n-bezier);
 pointer-events: none;
 content: "";
 position: absolute;
 z-index: 1;
 `)]),o(`tabs-nav-scroll-content`,`
 display: flex;
 position: relative;
 min-width: 100%;
 min-height: 100%;
 width: fit-content;
 box-sizing: border-box;
 `),o(`tabs-wrapper`,`
 display: inline-flex;
 flex-wrap: nowrap;
 position: relative;
 `),o(`tabs-tab-wrapper`,`
 display: flex;
 flex-wrap: nowrap;
 flex-shrink: 0;
 flex-grow: 0;
 `),o(`tabs-tab`,`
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
 `,[_(`disabled`,{cursor:`not-allowed`}),d(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),d(`label`,`
 display: flex;
 align-items: center;
 z-index: 1;
 `)]),o(`tabs-bar`,`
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
 `,[h(`&.transition-disabled`,`
 transition: none;
 `),_(`disabled`,`
 background-color: var(--n-tab-text-color-disabled)
 `)]),o(`tabs-pane-wrapper`,`
 position: relative;
 overflow: hidden;
 transition: max-height .2s var(--n-bezier);
 `),o(`tab-pane`,`
 color: var(--n-pane-text-color);
 width: 100%;
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 opacity .2s var(--n-bezier);
 left: 0;
 right: 0;
 top: 0;
 `,[h(`&.next-transition-leave-active, &.prev-transition-leave-active, &.next-transition-enter-active, &.prev-transition-enter-active`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 transform .2s var(--n-bezier),
 opacity .2s var(--n-bezier);
 `),h(`&.next-transition-leave-active, &.prev-transition-leave-active`,`
 position: absolute;
 `),h(`&.next-transition-enter-from, &.prev-transition-leave-to`,`
 transform: translateX(32px);
 opacity: 0;
 `),h(`&.next-transition-leave-to, &.prev-transition-enter-from`,`
 transform: translateX(-32px);
 opacity: 0;
 `),h(`&.next-transition-leave-from, &.next-transition-enter-to, &.prev-transition-leave-from, &.prev-transition-enter-to`,`
 transform: translateX(0);
 opacity: 1;
 `)]),o(`tabs-tab-pad`,`
 box-sizing: border-box;
 width: var(--n-tab-gap);
 flex-grow: 0;
 flex-shrink: 0;
 `),_(`line-type, bar-type`,[o(`tabs-tab`,`
 font-weight: var(--n-tab-font-weight);
 box-sizing: border-box;
 vertical-align: bottom;
 `,[h(`&:hover`,{color:`var(--n-tab-text-color-hover)`}),_(`active`,`
 color: var(--n-tab-text-color-active);
 font-weight: var(--n-tab-font-weight-active);
 `),_(`disabled`,{color:`var(--n-tab-text-color-disabled)`})])]),o(`tabs-nav`,[_(`line-type`,[_(`top`,[d(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),o(`tabs-nav-scroll-content`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),o(`tabs-bar`,`
 bottom: -1px;
 `)]),_(`left`,[d(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),o(`tabs-nav-scroll-content`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),o(`tabs-bar`,`
 right: -1px;
 `)]),_(`right`,[d(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),o(`tabs-nav-scroll-content`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),o(`tabs-bar`,`
 left: -1px;
 `)]),_(`bottom`,[d(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),o(`tabs-nav-scroll-content`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),o(`tabs-bar`,`
 top: -1px;
 `)]),d(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),o(`tabs-nav-scroll-content`,`
 transition: border-color .3s var(--n-bezier);
 `),o(`tabs-bar`,`
 border-radius: 0;
 `)]),_(`card-type`,[d(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),o(`tabs-pad`,`
 flex-grow: 1;
 transition: border-color .3s var(--n-bezier);
 `),o(`tabs-tab-pad`,`
 transition: border-color .3s var(--n-bezier);
 `),o(`tabs-tab`,`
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
 `,[_(`addable`,`
 padding-left: 8px;
 padding-right: 8px;
 font-size: 16px;
 justify-content: center;
 `,[d(`height-placeholder`,`
 width: 0;
 font-size: var(--n-tab-font-size);
 `),se(`disabled`,[h(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])]),_(`closable`,`padding-right: 8px;`),_(`active`,`
 background-color: #0000;
 font-weight: var(--n-tab-font-weight-active);
 color: var(--n-tab-text-color-active);
 `),_(`disabled`,`color: var(--n-tab-text-color-disabled);`)])]),_(`left, right`,`
 flex-direction: column; 
 `,[d(`prefix, suffix`,`
 padding: var(--n-tab-padding-vertical);
 `),o(`tabs-wrapper`,`
 flex-direction: column;
 `),o(`tabs-tab-wrapper`,`
 flex-direction: column;
 `,[o(`tabs-tab-pad`,`
 height: var(--n-tab-gap-vertical);
 width: 100%;
 `)])]),_(`top`,[_(`card-type`,[o(`tabs-scroll-padding`,`border-bottom: 1px solid var(--n-tab-border-color);`),d(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),o(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-top-right-radius: var(--n-tab-border-radius);
 `,[_(`active`,`
 border-bottom: 1px solid #0000;
 `)]),o(`tabs-tab-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),o(`tabs-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `)])]),_(`left`,[_(`card-type`,[o(`tabs-scroll-padding`,`border-right: 1px solid var(--n-tab-border-color);`),d(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),o(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-bottom-left-radius: var(--n-tab-border-radius);
 `,[_(`active`,`
 border-right: 1px solid #0000;
 `)]),o(`tabs-tab-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),o(`tabs-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `)])]),_(`right`,[_(`card-type`,[o(`tabs-scroll-padding`,`border-left: 1px solid var(--n-tab-border-color);`),d(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),o(`tabs-tab`,`
 border-top-right-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[_(`active`,`
 border-left: 1px solid #0000;
 `)]),o(`tabs-tab-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),o(`tabs-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `)])]),_(`bottom`,[_(`card-type`,[o(`tabs-scroll-padding`,`border-top: 1px solid var(--n-tab-border-color);`),d(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),o(`tabs-tab`,`
 border-bottom-left-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[_(`active`,`
 border-top: 1px solid #0000;
 `)]),o(`tabs-tab-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),o(`tabs-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `)])])])]),jt=bt,Mt=Object.assign(Object.assign({},e.props),{value:[String,Number],defaultValue:[String,Number],trigger:{type:String,default:`click`},type:{type:String,default:`bar`},closable:Boolean,justifyContent:String,size:String,placement:{type:String,default:`top`},tabStyle:[String,Object],tabClass:String,addTabStyle:[String,Object],addTabClass:String,barWidth:Number,paneClass:String,paneStyle:[String,Object],paneWrapperClass:String,paneWrapperStyle:[String,Object],addable:[Boolean,Object],tabsPadding:{type:Number,default:0},animated:Boolean,onBeforeLeave:Function,onAdd:Function,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onClose:[Function,Array],labelSize:String,activeName:[String,Number],onActiveNameChange:[Function,Array]}),Nt=R({name:`Tabs`,props:Mt,slots:Object,setup(t,{slots:a}){let{mergedClsPrefixRef:o,inlineThemeDisabled:s,mergedComponentPropsRef:c}=k(t),l=e(`Tabs`,`-tabs`,At,Je,t,o),d=u(null),f=u(null),p=u(null),h=u(null),g=u(null),_=u(null),v=u(!0),y=u(!0),b=pe(t,[`labelSize`,`size`]),x=V(()=>b.value?b.value:c?.value?.Tabs?.size||`medium`),S=pe(t,[`activeName`,`value`]),C=u(S.value??t.defaultValue??(a.default?ue(a.default())[0]?.props?.name:null)),E=de(S,C),D={id:0},O=V(()=>{if(!(!t.justifyContent||t.type===`card`))return{display:`flex`,justifyContent:t.justifyContent}});m(E,()=>{D.id=0,F(),I()});function A(){let{value:e}=E;return e===null?null:d.value?.querySelector(`[data-name="${e}"]`)}function j(e){if(t.type===`card`)return;let{value:n}=f;if(!n)return;let r=n.style.opacity===`0`;if(e){let i=`${o.value}-tabs-bar--disabled`,{barWidth:a,placement:s}=t;if(e.dataset.disabled===`true`?n.classList.add(i):n.classList.remove(i),[`top`,`bottom`].includes(s)){if(P([`top`,`maxHeight`,`height`]),typeof a==`number`&&e.offsetWidth>=a){let t=Math.floor((e.offsetWidth-a)/2)+e.offsetLeft;n.style.left=`${t}px`,n.style.maxWidth=`${a}px`}else n.style.left=`${e.offsetLeft}px`,n.style.maxWidth=`${e.offsetWidth}px`;n.style.width=`8192px`,r&&(n.style.transition=`none`),n.offsetWidth,r&&(n.style.transition=``,n.style.opacity=`1`)}else{if(P([`left`,`maxWidth`,`width`]),typeof a==`number`&&e.offsetHeight>=a){let t=Math.floor((e.offsetHeight-a)/2)+e.offsetTop;n.style.top=`${t}px`,n.style.maxHeight=`${a}px`}else n.style.top=`${e.offsetTop}px`,n.style.maxHeight=`${e.offsetHeight}px`;n.style.height=`8192px`,r&&(n.style.transition=`none`),n.offsetHeight,r&&(n.style.transition=``,n.style.opacity=`1`)}}}function N(){if(t.type===`card`)return;let{value:e}=f;e&&(e.style.opacity=`0`)}function P(e){let{value:t}=f;if(t)for(let n of e)t.style[n]=``}function F(){if(t.type===`card`)return;let e=A();e?j(e):N()}function I(){let e=g.value?.$el;if(!e)return;let t=A();if(!t)return;let{scrollLeft:n,offsetWidth:r}=e,{offsetLeft:i,offsetWidth:a}=t;n>i?e.scrollTo({top:0,left:i,behavior:`smooth`}):i+a>n+r&&e.scrollTo({top:0,left:i+a-r,behavior:`smooth`})}let L=u(null),R=0,z=null;function B(e){let t=L.value;if(t){R=e.getBoundingClientRect().height;let n=`${R}px`,r=()=>{t.style.height=n,t.style.maxHeight=n};z?(r(),z(),z=null):z=r}}function H(e){let t=L.value;if(t){let n=e.getBoundingClientRect().height,r=()=>{document.body.offsetHeight,t.style.maxHeight=`${n}px`,t.style.height=`${Math.max(R,n)}px`};z?(z(),z=null,r()):z=r}}function U(){let e=L.value;if(e){e.style.maxHeight=``,e.style.height=``;let{paneWrapperStyle:n}=t;if(typeof n==`string`)e.style.cssText=n;else if(n){let{maxHeight:t,height:r}=n;t!==void 0&&(e.style.maxHeight=t),r!==void 0&&(e.style.height=r)}}}let W={value:[]},G=u(`next`);function te(e){let t=E.value,n=`next`;for(let r of W.value){if(r===t)break;if(r===e){n=`prev`;break}}G.value=n,ne(e)}function ne(e){let{onActiveNameChange:n,onUpdateValue:r,"onUpdate:value":i}=t;n&&T(n,e),r&&T(r,e),i&&T(i,e),C.value=e}function K(e){let{onClose:n}=t;n&&T(n,e)}let ie=!0;function ae(){let{value:e}=f;if(!e)return;ie||=!1;let t=`transition-disabled`;e.classList.add(t),F(),e.classList.remove(t)}let q=u(null);function J({transitionDisabled:e}){let t=d.value;if(!t)return;e&&t.classList.add(`transition-disabled`);let n=A();n&&q.value&&(q.value.style.width=`${n.offsetWidth}px`,q.value.style.height=`${n.offsetHeight}px`,q.value.style.transform=`translateX(${n.offsetLeft-xe(getComputedStyle(t).paddingLeft)}px)`,e&&q.value.offsetWidth),e&&t.classList.remove(`transition-disabled`)}m([E],()=>{t.type===`segment`&&M(()=>{J({transitionDisabled:!1})})}),w(()=>{t.type===`segment`&&J({transitionDisabled:!0})});let oe=0;function Y(e){if(e.contentRect.width===0&&e.contentRect.height===0||oe===e.contentRect.width)return;oe=e.contentRect.width;let{type:n}=t;if((n===`line`||n===`bar`)&&(ie||t.justifyContent?.startsWith(`space`))&&ae(),n!==`segment`){let{placement:e}=t;fe((e===`top`||e===`bottom`?g.value?.$el:_.value)||null)}}let se=jt(Y,64);m([()=>t.justifyContent,()=>t.size],()=>{M(()=>{let{type:e}=t;(e===`line`||e===`bar`)&&ae()})});let X=u(!1);function le(e){let{target:n,contentRect:{width:r,height:i}}=e,a=n.parentElement.parentElement.offsetWidth,o=n.parentElement.parentElement.offsetHeight,{placement:s}=t;if(!X.value)s===`top`||s===`bottom`?a<r&&(X.value=!0):o<i&&(X.value=!0);else{let{value:e}=h;if(!e)return;s===`top`||s===`bottom`?a-r>e.$el.offsetWidth&&(X.value=!1):o-i>e.$el.offsetHeight&&(X.value=!1)}fe(g.value?.$el||null)}let Z=jt(le,64);function Q(){let{onAdd:e}=t;e&&e(),M(()=>{let e=A(),{value:t}=g;!e||!t||t.scrollTo({left:e.offsetLeft,top:0,behavior:`smooth`})})}function fe(e){if(!e)return;let{placement:n}=t;if(n===`top`||n===`bottom`){let{scrollLeft:t,scrollWidth:n,offsetWidth:r}=e;v.value=t<=0,y.value=t+r>=n}else{let{scrollTop:t,scrollHeight:n,offsetHeight:r}=e;v.value=t<=0,y.value=t+r>=n}}let me=jt(e=>{fe(e.target)},64);i(Tt,{triggerRef:n(t,`trigger`),tabStyleRef:n(t,`tabStyle`),tabClassRef:n(t,`tabClass`),addTabStyleRef:n(t,`addTabStyle`),addTabClassRef:n(t,`addTabClass`),paneClassRef:n(t,`paneClass`),paneStyleRef:n(t,`paneStyle`),mergedClsPrefixRef:o,typeRef:n(t,`type`),closableRef:n(t,`closable`),valueRef:E,tabChangeIdRef:D,onBeforeLeaveRef:n(t,`onBeforeLeave`),activateTab:te,handleClose:K,handleAdd:Q}),ce(()=>{F(),I()}),ee(()=>{let{value:e}=p;if(!e)return;let{value:t}=o,n=`${t}-tabs-nav-scroll-wrapper--shadow-start`,r=`${t}-tabs-nav-scroll-wrapper--shadow-end`;v.value?e.classList.remove(n):e.classList.add(n),y.value?e.classList.remove(r):e.classList.add(r)});let he={syncBarPosition:()=>{F()}},ge=()=>{J({transitionDisabled:!0})},_e=V(()=>{let{value:e}=x,{type:n}=t,i=`${e}${{card:`Card`,bar:`Bar`,line:`Line`,segment:`Segment`}[n]}`,{self:{barColor:a,closeIconColor:o,closeIconColorHover:s,closeIconColorPressed:c,tabColor:u,tabBorderColor:d,paneTextColor:f,tabFontWeight:p,tabBorderRadius:m,tabFontWeightActive:h,colorSegment:g,fontWeightStrong:_,tabColorSegment:v,closeSize:y,closeIconSize:b,closeColorHover:S,closeColorPressed:C,closeBorderRadius:w,[r(`panePadding`,e)]:T,[r(`tabPadding`,i)]:E,[r(`tabPaddingVertical`,i)]:D,[r(`tabGap`,i)]:O,[r(`tabGap`,`${i}Vertical`)]:k,[r(`tabTextColor`,n)]:A,[r(`tabTextColorActive`,n)]:j,[r(`tabTextColorHover`,n)]:M,[r(`tabTextColorDisabled`,n)]:N,[r(`tabFontSize`,e)]:P},common:{cubicBezierEaseInOut:F}}=l.value;return{"--n-bezier":F,"--n-color-segment":g,"--n-bar-color":a,"--n-tab-font-size":P,"--n-tab-text-color":A,"--n-tab-text-color-active":j,"--n-tab-text-color-disabled":N,"--n-tab-text-color-hover":M,"--n-pane-text-color":f,"--n-tab-border-color":d,"--n-tab-border-radius":m,"--n-close-size":y,"--n-close-icon-size":b,"--n-close-color-hover":S,"--n-close-color-pressed":C,"--n-close-border-radius":w,"--n-close-icon-color":o,"--n-close-icon-color-hover":s,"--n-close-icon-color-pressed":c,"--n-tab-color":u,"--n-tab-font-weight":p,"--n-tab-font-weight-active":h,"--n-tab-padding":E,"--n-tab-padding-vertical":D,"--n-tab-gap":O,"--n-tab-gap-vertical":k,"--n-pane-padding-left":be(T,`left`),"--n-pane-padding-right":be(T,`right`),"--n-pane-padding-top":be(T,`top`),"--n-pane-padding-bottom":be(T,`bottom`),"--n-font-weight-strong":_,"--n-tab-color-segment":v}}),$=s?re(`tabs`,V(()=>`${x.value[0]}${t.type[0]}`),_e,t):void 0;return Object.assign({mergedClsPrefix:o,mergedValue:E,renderedNames:new Set,segmentCapsuleElRef:q,tabsPaneWrapperRef:L,tabsElRef:d,barElRef:f,addTabInstRef:h,xScrollInstRef:g,scrollWrapperElRef:p,addTabFixed:X,tabWrapperStyle:O,handleNavResize:se,mergedSize:x,handleScroll:me,handleTabsResize:Z,cssVars:s?void 0:_e,themeClass:$?.themeClass,animationDirection:G,renderNameListRef:W,yScrollElRef:_,handleSegmentResize:ge,onAnimationBeforeLeave:B,onAnimationEnter:H,onAnimationAfterEnter:U,onRender:$?.onRender},he)},render(){let{mergedClsPrefix:e,type:t,placement:n,addTabFixed:r,addable:i,mergedSize:a,renderNameListRef:o,onRender:s,paneWrapperClass:c,paneWrapperStyle:l,$slots:{default:u,prefix:d,suffix:f}}=this;s?.();let p=u?ue(u()).filter(e=>e.type.__TAB_PANE__===!0):[],m=u?ue(u()).filter(e=>e.type.__TAB__===!0):[],h=!m.length,g=t===`card`,_=t===`segment`,v=!g&&!_&&this.justifyContent;o.value=[];let y=()=>{let t=O(`div`,{style:this.tabWrapperStyle,class:`${e}-tabs-wrapper`},v?null:O(`div`,{class:`${e}-tabs-scroll-padding`,style:n===`top`||n===`bottom`?{width:`${this.tabsPadding}px`}:{height:`${this.tabsPadding}px`}}),h?p.map((e,t)=>(o.value.push(e.props.name),Lt(O(kt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0&&(!v||v===`center`||v===`start`||v===`end`)}),e.children?{default:e.children.tab}:void 0)))):m.map((e,t)=>(o.value.push(e.props.name),Lt(t!==0&&!v?It(e):e))),!r&&i&&g?Ft(i,(h?p.length:m.length)!==0):null,v?null:O(`div`,{class:`${e}-tabs-scroll-padding`,style:{width:`${this.tabsPadding}px`}}));return O(`div`,{ref:`tabsElRef`,class:`${e}-tabs-nav-scroll-content`},g&&i?O(he,{onResize:this.handleTabsResize},{default:()=>t}):t,g?O(`div`,{class:`${e}-tabs-pad`}):null,g?null:O(`div`,{ref:`barElRef`,class:`${e}-tabs-bar`}))},b=_?`top`:n;return O(`div`,{class:[`${e}-tabs`,this.themeClass,`${e}-tabs--${t}-type`,`${e}-tabs--${a}-size`,v&&`${e}-tabs--flex`,`${e}-tabs--${b}`],style:this.cssVars},O(`div`,{class:[`${e}-tabs-nav--${t}-type`,`${e}-tabs-nav--${b}`,`${e}-tabs-nav`]},ae(d,t=>t&&O(`div`,{class:`${e}-tabs-nav__prefix`},t)),_?O(he,{onResize:this.handleSegmentResize},{default:()=>O(`div`,{class:`${e}-tabs-rail`,ref:`tabsElRef`},O(`div`,{class:`${e}-tabs-capsule`,ref:`segmentCapsuleElRef`},O(`div`,{class:`${e}-tabs-wrapper`},O(`div`,{class:`${e}-tabs-tab`}))),h?p.map((e,t)=>(o.value.push(e.props.name),O(kt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0}),e.children?{default:e.children.tab}:void 0))):m.map((e,t)=>(o.value.push(e.props.name),t===0?e:It(e))))}):O(he,{onResize:this.handleNavResize},{default:()=>O(`div`,{class:`${e}-tabs-nav-scroll-wrapper`,ref:`scrollWrapperElRef`},[`top`,`bottom`].includes(b)?O(rt,{ref:`xScrollInstRef`,onScroll:this.handleScroll},{default:y}):O(`div`,{class:`${e}-tabs-nav-y-scroll`,onScroll:this.handleScroll,ref:`yScrollElRef`},y()))}),r&&i&&g?Ft(i,!0):null,ae(f,t=>t&&O(`div`,{class:`${e}-tabs-nav__suffix`},t))),h&&(this.animated&&(b===`top`||b===`bottom`)?O(`div`,{ref:`tabsPaneWrapperRef`,style:l,class:[`${e}-tabs-pane-wrapper`,c]},Pt(p,this.mergedValue,this.renderedNames,this.onAnimationBeforeLeave,this.onAnimationEnter,this.onAnimationAfterEnter,this.animationDirection)):Pt(p,this.mergedValue,this.renderedNames)))}});function Pt(e,t,n,r,i,a,o){let s=[];return e.forEach(e=>{let{name:r,displayDirective:i,"display-directive":a}=e.props,o=e=>i===e||a===e,l=t===r;if(e.key!==void 0&&(e.key=r),l||o(`show`)||o(`show:lazy`)&&n.has(r)){n.has(r)||n.add(r);let t=!o(`if`);s.push(t?I(e,[[c,l]]):e)}}),o?O(l,{name:`${o}-transition`,onBeforeLeave:r,onEnter:i,onAfterEnter:a},{default:()=>s}):s}function Ft(e,t){return O(kt,{ref:`addTabInstRef`,key:`__addable`,name:`__addable`,internalCreatedByPane:!0,internalAddable:!0,internalLeftPadded:t,disabled:typeof e==`object`&&e.disabled})}function It(e){let t=ne(e);return t.props?t.props.internalLeftPadded=!0:t.props={internalLeftPadded:!0},t}function Lt(e){return Array.isArray(e.dynamicProps)?e.dynamicProps.includes(`internalLeftPadded`)||e.dynamicProps.push(`internalLeftPadded`):e.dynamicProps=[`internalLeftPadded`],e}function Rt(){let e=u(``),t=Y(),n=u(),r=u(``),i=u(``),a=u(``),o=V(()=>t.value&&JSON.stringify(Fe(t.value.rules))),s=V(()=>o.value!==JSON.stringify(n.value)),c=u(null),l=u([]),d=u([]),f=u(``);m(f,()=>{d.value=[]},{flush:`sync`});let p=Y(),h=V(()=>{let e=t.value?.rules;if(!(s.value||!e||!c.value||!(l.value.length||d.value.length))&&!(!e.locations.some(e=>e.id===c.value)||!l.value.every(t=>e.categories.some(e=>e.id===t))))return{location:c.value,ids:[...l.value],catalogs:d.value.map(Number),provider:f.value||void 0}});m(h,()=>{p.value=void 0},{flush:`sync`});function g(){n.value=t.value&&Fe(t.value.rules),c.value=null,l.value=[],d.value=[],i.value=a.value=``}function _(){r.value||s.value||(e.value=``,t.value=void 0,g())}async function v(o){if(!(r.value||(o===`load`?s.value:!s.value))){r.value=o,a.value=i.value=``;try{let r=o===`load`?await Ze(e.value):await Ye(e.value,Ae(n.value,t.value.roots));t.value=ke(r),g(),o===`save`&&(a.value=`已保存归档规则`)}catch(e){i.value=e.message}finally{r.value=``}}}async function y(t){let n=h.value;if(!(r.value||!n||!t&&!p.value?.directories.length)){r.value=t?`preview`:`create`,i.value=a.value=``,p.value=void 0;try{let r=await tt(e.value,n.location,n.ids,t,n.catalogs,n.provider);if(h.value!==n)return;if(r.directories.some(e=>!Pe(e)))throw Error(`未收到有效的相对目录，请检查服务端配置`);t?p.value=r:a.value=`已创建 ${r.created} 个目录`}catch(e){h.value===n&&(i.value=e.message)}finally{r.value=``}}}return{token:e,config:t,draft:n,busy:r,dirty:s,error:i,notice:a,apply:v,revert:g,close:_,location:c,categoryIds:l,catalogIds:d,catalogProvider:f,selection:h,directories:p,prepare:y}}var zt={class:`archive`,"aria-label":`手册归档`},Bt={class:`access`},Vt=[`inert`],Ht={class:`options`},Ut={class:`toggle`},Wt={class:`toggle`},Gt={class:`layout`},Kt={key:0},qt={id:`archive-manufacturers`},Jt=[`value`],Yt={class:`scroll`},Xt={key:0},Zt={key:0,class:`scroll`},Qt={key:0,class:`scroll`},$t={key:0,class:`scroll`},en={key:0},tn={key:0},nn={key:4},rn={class:`paths`,role:`status`},an={key:6},on={class:`status`},sn={key:1,class:`save-bar`},cn={role:`status`},ln=te(R({__name:`ArchiveSettings`,emits:[`dirty`],setup(e,{emit:n}){let r=n,{token:i,config:a,draft:o,busy:s,dirty:c,error:l,notice:d,apply:p,close:h,revert:_,location:C,categoryIds:T,catalogIds:D,catalogProvider:O,selection:k,directories:A,prepare:j}=Rt(),M=u([]),F=V(()=>M.value.map(({name:e})=>({label:e,value:e}))),I=V(()=>M.value.filter(e=>e.enabled&&e.capabilities?.includes(`catalogs`)).map(({name:e})=>({label:e,value:e}))),{match:L,options:ee,cursor:R,loading:z,error:B,load:H}=Ie(()=>O.value);w(async()=>{try{M.value=(await et()).providers,O.value=I.value[0]?.value??``}catch(e){l.value=`未能加载数据源列表：`+e.message}}),m(c,e=>r(`dirty`,e),{flush:`sync`});let te=V(()=>a.value?.roots.map(e=>({label:e,value:e}))??[]),ne=V(()=>a.value?Ee(a.value.rules):[]),K=V(()=>a.value?Ne(a.value.rules):[]),re=V(()=>[`一级分类`,o.value?.second_level&&`二级分类`,o.value?.by_manufacturer&&`厂家`,`手册.pdf`].filter(Boolean).join(` / `)),ie=[{label:`原厂`,value:`original`},{label:`首发时归属`,value:`historical`},{label:`当前归属`,value:`current`}],ae=[{label:`商品编号`,value:`product_id`},{label:`型号`,value:`model_no`},{label:`文件`,value:`file`}];function J(){o.value?.locations.push({id:je(`loc`),root:`default`,path:``})}function oe(){o.value?.categories.push({id:je(`cat`),primary:``,secondary:``,catalog_ids:``,catalog_provider:O.value||void 0})}return(e,n)=>(v(),U(`section`,zt,[W(`div`,Bt,[n[22]||=W(`div`,null,[W(`h3`,null,`手册归档`),W(`p`,null,`目录规则只影响新导入，厂家别名和归属修正也可用于查找旧手册。管理令牌不写入本地存储。`)],-1),E(y(Ve),{align:`center`,size:`small`},{default:t(()=>[y(a)?S(``,!0):(v(),P(y(Z),{key:0,value:y(i),"onUpdate:value":n[0]||=e=>f(i)?i.value=e:null,type:`password`,"show-password-on":`click`,disabled:!!y(s),placeholder:`ADMIN_TOKEN`,"input-props":{autocomplete:`off`,"aria-label":`归档管理令牌`},onKeyup:n[1]||=x(e=>y(p)(`load`),[`enter`])},null,8,[`value`,`disabled`])),E(y(N),{type:y(a)?`default`:`primary`,loading:y(s)===`load`,disabled:y(c)||!!y(s)||!y(i).trim(),onClick:n[2]||=e=>y(p)(`load`)},{default:t(()=>[G(b(y(a)?`重新加载`:`加载归档规则`),1)]),_:1},8,[`type`,`loading`,`disabled`]),y(a)?(v(),P(y(N),{key:1,disabled:y(c)||!!y(s),onClick:y(h)},{default:t(()=>[...n[21]||=[G(`清除令牌`,-1)]]),_:1},8,[`disabled`,`onClick`])):S(``,!0)]),_:1})]),y(o)&&y(a)?(v(),U(`div`,{key:0,inert:!!y(s)},[W(`div`,Ht,[W(`label`,null,[n[23]||=G(`分类来源 `,-1),E(y(Q),{value:y(o).classification,"onUpdate:value":n[3]||=e=>y(o).classification=e,"aria-label":`分类来源`,options:[{label:`来源分类（兼容旧值）`,value:`lcsc`},{label:`来源分类`,value:`provider`},{label:`预设分类`,value:`preset`}]},null,8,[`value`])]),W(`label`,null,[n[24]||=G(`厂家归属`,-1),E(y(Q),{value:y(o).ownership,"onUpdate:value":n[4]||=e=>y(o).ownership=e,options:ie,"aria-label":`厂家归属`},null,8,[`value`])]),W(`label`,Ut,[n[25]||=G(`二级分类`,-1),E(y(He),{value:y(o).second_level,"onUpdate:value":n[5]||=e=>y(o).second_level=e,"aria-label":`二级分类`},null,8,[`value`])]),W(`label`,Wt,[n[26]||=G(`按厂家分目录`,-1),E(y(He),{value:y(o).by_manufacturer,"onUpdate:value":n[6]||=e=>y(o).by_manufacturer=e,"aria-label":`按厂家分目录`},null,8,[`value`])])]),W(`p`,Gt,[n[27]||=G(`目录结构 `,-1),W(`code`,null,b(re.value),1)]),y(o).ownership===`historical`?(v(),U(`p`,Kt,`按型号首发日期与收购日期判断归属。可在「单项修正」补充首发日期。`)):S(``,!0),W(`datalist`,qt,[(v(!0),U(g,null,q(y(o).manufacturers,(e,t)=>(v(),U(`option`,{key:t,value:e.name},null,8,Jt))),128))]),E(y(Me),{class:`sections`,"default-expanded-names":[`locations`]},{default:t(()=>[E(y(Oe),{name:`locations`,title:`存储位置 · ${y(o).locations.length}`},{default:t(()=>[n[31]||=W(`p`,null,`选择部署时登记的根名，前缀相对于该根目录。内置位置不可删除；要删除当前默认位置，请先改选默认项。`,-1),W(`div`,Yt,[E(y(De),{size:`small`,class:`locations`},{default:t(()=>[n[29]||=W(`thead`,null,[W(`tr`,null,[W(`th`,null,`默认`),W(`th`,null,`根名`),W(`th`,null,`相对前缀`),W(`th`,null,`操作`)])],-1),W(`tbody`,null,[(v(!0),U(g,null,q(y(o).locations,(e,r)=>(v(),U(`tr`,{key:e.id},[W(`td`,null,[E(y(Ce),{name:`default-location`,checked:y(o).default_location===e.id,"aria-label":`设位置 ${r+1} 为默认`,"onUpdate:checked":t=>y(o).default_location=e.id},null,8,[`checked`,`aria-label`,`onUpdate:checked`])]),W(`td`,null,[E(y(Q),{value:e.root,"onUpdate:value":t=>e.root=t,size:`small`,options:te.value,disabled:e.id==="default","aria-label":`存储根名`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),W(`td`,null,[E(y(Z),{value:e.path,"onUpdate:value":t=>e.path=t,size:`small`,disabled:e.id==="default","input-props":{"aria-label":`相对前缀`},placeholder:e.id==="default"?`根目录`:`如 研发/手册，留空使用根目录`},null,8,[`value`,`onUpdate:value`,`disabled`,`placeholder`])]),W(`td`,null,[e.id==="default"?(v(),U(`span`,Xt,`内置`)):(v(),P(y(N),{key:1,text:``,type:`error`,disabled:y(o).default_location===e.id,onClick:e=>y(o).locations.splice(r,1)},{default:t(()=>[...n[28]||=[G(`删除`,-1)]]),_:1},8,[`disabled`,`onClick`]))])]))),128))])]),_:1})]),E(y(N),{size:`small`,secondary:``,onClick:J},{default:t(()=>[...n[30]||=[G(`添加位置`,-1)]]),_:1})]),_:1},8,[`title`]),E(y(Oe),{name:`categories`,title:`预设分类 · ${y(o).categories.length}`},{default:t(()=>[n[35]||=W(`p`,null,`使用预设分类时按所选数据源及其分类 ID 匹配。旧规则未指定来源时仍绑定立创。也可不填 ID，在导入时手动指定。关闭二级分类时保留已填的二级名称。`,-1),y(o).categories.length?(v(),U(`div`,Zt,[E(y(De),{size:`small`},{default:t(()=>[n[33]||=W(`thead`,null,[W(`tr`,null,[W(`th`,null,`一级分类`),W(`th`,null,`二级分类（可选）`),W(`th`,null,`分类来源`),W(`th`,null,`来源分类 ID（可选）`),W(`th`,null,`操作`)])],-1),W(`tbody`,null,[(v(!0),U(g,null,q(y(o).categories,(e,r)=>(v(),U(`tr`,{key:e.id},[W(`td`,null,[E(y(Z),{value:e.primary,"onUpdate:value":t=>e.primary=t,size:`small`,placeholder:`如 模拟芯片`,"input-props":{"aria-label":`一级分类`}},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(Z),{value:e.secondary,"onUpdate:value":t=>e.secondary=t,size:`small`,placeholder:`如 运放`,disabled:!y(o).second_level,"input-props":{"aria-label":`二级分类`}},null,8,[`value`,`onUpdate:value`,`disabled`])]),W(`td`,null,[E(y(Q),{value:e.catalog_provider??null,"onUpdate:value":t=>e.catalog_provider=t,options:F.value,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`分类来源`},null,8,[`value`,`onUpdate:value`,`options`])]),W(`td`,null,[E(y(Z),{value:e.catalog_ids,"onUpdate:value":t=>e.catalog_ids=t,size:`small`,placeholder:`多个用逗号分隔`,"input-props":{"aria-label":`来源分类 ID`}},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(N),{text:``,type:`error`,onClick:e=>y(o).categories.splice(r,1)},{default:t(()=>[...n[32]||=[G(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):S(``,!0),E(y(N),{size:`small`,secondary:``,onClick:oe},{default:t(()=>[...n[34]||=[G(`添加分类`,-1)]]),_:1})]),_:1},8,[`title`]),E(y(Oe),{name:`manufacturers`,title:`厂家别名与收购 · ${y(o).manufacturers.length}`},{default:t(()=>[n[40]||=W(`p`,null,`每行一个厂家，别名逐个添加，按回车确认。发生收购时，填写收购方名称和收购日期。`,-1),y(o).manufacturers.length?(v(),U(`div`,Qt,[E(y(De),{size:`small`,class:`wide`},{default:t(()=>[n[38]||=W(`thead`,null,[W(`tr`,null,[W(`th`,null,`厂家名称`),W(`th`,null,`别名`),W(`th`,null,`收购方`),W(`th`,null,`收购日期`),W(`th`,null,`操作`)])],-1),W(`tbody`,null,[(v(!0),U(g,null,q(y(o).manufacturers,(e,r)=>(v(),U(`tr`,{key:r},[W(`td`,null,[E(y(Z),{value:e.name,"onUpdate:value":t=>e.name=t,size:`small`,placeholder:`标准名称`,"input-props":{"aria-label":`厂家名称`}},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(wt),{value:e.aliases,"onUpdate:value":t=>e.aliases=t,"input-props":{placeholder:`输入别名`}},{trigger:t(({activate:e})=>[E(y(N),{size:`tiny`,secondary:``,onClick:e},{default:t(()=>[...n[36]||=[G(`添加别名`,-1)]]),_:1},8,[`onClick`])]),_:1},8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(Z),{value:e.successor,"onUpdate:value":t=>e.successor=t,size:`small`,placeholder:`可选`,"input-props":{"aria-label":`收购方`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(Z),{value:e.acquired_on,"onUpdate:value":t=>e.acquired_on=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`收购日期`}},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(N),{text:``,type:`error`,onClick:e=>y(o).manufacturers.splice(r,1)},{default:t(()=>[...n[37]||=[G(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):S(``,!0),E(y(N),{size:`small`,secondary:``,onClick:n[7]||=e=>y(o).manufacturers.push({name:``,aliases:[],successor:``,acquired_on:``})},{default:t(()=>[...n[39]||=[G(`添加厂家`,-1)]]),_:1})]),_:1},8,[`title`]),E(y(Oe),{name:`overrides`,title:`单项修正 · ${y(o).overrides.length}`},{default:t(()=>[n[44]||=W(`p`,null,`每行只匹配一个条件。填写型号原厂或首发日期，也可两项都填。`,-1),y(o).overrides.length?(v(),U(`div`,$t,[E(y(De),{size:`small`,class:`wide`},{default:t(()=>[n[42]||=W(`thead`,null,[W(`tr`,null,[W(`th`,null,`匹配条件`),W(`th`,null,`商品来源`),W(`th`,null,`匹配值`),W(`th`,null,`型号原厂`),W(`th`,null,`首发日期`),W(`th`,null,`操作`)])],-1),W(`tbody`,null,[(v(!0),U(g,null,q(y(o).overrides,(e,r)=>(v(),U(`tr`,{key:r},[W(`td`,null,[E(y(Q),{value:e.field,"onUpdate:value":t=>e.field=t,size:`small`,options:ae,"aria-label":`匹配条件`},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(Q),{value:e.provider??null,"onUpdate:value":t=>e.provider=t,options:F.value,disabled:e.field!==`product_id`,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`商品来源`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),W(`td`,null,[E(y(Z),{value:e.value,"onUpdate:value":t=>e.value=t,size:`small`,placeholder:e.field===`file`?`文件相对路径`:`完整编号或型号`,"input-props":{"aria-label":`匹配值`}},null,8,[`value`,`onUpdate:value`,`placeholder`])]),W(`td`,null,[E(y(Z),{value:e.manufacturer,"onUpdate:value":t=>e.manufacturer=t,size:`small`,placeholder:`原厂名称`,"input-props":{"aria-label":`型号原厂`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(Z),{value:e.release_date,"onUpdate:value":t=>e.release_date=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`首发日期`}},null,8,[`value`,`onUpdate:value`])]),W(`td`,null,[E(y(N),{text:``,type:`error`,onClick:e=>y(o).overrides.splice(r,1)},{default:t(()=>[...n[41]||=[G(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):S(``,!0),E(y(N),{size:`small`,secondary:``,onClick:n[8]||=e=>y(o).overrides.push({field:`product_id`,value:``,provider:y(O)||void 0,manufacturer:``,release_date:``})},{default:t(()=>[...n[43]||=[G(`添加修正`,-1)]]),_:1})]),_:1},8,[`title`]),E(y(Oe),{name:`directories`,title:`预建目录`},{default:t(()=>[y(c)?(v(),U(`p`,en,`请先保存或撤销归档规则改动，再预览目录。`)):(v(),P(y(Ve),{key:1,vertical:``,size:12},{default:t(()=>[E(y(Q),{value:y(C),"onUpdate:value":n[9]||=e=>f(C)?C.value=e:null,clearable:``,options:ne.value,placeholder:`选择要预建目录的存储位置`,"aria-label":`预建位置`},null,8,[`value`,`options`]),K.value.length?(v(),U(`strong`,tn,`本地预设`)):S(``,!0),K.value.length?(v(),P(y(Le),{key:1,value:y(T),"onUpdate:value":n[10]||=e=>f(T)?T.value=e:null},{default:t(()=>[E(y(Ve),null,{default:t(()=>[(v(!0),U(g,null,q(K.value,e=>(v(),P(y(Re),{key:e.value,value:e.value,label:e.label},null,8,[`value`,`label`]))),128))]),_:1})]),_:1},8,[`value`])):S(``,!0),E(y(Q),{value:y(O),"onUpdate:value":n[11]||=e=>f(O)?O.value=e:null,options:I.value,placeholder:`选择分类来源`,"aria-label":`预建分类来源`},null,8,[`value`,`options`]),E(y(Ve),{align:`center`,size:`small`},{default:t(()=>[E(y(Z),{value:y(L),"onUpdate:value":n[12]||=e=>f(L)?L.value=e:null,clearable:``,maxlength:200,placeholder:`来源分类名，如 MCU`,onKeyup:n[13]||=x(e=>y(O)&&y(H)(),[`enter`])},null,8,[`value`]),E(y(N),{loading:y(z),disabled:!y(O),onClick:n[14]||=e=>y(H)()},{default:t(()=>[...n[45]||=[G(`联网查来源分类`,-1)]]),_:1},8,[`loading`,`disabled`]),y(R)?(v(),P(y(N),{key:0,size:`small`,disabled:y(z),onClick:n[15]||=e=>y(H)(!0)},{default:t(()=>[...n[46]||=[G(`加载更多`,-1)]]),_:1},8,[`disabled`])):S(``,!0)]),_:1}),y(B)?(v(),P(y(ge),{key:2,type:`warning`},{default:t(()=>[G(b(y(B)),1)]),_:1})):S(``,!0),y(ee).length||y(D).length?(v(),P(y(Q),{key:3,value:y(D),"onUpdate:value":n[16]||=e=>f(D)?D.value=e:null,options:y(ee),multiple:``,filterable:``,clearable:``,placeholder:`选择要预建的来源分类`,"aria-label":`来源分类目录`},null,8,[`value`,`options`])):S(``,!0),y(D).length?(v(),U(`p`,nn,`预览和创建时会查询来源分类树，按首、末级建目录，不下载手册。`)):S(``,!0),E(y(N),{size:`small`,disabled:!y(k)||!!y(s),loading:y(s)===`preview`,onClick:n[17]||=e=>y(j)(!0)},{default:t(()=>[...n[47]||=[G(`预览目录`,-1)]]),_:1},8,[`disabled`,`loading`]),y(A)?(v(),U(g,{key:5},[W(`div`,rn,[W(`p`,null,`相对目录 · `+b(y(A).directories.length)+` 个`,1),(v(!0),U(g,null,q(y(A).directories,e=>(v(),U(`code`,{key:e},b(e),1))),128))]),y(A).directories.length?(v(),P(y(N),{key:0,type:`primary`,size:`small`,onClick:n[18]||=e=>y(j)(!1)},{default:t(()=>[...n[48]||=[G(`确认批量创建`,-1)]]),_:1})):S(``,!0)],64)):S(``,!0),y(s)===`create`?(v(),U(`span`,an,`正在创建目录…`)):S(``,!0)]),_:1}))]),_:1})]),_:1})],8,Vt)):S(``,!0),W(`div`,on,[y(l)?(v(),P(y(ge),{key:0,type:`error`,closable:``,onClose:n[19]||=e=>l.value=``},{default:t(()=>[G(b(y(l)),1)]),_:1})):S(``,!0),y(a)?(v(),U(`footer`,sn,[W(`div`,cn,b(y(c)?`归档规则有未保存改动`:y(d)||`已加载归档规则`),1),E(y(Ve),null,{default:t(()=>[E(y(N),{disabled:!y(c)||!!y(s),onClick:y(_)},{default:t(()=>[...n[49]||=[G(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),E(y(N),{type:`primary`,disabled:!y(c)||!!y(s),loading:y(s)===`save`,onClick:n[20]||=e=>y(p)(`save`)},{default:t(()=>[...n[50]||=[G(`保存归档规则`,-1)]]),_:1},8,[`disabled`,`loading`])]),_:1})])):S(``,!0)])]))}}),[[`__scopeId`,`data-v-8fb7083d`]]),un={class:`setting-info`},dn={class:`setting-title`},fn=[`for`],pn={key:4,class:`category-label`},mn={key:0,class:`variable`},hn={class:`description`},gn={key:1,class:`disabled-reason`},_n={class:`metadata`},vn={key:0},yn={key:1},bn={key:2},xn={key:3,class:`risk`},Sn={key:4,class:`risk`},Cn={key:5,class:`risk`},wn={key:6},Tn=te(R({__name:`SettingField`,props:{name:{},spec:{},value:{type:[Number,Boolean,String]},dirty:{type:Boolean},disabled:{type:Boolean},disabledReason:{},busy:{type:Boolean},showVariables:{type:Boolean},category:{}},emits:[`change`,`reset`],setup(e,{emit:n}){let r=e,i=n,a=[{label:`本地 OCR 服务`,value:`local`},{label:`远程视觉模型`,value:`remote`}],o=V(()=>r.spec.choices??(r.name===`ocr_backend`?a:void 0)),c=V(()=>r.spec.lo!==null||r.spec.hi!==null?`${r.spec.lo??`不限`}–${r.spec.hi??`不限`}`:``),l=V(()=>r.spec.risk===`model_contract`||r.spec.risk===void 0&&[`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`].includes(r.name)),u=V(()=>r.spec.effect?{inactive:`当前已停用`,immediate:`保存后即时读取`,next_ingest:`下一轮索引生效`,query_and_ingest:`影响查询及后续索引`}[r.spec.effect]:r.spec.group===`索引吞吐`||r.spec.group===`文档提取`?`下一轮索引生效`:``),d=V(()=>r.spec.source?{override:`运行时覆盖`,environment:`环境配置`,default:`内置默认`}[r.spec.source]:``),f=V(()=>r.dirty?`撤销该项`:r.spec.automatic_on_reset?`恢复自动`:`恢复环境/默认`);return(n,r)=>(v(),U(`div`,{class:s([`setting-row`,{dirty:e.dirty,inactive:e.disabled}])},[W(`div`,un,[W(`div`,dn,[W(`label`,{for:`setting-${e.name}`},b(e.spec.label),9,fn),e.dirty?(v(),P(y($),{key:0,size:`small`,type:`warning`,bordered:!1},{default:t(()=>[...r[5]||=[G(`未保存`,-1)]]),_:1})):e.spec.deprecated?(v(),P(y($),{key:1,size:`small`,type:`warning`,bordered:!1},{default:t(()=>[...r[6]||=[G(`兼容保留，已停用`,-1)]]),_:1})):e.spec.automatic?(v(),P(y($),{key:2,size:`small`,type:`info`,bordered:!1},{default:t(()=>[...r[7]||=[G(`自动`,-1)]]),_:1})):e.spec.overridden?(v(),P(y($),{key:3,size:`small`,bordered:!1},{default:t(()=>[...r[8]||=[G(`已自定义`,-1)]]),_:1})):S(``,!0),e.category?(v(),U(`span`,pn,b(e.category),1)):S(``,!0)]),e.showVariables?(v(),U(`code`,mn,[G(b(e.name),1),e.spec.env_key?(v(),U(g,{key:0},[G(` · `+b(e.spec.env_key),1)],64)):S(``,!0)])):S(``,!0),W(`div`,hn,b(e.spec.desc),1),e.disabled?(v(),U(`div`,gn,b(e.disabledReason),1)):S(``,!0),W(`div`,_n,[W(`span`,null,`默认：`+b(e.spec.default===``?`留空`:e.spec.default),1),d.value?(v(),U(`span`,vn,`来源：`+b(d.value),1)):S(``,!0),e.spec.automatic_workers===void 0?S(``,!0):(v(),U(`span`,yn,`自动推荐：`+b(e.spec.automatic_workers)+` 路（逻辑 CPU / 配额）`,1)),c.value?(v(),U(`span`,bn,`范围：`+b(c.value),1)):S(``,!0),l.value?(v(),U(`span`,xn,`须与已有向量匹配`)):S(``,!0),e.spec.risk===`external_address`?(v(),U(`span`,Sn,`实际请求目标，修改前确认可信`)):S(``,!0),e.spec.risk===`index_contract`?(v(),U(`span`,Cn,`已有文档不会自动重建`)):S(``,!0),u.value?(v(),U(`span`,wn,b(u.value),1)):S(``,!0)])]),W(`div`,{class:s([`setting-control`,{wide:e.spec.kind===`str`}])},[e.spec.kind===`bool`?(v(),P(y(He),{key:0,value:!!e.value,disabled:e.disabled||e.busy,"aria-label":e.spec.label,"onUpdate:value":r[0]||=e=>i(`change`,e)},null,8,[`value`,`disabled`,`aria-label`])):o.value?(v(),P(y(Q),{key:1,value:String(e.value),options:o.value,disabled:e.disabled||e.busy,to:`.settings-page`,"aria-label":e.spec.label,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":r[1]||=e=>i(`change`,e)},null,8,[`value`,`options`,`disabled`,`aria-label`,`input-props`])):e.spec.kind===`int`||e.spec.kind===`float`?(v(),P(y(Te),{key:2,value:Number(e.value),min:e.spec.lo??void 0,max:e.spec.hi??void 0,step:e.spec.kind===`int`?1:.1,precision:e.spec.kind===`int`?0:2,disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":r[2]||=e=>e!==null&&i(`change`,e)},null,8,[`value`,`min`,`max`,`step`,`precision`,`disabled`,`input-props`])):(v(),P(y(Z),{key:3,value:String(e.value??``),disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},placeholder:`留空使用默认行为`,"onUpdate:value":r[3]||=e=>i(`change`,e)},null,8,[`value`,`disabled`,`input-props`])),e.spec.overridden||e.dirty?(v(),P(y(N),{key:4,text:``,size:`small`,disabled:e.busy,class:`reset-button`,"aria-label":`${f.value}：${e.spec.label}`,onClick:r[4]||=e=>i(`reset`)},{default:t(()=>[G(b(f.value),1)]),_:1},8,[`disabled`,`aria-label`])):S(``,!0)],2)],2))}}),[[`__scopeId`,`data-v-15ef0374`]]),En=[{id:`services`,title:`服务与模型`,description:`接入服务、选择嵌入和重排模型。`,hint:`嵌入模型、维度和输入类型必须与已有向量分区匹配。切换不会自动重建索引；密钥仍由环境变量提供。`,primary:[`embed_base_url`,`embed_model`,`embed_dimensions`,`reranker_model`],advanced:[`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`,`vector_models_exclude`,`vector_coverage_min`]},{id:`index`,title:`索引与并发`,description:`调整本地解析、OCR 请求和向量化吞吐。`,hint:`本地解析进程可同时处理不同文档；OCR 通路为整轮共用，两者不相乘。高性能机器可提高解析并发，OCR 还受服务端算力和限流约束。保存后下一轮索引生效。`,primary:[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`],advanced:[`chunk_max_chars`,`chunk_overlap_chars`,`embed_attempts`]},{id:`ocr`,title:`OCR 与提取`,description:`配置识别后端、低文本页筛选和提取质量。`,hint:`优先配置后端与内容筛选；提高 DPI 会增加渲染、传输和识别成本。已有文档不会因改配置而自动重新索引。`,primary:[`ocr_backend`,`ocr_url`,`ocr_api_base`,`ocr_model`,`ocr_smart_filter`,`ocr_min_chars`],advanced:[`ocr_timeout`,`ocr_dpi`,`ocr_prompt`,`min_chars_per_page`,`table_min_ratio`,`table_regions`]},{id:`retrieval`,title:`检索效果`,description:`调整返回片段、候选深度和结果排序。`,hint:`先改常用项并到“检索测试”复核。融合权重和去重阈值属于高级调参，不建议无对照地批量修改。`,primary:[`snippet_width`,`max_per_doc`,`rerank_pool_floor`,`cand_floor`,`rerank_on_window`,`rerank_meta`],advanced:[`page_peak_per_channel`,`display_top_width`,`rrf_k`,`substring_bonus_rank`,`cand_mult`,`cand_mult_category`,`rerank_pool_mult`,`rerank_rank_weight`,`rerank_tie_tolerance`,`window_stride_div`,`num_unit_bonus`,`toc_scan_chars`,`penalty_cover`,`penalty_toc_rev`,`block_sim_threshold`]},{id:`performance`,title:`性能与连接`,description:`设置缓存、接口超时和连接池。`,primary:[`query_cache_ttl`,`query_cache_size`,`http_timeout`,`http_connect_timeout`],advanced:[`embed_cache_size`,`http_keepalive`,`http_max_conn`,`retry_attempts`,`retry_base_delay`,`page_max_chars`]}],Dn=[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`,`ocr_smart_filter`,`ocr_backend`,`embed_base_url`,`embed_model`,`reranker_model`,`snippet_width`,`max_per_doc`,`query_cache_ttl`];function On(e){return En.find(t=>[...t.primary,...t.advanced].includes(e))}function kn(e,t,n){let r=On(e),i=[e,t.label,t.desc,t.env_key,t.group,r?.title??``].join(` `).toLowerCase();return n.trim().toLowerCase().split(/\s+/).every(e=>i.includes(e))}function An(){let e=ze(),t=u(null),n=u({}),r=Y(!1),i=Y(!1),a=Y(``),o=V(()=>t.value?.specs??{}),s=V(()=>Object.keys(n.value).filter(e=>o.value[e]&&n.value[e]!==o.value[e].value));function c(e,t){!i.value&&o.value[e]&&(n.value[e]=t)}function l(){n.value=Object.fromEntries(Object.entries(o.value).map(([e,t])=>[e,t.value]))}async function d(){r.value=!0,a.value=``;try{t.value=await Qe(),l()}catch(e){a.value=e.message}finally{r.value=!1}}async function f(){if(i.value)return;let r=Object.fromEntries(s.value.map(e=>[e,n.value[e]]));if(Object.keys(r).length){i.value=!0;try{let i=await $e(r);t.value&&(t.value.specs=i.specs);for(let e of Object.keys(r))n.value[e]=i.specs[e].value;e.success(`已保存 ${Object.keys(r).length} 项；索引设置在下一轮任务生效`)}catch(t){e.error(`保存失败：${t.message}`)}finally{i.value=!1}}}async function p(r){if(!i.value){i.value=!0;try{let i=await Xe(r);if(t.value&&(t.value.specs=i.specs),r)for(let e of r)n.value[e]=i.specs[e].value;else l();e.success(r?`该项已恢复默认`:`全部已恢复默认`)}catch(t){e.error(`重置失败：${t.message}`)}finally{i.value=!1}}}return w(d),{payload:t,specs:o,draft:n,loading:r,saving:i,error:a,dirtyNames:s,update:c,revert:l,load:d,save:f,reset:p}}var jn={class:`page-header`},Mn={key:0,class:`header-tools`},Nn={class:`search-bar`},Pn={key:0,class:`settings-layout`},Fn={class:`category-nav`,"aria-label":`配置分类`},In=[`aria-current`,`onClick`],Ln={class:`category-heading`},Rn={key:0,class:`modified-dot`},zn={class:`category-description`},Bn={class:`settings-content`},Vn={class:`section-header`},Hn={class:`field-list`},Un={key:1,class:`save-bar`},Wn={class:`save-actions`},Gn={key:0,class:`deployment-status`},Kn={class:`rag-muted`},qn={class:`deployment-status`},Jn=te(R({__name:`SettingsView`,setup(e){let{payload:n,specs:r,draft:i,loading:a,saving:o,error:c,dirtyNames:l,update:d,revert:f,load:p,save:m,reset:h}=An(),_=ze(),x=u(null),C=u(`general`),T=u(!1),D=V(()=>T.value||!!l.value.length),O=Y(`common`),k=Y(``),A=Y(!1),j=u([]),M=Y(localStorage.getItem(`settings_show_var`)===`1`),F=V(()=>k.value.trim().length>0),I=V(()=>En.find(e=>e.id===O.value)),L=V(()=>{let e=En.flatMap(e=>[...e.primary,...e.advanced]);return[...e.filter(e=>r.value[e]),...Object.keys(r.value).filter(t=>!e.includes(t))]}),ee=V(()=>L.value.filter(e=>(!A.value||l.value.includes(e))&&kn(e,r.value[e],k.value))),R=V(()=>F.value||A.value||O.value===`common`||O.value===`other`),z=V(()=>F.value||A.value?ee.value:O.value===`common`?Dn.filter(e=>r.value[e]):O.value===`other`?L.value.filter(e=>!On(e)):I.value?.primary.filter(e=>r.value[e])??[]),B=V(()=>I.value?.advanced.filter(e=>r.value[e])??[]),H=V(()=>L.value.filter(e=>!On(e))),te=V(()=>[{id:`common`,title:`常用设置`,description:`并发、模型和返回结果`,names:Dn.filter(e=>r.value[e])},...En.map(e=>({...e,names:[...e.primary,...e.advanced].filter(e=>r.value[e])})),...H.value.length?[{id:`other`,title:`其他设置`,description:`尚未分类的参数`,names:H.value}]:[]]),ne=V(()=>F.value?`搜索结果（${z.value.length}）`:A.value?`未保存的改动`:O.value===`common`?`常用设置`:O.value===`other`?`其他设置`:I.value?.title),K=V(()=>F.value?`已跨所有分类搜索，包含高级设置。支持中文名称、说明和变量名。`:A.value?`集中检查即将保存的值。切换分类不会丢失草稿。`:O.value===`common`?`先从最常调整的项目开始，其余参数按任务分类。`:I.value?.description);function re(e){O.value=e,k.value=``,A.value=!1,j.value=[],x.value?.scrollIntoView({block:`start`})}async function ae(){let e=[`embed_base_url`,`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`];l.value.some(t=>r.value[t]?.risk&&r.value[t]?.risk!==`normal`||e.includes(t))&&!window.confirm(`将修改服务地址、模型或索引契约。请核对目标服务可信，文档与配置的凭据可能在后续请求中发送；已有分区须匹配模型契约。保存不会自动重建索引，确认保存吗？`)||await m()}function J(e){if(l.value.includes(e)){i.value[e]=r.value[e].value,_.info(`已撤销该项未保存的改动。`);return}return h([e])}function oe(){A.value=!A.value,A.value&&(k.value=``)}function se(e){return e.filter(e=>l.value.includes(e)).length}function ce(e){let t=r.value[e];if(t?.deprecated)return`仅保留旧配置兼容，当前已不参与运行。`;if(t?.requires){let e=Object.entries(t.requires).filter(([e,t])=>i.value[e]!==t);return e.length?`仅在 ${e.map(([e,t])=>`${r.value[e]?.label??e} = ${t}`).join(`、`)} 时生效。`:``}let n=String(i.value.ocr_backend??``).toLowerCase();return e===`ocr_url`&&n!==`local`?`当前选择远程后端，本机 OCR 地址不参与请求。`:[`ocr_api_base`,`ocr_model`,`ocr_prompt`].includes(e)&&n!==`remote`?`当前选择本地后端，切换为远程后可编辑。`:``}function X(e){M.value=e,localStorage.setItem(`settings_show_var`,e?`1`:`0`)}function le(e){D.value&&(e.preventDefault(),e.returnValue=``)}return w(()=>window.addEventListener(`beforeunload`,le)),ie(()=>window.removeEventListener(`beforeunload`,le)),qe(()=>!D.value||window.confirm(`有未保存的配置改动，确定离开并丢弃草稿吗？`)),(e,u)=>(v(),U(`div`,{ref_key:`page`,ref:x,class:`settings-page`},[W(`header`,jn,[u[6]||=W(`div`,null,[W(`h2`,null,`配置中心`),W(`p`,null,`按任务查找设置，不必逐项翻阅参数。`)],-1),C.value===`general`?(v(),U(`div`,Mn,[u[5]||=W(`span`,null,`显示变量名`,-1),E(y(He),{value:M.value,size:`small`,"aria-label":`显示变量名`,"onUpdate:value":X},null,8,[`value`])])):S(``,!0)]),E(y(Nt),{value:C.value,"onUpdate:value":u[4]||=e=>C.value=e,type:`line`,"pane-style":`padding-top: 18px`},{default:t(()=>[E(y(Dt),{name:`general`,tab:y(l).length?`运行参数（${y(l).length} 项未保存）`:`运行参数`,"display-directive":`show`},{default:t(()=>[W(`div`,Nn,[E(y(Z),{value:k.value,"onUpdate:value":u[0]||=e=>k.value=e,clearable:``,placeholder:`搜索设置，例如：并发、OCR、模型、超时…`,"input-props":{"aria-label":`搜索配置`}},null,8,[`value`]),E(y(N),{type:A.value?`primary`:`default`,secondary:A.value,onClick:oe},{default:t(()=>[G(`未保存 `+b(y(l).length),1)]),_:1},8,[`type`,`secondary`])]),y(c)?(v(),P(y(ge),{key:0,type:`error`,class:`notice`},{default:t(()=>[G(`读取配置失败：`+b(y(c))+` `,1),E(y(N),{text:``,onClick:y(p)},{default:t(()=>[...u[7]||=[G(`重试`,-1)]]),_:1},8,[`onClick`])]),_:1})):S(``,!0),E(y(ve),{show:y(a)},{default:t(()=>[y(n)?(v(),U(`div`,Pn,[W(`nav`,Fn,[(v(!0),U(g,null,q(te.value,e=>(v(),U(`button`,{key:e.id,type:`button`,class:s([`category-button`,{selected:O.value===e.id&&!F.value&&!A.value}]),"aria-current":O.value===e.id&&!F.value&&!A.value?`page`:void 0,onClick:t=>re(e.id)},[W(`span`,Ln,[G(b(e.title),1),se(e.names)?(v(),U(`span`,Rn,b(se(e.names)),1)):S(``,!0)]),W(`span`,zn,b(e.description),1)],10,In))),128)),u[8]||=W(`div`,{class:`nav-note`},[G(`检索参数保存后即时生效。`),W(`br`),G(`索引设置由下一轮任务使用。`)],-1)]),W(`main`,Bn,[W(`div`,Vn,[W(`div`,null,[W(`h3`,null,b(ne.value),1),W(`p`,null,b(K.value),1)]),E(y($),{bordered:!1},{default:t(()=>[G(b(z.value.length+(R.value?0:B.value.length))+` 项`,1)]),_:1})]),!R.value&&I.value?.hint?(v(),P(y(ge),{key:0,type:`info`,"show-icon":!1,class:`section-hint`},{default:t(()=>[G(b(I.value.hint),1)]),_:1})):S(``,!0),O.value===`common`&&!F.value&&!A.value?(v(),P(y(ge),{key:1,type:`info`,"show-icon":!1,class:`section-hint`},{default:t(()=>[...u[9]||=[G(`本地解析与 OCR 请求并发可独立设置。更换嵌入模型前，请确认已有向量分区与模型、维度匹配。`,-1)]]),_:1})):S(``,!0),W(`div`,Hn,[(v(!0),U(g,null,q(z.value,e=>(v(),P(Tn,{key:e,name:e,spec:y(r)[e],value:y(i)[e],dirty:y(l).includes(e),disabled:!!ce(e),"disabled-reason":ce(e),busy:y(o),"show-variables":M.value,category:R.value?y(On)(e)?.title:void 0,onChange:t=>y(d)(e,t),onReset:t=>J(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`category`,`onChange`,`onReset`]))),128))]),!z.value.length&&R.value?(v(),P(y(_e),{key:2,description:`没有匹配的设置。试试“并发”“OCR”或参数变量名。`,class:`empty-state`})):S(``,!0),!R.value&&B.value.length?(v(),P(y(Me),{key:3,"expanded-names":j.value,"onUpdate:expandedNames":u[1]||=e=>j.value=e,class:`advanced`},{default:t(()=>[E(y(Oe),{name:`advanced`,title:`高级设置 · ${B.value.length} 项`},{default:t(()=>[u[10]||=W(`p`,{class:`advanced-note`},`通常无需修改；展开后仍保留原有说明、取值范围和默认值。`,-1),(v(!0),U(g,null,q(B.value,e=>(v(),P(Tn,{key:e,name:e,spec:y(r)[e],value:y(i)[e],dirty:y(l).includes(e),disabled:!!ce(e),"disabled-reason":ce(e),busy:y(o),"show-variables":M.value,onChange:t=>y(d)(e,t),onReset:t=>J(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`onChange`,`onReset`]))),128))]),_:1},8,[`title`])]),_:1},8,[`expanded-names`])):S(``,!0)])])):S(``,!0)]),_:1},8,[`show`]),y(n)?(v(),U(`footer`,Un,[W(`div`,null,[W(`strong`,null,b(y(l).length?`${y(l).length} 项未保存`:`所有改动已保存`),1),u[11]||=W(`span`,{class:`save-hint`},`切换分类保留草稿；保存作用于全部分类。`,-1)]),W(`div`,Wn,[E(y(Ue),{to:`.settings-page`,onPositiveClick:u[2]||=e=>y(h)()},{trigger:t(()=>[E(y(N),{quaternary:``,disabled:y(o)},{default:t(()=>[...u[12]||=[G(`全部恢复默认`,-1)]]),_:1},8,[`disabled`])]),default:t(()=>[u[13]||=G(`恢复全部设置为环境变量或内置默认值，并立即保存？`,-1)]),_:1}),E(y(N),{disabled:!y(l).length||y(o),onClick:y(f)},{default:t(()=>[...u[14]||=[G(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),E(y(N),{type:`primary`,loading:y(o),disabled:!y(l).length,onClick:ae},{default:t(()=>[...u[15]||=[G(`保存全部改动`,-1)]]),_:1},8,[`loading`,`disabled`])])])):S(``,!0)]),_:1},8,[`tab`]),E(y(Dt),{name:`archive`,tab:T.value?`手册归档（未保存）`:`手册归档`,"display-directive":`show:lazy`},{default:t(()=>[E(ln,{onDirty:u[3]||=e=>T.value=e})]),_:1},8,[`tab`]),E(y(Dt),{name:`deployment`,tab:`部署状态（只读）`},{default:t(()=>[E(y(ge),{type:`info`},{default:t(()=>[...u[16]||=[G(`这些设置由部署环境决定，Web 不提供写入入口。只展示逻辑根名和凭据是否已配置，不显示物理路径、密钥或令牌。`,-1)]]),_:1}),y(n)?.deployment?(v(),U(`dl`,Gn,[u[17]||=W(`dt`,null,`索引模式`,-1),W(`dd`,null,b(y(n).deployment.index_profile),1),u[18]||=W(`dt`,null,`外部存储根`,-1),W(`dd`,null,b(y(n).deployment.external_roots?.join(`、`)||`未知（请检查部署配置）`),1),u[19]||=W(`dt`,null,`单份下载上限`,-1),W(`dd`,null,b((y(n).deployment.external_max_bytes/1048576).toFixed(1))+` MiB`,1),u[20]||=W(`dt`,null,`跨进程模型预算`,-1),W(`dd`,null,b(y(n).deployment.model_max_concurrency||`不启用全局限额`)+b(y(n).deployment.model_max_concurrency?` 路`:``)+`；排队超时 `+b(y(n).deployment.model_queue_timeout)+` 秒`,1),u[21]||=W(`dt`,null,`MCP 进程`,-1),W(`dd`,null,b(y(n).deployment.mcp_inproc?`内嵌`:`独立部署`),1),u[22]||=W(`dt`,null,`嵌入／重排凭据`,-1),W(`dd`,null,b(y(n).deployment.credentials.embed?`已配置`:`未配置`),1),u[23]||=W(`dt`,null,`OCR 凭据`,-1),W(`dd`,null,b(y(n).deployment.credentials.ocr?`已配置`:`未配置`),1),u[24]||=W(`dt`,null,`管理员令牌`,-1),W(`dd`,null,b(y(n).deployment.credentials.admin?`已配置`:`未配置`),1),u[25]||=W(`dt`,null,`独立手册令牌`,-1),W(`dd`,null,b(y(n).deployment.credentials.manual?`已配置`:`未配置`),1)])):(v(),P(y(_e),{key:1,description:`当前后端未提供部署状态`})),y(n)?.deployment?.providers?.length?(v(),P(y(Me),{key:2,class:`advanced`},{default:t(()=>[E(y(Oe),{name:`provider-budgets`,title:`数据源部署预算（修改环境后重启）`},{default:t(()=>[(v(!0),U(g,null,q(y(n).deployment.providers,e=>(v(),U(`section`,{key:e.name},[W(`h3`,null,b(e.name)+` · `+b(e.enabled?`启用`:`未启用`),1),W(`p`,Kn,b(e.enabled_setting)+`；这些仅是安全的有界预算，不包括凭据或 URL 白名单。`,1),W(`dl`,qn,[(v(!0),U(g,null,q(e.budgets,e=>(v(),U(g,{key:e.key},[W(`dt`,null,[W(`code`,null,b(e.key),1)]),W(`dd`,null,b(e.value)+`（默认 `+b(e.default)+`，范围 `+b(e.lo)+`–`+b(e.hi)+`）`,1)],64))),128))])]))),128))]),_:1})]),_:1})):S(``,!0)]),_:1})]),_:1},8,[`value`])],512))}}),[[`__scopeId`,`data-v-2434fde4`]]);export{Jn as default};