import{$ as e,$t as t,B as n,Bt as r,Dn as i,Dt as a,F as o,Ft as s,H as c,Ht as l,Lt as u,Mt as d,Ot as f,Q as p,St as m,U as h,Vt as g,X as _,Xt as v,Y as y,Zt as b,_t as x,d as S,dn as C,en as w,et as T,f as E,gt as D,ht as O,i as k,in as A,jt as j,kn as M,ln as N,mt as P,nn as F,pn as I,sn as L,t as R,tt as z,u as ee,ut as B,vt as V,wt as H,xt as U,yt as W}from"./_plugin-vue_export-helper-DgzEBiR0.js";import{D as G,E as te,G as K,L as q,P as ne,Q as J,R as re,T as ie,V as ae,X as oe,at as Y,d as se,it as ce,nt as le,t as X,w as Z,y as ue}from"./Button-DU5NCwSk.js";import{r as Q,t as $}from"./Select-1GRB58KW.js";import{n as de,t as fe}from"./Radio-DJUmoLxw.js";import{n as pe,t as me}from"./Empty-lm4o0d2n.js";import{n as he,t as ge}from"./InputNumber-CFjb1DWs.js";import{n as _e,t as ve}from"./CollapseItem-CDnhydXi.js";import{a as ye,i as be,n as xe,r as Se,t as Ce}from"./Spin-DHvdk7CM.js";import{n as we,t as Te}from"./Checkbox-HLNz-ZbS.js";import{a as Ee,c as De,d as Oe,i as ke,n as Ae,o as je,r as Me,s as Ne,t as Pe}from"./useRiskConfirm-B1J-TwpN.js";import{t as Fe}from"./use-message-D7WjvaBy.js";import{n as Ie,t as Le}from"./Space-DrkF_hKB.js";import{t as Re}from"./Switch-EG39AufG.js";import{t as ze}from"./Popconfirm-D_GbdK27.js";import{t as Be}from"./Table-C8ijJksM.js";import{A as Ve,G as He,J as Ue,W as We,ct as Ge,et as Ke,gt as qe,lt as Je,r as Ye,tt as Xe}from"./index-CAMirb6O.js";import{Q as Ze,S as Qe,i as $e,j as et,n as tt,nt,tt as rt,v as it,y as at}from"./api-BAzfrwIs.js";var ot=Ke(`.v-x-scroll`,{overflow:`auto`,scrollbarWidth:`none`},[Ke(`&::-webkit-scrollbar`,{width:0,height:0})]),st=H({name:`XScroll`,props:{disabled:Boolean,onScroll:Function},setup(){let e=L(null);function t(e){!(e.currentTarget.offsetWidth<e.currentTarget.scrollWidth)||e.deltaY===0||(e.currentTarget.scrollLeft+=e.deltaY+e.deltaX,e.preventDefault())}let n=c();return ot.mount({id:`vueuc/x-scroll`,head:!0,anchorMetaName:Xe,ssr:n}),Object.assign({selfRef:e,handleWheel:t},{scrollTo(...t){var n;(n=e.value)==null||n.scrollTo(...t)}})},render(){return a(`div`,{ref:`selfRef`,onScroll:this.onScroll,onWheel:this.disabled?void 0:this.handleWheel,class:`v-x-scroll`},this.$slots)}}),ct=/\s/;function lt(e){for(var t=e.length;t--&&ct.test(e.charAt(t)););return t}var ut=/^\s+/;function dt(e){return e&&e.slice(0,lt(e)+1).replace(ut,``)}var ft=NaN,pt=/^[-+]0x[0-9a-f]+$/i,mt=/^0b[01]+$/i,ht=/^0o[0-7]+$/i,gt=parseInt;function _t(e){if(typeof e==`number`)return e;if(Z(e))return ft;if(o(e)){var t=typeof e.valueOf==`function`?e.valueOf():e;e=o(t)?t+``:t}if(typeof e!=`string`)return e===0?e:+e;e=dt(e);var n=mt.test(e);return n||ht.test(e)?gt(e.slice(2),n?2:8):pt.test(e)?ft:+e}var vt=function(){return n.Date.now()},yt=`Expected a function`,bt=Math.max,xt=Math.min;function St(e,t,n){var r,i,a,s,c,l,u=0,d=!1,f=!1,p=!0;if(typeof e!=`function`)throw TypeError(yt);t=_t(t)||0,o(n)&&(d=!!n.leading,f=`maxWait`in n,a=f?bt(_t(n.maxWait)||0,t):a,p=`trailing`in n?!!n.trailing:p);function m(t){var n=r,a=i;return r=i=void 0,u=t,s=e.apply(a,n),s}function h(e){return u=e,c=setTimeout(v,t),d?m(e):s}function g(e){var n=e-l,r=e-u,i=t-n;return f?xt(i,a-r):i}function _(e){var n=e-l,r=e-u;return l===void 0||n>=t||n<0||f&&r>=a}function v(){var e=vt();if(_(e))return y(e);c=setTimeout(v,g(e))}function y(e){return c=void 0,p&&r?m(e):(r=i=void 0,s)}function b(){c!==void 0&&clearTimeout(c),u=0,r=l=i=c=void 0}function x(){return c===void 0?s:y(vt())}function S(){var e=vt(),n=_(e);if(r=arguments,i=this,l=e,n){if(c===void 0)return h(l);if(f)return clearTimeout(c),c=setTimeout(v,t),m(l)}return c===void 0&&(c=setTimeout(v,t)),s}return S.cancel=b,S.flush=x,S}var Ct=`Expected a function`;function wt(e,t,n){var r=!0,i=!0;if(typeof e!=`function`)throw TypeError(Ct);return o(n)&&(r=`leading`in n?!!n.leading:r,i=`trailing`in n?!!n.trailing:i),St(e,t,{leading:r,maxWait:t,trailing:i})}var Tt=S({name:`DynamicTags`,common:ee,peers:{Input:Ve,Button:k,Tag:ye,Space:Ie},self(){return{inputWidth:`64px`}}}),Et=_(`dynamic-tags`,[_(`input`,{minWidth:`var(--n-input-width)`})]),Dt=Object.assign(Object.assign(Object.assign({},E.props),be),{size:String,closable:{type:Boolean,default:!0},defaultValue:{type:Array,default:()=>[]},value:Array,inputClass:String,inputStyle:[String,Object],inputProps:Object,max:Number,tagClass:String,tagStyle:[String,Object],renderTag:Function,onCreate:{type:Function,default:e=>e},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]}),Ot=H({name:`DynamicTags`,props:Dt,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=G(e),i=O(()=>e.size||r?.value?.DynamicTags?.size||`medium`),{localeRef:a}=pe(`DynamicTags`),o=ie(e),{mergedDisabledRef:s}=o,c=L(``),l=L(!1),u=L(!0),f=L(null),p=E(`DynamicTags`,`-dynamic-tags`,Et,Tt,e,t),m=L(e.defaultValue),h=C(e,`value`),g=Ge(h,m),_=O(()=>a.value.add),v=O(()=>de(i.value)),y=O(()=>s.value||!!e.max&&g.value.length>=e.max);function b(t){let{onChange:n,"onUpdate:value":r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:s}=o;n&&q(n,t),i&&q(i,t),r&&q(r,t),m.value=t,a(),s()}function x(e){let t=g.value.slice(0);t.splice(e,1),b(t)}function S(e){e.key===`Enter`&&w()}function w(t){let n=t??c.value;if(n){let t=g.value.slice(0);t.push(e.onCreate(n)),b(t)}l.value=!1,u.value=!0,c.value=``}function T(){w()}function D(){l.value=!0,d(()=>{var e;(e=f.value)==null||e.focus(),u.value=!1})}let k=O(()=>{let{self:{inputWidth:e}}=p.value;return{"--n-input-width":e}}),A=n?te(`dynamic-tags`,void 0,k,e):void 0;return{mergedClsPrefix:t,inputInstRef:f,localizedAdd:_,inputSize:v,mergedSize:i,inputValue:c,showInput:l,inputForceFocused:u,mergedValue:g,mergedDisabled:s,triggerDisabled:y,handleInputKeyDown:S,handleAddClick:D,handleInputBlur:T,handleCloseClick:x,handleInputConfirm:w,mergedTheme:p,cssVars:n?void 0:k,themeClass:A?.themeClass,onRender:A?.onRender}},render(){let{mergedTheme:e,cssVars:t,mergedClsPrefix:n,onRender:r,renderTag:i}=this;return r?.(),a(Le,{class:[`${n}-dynamic-tags`,this.themeClass],size:`small`,style:t,theme:e.peers.Space,themeOverrides:e.peerOverrides.Space,itemStyle:`display: flex;`},{default:()=>{let{mergedTheme:e,tagClass:t,tagStyle:r,type:o,round:s,mergedSize:c,color:l,closable:u,mergedDisabled:d,showInput:f,inputValue:p,inputClass:m,inputStyle:h,inputSize:g,inputForceFocused:_,triggerDisabled:v,handleInputKeyDown:y,handleInputBlur:b,handleAddClick:x,handleCloseClick:S,handleInputConfirm:C,$slots:w}=this;return this.mergedValue.map((n,f)=>i?i(n,f):a(Se,{key:f,theme:e.peers.Tag,themeOverrides:e.peerOverrides.Tag,class:t,style:r,type:o,round:s,size:c,color:l,closable:u,disabled:d,onClose:()=>{S(f)}},{default:()=>typeof n==`string`?n:n.label})).concat(f?w.input?w.input({submit:C,deactivate:b}):a(Q,Object.assign({placeholder:``,size:g,style:h,class:m,autosize:!0},this.inputProps,{ref:`inputInstRef`,value:p,onUpdateValue:e=>{this.inputValue=e},theme:e.peers.Input,themeOverrides:e.peerOverrides.Input,onKeydown:y,onBlur:b,internalForceFocus:_})):w.trigger?w.trigger({activate:x,disabled:v}):a(X,{dashed:!0,disabled:v,theme:e.peers.Button,themeOverrides:e.peerOverrides.Button,size:g,onClick:x},{icon:()=>a(ue,{clsPrefix:n},{default:()=>a(he,null)})}))}})}}),kt=h(`n-tabs`),At={tab:[String,Number,Object,Function],name:{type:[String,Number],required:!0},disabled:Boolean,displayDirective:{type:String,default:`if`},closable:{type:Boolean,default:void 0},tabProps:Object,label:[String,Number,Object,Function]},jt=H({__TAB_PANE__:!0,name:`TabPane`,alias:[`TabPanel`],props:At,slots:Object,setup(e){let t=f(kt,null);return t||re(`tab-pane`,"`n-tab-pane` must be placed inside `n-tabs`."),{style:t.paneStyleRef,class:t.paneClassRef,mergedClsPrefix:t.mergedClsPrefixRef}},render(){return a(`div`,{class:[`${this.mergedClsPrefix}-tab-pane`,this.class],style:this.style},this.$slots)}}),Mt=Object.assign({internalLeftPadded:Boolean,internalAddable:Boolean,internalCreatedByPane:Boolean},He(At,[`displayDirective`])),Nt=H({__TAB__:!0,inheritAttrs:!1,name:`Tab`,props:Mt,setup(e){let{mergedClsPrefixRef:t,valueRef:n,typeRef:r,closableRef:i,tabStyleRef:a,addTabStyleRef:o,tabClassRef:s,addTabClassRef:c,tabChangeIdRef:l,onBeforeLeaveRef:u,triggerRef:d,handleAdd:p,activateTab:m,handleClose:h}=f(kt);return{trigger:d,mergedClosable:O(()=>{if(e.internalAddable)return!1;let{closable:t}=e;return t===void 0?i.value:t}),style:a,addStyle:o,tabClass:s,addTabClass:c,clsPrefix:t,value:n,type:r,handleClose(t){t.stopPropagation(),!e.disabled&&h(e.name)},activateTab(){if(e.disabled)return;if(e.internalAddable){p();return}let{name:t}=e,r=++l.id;if(t!==n.value){let{value:i}=u;i?Promise.resolve(i(e.name,n.value)).then(e=>{e&&l.id===r&&m(t)}):m(t)}}}},render(){let{internalAddable:e,clsPrefix:t,name:n,disabled:r,label:i,tab:o,value:s,mergedClosable:c,trigger:l,$slots:{default:u}}=this,d=i??o;return a(`div`,{class:`${t}-tabs-tab-wrapper`},this.internalLeftPadded?a(`div`,{class:`${t}-tabs-tab-pad`}):null,a(`div`,Object.assign({key:n,"data-name":n,"data-disabled":r?!0:void 0},j({class:[`${t}-tabs-tab`,s===n&&`${t}-tabs-tab--active`,r&&`${t}-tabs-tab--disabled`,c&&`${t}-tabs-tab--closable`,e&&`${t}-tabs-tab--addable`,e?this.addTabClass:this.tabClass],onClick:l===`click`?this.activateTab:void 0,onMouseenter:l===`hover`?this.activateTab:void 0,style:e?this.addStyle:this.style},this.internalCreatedByPane?this.tabProps||{}:this.$attrs)),a(`span`,{class:`${t}-tabs-tab__label`},e?a(B,null,a(`div`,{class:`${t}-tabs-tab__height-placeholder`},`\xA0`),a(ue,{clsPrefix:t},{default:()=>a(he,null)})):u?u():typeof d==`object`?d:We(d??n)),c&&this.type===`card`?a(se,{clsPrefix:t,class:`${t}-tabs-tab__close`,onClick:this.handleClose,disabled:r}):null))}}),Pt=_(`tabs`,`
 box-sizing: border-box;
 width: 100%;
 display: flex;
 flex-direction: column;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
`,[e(`segment-type`,[_(`tabs-rail`,[y(`&.transition-disabled`,[_(`tabs-capsule`,`
 transition: none;
 `)])])]),e(`top`,[_(`tab-pane`,`
 padding: var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left);
 `)]),e(`left`,[_(`tab-pane`,`
 padding: var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left) var(--n-pane-padding-top);
 `)]),e(`left, right`,`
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
 `)]),e(`right`,`
 flex-direction: row-reverse;
 `,[_(`tab-pane`,`
 padding: var(--n-pane-padding-left) var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom);
 `),_(`tabs-bar`,`
 left: 0;
 `)]),e(`bottom`,`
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
 `,[e(`active`,`
 font-weight: var(--n-font-weight-strong);
 color: var(--n-tab-text-color-active);
 `),y(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])])]),e(`flex`,[_(`tabs-nav`,`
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
 `,[p(`prefix, suffix`,`
 display: flex;
 align-items: center;
 `),p(`prefix`,`padding-right: 16px;`),p(`suffix`,`padding-left: 16px;`)]),e(`top, bottom`,[y(`>`,[_(`tabs-nav`,[_(`tabs-nav-scroll-wrapper`,[y(`&::before`,`
 top: 0;
 bottom: 0;
 left: 0;
 width: 20px;
 `),y(`&::after`,`
 top: 0;
 bottom: 0;
 right: 0;
 width: 20px;
 `),e(`shadow-start`,[y(`&::before`,`
 box-shadow: inset 10px 0 8px -8px rgba(0, 0, 0, .12);
 `)]),e(`shadow-end`,[y(`&::after`,`
 box-shadow: inset -10px 0 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),e(`left, right`,[_(`tabs-nav-scroll-content`,`
 flex-direction: column;
 `),y(`>`,[_(`tabs-nav`,[_(`tabs-nav-scroll-wrapper`,[y(`&::before`,`
 top: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),y(`&::after`,`
 bottom: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),e(`shadow-start`,[y(`&::before`,`
 box-shadow: inset 0 10px 8px -8px rgba(0, 0, 0, .12);
 `)]),e(`shadow-end`,[y(`&::after`,`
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
 `,[y(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `)]),y(`&::before, &::after`,`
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
 `,[e(`disabled`,{cursor:`not-allowed`}),p(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),p(`label`,`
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
 `,[y(`&.transition-disabled`,`
 transition: none;
 `),e(`disabled`,`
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
 `,[y(`&.next-transition-leave-active, &.prev-transition-leave-active, &.next-transition-enter-active, &.prev-transition-enter-active`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 transform .2s var(--n-bezier),
 opacity .2s var(--n-bezier);
 `),y(`&.next-transition-leave-active, &.prev-transition-leave-active`,`
 position: absolute;
 `),y(`&.next-transition-enter-from, &.prev-transition-leave-to`,`
 transform: translateX(32px);
 opacity: 0;
 `),y(`&.next-transition-leave-to, &.prev-transition-enter-from`,`
 transform: translateX(-32px);
 opacity: 0;
 `),y(`&.next-transition-leave-from, &.next-transition-enter-to, &.prev-transition-leave-from, &.prev-transition-enter-to`,`
 transform: translateX(0);
 opacity: 1;
 `)]),_(`tabs-tab-pad`,`
 box-sizing: border-box;
 width: var(--n-tab-gap);
 flex-grow: 0;
 flex-shrink: 0;
 `),e(`line-type, bar-type`,[_(`tabs-tab`,`
 font-weight: var(--n-tab-font-weight);
 box-sizing: border-box;
 vertical-align: bottom;
 `,[y(`&:hover`,{color:`var(--n-tab-text-color-hover)`}),e(`active`,`
 color: var(--n-tab-text-color-active);
 font-weight: var(--n-tab-font-weight-active);
 `),e(`disabled`,{color:`var(--n-tab-text-color-disabled)`})])]),_(`tabs-nav`,[e(`line-type`,[e(`top`,[p(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 bottom: -1px;
 `)]),e(`left`,[p(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 right: -1px;
 `)]),e(`right`,[p(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 left: -1px;
 `)]),e(`bottom`,[p(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-nav-scroll-content`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-bar`,`
 top: -1px;
 `)]),p(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),_(`tabs-nav-scroll-content`,`
 transition: border-color .3s var(--n-bezier);
 `),_(`tabs-bar`,`
 border-radius: 0;
 `)]),e(`card-type`,[p(`prefix, suffix`,`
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
 `,[e(`addable`,`
 padding-left: 8px;
 padding-right: 8px;
 font-size: 16px;
 justify-content: center;
 `,[p(`height-placeholder`,`
 width: 0;
 font-size: var(--n-tab-font-size);
 `),T(`disabled`,[y(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])]),e(`closable`,`padding-right: 8px;`),e(`active`,`
 background-color: #0000;
 font-weight: var(--n-tab-font-weight-active);
 color: var(--n-tab-text-color-active);
 `),e(`disabled`,`color: var(--n-tab-text-color-disabled);`)])]),e(`left, right`,`
 flex-direction: column; 
 `,[p(`prefix, suffix`,`
 padding: var(--n-tab-padding-vertical);
 `),_(`tabs-wrapper`,`
 flex-direction: column;
 `),_(`tabs-tab-wrapper`,`
 flex-direction: column;
 `,[_(`tabs-tab-pad`,`
 height: var(--n-tab-gap-vertical);
 width: 100%;
 `)])]),e(`top`,[e(`card-type`,[_(`tabs-scroll-padding`,`border-bottom: 1px solid var(--n-tab-border-color);`),p(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-top-right-radius: var(--n-tab-border-radius);
 `,[e(`active`,`
 border-bottom: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `)])]),e(`left`,[e(`card-type`,[_(`tabs-scroll-padding`,`border-right: 1px solid var(--n-tab-border-color);`),p(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-bottom-left-radius: var(--n-tab-border-radius);
 `,[e(`active`,`
 border-right: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `)])]),e(`right`,[e(`card-type`,[_(`tabs-scroll-padding`,`border-left: 1px solid var(--n-tab-border-color);`),p(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-top-right-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[e(`active`,`
 border-left: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `)])]),e(`bottom`,[e(`card-type`,[_(`tabs-scroll-padding`,`border-top: 1px solid var(--n-tab-border-color);`),p(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-tab`,`
 border-bottom-left-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[e(`active`,`
 border-top: 1px solid #0000;
 `)]),_(`tabs-tab-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),_(`tabs-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `)])])])]),Ft=wt,It=Object.assign(Object.assign({},E.props),{value:[String,Number],defaultValue:[String,Number],trigger:{type:String,default:`click`},type:{type:String,default:`bar`},closable:Boolean,justifyContent:String,size:String,placement:{type:String,default:`top`},tabStyle:[String,Object],tabClass:String,addTabStyle:[String,Object],addTabClass:String,barWidth:Number,paneClass:String,paneStyle:[String,Object],paneWrapperClass:String,paneWrapperStyle:[String,Object],addable:[Boolean,Object],tabsPadding:{type:Number,default:0},animated:Boolean,onBeforeLeave:Function,onAdd:Function,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onClose:[Function,Array],labelSize:String,activeName:[String,Number],onActiveNameChange:[Function,Array]}),Lt=H({name:`Tabs`,props:It,slots:Object,setup(e,{slots:t}){let{mergedClsPrefixRef:n,inlineThemeDisabled:r,mergedComponentPropsRef:i}=G(e),a=E(`Tabs`,`-tabs`,Pt,Ye,e,n),o=L(null),s=L(null),c=L(null),l=L(null),f=L(null),p=L(null),m=L(!0),h=L(!0),_=K(e,[`labelSize`,`size`]),y=O(()=>_.value?_.value:i?.value?.Tabs?.size||`medium`),x=K(e,[`activeName`,`value`]),S=L(x.value??e.defaultValue??(t.default?Ue(t.default())[0]?.props?.name:null)),w=Ge(x,S),T={id:0},D=O(()=>{if(!(!e.justifyContent||e.type===`card`))return{display:`flex`,justifyContent:e.justifyContent}});v(w,()=>{T.id=0,N(),P()});function k(){let{value:e}=w;return e===null?null:o.value?.querySelector(`[data-name="${e}"]`)}function A(t){if(e.type===`card`)return;let{value:r}=s;if(!r)return;let i=r.style.opacity===`0`;if(t){let a=`${n.value}-tabs-bar--disabled`,{barWidth:o,placement:s}=e;if(t.dataset.disabled===`true`?r.classList.add(a):r.classList.remove(a),[`top`,`bottom`].includes(s)){if(M([`top`,`maxHeight`,`height`]),typeof o==`number`&&t.offsetWidth>=o){let e=Math.floor((t.offsetWidth-o)/2)+t.offsetLeft;r.style.left=`${e}px`,r.style.maxWidth=`${o}px`}else r.style.left=`${t.offsetLeft}px`,r.style.maxWidth=`${t.offsetWidth}px`;r.style.width=`8192px`,i&&(r.style.transition=`none`),r.offsetWidth,i&&(r.style.transition=``,r.style.opacity=`1`)}else{if(M([`left`,`maxWidth`,`width`]),typeof o==`number`&&t.offsetHeight>=o){let e=Math.floor((t.offsetHeight-o)/2)+t.offsetTop;r.style.top=`${e}px`,r.style.maxHeight=`${o}px`}else r.style.top=`${t.offsetTop}px`,r.style.maxHeight=`${t.offsetHeight}px`;r.style.height=`8192px`,i&&(r.style.transition=`none`),r.offsetHeight,i&&(r.style.transition=``,r.style.opacity=`1`)}}}function j(){if(e.type===`card`)return;let{value:t}=s;t&&(t.style.opacity=`0`)}function M(e){let{value:t}=s;if(t)for(let n of e)t.style[n]=``}function N(){if(e.type===`card`)return;let t=k();t?A(t):j()}function P(){let e=f.value?.$el;if(!e)return;let t=k();if(!t)return;let{scrollLeft:n,offsetWidth:r}=e,{offsetLeft:i,offsetWidth:a}=t;n>i?e.scrollTo({top:0,left:i,behavior:`smooth`}):i+a>n+r&&e.scrollTo({top:0,left:i+a-r,behavior:`smooth`})}let F=L(null),I=0,R=null;function ee(e){let t=F.value;if(t){I=e.getBoundingClientRect().height;let n=`${I}px`,r=()=>{t.style.height=n,t.style.maxHeight=n};R?(r(),R(),R=null):R=r}}function B(e){let t=F.value;if(t){let n=e.getBoundingClientRect().height,r=()=>{document.body.offsetHeight,t.style.maxHeight=`${n}px`,t.style.height=`${Math.max(I,n)}px`};R?(R(),R=null,r()):R=r}}function V(){let t=F.value;if(t){t.style.maxHeight=``,t.style.height=``;let{paneWrapperStyle:n}=e;if(typeof n==`string`)t.style.cssText=n;else if(n){let{maxHeight:e,height:r}=n;e!==void 0&&(t.style.maxHeight=e),r!==void 0&&(t.style.height=r)}}}let H={value:[]},U=L(`next`);function W(e){let t=w.value,n=`next`;for(let r of H.value){if(r===t)break;if(r===e){n=`prev`;break}}U.value=n,ne(e)}function ne(t){let{onActiveNameChange:n,onUpdateValue:r,"onUpdate:value":i}=e;n&&q(n,t),r&&q(r,t),i&&q(i,t),S.value=t}function re(t){let{onClose:n}=e;n&&q(n,t)}let ie=!0;function ae(){let{value:e}=s;if(!e)return;ie||=!1;let t=`transition-disabled`;e.classList.add(t),N(),e.classList.remove(t)}let Y=L(null);function se({transitionDisabled:e}){let t=o.value;if(!t)return;e&&t.classList.add(`transition-disabled`);let n=k();n&&Y.value&&(Y.value.style.width=`${n.offsetWidth}px`,Y.value.style.height=`${n.offsetHeight}px`,Y.value.style.transform=`translateX(${n.offsetLeft-oe(getComputedStyle(t).paddingLeft)}px)`,e&&Y.value.offsetWidth),e&&t.classList.remove(`transition-disabled`)}v([w],()=>{e.type===`segment`&&d(()=>{se({transitionDisabled:!1})})}),u(()=>{e.type===`segment`&&se({transitionDisabled:!0})});let ce=0;function le(t){if(t.contentRect.width===0&&t.contentRect.height===0||ce===t.contentRect.width)return;ce=t.contentRect.width;let{type:n}=e;if((n===`line`||n===`bar`)&&(ie||e.justifyContent?.startsWith(`space`))&&ae(),n!==`segment`){let{placement:t}=e;de((t===`top`||t===`bottom`?f.value?.$el:p.value)||null)}}let X=Ft(le,64);v([()=>e.justifyContent,()=>e.size],()=>{d(()=>{let{type:t}=e;(t===`line`||t===`bar`)&&ae()})});let Z=L(!1);function ue(t){let{target:n,contentRect:{width:r,height:i}}=t,a=n.parentElement.parentElement.offsetWidth,o=n.parentElement.parentElement.offsetHeight,{placement:s}=e;if(!Z.value)s===`top`||s===`bottom`?a<r&&(Z.value=!0):o<i&&(Z.value=!0);else{let{value:e}=l;if(!e)return;s===`top`||s===`bottom`?a-r>e.$el.offsetWidth&&(Z.value=!1):o-i>e.$el.offsetHeight&&(Z.value=!1)}de(f.value?.$el||null)}let Q=Ft(ue,64);function $(){let{onAdd:t}=e;t&&t(),d(()=>{let e=k(),{value:t}=f;!e||!t||t.scrollTo({left:e.offsetLeft,top:0,behavior:`smooth`})})}function de(t){if(!t)return;let{placement:n}=e;if(n===`top`||n===`bottom`){let{scrollLeft:e,scrollWidth:n,offsetWidth:r}=t;m.value=e<=0,h.value=e+r>=n}else{let{scrollTop:e,scrollHeight:n,offsetHeight:r}=t;m.value=e<=0,h.value=e+r>=n}}let fe=Ft(e=>{de(e.target)},64);g(kt,{triggerRef:C(e,`trigger`),tabStyleRef:C(e,`tabStyle`),tabClassRef:C(e,`tabClass`),addTabStyleRef:C(e,`addTabStyle`),addTabClassRef:C(e,`addTabClass`),paneClassRef:C(e,`paneClass`),paneStyleRef:C(e,`paneStyle`),mergedClsPrefixRef:n,typeRef:C(e,`type`),closableRef:C(e,`closable`),valueRef:w,tabChangeIdRef:T,onBeforeLeaveRef:C(e,`onBeforeLeave`),activateTab:W,handleClose:re,handleAdd:$}),Je(()=>{N(),P()}),b(()=>{let{value:e}=c;if(!e)return;let{value:t}=n,r=`${t}-tabs-nav-scroll-wrapper--shadow-start`,i=`${t}-tabs-nav-scroll-wrapper--shadow-end`;m.value?e.classList.remove(r):e.classList.add(r),h.value?e.classList.remove(i):e.classList.add(i)});let pe={syncBarPosition:()=>{N()}},me=()=>{se({transitionDisabled:!0})},he=O(()=>{let{value:t}=y,{type:n}=e,r=`${t}${{card:`Card`,bar:`Bar`,line:`Line`,segment:`Segment`}[n]}`,{self:{barColor:i,closeIconColor:o,closeIconColorHover:s,closeIconColorPressed:c,tabColor:l,tabBorderColor:u,paneTextColor:d,tabFontWeight:f,tabBorderRadius:p,tabFontWeightActive:m,colorSegment:h,fontWeightStrong:g,tabColorSegment:_,closeSize:v,closeIconSize:b,closeColorHover:x,closeColorPressed:S,closeBorderRadius:C,[z(`panePadding`,t)]:w,[z(`tabPadding`,r)]:T,[z(`tabPaddingVertical`,r)]:E,[z(`tabGap`,r)]:D,[z(`tabGap`,`${r}Vertical`)]:O,[z(`tabTextColor`,n)]:k,[z(`tabTextColorActive`,n)]:A,[z(`tabTextColorHover`,n)]:j,[z(`tabTextColorDisabled`,n)]:M,[z(`tabFontSize`,t)]:N},common:{cubicBezierEaseInOut:P}}=a.value;return{"--n-bezier":P,"--n-color-segment":h,"--n-bar-color":i,"--n-tab-font-size":N,"--n-tab-text-color":k,"--n-tab-text-color-active":A,"--n-tab-text-color-disabled":M,"--n-tab-text-color-hover":j,"--n-pane-text-color":d,"--n-tab-border-color":u,"--n-tab-border-radius":p,"--n-close-size":v,"--n-close-icon-size":b,"--n-close-color-hover":x,"--n-close-color-pressed":S,"--n-close-border-radius":C,"--n-close-icon-color":o,"--n-close-icon-color-hover":s,"--n-close-icon-color-pressed":c,"--n-tab-color":l,"--n-tab-font-weight":f,"--n-tab-font-weight-active":m,"--n-tab-padding":T,"--n-tab-padding-vertical":E,"--n-tab-gap":D,"--n-tab-gap-vertical":O,"--n-pane-padding-left":J(w,`left`),"--n-pane-padding-right":J(w,`right`),"--n-pane-padding-top":J(w,`top`),"--n-pane-padding-bottom":J(w,`bottom`),"--n-font-weight-strong":g,"--n-tab-color-segment":_}}),ge=r?te(`tabs`,O(()=>`${y.value[0]}${e.type[0]}`),he,e):void 0;return Object.assign({mergedClsPrefix:n,mergedValue:w,renderedNames:new Set,segmentCapsuleElRef:Y,tabsPaneWrapperRef:F,tabsElRef:o,barElRef:s,addTabInstRef:l,xScrollInstRef:f,scrollWrapperElRef:c,addTabFixed:Z,tabWrapperStyle:D,handleNavResize:X,mergedSize:y,handleScroll:fe,handleTabsResize:Q,cssVars:r?void 0:he,themeClass:ge?.themeClass,animationDirection:U,renderNameListRef:H,yScrollElRef:p,handleSegmentResize:me,onAnimationBeforeLeave:ee,onAnimationEnter:B,onAnimationAfterEnter:V,onRender:ge?.onRender},pe)},render(){let{mergedClsPrefix:e,type:t,placement:n,addTabFixed:r,addable:i,mergedSize:o,renderNameListRef:s,onRender:c,paneWrapperClass:l,paneWrapperStyle:u,$slots:{default:d,prefix:f,suffix:p}}=this;c?.();let m=d?Ue(d()).filter(e=>e.type.__TAB_PANE__===!0):[],h=d?Ue(d()).filter(e=>e.type.__TAB__===!0):[],g=!h.length,_=t===`card`,v=t===`segment`,y=!_&&!v&&this.justifyContent;s.value=[];let b=()=>{let t=a(`div`,{style:this.tabWrapperStyle,class:`${e}-tabs-wrapper`},y?null:a(`div`,{class:`${e}-tabs-scroll-padding`,style:n===`top`||n===`bottom`?{width:`${this.tabsPadding}px`}:{height:`${this.tabsPadding}px`}}),g?m.map((e,t)=>(s.value.push(e.props.name),Vt(a(Nt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0&&(!y||y===`center`||y===`start`||y===`end`)}),e.children?{default:e.children.tab}:void 0)))):h.map((e,t)=>(s.value.push(e.props.name),Vt(t!==0&&!y?Bt(e):e))),!r&&i&&_?zt(i,(g?m.length:h.length)!==0):null,y?null:a(`div`,{class:`${e}-tabs-scroll-padding`,style:{width:`${this.tabsPadding}px`}}));return a(`div`,{ref:`tabsElRef`,class:`${e}-tabs-nav-scroll-content`},_&&i?a(ae,{onResize:this.handleTabsResize},{default:()=>t}):t,_?a(`div`,{class:`${e}-tabs-pad`}):null,_?null:a(`div`,{ref:`barElRef`,class:`${e}-tabs-bar`}))},x=v?`top`:n;return a(`div`,{class:[`${e}-tabs`,this.themeClass,`${e}-tabs--${t}-type`,`${e}-tabs--${o}-size`,y&&`${e}-tabs--flex`,`${e}-tabs--${x}`],style:this.cssVars},a(`div`,{class:[`${e}-tabs-nav--${t}-type`,`${e}-tabs-nav--${x}`,`${e}-tabs-nav`]},ne(f,t=>t&&a(`div`,{class:`${e}-tabs-nav__prefix`},t)),v?a(ae,{onResize:this.handleSegmentResize},{default:()=>a(`div`,{class:`${e}-tabs-rail`,ref:`tabsElRef`},a(`div`,{class:`${e}-tabs-capsule`,ref:`segmentCapsuleElRef`},a(`div`,{class:`${e}-tabs-wrapper`},a(`div`,{class:`${e}-tabs-tab`}))),g?m.map((e,t)=>(s.value.push(e.props.name),a(Nt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0}),e.children?{default:e.children.tab}:void 0))):h.map((e,t)=>(s.value.push(e.props.name),t===0?e:Bt(e))))}):a(ae,{onResize:this.handleNavResize},{default:()=>a(`div`,{class:`${e}-tabs-nav-scroll-wrapper`,ref:`scrollWrapperElRef`},[`top`,`bottom`].includes(x)?a(st,{ref:`xScrollInstRef`,onScroll:this.handleScroll},{default:b}):a(`div`,{class:`${e}-tabs-nav-y-scroll`,onScroll:this.handleScroll,ref:`yScrollElRef`},b()))}),r&&i&&_?zt(i,!0):null,ne(p,t=>t&&a(`div`,{class:`${e}-tabs-nav__suffix`},t))),g&&(this.animated&&(x===`top`||x===`bottom`)?a(`div`,{ref:`tabsPaneWrapperRef`,style:u,class:[`${e}-tabs-pane-wrapper`,l]},Rt(m,this.mergedValue,this.renderedNames,this.onAnimationBeforeLeave,this.onAnimationEnter,this.onAnimationAfterEnter,this.animationDirection)):Rt(m,this.mergedValue,this.renderedNames)))}});function Rt(e,t,n,r,i,o,s){let c=[];return e.forEach(e=>{let{name:r,displayDirective:i,"display-directive":a}=e.props,o=e=>i===e||a===e,s=t===r;if(e.key!==void 0&&(e.key=r),s||o(`show`)||o(`show:lazy`)&&n.has(r)){n.has(r)||n.add(r);let t=!o(`if`);c.push(t?w(e,[[ce,s]]):e)}}),s?a(le,{name:`${s}-transition`,onBeforeLeave:r,onEnter:i,onAfterEnter:o},{default:()=>c}):c}function zt(e,t){return a(Nt,{ref:`addTabInstRef`,key:`__addable`,name:`__addable`,internalCreatedByPane:!0,internalAddable:!0,internalLeftPadded:t,disabled:typeof e==`object`&&e.disabled})}function Bt(e){let t=P(e);return t.props?t.props.internalLeftPadded=!0:t.props={internalLeftPadded:!0},t}function Vt(e){return Array.isArray(e.dynamicProps)?e.dynamicProps.includes(`internalLeftPadded`)||e.dynamicProps.push(`internalLeftPadded`):e.dynamicProps=[`internalLeftPadded`],e}var Ht={key:0,class:`rag-muted`},Ut={key:2,class:`rag-muted`},Wt=R(H({__name:`AdminLifecycle`,props:{disabled:{type:Boolean}},setup(e){let n=e,i=L(),a=L(``),o=L(!1),s=L(``),c=Fe(),l=O(()=>i.value?.mode===`trusted_local`&&i.value.available),u=O(()=>!!i.value?.available&&(l.value||!!a.value.trim())),d=O(()=>n.disabled||o.value||!u.value);it().then(e=>{i.value=e}).catch(e=>{s.value=e.message}),A(()=>{a.value=``});async function f(e){if(!d.value){o.value=!0;try{let t=await tt(e,a.value,i.value);if(!t.ok||t.action!==e)throw Error(`服务响应不符合预期`);c.success(`已发送`+(e===`restart`?`重启`:`关闭`)+`请求；服务断开后请检查运行状态。`),a.value=``}catch(e){c.error(`管理请求未确认：`+e.message)}finally{o.value=!1}}}return(n,c)=>(r(),x(I(_e),{class:`lifecycle`,"default-expanded-names":[]},{default:t(()=>[m(I(ve),{title:`高级管理 · 服务生命周期`,name:`lifecycle`},{default:t(()=>[s.value||i.value&&!i.value.available?(r(),x(I(xe),{key:0,type:`warning`},{default:t(()=>[U(M(s.value||`管理权限不可用，请检查部署配置。`),1)]),_:1})):(r(),x(I(Le),{key:1,vertical:``},{default:t(()=>[l.value?(r(),W(`span`,Ht,`可信自用`)):i.value?.mode===`token`?(r(),x(I(Q),{key:1,value:a.value,"onUpdate:value":c[0]||=e=>a.value=e,placeholder:`ADMIN_TOKEN`,type:`password`,"show-password-on":`click`,clearable:``,"input-props":{autocomplete:`off`,"aria-label":`服务管理令牌`}},null,8,[`value`])):V(``,!0),e.disabled?(r(),W(`span`,Ut,`请先保存或撤销未保存的配置。`)):V(``,!0),m(I(Le),{align:`center`,wrap:``},{default:t(()=>[m(I(ze),{onPositiveClick:c[1]||=e=>f(`restart`)},{trigger:t(()=>[m(I(X),{secondary:``,disabled:d.value,loading:o.value},{default:t(()=>[...c[3]||=[U(`重启后端`,-1)]]),_:1},8,[`disabled`,`loading`])]),default:t(()=>[c[4]||=U(` 正在使用的 MCP 与 Web 请求将中断，确认重启？ `,-1)]),_:1}),m(I(ze),{onPositiveClick:c[2]||=e=>f(`shutdown`)},{trigger:t(()=>[m(I(X),{secondary:``,type:`error`,disabled:d.value,loading:o.value},{default:t(()=>[...c[5]||=[U(`请求关闭后端`,-1)]]),_:1},8,[`disabled`,`loading`])]),default:t(()=>[c[6]||=U(` 所有请求将中断；容器的自动重启策略仍可能拉起服务。确认关闭？ `,-1)]),_:1})]),_:1})]),_:1}))]),_:1})]),_:1}))}}),[[`__scopeId`,`data-v-54b710aa`]]);function Gt(){let e=L(``),t=N(),n=N(),r=L(),i=L(``),a=L(``),o=L(``),s=O(()=>n.value&&JSON.stringify(Ae(n.value.rules))),c=O(()=>s.value!==JSON.stringify(r.value)),l=L(null),u=L([]),d=L([]),f=L(``);v(f,()=>{d.value=[]},{flush:`sync`});let p=N(),m=O(()=>{let e=n.value?.rules;if(!(c.value||!e||!l.value||!(u.value.length||d.value.length))&&!(!e.locations.some(e=>e.id===l.value)||!u.value.every(t=>e.categories.some(e=>e.id===t))))return{location:l.value,ids:[...u.value],catalogs:d.value.map(Number),provider:f.value||void 0}});v(m,()=>{p.value=void 0},{flush:`sync`});function h(){r.value=n.value&&Ae(n.value.rules),l.value=null,u.value=[],d.value=[],a.value=o.value=``}function g(){i.value||c.value||(e.value=``,n.value=void 0,h())}async function _(s){if(!(i.value||(s===`load`?c.value:!c.value))){i.value=s,o.value=a.value=``;try{let i=s===`load`?await at(e.value,void 0,t.value):await rt(e.value,Me(r.value,n.value.roots),t.value);n.value=Ee(i),h(),s===`save`&&(o.value=`已保存归档规则`)}catch(e){a.value=e.message}finally{i.value=``}}}async function y(n){let r=m.value;if(!(i.value||!r||!n&&!p.value?.directories.length)){i.value=n?`preview`:`create`,a.value=o.value=``,p.value=void 0;try{let i=await $e(e.value,r.location,r.ids,n,r.catalogs,r.provider,t.value);if(m.value!==r)return;if(i.directories.some(e=>!De(e)))throw Error(`未收到有效的相对目录，请检查服务端配置`);n?p.value=i:o.value=`已创建 ${i.created} 个目录`}catch(e){m.value===r&&(a.value=e.message)}finally{i.value=``}}}return{token:e,adminAccess:t,config:n,draft:r,busy:i,dirty:c,error:a,notice:o,apply:_,revert:h,close:g,location:l,categoryIds:u,catalogIds:d,catalogProvider:f,selection:m,directories:p,prepare:y}}var Kt={class:`archive`,"aria-label":`手册归档`},qt={class:`access`},Jt={key:2,class:`rag-muted`},Yt={key:3,class:`rag-muted`},Xt=[`inert`],Zt={class:`options`},Qt={class:`toggle`},$t={class:`toggle`},en={class:`layout`},tn={key:0},nn={id:`archive-manufacturers`},rn=[`value`],an={class:`scroll`},on={key:0},sn={key:0,class:`scroll`},cn={key:0,class:`scroll`},ln={key:0,class:`scroll`},un={key:0},dn={key:0},fn={key:4},pn={class:`paths`,role:`status`},mn={key:6},hn={class:`status`},gn={key:1,class:`save-bar`},_n={role:`status`},vn=R(H({__name:`ArchiveSettings`,emits:[`dirty`],setup(e,{emit:n}){let i=n,{token:a,adminAccess:o,config:s,draft:c,busy:d,dirty:f,error:p,notice:h,apply:g,close:_,revert:y,location:b,categoryIds:S,catalogIds:C,catalogProvider:w,selection:T,directories:E,prepare:k}=Gt(),A=L([]),j=O(()=>o.value?.mode===`trusted_local`&&o.value.available),N=O(()=>!!o.value?.available&&(j.value||!!a.value.trim())),P=O(()=>A.value.map(({name:e})=>({label:e,value:e}))),R=O(()=>A.value.filter(e=>e.enabled&&e.capabilities?.includes(`catalogs`)).map(({name:e})=>({label:e,value:e}))),{match:z,options:ee,cursor:H,loading:G,error:te,load:K}=Oe(()=>w.value);u(async()=>{try{o.value=await it(),j.value&&await g(`load`)}catch(e){p.value=`未能加载管理权限：`+e.message}try{A.value=(await et()).providers,w.value=R.value[0]?.value??``}catch(e){p.value=`未能加载数据源列表：`+e.message}}),v(f,e=>i(`dirty`,e),{flush:`sync`});let q=O(()=>s.value?.roots.map(e=>({label:e,value:e}))??[]),ne=O(()=>s.value?je(s.value.rules):[]),J=O(()=>s.value?ke(s.value.rules):[]),re=O(()=>[`一级分类`,c.value?.second_level&&`二级分类`,c.value?.by_manufacturer&&`厂家`,`手册.pdf`].filter(Boolean).join(` / `)),ie=[{label:`原厂`,value:`original`},{label:`首发时归属`,value:`historical`},{label:`当前归属`,value:`current`}],ae=[{label:`商品编号`,value:`product_id`},{label:`型号`,value:`model_no`},{label:`文件`,value:`file`}];function oe(){c.value?.locations.push({id:Ne(`loc`),root:`default`,path:``})}function se(){c.value?.categories.push({id:Ne(`cat`),primary:``,secondary:``,catalog_ids:``,catalog_provider:w.value||void 0})}return(e,n)=>(r(),W(`section`,Kt,[D(`div`,qt,[n[22]||=D(`div`,null,[D(`h3`,null,`手册归档`),D(`p`,null,`目录规则只影响新导入，厂家别名和归属修正也可用于查找旧手册。`)],-1),m(I(Le),{align:`center`,size:`small`},{default:t(()=>[!I(s)&&I(o)?.mode===`token`&&I(o).available?(r(),x(I(Q),{key:0,value:I(a),"onUpdate:value":n[0]||=e=>F(a)?a.value=e:null,type:`password`,"show-password-on":`click`,disabled:!!I(d),placeholder:`ADMIN_TOKEN`,"input-props":{autocomplete:`off`,"aria-label":`归档管理令牌`},onKeyup:n[1]||=Y(e=>I(g)(`load`),[`enter`])},null,8,[`value`,`disabled`])):V(``,!0),m(I(X),{type:I(s)?`default`:`primary`,loading:I(d)===`load`,disabled:I(f)||!!I(d)||!N.value,onClick:n[2]||=e=>I(g)(`load`)},{default:t(()=>[U(M(I(s)?`重新加载`:`加载归档规则`),1)]),_:1},8,[`type`,`loading`,`disabled`]),I(s)&&!j.value?(r(),x(I(X),{key:1,disabled:I(f)||!!I(d),onClick:I(_)},{default:t(()=>[...n[21]||=[U(`清除令牌`,-1)]]),_:1},8,[`disabled`,`onClick`])):V(``,!0),j.value?(r(),W(`span`,Jt,`可信自用`)):I(o)&&!I(o).available?(r(),W(`span`,Yt,`管理权限未配置`)):V(``,!0)]),_:1})]),I(c)&&I(s)?(r(),W(`div`,{key:0,inert:!!I(d)},[D(`div`,Zt,[D(`label`,null,[n[23]||=U(`分类来源 `,-1),m(I($),{value:I(c).classification,"onUpdate:value":n[3]||=e=>I(c).classification=e,"aria-label":`分类来源`,options:[{label:`来源分类（兼容旧值）`,value:`lcsc`},{label:`来源分类`,value:`provider`},{label:`预设分类`,value:`preset`}]},null,8,[`value`])]),D(`label`,null,[n[24]||=U(`厂家归属`,-1),m(I($),{value:I(c).ownership,"onUpdate:value":n[4]||=e=>I(c).ownership=e,options:ie,"aria-label":`厂家归属`},null,8,[`value`])]),D(`label`,Qt,[n[25]||=U(`二级分类`,-1),m(I(Re),{value:I(c).second_level,"onUpdate:value":n[5]||=e=>I(c).second_level=e,"aria-label":`二级分类`},null,8,[`value`])]),D(`label`,$t,[n[26]||=U(`按厂家分目录`,-1),m(I(Re),{value:I(c).by_manufacturer,"onUpdate:value":n[6]||=e=>I(c).by_manufacturer=e,"aria-label":`按厂家分目录`},null,8,[`value`])])]),D(`p`,en,[n[27]||=U(`目录结构 `,-1),D(`code`,null,M(re.value),1)]),I(c).ownership===`historical`?(r(),W(`p`,tn,`按型号首发日期与收购日期判断归属。可在「单项修正」补充首发日期。`)):V(``,!0),D(`datalist`,nn,[(r(!0),W(B,null,l(I(c).manufacturers,(e,t)=>(r(),W(`option`,{key:t,value:e.name},null,8,rn))),128))]),m(I(_e),{class:`sections`,"default-expanded-names":[`locations`]},{default:t(()=>[m(I(ve),{name:`locations`,title:`存储位置 · ${I(c).locations.length}`},{default:t(()=>[n[31]||=D(`p`,null,`选择部署时登记的根名，前缀相对于该根目录。内置位置不可删除；要删除当前默认位置，请先改选默认项。`,-1),D(`div`,an,[m(I(Be),{size:`small`,class:`locations`},{default:t(()=>[n[29]||=D(`thead`,null,[D(`tr`,null,[D(`th`,null,`默认`),D(`th`,null,`根名`),D(`th`,null,`相对前缀`),D(`th`,null,`操作`)])],-1),D(`tbody`,null,[(r(!0),W(B,null,l(I(c).locations,(e,i)=>(r(),W(`tr`,{key:e.id},[D(`td`,null,[m(I(fe),{name:`default-location`,checked:I(c).default_location===e.id,"aria-label":`设位置 ${i+1} 为默认`,"onUpdate:checked":t=>I(c).default_location=e.id},null,8,[`checked`,`aria-label`,`onUpdate:checked`])]),D(`td`,null,[m(I($),{value:e.root,"onUpdate:value":t=>e.root=t,size:`small`,options:q.value,disabled:e.id==="default","aria-label":`存储根名`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),D(`td`,null,[m(I(Q),{value:e.path,"onUpdate:value":t=>e.path=t,size:`small`,disabled:e.id==="default","input-props":{"aria-label":`相对前缀`},placeholder:e.id==="default"?`根目录`:`如 研发/手册，留空使用根目录`},null,8,[`value`,`onUpdate:value`,`disabled`,`placeholder`])]),D(`td`,null,[e.id==="default"?(r(),W(`span`,on,`内置`)):(r(),x(I(X),{key:1,text:``,type:`error`,disabled:I(c).default_location===e.id,onClick:e=>I(c).locations.splice(i,1)},{default:t(()=>[...n[28]||=[U(`删除`,-1)]]),_:1},8,[`disabled`,`onClick`]))])]))),128))])]),_:1})]),m(I(X),{size:`small`,secondary:``,onClick:oe},{default:t(()=>[...n[30]||=[U(`添加位置`,-1)]]),_:1})]),_:1},8,[`title`]),m(I(ve),{name:`categories`,title:`预设分类 · ${I(c).categories.length}`},{default:t(()=>[n[35]||=D(`p`,null,`使用预设分类时按所选数据源及其分类 ID 匹配。旧规则未指定来源时仍绑定立创。也可不填 ID，在导入时手动指定。关闭二级分类时保留已填的二级名称。`,-1),I(c).categories.length?(r(),W(`div`,sn,[m(I(Be),{size:`small`},{default:t(()=>[n[33]||=D(`thead`,null,[D(`tr`,null,[D(`th`,null,`一级分类`),D(`th`,null,`二级分类（可选）`),D(`th`,null,`分类来源`),D(`th`,null,`来源分类 ID（可选）`),D(`th`,null,`操作`)])],-1),D(`tbody`,null,[(r(!0),W(B,null,l(I(c).categories,(e,i)=>(r(),W(`tr`,{key:e.id},[D(`td`,null,[m(I(Q),{value:e.primary,"onUpdate:value":t=>e.primary=t,size:`small`,placeholder:`如 模拟芯片`,"input-props":{"aria-label":`一级分类`}},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(Q),{value:e.secondary,"onUpdate:value":t=>e.secondary=t,size:`small`,placeholder:`如 运放`,disabled:!I(c).second_level,"input-props":{"aria-label":`二级分类`}},null,8,[`value`,`onUpdate:value`,`disabled`])]),D(`td`,null,[m(I($),{value:e.catalog_provider??null,"onUpdate:value":t=>e.catalog_provider=t,options:P.value,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`分类来源`},null,8,[`value`,`onUpdate:value`,`options`])]),D(`td`,null,[m(I(Q),{value:e.catalog_ids,"onUpdate:value":t=>e.catalog_ids=t,size:`small`,placeholder:`多个用逗号分隔`,"input-props":{"aria-label":`来源分类 ID`}},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(X),{text:``,type:`error`,onClick:e=>I(c).categories.splice(i,1)},{default:t(()=>[...n[32]||=[U(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):V(``,!0),m(I(X),{size:`small`,secondary:``,onClick:se},{default:t(()=>[...n[34]||=[U(`添加分类`,-1)]]),_:1})]),_:1},8,[`title`]),m(I(ve),{name:`manufacturers`,title:`厂家别名与收购 · ${I(c).manufacturers.length}`},{default:t(()=>[n[40]||=D(`p`,null,`每行一个厂家，别名逐个添加，按回车确认。发生收购时，填写收购方名称和收购日期。`,-1),I(c).manufacturers.length?(r(),W(`div`,cn,[m(I(Be),{size:`small`,class:`wide`},{default:t(()=>[n[38]||=D(`thead`,null,[D(`tr`,null,[D(`th`,null,`厂家名称`),D(`th`,null,`别名`),D(`th`,null,`收购方`),D(`th`,null,`收购日期`),D(`th`,null,`操作`)])],-1),D(`tbody`,null,[(r(!0),W(B,null,l(I(c).manufacturers,(e,i)=>(r(),W(`tr`,{key:i},[D(`td`,null,[m(I(Q),{value:e.name,"onUpdate:value":t=>e.name=t,size:`small`,placeholder:`标准名称`,"input-props":{"aria-label":`厂家名称`}},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(Ot),{value:e.aliases,"onUpdate:value":t=>e.aliases=t,"input-props":{placeholder:`输入别名`}},{trigger:t(({activate:e})=>[m(I(X),{size:`tiny`,secondary:``,onClick:e},{default:t(()=>[...n[36]||=[U(`添加别名`,-1)]]),_:1},8,[`onClick`])]),_:1},8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(Q),{value:e.successor,"onUpdate:value":t=>e.successor=t,size:`small`,placeholder:`可选`,"input-props":{"aria-label":`收购方`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(Q),{value:e.acquired_on,"onUpdate:value":t=>e.acquired_on=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`收购日期`}},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(X),{text:``,type:`error`,onClick:e=>I(c).manufacturers.splice(i,1)},{default:t(()=>[...n[37]||=[U(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):V(``,!0),m(I(X),{size:`small`,secondary:``,onClick:n[7]||=e=>I(c).manufacturers.push({name:``,aliases:[],successor:``,acquired_on:``})},{default:t(()=>[...n[39]||=[U(`添加厂家`,-1)]]),_:1})]),_:1},8,[`title`]),m(I(ve),{name:`overrides`,title:`单项修正 · ${I(c).overrides.length}`},{default:t(()=>[n[44]||=D(`p`,null,`每行只匹配一个条件。填写型号原厂或首发日期，也可两项都填。`,-1),I(c).overrides.length?(r(),W(`div`,ln,[m(I(Be),{size:`small`,class:`wide`},{default:t(()=>[n[42]||=D(`thead`,null,[D(`tr`,null,[D(`th`,null,`匹配条件`),D(`th`,null,`商品来源`),D(`th`,null,`匹配值`),D(`th`,null,`型号原厂`),D(`th`,null,`首发日期`),D(`th`,null,`操作`)])],-1),D(`tbody`,null,[(r(!0),W(B,null,l(I(c).overrides,(e,i)=>(r(),W(`tr`,{key:i},[D(`td`,null,[m(I($),{value:e.field,"onUpdate:value":t=>e.field=t,size:`small`,options:ae,"aria-label":`匹配条件`},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I($),{value:e.provider??null,"onUpdate:value":t=>e.provider=t,options:P.value,disabled:e.field!==`product_id`,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`商品来源`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),D(`td`,null,[m(I(Q),{value:e.value,"onUpdate:value":t=>e.value=t,size:`small`,placeholder:e.field===`file`?`文件相对路径`:`完整编号或型号`,"input-props":{"aria-label":`匹配值`}},null,8,[`value`,`onUpdate:value`,`placeholder`])]),D(`td`,null,[m(I(Q),{value:e.manufacturer,"onUpdate:value":t=>e.manufacturer=t,size:`small`,placeholder:`原厂名称`,"input-props":{"aria-label":`型号原厂`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(Q),{value:e.release_date,"onUpdate:value":t=>e.release_date=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`首发日期`}},null,8,[`value`,`onUpdate:value`])]),D(`td`,null,[m(I(X),{text:``,type:`error`,onClick:e=>I(c).overrides.splice(i,1)},{default:t(()=>[...n[41]||=[U(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):V(``,!0),m(I(X),{size:`small`,secondary:``,onClick:n[8]||=e=>I(c).overrides.push({field:`product_id`,value:``,provider:I(w)||void 0,manufacturer:``,release_date:``})},{default:t(()=>[...n[43]||=[U(`添加修正`,-1)]]),_:1})]),_:1},8,[`title`]),m(I(ve),{name:`directories`,title:`预建目录`},{default:t(()=>[I(f)?(r(),W(`p`,un,`请先保存或撤销归档规则改动，再预览目录。`)):(r(),x(I(Le),{key:1,vertical:``,size:12},{default:t(()=>[m(I($),{value:I(b),"onUpdate:value":n[9]||=e=>F(b)?b.value=e:null,clearable:``,options:ne.value,placeholder:`选择要预建目录的存储位置`,"aria-label":`预建位置`},null,8,[`value`,`options`]),J.value.length?(r(),W(`strong`,dn,`本地预设`)):V(``,!0),J.value.length?(r(),x(I(we),{key:1,value:I(S),"onUpdate:value":n[10]||=e=>F(S)?S.value=e:null},{default:t(()=>[m(I(Le),null,{default:t(()=>[(r(!0),W(B,null,l(J.value,e=>(r(),x(I(Te),{key:e.value,value:e.value,label:e.label},null,8,[`value`,`label`]))),128))]),_:1})]),_:1},8,[`value`])):V(``,!0),m(I($),{value:I(w),"onUpdate:value":n[11]||=e=>F(w)?w.value=e:null,options:R.value,placeholder:`选择分类来源`,"aria-label":`预建分类来源`},null,8,[`value`,`options`]),m(I(Le),{align:`center`,size:`small`},{default:t(()=>[m(I(Q),{value:I(z),"onUpdate:value":n[12]||=e=>F(z)?z.value=e:null,clearable:``,maxlength:200,placeholder:`来源分类名，如 MCU`,onKeyup:n[13]||=Y(e=>I(w)&&I(K)(),[`enter`])},null,8,[`value`]),m(I(X),{loading:I(G),disabled:!I(w),onClick:n[14]||=e=>I(K)()},{default:t(()=>[...n[45]||=[U(`联网查来源分类`,-1)]]),_:1},8,[`loading`,`disabled`]),I(H)?(r(),x(I(X),{key:0,size:`small`,disabled:I(G),onClick:n[15]||=e=>I(K)(!0)},{default:t(()=>[...n[46]||=[U(`加载更多`,-1)]]),_:1},8,[`disabled`])):V(``,!0)]),_:1}),I(te)?(r(),x(I(xe),{key:2,type:`warning`},{default:t(()=>[U(M(I(te)),1)]),_:1})):V(``,!0),I(ee).length||I(C).length?(r(),x(I($),{key:3,value:I(C),"onUpdate:value":n[16]||=e=>F(C)?C.value=e:null,options:I(ee),multiple:``,filterable:``,clearable:``,placeholder:`选择要预建的来源分类`,"aria-label":`来源分类目录`},null,8,[`value`,`options`])):V(``,!0),I(C).length?(r(),W(`p`,fn,`预览和创建时会查询来源分类树，按首、末级建目录，不下载手册。`)):V(``,!0),m(I(X),{size:`small`,disabled:!I(T)||!!I(d),loading:I(d)===`preview`,onClick:n[17]||=e=>I(k)(!0)},{default:t(()=>[...n[47]||=[U(`预览目录`,-1)]]),_:1},8,[`disabled`,`loading`]),I(E)?(r(),W(B,{key:5},[D(`div`,pn,[D(`p`,null,`相对目录 · `+M(I(E).directories.length)+` 个`,1),(r(!0),W(B,null,l(I(E).directories,e=>(r(),W(`code`,{key:e},M(e),1))),128))]),I(E).directories.length?(r(),x(I(X),{key:0,type:`primary`,size:`small`,onClick:n[18]||=e=>I(k)(!1)},{default:t(()=>[...n[48]||=[U(`确认批量创建`,-1)]]),_:1})):V(``,!0)],64)):V(``,!0),I(d)===`create`?(r(),W(`span`,mn,`正在创建目录…`)):V(``,!0)]),_:1}))]),_:1})]),_:1})],8,Xt)):V(``,!0),D(`div`,hn,[I(p)?(r(),x(I(xe),{key:0,type:`error`,closable:``,onClose:n[19]||=e=>p.value=``},{default:t(()=>[U(M(I(p)),1)]),_:1})):V(``,!0),I(s)?(r(),W(`footer`,gn,[D(`div`,_n,M(I(f)?`归档规则有未保存改动`:I(h)||`已加载归档规则`),1),m(I(Le),null,{default:t(()=>[m(I(X),{disabled:!I(f)||!!I(d),onClick:I(y)},{default:t(()=>[...n[49]||=[U(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),m(I(X),{type:`primary`,disabled:!I(f)||!!I(d),loading:I(d)===`save`,onClick:n[20]||=e=>I(g)(`save`)},{default:t(()=>[...n[50]||=[U(`保存归档规则`,-1)]]),_:1},8,[`disabled`,`loading`])]),_:1})])):V(``,!0)])]))}}),[[`__scopeId`,`data-v-0cb8f4bc`]]),yn={class:`setting-info`},bn={class:`setting-title`},xn=[`for`],Sn={key:4,class:`category-label`},Cn={key:0,class:`variable`},wn={class:`description`},Tn={key:1,class:`disabled-reason`},En={class:`metadata`},Dn={key:0},On={key:1},kn={key:2},An={key:3,class:`risk`},jn={key:4,class:`risk`},Mn={key:5,class:`risk`},Nn={key:6},Pn=R(H({__name:`SettingField`,props:{name:{},spec:{},value:{type:[Number,Boolean,String]},dirty:{type:Boolean},disabled:{type:Boolean},disabledReason:{},busy:{type:Boolean},showVariables:{type:Boolean},category:{}},emits:[`change`,`reset`],setup(e,{emit:n}){let a=e,o=n,s=[{label:`本地 OCR 服务`,value:`local`},{label:`远程视觉模型`,value:`remote`}],c=O(()=>a.spec.choices??(a.name===`ocr_backend`?s:void 0)),l=O(()=>a.spec.lo!==null||a.spec.hi!==null?`${a.spec.lo??`不限`}–${a.spec.hi??`不限`}`:``),u=O(()=>a.spec.risk===`model_contract`||a.spec.risk===void 0&&[`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`].includes(a.name)),d=O(()=>a.spec.effect?{inactive:`当前已停用`,immediate:`保存后即时读取`,next_ingest:`下一轮索引生效`,query_and_ingest:`影响查询及后续索引`}[a.spec.effect]:a.spec.group===`索引吞吐`||a.spec.group===`文档提取`?`下一轮索引生效`:``),f=O(()=>a.spec.source?{override:`运行时覆盖`,environment:`环境配置`,default:`内置默认`}[a.spec.source]:``),p=O(()=>a.dirty?`撤销该项`:a.spec.automatic_on_reset?`恢复自动`:`恢复环境/默认`);return(n,a)=>(r(),W(`div`,{class:i([`setting-row`,{dirty:e.dirty,inactive:e.disabled}])},[D(`div`,yn,[D(`div`,bn,[D(`label`,{for:`setting-${e.name}`},M(e.spec.label),9,xn),e.dirty?(r(),x(I(Se),{key:0,size:`small`,type:`warning`,bordered:!1},{default:t(()=>[...a[5]||=[U(`未保存`,-1)]]),_:1})):e.spec.deprecated?(r(),x(I(Se),{key:1,size:`small`,type:`warning`,bordered:!1},{default:t(()=>[...a[6]||=[U(`兼容保留，已停用`,-1)]]),_:1})):e.spec.automatic?(r(),x(I(Se),{key:2,size:`small`,type:`info`,bordered:!1},{default:t(()=>[...a[7]||=[U(`自动`,-1)]]),_:1})):e.spec.overridden?(r(),x(I(Se),{key:3,size:`small`,bordered:!1},{default:t(()=>[...a[8]||=[U(`已自定义`,-1)]]),_:1})):V(``,!0),e.category?(r(),W(`span`,Sn,M(e.category),1)):V(``,!0)]),e.showVariables?(r(),W(`code`,Cn,[U(M(e.name),1),e.spec.env_key?(r(),W(B,{key:0},[U(` · `+M(e.spec.env_key),1)],64)):V(``,!0)])):V(``,!0),D(`div`,wn,M(e.spec.desc),1),e.disabled?(r(),W(`div`,Tn,M(e.disabledReason),1)):V(``,!0),D(`div`,En,[D(`span`,null,`默认：`+M(e.spec.default===``?`留空`:e.spec.default),1),f.value?(r(),W(`span`,Dn,`来源：`+M(f.value),1)):V(``,!0),e.spec.automatic_workers===void 0?V(``,!0):(r(),W(`span`,On,`自动推荐：`+M(e.spec.automatic_workers)+` 路（逻辑 CPU / 配额）`,1)),l.value?(r(),W(`span`,kn,`范围：`+M(l.value),1)):V(``,!0),u.value?(r(),W(`span`,An,`须与已有向量匹配`)):V(``,!0),e.spec.risk===`external_address`?(r(),W(`span`,jn,`实际请求目标，修改前确认可信`)):V(``,!0),e.spec.risk===`index_contract`?(r(),W(`span`,Mn,`已有文档不会自动重建`)):V(``,!0),d.value?(r(),W(`span`,Nn,M(d.value),1)):V(``,!0)])]),D(`div`,{class:i([`setting-control`,{wide:e.spec.kind===`str`}])},[e.spec.kind===`bool`?(r(),x(I(Re),{key:0,value:!!e.value,disabled:e.disabled||e.busy,"aria-label":e.spec.label,"onUpdate:value":a[0]||=e=>o(`change`,e)},null,8,[`value`,`disabled`,`aria-label`])):c.value?(r(),x(I($),{key:1,value:String(e.value),options:c.value,filterable:``,disabled:e.disabled||e.busy,to:`.settings-page`,"aria-label":e.spec.label,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":a[1]||=e=>o(`change`,e)},null,8,[`value`,`options`,`disabled`,`aria-label`,`input-props`])):e.spec.kind===`int`||e.spec.kind===`float`?(r(),x(I(ge),{key:2,value:Number(e.value),min:e.spec.lo??void 0,max:e.spec.hi??void 0,step:e.spec.kind===`int`?1:.1,precision:e.spec.kind===`int`?0:void 0,disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":a[2]||=e=>e!==null&&o(`change`,e)},null,8,[`value`,`min`,`max`,`step`,`precision`,`disabled`,`input-props`])):(r(),x(I(Q),{key:3,value:String(e.value??``),disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},placeholder:`留空使用默认行为`,"onUpdate:value":a[3]||=e=>o(`change`,e)},null,8,[`value`,`disabled`,`input-props`])),e.spec.overridden||e.dirty?(r(),x(I(X),{key:4,text:``,size:`small`,disabled:e.busy,class:`reset-button`,"aria-label":`${p.value}：${e.spec.label}`,onClick:a[4]||=e=>o(`reset`)},{default:t(()=>[U(M(p.value),1)]),_:1},8,[`disabled`,`aria-label`])):V(``,!0)],2)],2))}}),[[`__scopeId`,`data-v-dc99babd`]]),Fn=[{id:`services`,title:`服务与模型`,description:`接入服务、选择嵌入和重排模型。`,hint:`嵌入模型、维度和输入类型必须与已有向量分区匹配。切换不会自动重建索引；密钥仍由环境变量提供。`,primary:[`embed_base_url`,`embed_model`,`embed_dimensions`,`reranker_model`],advanced:[`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`,`vector_models_exclude`,`vector_coverage_min`]},{id:`index`,title:`索引与并发`,description:`调整本地解析、OCR 请求和向量化吞吐。`,hint:`本地解析进程可同时处理不同文档；OCR 通路为整轮共用，两者不相乘。高性能机器可提高解析并发，OCR 还受服务端算力和限流约束。保存后下一轮索引生效。`,primary:[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`],advanced:[`chunk_max_chars`,`chunk_overlap_chars`,`embed_attempts`]},{id:`ocr`,title:`OCR 与提取`,description:`配置识别后端、低文本页筛选和提取质量。`,hint:`优先配置后端与内容筛选；提高 DPI 会增加渲染、传输和识别成本。已有文档不会因改配置而自动重新索引。`,primary:[`ocr_backend`,`ocr_url`,`ocr_api_base`,`ocr_model`,`ocr_smart_filter`,`ocr_min_chars`],advanced:[`ocr_timeout`,`ocr_dpi`,`ocr_prompt`,`min_chars_per_page`,`table_min_ratio`,`table_regions`]},{id:`retrieval`,title:`检索效果`,description:`调整返回片段、候选深度和结果排序。`,hint:`先改常用项并到“检索测试”复核。融合权重和去重阈值属于高级调参，不建议无对照地批量修改。`,primary:[`snippet_width`,`max_per_doc`,`rerank_pool_floor`,`cand_floor`,`rerank_on_window`,`rerank_meta`],advanced:[`page_peak_per_channel`,`display_top_width`,`rrf_k`,`substring_bonus_rank`,`cand_mult`,`cand_mult_category`,`rerank_pool_mult`,`rerank_rank_weight`,`rerank_tie_tolerance`,`window_stride_div`,`num_unit_bonus`,`toc_scan_chars`,`penalty_cover`,`penalty_toc_rev`,`block_sim_threshold`]},{id:`performance`,title:`性能与连接`,description:`设置缓存、接口超时和连接池。`,primary:[`query_cache_ttl`,`query_cache_size`,`http_timeout`,`http_connect_timeout`],advanced:[`embed_cache_size`,`http_keepalive`,`http_max_conn`,`retry_attempts`,`retry_base_delay`,`page_max_chars`]}],In=[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`,`ocr_smart_filter`,`ocr_backend`,`embed_base_url`,`embed_model`,`reranker_model`,`snippet_width`,`max_per_doc`,`query_cache_ttl`];function Ln(e){return Fn.find(t=>[...t.primary,...t.advanced].includes(e))}function Rn(e,t,n){let r=Ln(e),i=[e,t.label,t.desc,t.env_key,t.group,r?.title??``].join(` `).toLowerCase();return n.trim().toLowerCase().split(/\s+/).every(e=>i.includes(e))}function zn(e,t=!0){let n=e??Fe(),r=L(null),i=L({}),a=N(!1),o=N(!1),s=N(``),c=null,l=O(()=>r.value?.specs??{}),d=O(()=>Object.keys(i.value).filter(e=>l.value[e]&&i.value[e]!==l.value[e].value));function f(e,t){!o.value&&l.value[e]&&(i.value[e]=t)}function p(){i.value=Object.fromEntries(Object.entries(l.value).map(([e,t])=>[e,t.value]))}async function m(){c?.abort();let e=new AbortController;c=e,a.value=!0,s.value=``;try{let t=await Qe(e.signal);if(c!==e||e.signal.aborted)return;r.value=t,p()}catch(t){if(c!==e||e.signal.aborted)return;s.value=t.message}finally{c===e&&(a.value=!1,c=null)}}async function h(){if(o.value)return;let e=Object.fromEntries(d.value.map(e=>[e,i.value[e]]));if(Object.keys(e).length){o.value=!0;try{let t=await nt(e);r.value&&(r.value.specs=t.specs);for(let n of Object.keys(e))i.value[n]=t.specs[n].value;n.success(`已保存 ${Object.keys(e).length} 项；索引设置在下一轮任务生效`)}catch(e){n.error(`保存失败：${e.message}`)}finally{o.value=!1}}}async function g(e){if(!o.value){o.value=!0;try{let t=await Ze(e);if(r.value&&(r.value.specs=t.specs),e)for(let n of e)i.value[n]=t.specs[n].value;else p();n.success(e?`该项已恢复默认`:`全部已恢复默认`)}catch(e){n.error(`重置失败：${e.message}`)}finally{o.value=!1}}}return A(()=>{c?.abort(),c=null}),t&&u(m),{payload:r,specs:l,draft:i,loading:a,saving:o,error:s,dirtyNames:d,update:f,revert:p,load:m,save:h,reset:g}}var Bn={class:`page-header`},Vn={key:0,class:`header-tools`},Hn={class:`search-bar`},Un={key:0,class:`settings-layout`},Wn={class:`category-nav`,"aria-label":`配置分类`},Gn=[`aria-current`,`onClick`],Kn={class:`category-heading`},qn={key:0,class:`modified-dot`},Jn={class:`category-description`},Yn={class:`settings-content`},Xn={class:`section-header`},Zn={class:`field-list`},Qn={key:1,class:`save-bar`},$n={class:`save-actions`},er={key:0,class:`deployment-status`},tr={class:`rag-muted`},nr={class:`deployment-status`},rr=R(H({__name:`SettingsView`,setup(e){let n=Pe(),{payload:a,specs:o,draft:c,loading:d,saving:f,error:p,dirtyNames:h,update:g,revert:_,load:v,save:y,reset:b}=zn(),S=Fe(),C=L(null),w=L(`general`),T=L(!1),E=O(()=>T.value||!!h.value.length),k=N(`common`),A=N(``),j=N(!1),P=L([]),F=N(localStorage.getItem(`settings_show_var`)===`1`),R=O(()=>A.value.trim().length>0),z=O(()=>Fn.find(e=>e.id===k.value)),ee=O(()=>{let e=Fn.flatMap(e=>[...e.primary,...e.advanced]);return[...e.filter(e=>o.value[e]),...Object.keys(o.value).filter(t=>!e.includes(t))]}),H=O(()=>ee.value.filter(e=>(!j.value||h.value.includes(e))&&Rn(e,o.value[e],A.value))),G=O(()=>R.value||j.value||k.value===`common`||k.value===`other`),te=O(()=>R.value||j.value?H.value:k.value===`common`?In.filter(e=>o.value[e]):k.value===`other`?ee.value.filter(e=>!Ln(e)):z.value?.primary.filter(e=>o.value[e])??[]),K=O(()=>z.value?.advanced.filter(e=>o.value[e])??[]),q=O(()=>ee.value.filter(e=>!Ln(e))),ne=O(()=>[{id:`common`,title:`常用设置`,description:`并发、模型和返回结果`,names:In.filter(e=>o.value[e])},...Fn.map(e=>({...e,names:[...e.primary,...e.advanced].filter(e=>o.value[e])})),...q.value.length?[{id:`other`,title:`其他设置`,description:`尚未分类的参数`,names:q.value}]:[]]),J=O(()=>R.value?`搜索结果（${te.value.length}）`:j.value?`未保存的改动`:k.value===`common`?`常用设置`:k.value===`other`?`其他设置`:z.value?.title),re=O(()=>R.value?`已跨所有分类搜索，包含高级设置。支持中文名称、说明和变量名。`:j.value?`集中检查即将保存的值。切换分类不会丢失草稿。`:k.value===`common`?`先从最常调整的项目开始，其余参数按任务分类。`:z.value?.description);function ie(e){k.value=e,A.value=``,j.value=!1,P.value=[],C.value?.scrollIntoView({block:`start`})}async function ae(){let e=[`embed_base_url`,`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`];h.value.some(t=>o.value[t]?.risk&&o.value[t]?.risk!==`normal`||e.includes(t))&&!await n(`确认保存风险配置`,`将修改服务地址、模型或索引契约。请核对目标服务可信，文档与配置的凭据可能在后续请求中发送；已有分区须匹配模型契约。保存不会自动重建索引。`,`保存`)||await y()}function oe(e){if(h.value.includes(e)){c.value[e]=o.value[e].value,S.info(`已撤销该项未保存的改动。`);return}return b([e])}function Y(){j.value=!j.value,j.value&&(A.value=``)}function se(e){return e.filter(e=>h.value.includes(e)).length}function ce(e){let t=o.value[e];if(t?.deprecated)return`仅保留旧配置兼容，当前已不参与运行。`;if(t?.requires){let e=Object.entries(t.requires).filter(([e,t])=>c.value[e]!==t);return e.length?`仅在 ${e.map(([e,t])=>`${o.value[e]?.label??e} = ${t}`).join(`、`)} 时生效。`:``}let n=String(c.value.ocr_backend??``).toLowerCase();return e===`ocr_url`&&n!==`local`?`当前选择远程后端，本机 OCR 地址不参与请求。`:[`ocr_api_base`,`ocr_model`,`ocr_prompt`].includes(e)&&n!==`remote`?`当前选择本地后端，切换为远程后可编辑。`:``}function le(e){F.value=e,localStorage.setItem(`settings_show_var`,e?`1`:`0`)}function Z(e){E.value&&(e.preventDefault(),e.returnValue=``)}return u(()=>window.addEventListener(`beforeunload`,Z)),s(()=>window.removeEventListener(`beforeunload`,Z)),qe(async()=>!E.value||await n(`未保存配置`,`有未保存的配置改动，确定离开并丢弃草稿吗？`,`丢弃并离开`)),(e,n)=>(r(),W(`div`,{ref_key:`page`,ref:C,class:`settings-page`},[D(`header`,Bn,[n[6]||=D(`div`,null,[D(`h2`,null,`配置中心`),D(`p`,null,`按任务查找设置，不必逐项翻阅参数。`)],-1),w.value===`general`?(r(),W(`div`,Vn,[n[5]||=D(`span`,null,`显示变量名`,-1),m(I(Re),{value:F.value,size:`small`,"aria-label":`显示变量名`,"onUpdate:value":le},null,8,[`value`])])):V(``,!0)]),m(I(Lt),{value:w.value,"onUpdate:value":n[4]||=e=>w.value=e,type:`line`,"pane-style":`padding-top: 18px`},{default:t(()=>[m(I(jt),{name:`general`,tab:I(h).length?`运行参数（${I(h).length} 项未保存）`:`运行参数`,"display-directive":`show`},{default:t(()=>[D(`div`,Hn,[m(I(Q),{value:A.value,"onUpdate:value":n[0]||=e=>A.value=e,clearable:``,placeholder:`搜索设置，例如：并发、OCR、模型、超时…`,"input-props":{"aria-label":`搜索配置`}},null,8,[`value`]),m(I(X),{type:j.value?`primary`:`default`,secondary:j.value,onClick:Y},{default:t(()=>[U(`未保存 `+M(I(h).length),1)]),_:1},8,[`type`,`secondary`])]),I(p)?(r(),x(I(xe),{key:0,type:`error`,class:`notice`},{default:t(()=>[U(`读取配置失败：`+M(I(p))+` `,1),m(I(X),{text:``,onClick:I(v)},{default:t(()=>[...n[7]||=[U(`重试`,-1)]]),_:1},8,[`onClick`])]),_:1})):V(``,!0),m(I(Ce),{show:I(d)},{default:t(()=>[I(a)?(r(),W(`div`,Un,[D(`nav`,Wn,[(r(!0),W(B,null,l(ne.value,e=>(r(),W(`button`,{key:e.id,type:`button`,class:i([`category-button`,{selected:k.value===e.id&&!R.value&&!j.value}]),"aria-current":k.value===e.id&&!R.value&&!j.value?`page`:void 0,onClick:t=>ie(e.id)},[D(`span`,Kn,[U(M(e.title),1),se(e.names)?(r(),W(`span`,qn,M(se(e.names)),1)):V(``,!0)]),D(`span`,Jn,M(e.description),1)],10,Gn))),128)),n[8]||=D(`div`,{class:`nav-note`},[U(`检索参数保存后即时生效。`),D(`br`),U(`索引设置由下一轮任务使用。`)],-1)]),D(`main`,Yn,[D(`div`,Xn,[D(`div`,null,[D(`h3`,null,M(J.value),1),D(`p`,null,M(re.value),1)]),m(I(Se),{bordered:!1},{default:t(()=>[U(M(te.value.length+(G.value?0:K.value.length))+` 项`,1)]),_:1})]),!G.value&&z.value?.hint?(r(),x(I(xe),{key:0,type:`info`,"show-icon":!1,class:`section-hint`},{default:t(()=>[U(M(z.value.hint),1)]),_:1})):V(``,!0),k.value===`common`&&!R.value&&!j.value?(r(),x(I(xe),{key:1,type:`info`,"show-icon":!1,class:`section-hint`},{default:t(()=>[...n[9]||=[U(`本地解析与 OCR 请求并发可独立设置。更换嵌入模型前，请确认已有向量分区与模型、维度匹配。`,-1)]]),_:1})):V(``,!0),D(`div`,Zn,[(r(!0),W(B,null,l(te.value,e=>(r(),x(Pn,{key:e,name:e,spec:I(o)[e],value:I(c)[e],dirty:I(h).includes(e),disabled:!!ce(e),"disabled-reason":ce(e),busy:I(f),"show-variables":F.value,category:G.value?I(Ln)(e)?.title:void 0,onChange:t=>I(g)(e,t),onReset:t=>oe(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`category`,`onChange`,`onReset`]))),128))]),!te.value.length&&G.value?(r(),x(I(me),{key:2,description:`没有匹配的设置。试试“并发”“OCR”或参数变量名。`,class:`empty-state`})):V(``,!0),!G.value&&K.value.length?(r(),x(I(_e),{key:3,"expanded-names":P.value,"onUpdate:expandedNames":n[1]||=e=>P.value=e,class:`advanced`},{default:t(()=>[m(I(ve),{name:`advanced`,title:`高级设置 · ${K.value.length} 项`},{default:t(()=>[n[10]||=D(`p`,{class:`advanced-note`},`通常无需修改；展开后仍保留原有说明、取值范围和默认值。`,-1),(r(!0),W(B,null,l(K.value,e=>(r(),x(Pn,{key:e,name:e,spec:I(o)[e],value:I(c)[e],dirty:I(h).includes(e),disabled:!!ce(e),"disabled-reason":ce(e),busy:I(f),"show-variables":F.value,onChange:t=>I(g)(e,t),onReset:t=>oe(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`onChange`,`onReset`]))),128))]),_:1},8,[`title`])]),_:1},8,[`expanded-names`])):V(``,!0)])])):V(``,!0)]),_:1},8,[`show`]),I(a)?(r(),W(`footer`,Qn,[D(`div`,null,[D(`strong`,null,M(I(h).length?`${I(h).length} 项未保存`:`所有改动已保存`),1),n[11]||=D(`span`,{class:`save-hint`},`切换分类保留草稿；保存作用于全部分类。`,-1)]),D(`div`,$n,[m(I(ze),{to:`.settings-page`,onPositiveClick:n[2]||=e=>I(b)()},{trigger:t(()=>[m(I(X),{quaternary:``,disabled:I(f)},{default:t(()=>[...n[12]||=[U(`全部恢复默认`,-1)]]),_:1},8,[`disabled`])]),default:t(()=>[n[13]||=U(`恢复全部设置为环境变量或内置默认值，并立即保存？`,-1)]),_:1}),m(I(X),{disabled:!I(h).length||I(f),onClick:I(_)},{default:t(()=>[...n[14]||=[U(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),m(I(X),{type:`primary`,loading:I(f),disabled:!I(h).length,onClick:ae},{default:t(()=>[...n[15]||=[U(`保存全部改动`,-1)]]),_:1},8,[`loading`,`disabled`])])])):V(``,!0)]),_:1},8,[`tab`]),m(I(jt),{name:`archive`,tab:T.value?`手册归档（未保存）`:`手册归档`,"display-directive":`show:lazy`},{default:t(()=>[m(vn,{onDirty:n[3]||=e=>T.value=e})]),_:1},8,[`tab`]),m(I(jt),{name:`deployment`,tab:`部署与管理`},{default:t(()=>[m(I(xe),{type:`info`},{default:t(()=>[...n[16]||=[U(`部署参数由运行环境决定；密钥和物理路径不在网页显示。服务管理操作位于下方。`,-1)]]),_:1}),I(a)?.deployment?(r(),W(`dl`,er,[n[17]||=D(`dt`,null,`索引模式`,-1),D(`dd`,null,M(I(a).deployment.index_profile),1),n[18]||=D(`dt`,null,`外部存储根`,-1),D(`dd`,null,M(I(a).deployment.external_roots?.join(`、`)||`未知（请检查部署配置）`),1),n[19]||=D(`dt`,null,`单份下载上限`,-1),D(`dd`,null,M((I(a).deployment.external_max_bytes/1048576).toFixed(1))+` MiB`,1),n[20]||=D(`dt`,null,`跨进程模型预算`,-1),D(`dd`,null,M(I(a).deployment.model_max_concurrency||`不启用全局限额`)+M(I(a).deployment.model_max_concurrency?` 路`:``)+`；排队超时 `+M(I(a).deployment.model_queue_timeout)+` 秒`,1),n[21]||=D(`dt`,null,`MCP 进程`,-1),D(`dd`,null,M(I(a).deployment.mcp_inproc?`内嵌`:`独立部署`),1),n[22]||=D(`dt`,null,`嵌入／重排凭据`,-1),D(`dd`,null,M(I(a).deployment.credentials.embed?`已配置`:`未配置`),1),n[23]||=D(`dt`,null,`OCR 凭据`,-1),D(`dd`,null,M(I(a).deployment.credentials.ocr?`已配置`:`未配置`),1),n[24]||=D(`dt`,null,`管理模式`,-1),D(`dd`,null,M(I(a).deployment.admin_access?.mode===`trusted_local`?`可信自用（免令牌）`:I(a).deployment.admin_access?.mode===`unavailable`?`配置无效`:I(a).deployment.credentials.admin?`令牌模式`:`未配置令牌`),1),n[25]||=D(`dt`,null,`独立手册令牌`,-1),D(`dd`,null,M(I(a).deployment.credentials.manual?`已配置`:`未配置`),1)])):(r(),x(I(me),{key:1,description:`当前后端未提供部署状态`})),m(Wt,{disabled:E.value||I(f)},null,8,[`disabled`]),I(a)?.deployment?.providers?.length?(r(),x(I(_e),{key:2,class:`advanced`},{default:t(()=>[m(I(ve),{name:`provider-budgets`,title:`数据源部署预算（修改环境后重启）`},{default:t(()=>[(r(!0),W(B,null,l(I(a).deployment.providers,e=>(r(),W(`section`,{key:e.name},[D(`h3`,null,M(e.name)+` · `+M(e.enabled?`启用`:`未启用`),1),D(`p`,tr,M(e.enabled_setting)+`；这些仅是安全的有界预算，不包括凭据或 URL 白名单。`,1),D(`dl`,nr,[(r(!0),W(B,null,l(e.budgets,e=>(r(),W(B,{key:e.key},[D(`dt`,null,[D(`code`,null,M(e.key),1)]),D(`dd`,null,M(e.value)+`（默认 `+M(e.default)+`，范围 `+M(e.lo)+`–`+M(e.hi)+`）`,1)],64))),128))])]))),128))]),_:1})]),_:1})):V(``,!0)]),_:1})]),_:1},8,[`value`])],512))}}),[[`__scopeId`,`data-v-c30b7def`]]);export{rr as default};