import{$ as e,A as t,C as n,D as r,E as i,F as a,G as o,I as s,J as c,K as l,L as u,M as d,S as f,St as p,Y as m,Z as h,_ as g,a as _,ct as v,d as y,f as b,g as x,it as S,l as C,m as w,nt as T,ot as E,p as D,t as O,u as k,wt as A,y as j}from"./_plugin-vue_export-helper-gihqKkHL.js";import{A as M,At as N,Ct as P,Et as F,Gt as I,Jt as L,Kt as R,O as z,Ot as ee,St as B,Vt as V,Xt as H,Yt as U,Zt as W,a as G,an as K,b as q,ct as te,dt as ne,h as re,it as ie,k as J,lt as ae,on as oe,r as Y,rn as se,tt as X,ut as ce,yt as le,zt as ue}from"./light-B19rYdUI.js";import{o as de,p as fe,s as pe}from"./Popover-ClkDcXGR.js";import{t as me}from"./flatten-BrF9_-87.js";import{n as he}from"./get-slot-CXdiXisf.js";import{a as ge,i as _e,n as Z,o as ve,r as ye,t as be}from"./Spin-CvwGrDM5.js";import{r as Q,t as $}from"./Select-BKz_ti4l.js";import{r as xe,t as Se}from"./Radio-DRZoEpkb.js";import{n as Ce,t as we}from"./Empty-DUm3HgVc.js";import{n as Te,t as Ee}from"./InputNumber-kTEtbpB4.js";import{n as De,t as Oe}from"./CollapseItem-Cp2rz997.js";import{n as ke,t as Ae}from"./Checkbox-DPcoZyv5.js";import{a as je,c as Me,d as Ne,i as Pe,n as Fe,o as Ie,r as Le,s as Re,t as ze}from"./useRiskConfirm-DHTcTmBB.js";import{t as Be}from"./use-message-DQec2kqX.js";import{n as Ve,t as He}from"./Space-BIdVQ4rL.js";import{t as Ue}from"./Switch-iG28-ThL.js";import{t as We}from"./Popconfirm-Dw1ffzGu.js";import{t as Ge}from"./Table-BZKW8Vja.js";import{E as Ke,F as qe,H as Je,I as Ye,n as Xe}from"./index-BY7ZsaLa.js";import{Q as Ze,S as Qe,i as $e,j as et,n as tt,nt,tt as rt,v as it,y as at}from"./api-Bxs6mn7x.js";var ot=de(`.v-x-scroll`,{overflow:`auto`,scrollbarWidth:`none`},[de(`&::-webkit-scrollbar`,{width:0,height:0})]),st=j({name:`XScroll`,props:{disabled:Boolean,onScroll:Function},setup(){let e=T(null);function t(e){!(e.currentTarget.offsetWidth<e.currentTarget.scrollWidth)||e.deltaY===0||(e.currentTarget.scrollLeft+=e.deltaY+e.deltaX,e.preventDefault())}let n=ee();return ot.mount({id:`vueuc/x-scroll`,head:!0,anchorMetaName:pe,ssr:n}),Object.assign({selfRef:e,handleWheel:t},{scrollTo(...t){var n;(n=e.value)==null||n.scrollTo(...t)}})},render(){return f(`div`,{ref:`selfRef`,onScroll:this.onScroll,onWheel:this.disabled?void 0:this.handleWheel,class:`v-x-scroll`},this.$slots)}}),ct=/\s/;function lt(e){for(var t=e.length;t--&&ct.test(e.charAt(t)););return t}var ut=/^\s+/;function dt(e){return e&&e.slice(0,lt(e)+1).replace(ut,``)}var ft=NaN,pt=/^[-+]0x[0-9a-f]+$/i,mt=/^0b[01]+$/i,ht=/^0o[0-7]+$/i,gt=parseInt;function _t(e){if(typeof e==`number`)return e;if(ie(e))return ft;if(X(e)){var t=typeof e.valueOf==`function`?e.valueOf():e;e=X(t)?t+``:t}if(typeof e!=`string`)return e===0?e:+e;e=dt(e);var n=mt.test(e);return n||ht.test(e)?gt(e.slice(2),n?2:8):pt.test(e)?ft:+e}var vt=function(){return te.Date.now()},yt=`Expected a function`,bt=Math.max,xt=Math.min;function St(e,t,n){var r,i,a,o,s,c,l=0,u=!1,d=!1,f=!0;if(typeof e!=`function`)throw TypeError(yt);t=_t(t)||0,X(n)&&(u=!!n.leading,d=`maxWait`in n,a=d?bt(_t(n.maxWait)||0,t):a,f=`trailing`in n?!!n.trailing:f);function p(t){var n=r,a=i;return r=i=void 0,l=t,o=e.apply(a,n),o}function m(e){return l=e,s=setTimeout(_,t),u?p(e):o}function h(e){var n=e-c,r=e-l,i=t-n;return d?xt(i,a-r):i}function g(e){var n=e-c,r=e-l;return c===void 0||n>=t||n<0||d&&r>=a}function _(){var e=vt();if(g(e))return v(e);s=setTimeout(_,h(e))}function v(e){return s=void 0,f&&r?p(e):(r=i=void 0,o)}function y(){s!==void 0&&clearTimeout(s),l=0,r=c=i=s=void 0}function b(){return s===void 0?o:v(vt())}function x(){var e=vt(),n=g(e);if(r=arguments,i=this,c=e,n){if(s===void 0)return m(c);if(d)return clearTimeout(s),s=setTimeout(_,t),p(c)}return s===void 0&&(s=setTimeout(_,t)),o}return x.cancel=y,x.flush=b,x}var Ct=`Expected a function`;function wt(e,t,n){var r=!0,i=!0;if(typeof e!=`function`)throw TypeError(Ct);return X(n)&&(r=`leading`in n?!!n.leading:r,i=`trailing`in n?!!n.trailing:i),St(e,t,{leading:r,maxWait:t,trailing:i})}var Tt=J({name:`DynamicTags`,common:re,peers:{Input:Ke,Button:G,Tag:ge,Space:Ve},self(){return{inputWidth:`64px`}}}),Et=R(`dynamic-tags`,[R(`input`,{minWidth:`var(--n-input-width)`})]),Dt=Object.assign(Object.assign(Object.assign({},M.props),_e),{size:String,closable:{type:Boolean,default:!0},defaultValue:{type:Array,default:()=>[]},value:Array,inputClass:String,inputStyle:[String,Object],inputProps:Object,max:Number,tagClass:String,tagStyle:[String,Object],renderTag:Function,onCreate:{type:Function,default:e=>e},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]}),Ot=j({name:`DynamicTags`,props:Dt,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:i}=ne(e),a=k(()=>e.size||i?.value?.DynamicTags?.size||`medium`),{localeRef:o}=Ce(`DynamicTags`),s=ae(e),{mergedDisabledRef:c}=s,l=T(``),u=T(!1),d=T(!0),f=T(null),p=M(`DynamicTags`,`-dynamic-tags`,Et,Tt,e,t),m=T(e.defaultValue),h=E(e,`value`),g=he(h,m),_=k(()=>o.value.add),v=k(()=>xe(a.value)),y=k(()=>c.value||!!e.max&&g.value.length>=e.max);function b(t){let{onChange:n,"onUpdate:value":r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=s;n&&B(n,t),i&&B(i,t),r&&B(r,t),m.value=t,a(),o()}function x(e){let t=g.value.slice(0);t.splice(e,1),b(t)}function S(e){e.key===`Enter`&&C()}function C(t){let n=t??l.value;if(n){let t=g.value.slice(0);t.push(e.onCreate(n)),b(t)}u.value=!1,d.value=!0,l.value=``}function w(){C()}function D(){u.value=!0,r(()=>{var e;(e=f.value)==null||e.focus(),d.value=!1})}let O=k(()=>{let{self:{inputWidth:e}}=p.value;return{"--n-input-width":e}}),A=n?ce(`dynamic-tags`,void 0,O,e):void 0;return{mergedClsPrefix:t,inputInstRef:f,localizedAdd:_,inputSize:v,mergedSize:a,inputValue:l,showInput:u,inputForceFocused:d,mergedValue:g,mergedDisabled:c,triggerDisabled:y,handleInputKeyDown:S,handleAddClick:D,handleInputBlur:w,handleCloseClick:x,handleInputConfirm:C,mergedTheme:p,cssVars:n?void 0:O,themeClass:A?.themeClass,onRender:A?.onRender}},render(){let{mergedTheme:e,cssVars:t,mergedClsPrefix:n,onRender:r,renderTag:i}=this;return r?.(),f(He,{class:[`${n}-dynamic-tags`,this.themeClass],size:`small`,style:t,theme:e.peers.Space,themeOverrides:e.peerOverrides.Space,itemStyle:`display: flex;`},{default:()=>{let{mergedTheme:e,tagClass:t,tagStyle:r,type:a,round:o,mergedSize:s,color:c,closable:l,mergedDisabled:u,showInput:d,inputValue:p,inputClass:m,inputStyle:h,inputSize:g,inputForceFocused:_,triggerDisabled:v,handleInputKeyDown:y,handleInputBlur:b,handleAddClick:x,handleCloseClick:S,handleInputConfirm:C,$slots:w}=this;return this.mergedValue.map((n,d)=>i?i(n,d):f(ye,{key:d,theme:e.peers.Tag,themeOverrides:e.peerOverrides.Tag,class:t,style:r,type:a,round:o,size:s,color:c,closable:l,disabled:u,onClose:()=>{S(d)}},{default:()=>typeof n==`string`?n:n.label})).concat(d?w.input?w.input({submit:C,deactivate:b}):f(Q,Object.assign({placeholder:``,size:g,style:h,class:m,autosize:!0},this.inputProps,{ref:`inputInstRef`,value:p,onUpdateValue:e=>{this.inputValue=e},theme:e.peers.Input,themeOverrides:e.peerOverrides.Input,onKeydown:y,onBlur:b,internalForceFocus:_})):w.trigger?w.trigger({activate:x,disabled:v}):f(Y,{dashed:!0,disabled:v,theme:e.peers.Button,themeOverrides:e.peerOverrides.Button,size:g,onClick:x},{icon:()=>f(z,{clsPrefix:n},{default:()=>f(Te,null)})}))}})}}),kt=N(`n-tabs`),At={tab:[String,Number,Object,Function],name:{type:[String,Number],required:!0},disabled:Boolean,displayDirective:{type:String,default:`if`},closable:{type:Boolean,default:void 0},tabProps:Object,label:[String,Number,Object,Function]},jt=j({__TAB_PANE__:!0,name:`TabPane`,alias:[`TabPanel`],props:At,slots:Object,setup(e){let t=n(kt,null);return t||P(`tab-pane`,"`n-tab-pane` must be placed inside `n-tabs`."),{style:t.paneStyleRef,class:t.paneClassRef,mergedClsPrefix:t.mergedClsPrefixRef}},render(){return f(`div`,{class:[`${this.mergedClsPrefix}-tab-pane`,this.class],style:this.style},this.$slots)}}),Mt=Object.assign({internalLeftPadded:Boolean,internalAddable:Boolean,internalCreatedByPane:Boolean},Ye(At,[`displayDirective`])),Nt=j({__TAB__:!0,inheritAttrs:!1,name:`Tab`,props:Mt,setup(e){let{mergedClsPrefixRef:t,valueRef:r,typeRef:i,closableRef:a,tabStyleRef:o,addTabStyleRef:s,tabClassRef:c,addTabClassRef:l,tabChangeIdRef:u,onBeforeLeaveRef:d,triggerRef:f,handleAdd:p,activateTab:m,handleClose:h}=n(kt);return{trigger:f,mergedClosable:k(()=>{if(e.internalAddable)return!1;let{closable:t}=e;return t===void 0?a.value:t}),style:o,addStyle:s,tabClass:c,addTabClass:l,clsPrefix:t,value:r,type:i,handleClose(t){t.stopPropagation(),!e.disabled&&h(e.name)},activateTab(){if(e.disabled)return;if(e.internalAddable){p();return}let{name:t}=e,n=++u.id;if(t!==r.value){let{value:i}=d;i?Promise.resolve(i(e.name,r.value)).then(e=>{e&&u.id===n&&m(t)}):m(t)}}}},render(){let{internalAddable:e,clsPrefix:t,name:n,disabled:r,label:a,tab:o,value:s,mergedClosable:c,trigger:l,$slots:{default:u}}=this,d=a??o;return f(`div`,{class:`${t}-tabs-tab-wrapper`},this.internalLeftPadded?f(`div`,{class:`${t}-tabs-tab-pad`}):null,f(`div`,Object.assign({key:n,"data-name":n,"data-disabled":r?!0:void 0},i({class:[`${t}-tabs-tab`,s===n&&`${t}-tabs-tab--active`,r&&`${t}-tabs-tab--disabled`,c&&`${t}-tabs-tab--closable`,e&&`${t}-tabs-tab--addable`,e?this.addTabClass:this.tabClass],onClick:l===`click`?this.activateTab:void 0,onMouseenter:l===`hover`?this.activateTab:void 0,style:e?this.addStyle:this.style},this.internalCreatedByPane?this.tabProps||{}:this.$attrs)),f(`span`,{class:`${t}-tabs-tab__label`},e?f(_,null,f(`div`,{class:`${t}-tabs-tab__height-placeholder`},`\xA0`),f(z,{clsPrefix:t},{default:()=>f(Te,null)})):u?u():typeof d==`object`?d:qe(d??n)),c&&this.type===`card`?f(q,{clsPrefix:t,class:`${t}-tabs-tab__close`,onClick:this.handleClose,disabled:r}):null))}}),Pt=R(`tabs`,`
 box-sizing: border-box;
 width: 100%;
 display: flex;
 flex-direction: column;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
`,[U(`segment-type`,[R(`tabs-rail`,[I(`&.transition-disabled`,[R(`tabs-capsule`,`
 transition: none;
 `)])])]),U(`top`,[R(`tab-pane`,`
 padding: var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left);
 `)]),U(`left`,[R(`tab-pane`,`
 padding: var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left) var(--n-pane-padding-top);
 `)]),U(`left, right`,`
 flex-direction: row;
 `,[R(`tabs-bar`,`
 width: 2px;
 right: 0;
 transition:
 top .2s var(--n-bezier),
 max-height .2s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `),R(`tabs-tab`,`
 padding: var(--n-tab-padding-vertical); 
 `)]),U(`right`,`
 flex-direction: row-reverse;
 `,[R(`tab-pane`,`
 padding: var(--n-pane-padding-left) var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom);
 `),R(`tabs-bar`,`
 left: 0;
 `)]),U(`bottom`,`
 flex-direction: column-reverse;
 justify-content: flex-end;
 `,[R(`tab-pane`,`
 padding: var(--n-pane-padding-bottom) var(--n-pane-padding-right) var(--n-pane-padding-top) var(--n-pane-padding-left);
 `),R(`tabs-bar`,`
 top: 0;
 `)]),R(`tabs-rail`,`
 position: relative;
 padding: 3px;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 background-color: var(--n-color-segment);
 transition: background-color .3s var(--n-bezier);
 display: flex;
 align-items: center;
 `,[R(`tabs-capsule`,`
 border-radius: var(--n-tab-border-radius);
 position: absolute;
 pointer-events: none;
 background-color: var(--n-tab-color-segment);
 box-shadow: 0 1px 3px 0 rgba(0, 0, 0, .08);
 transition: transform 0.3s var(--n-bezier);
 `),R(`tabs-tab-wrapper`,`
 flex-basis: 0;
 flex-grow: 1;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[R(`tabs-tab`,`
 overflow: hidden;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[U(`active`,`
 font-weight: var(--n-font-weight-strong);
 color: var(--n-tab-text-color-active);
 `),I(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])])]),U(`flex`,[R(`tabs-nav`,`
 width: 100%;
 position: relative;
 `,[R(`tabs-wrapper`,`
 width: 100%;
 `,[R(`tabs-tab`,`
 margin-right: 0;
 `)])])]),R(`tabs-nav`,`
 box-sizing: border-box;
 line-height: 1.5;
 display: flex;
 transition: border-color .3s var(--n-bezier);
 `,[L(`prefix, suffix`,`
 display: flex;
 align-items: center;
 `),L(`prefix`,`padding-right: 16px;`),L(`suffix`,`padding-left: 16px;`)]),U(`top, bottom`,[I(`>`,[R(`tabs-nav`,[R(`tabs-nav-scroll-wrapper`,[I(`&::before`,`
 top: 0;
 bottom: 0;
 left: 0;
 width: 20px;
 `),I(`&::after`,`
 top: 0;
 bottom: 0;
 right: 0;
 width: 20px;
 `),U(`shadow-start`,[I(`&::before`,`
 box-shadow: inset 10px 0 8px -8px rgba(0, 0, 0, .12);
 `)]),U(`shadow-end`,[I(`&::after`,`
 box-shadow: inset -10px 0 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),U(`left, right`,[R(`tabs-nav-scroll-content`,`
 flex-direction: column;
 `),I(`>`,[R(`tabs-nav`,[R(`tabs-nav-scroll-wrapper`,[I(`&::before`,`
 top: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),I(`&::after`,`
 bottom: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),U(`shadow-start`,[I(`&::before`,`
 box-shadow: inset 0 10px 8px -8px rgba(0, 0, 0, .12);
 `)]),U(`shadow-end`,[I(`&::after`,`
 box-shadow: inset 0 -10px 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),R(`tabs-nav-scroll-wrapper`,`
 flex: 1;
 position: relative;
 overflow: hidden;
 `,[R(`tabs-nav-y-scroll`,`
 height: 100%;
 width: 100%;
 overflow-y: auto; 
 scrollbar-width: none;
 `,[I(`&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb`,`
 width: 0;
 height: 0;
 display: none;
 `)]),I(`&::before, &::after`,`
 transition: box-shadow .3s var(--n-bezier);
 pointer-events: none;
 content: "";
 position: absolute;
 z-index: 1;
 `)]),R(`tabs-nav-scroll-content`,`
 display: flex;
 position: relative;
 min-width: 100%;
 min-height: 100%;
 width: fit-content;
 box-sizing: border-box;
 `),R(`tabs-wrapper`,`
 display: inline-flex;
 flex-wrap: nowrap;
 position: relative;
 `),R(`tabs-tab-wrapper`,`
 display: flex;
 flex-wrap: nowrap;
 flex-shrink: 0;
 flex-grow: 0;
 `),R(`tabs-tab`,`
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
 `,[U(`disabled`,{cursor:`not-allowed`}),L(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),L(`label`,`
 display: flex;
 align-items: center;
 z-index: 1;
 `)]),R(`tabs-bar`,`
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
 `,[I(`&.transition-disabled`,`
 transition: none;
 `),U(`disabled`,`
 background-color: var(--n-tab-text-color-disabled)
 `)]),R(`tabs-pane-wrapper`,`
 position: relative;
 overflow: hidden;
 transition: max-height .2s var(--n-bezier);
 `),R(`tab-pane`,`
 color: var(--n-pane-text-color);
 width: 100%;
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 opacity .2s var(--n-bezier);
 left: 0;
 right: 0;
 top: 0;
 `,[I(`&.next-transition-leave-active, &.prev-transition-leave-active, &.next-transition-enter-active, &.prev-transition-enter-active`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 transform .2s var(--n-bezier),
 opacity .2s var(--n-bezier);
 `),I(`&.next-transition-leave-active, &.prev-transition-leave-active`,`
 position: absolute;
 `),I(`&.next-transition-enter-from, &.prev-transition-leave-to`,`
 transform: translateX(32px);
 opacity: 0;
 `),I(`&.next-transition-leave-to, &.prev-transition-enter-from`,`
 transform: translateX(-32px);
 opacity: 0;
 `),I(`&.next-transition-leave-from, &.next-transition-enter-to, &.prev-transition-leave-from, &.prev-transition-enter-to`,`
 transform: translateX(0);
 opacity: 1;
 `)]),R(`tabs-tab-pad`,`
 box-sizing: border-box;
 width: var(--n-tab-gap);
 flex-grow: 0;
 flex-shrink: 0;
 `),U(`line-type, bar-type`,[R(`tabs-tab`,`
 font-weight: var(--n-tab-font-weight);
 box-sizing: border-box;
 vertical-align: bottom;
 `,[I(`&:hover`,{color:`var(--n-tab-text-color-hover)`}),U(`active`,`
 color: var(--n-tab-text-color-active);
 font-weight: var(--n-tab-font-weight-active);
 `),U(`disabled`,{color:`var(--n-tab-text-color-disabled)`})])]),R(`tabs-nav`,[U(`line-type`,[U(`top`,[L(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),R(`tabs-nav-scroll-content`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),R(`tabs-bar`,`
 bottom: -1px;
 `)]),U(`left`,[L(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),R(`tabs-nav-scroll-content`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),R(`tabs-bar`,`
 right: -1px;
 `)]),U(`right`,[L(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),R(`tabs-nav-scroll-content`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),R(`tabs-bar`,`
 left: -1px;
 `)]),U(`bottom`,[L(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),R(`tabs-nav-scroll-content`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),R(`tabs-bar`,`
 top: -1px;
 `)]),L(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),R(`tabs-nav-scroll-content`,`
 transition: border-color .3s var(--n-bezier);
 `),R(`tabs-bar`,`
 border-radius: 0;
 `)]),U(`card-type`,[L(`prefix, suffix`,`
 transition: border-color .3s var(--n-bezier);
 `),R(`tabs-pad`,`
 flex-grow: 1;
 transition: border-color .3s var(--n-bezier);
 `),R(`tabs-tab-pad`,`
 transition: border-color .3s var(--n-bezier);
 `),R(`tabs-tab`,`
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
 `,[U(`addable`,`
 padding-left: 8px;
 padding-right: 8px;
 font-size: 16px;
 justify-content: center;
 `,[L(`height-placeholder`,`
 width: 0;
 font-size: var(--n-tab-font-size);
 `),H(`disabled`,[I(`&:hover`,`
 color: var(--n-tab-text-color-hover);
 `)])]),U(`closable`,`padding-right: 8px;`),U(`active`,`
 background-color: #0000;
 font-weight: var(--n-tab-font-weight-active);
 color: var(--n-tab-text-color-active);
 `),U(`disabled`,`color: var(--n-tab-text-color-disabled);`)])]),U(`left, right`,`
 flex-direction: column; 
 `,[L(`prefix, suffix`,`
 padding: var(--n-tab-padding-vertical);
 `),R(`tabs-wrapper`,`
 flex-direction: column;
 `),R(`tabs-tab-wrapper`,`
 flex-direction: column;
 `,[R(`tabs-tab-pad`,`
 height: var(--n-tab-gap-vertical);
 width: 100%;
 `)])]),U(`top`,[U(`card-type`,[R(`tabs-scroll-padding`,`border-bottom: 1px solid var(--n-tab-border-color);`),L(`prefix, suffix`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),R(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-top-right-radius: var(--n-tab-border-radius);
 `,[U(`active`,`
 border-bottom: 1px solid #0000;
 `)]),R(`tabs-tab-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),R(`tabs-pad`,`
 border-bottom: 1px solid var(--n-tab-border-color);
 `)])]),U(`left`,[U(`card-type`,[R(`tabs-scroll-padding`,`border-right: 1px solid var(--n-tab-border-color);`),L(`prefix, suffix`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),R(`tabs-tab`,`
 border-top-left-radius: var(--n-tab-border-radius);
 border-bottom-left-radius: var(--n-tab-border-radius);
 `,[U(`active`,`
 border-right: 1px solid #0000;
 `)]),R(`tabs-tab-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `),R(`tabs-pad`,`
 border-right: 1px solid var(--n-tab-border-color);
 `)])]),U(`right`,[U(`card-type`,[R(`tabs-scroll-padding`,`border-left: 1px solid var(--n-tab-border-color);`),L(`prefix, suffix`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),R(`tabs-tab`,`
 border-top-right-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[U(`active`,`
 border-left: 1px solid #0000;
 `)]),R(`tabs-tab-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `),R(`tabs-pad`,`
 border-left: 1px solid var(--n-tab-border-color);
 `)])]),U(`bottom`,[U(`card-type`,[R(`tabs-scroll-padding`,`border-top: 1px solid var(--n-tab-border-color);`),L(`prefix, suffix`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),R(`tabs-tab`,`
 border-bottom-left-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[U(`active`,`
 border-top: 1px solid #0000;
 `)]),R(`tabs-tab-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `),R(`tabs-pad`,`
 border-top: 1px solid var(--n-tab-border-color);
 `)])])])]),Ft=wt,It=Object.assign(Object.assign({},M.props),{value:[String,Number],defaultValue:[String,Number],trigger:{type:String,default:`click`},type:{type:String,default:`bar`},closable:Boolean,justifyContent:String,size:String,placement:{type:String,default:`top`},tabStyle:[String,Object],tabClass:String,addTabStyle:[String,Object],addTabClass:String,barWidth:Number,paneClass:String,paneStyle:[String,Object],paneWrapperClass:String,paneWrapperStyle:[String,Object],addable:[Boolean,Object],tabsPadding:{type:Number,default:0},animated:Boolean,onBeforeLeave:Function,onAdd:Function,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onClose:[Function,Array],labelSize:String,activeName:[String,Number],onActiveNameChange:[Function,Array]}),Lt=j({name:`Tabs`,props:It,slots:Object,setup(e,{slots:t}){let{mergedClsPrefixRef:n,inlineThemeDisabled:i,mergedComponentPropsRef:a}=ne(e),c=M(`Tabs`,`-tabs`,Pt,Xe,e,n),u=T(null),f=T(null),p=T(null),m=T(null),h=T(null),g=T(null),_=T(!0),v=T(!0),y=ve(e,[`labelSize`,`size`]),b=k(()=>y.value?y.value:a?.value?.Tabs?.size||`medium`),x=ve(e,[`activeName`,`value`]),S=T(x.value??e.defaultValue??(t.default?me(t.default())[0]?.props?.name:null)),C=he(x,S),w={id:0},D=k(()=>{if(!(!e.justifyContent||e.type===`card`))return{display:`flex`,justifyContent:e.justifyContent}});o(C,()=>{w.id=0,P(),F()});function O(){let{value:e}=C;return e===null?null:u.value?.querySelector(`[data-name="${e}"]`)}function A(t){if(e.type===`card`)return;let{value:r}=f;if(!r)return;let i=r.style.opacity===`0`;if(t){let a=`${n.value}-tabs-bar--disabled`,{barWidth:o,placement:s}=e;if(t.dataset.disabled===`true`?r.classList.add(a):r.classList.remove(a),[`top`,`bottom`].includes(s)){if(N([`top`,`maxHeight`,`height`]),typeof o==`number`&&t.offsetWidth>=o){let e=Math.floor((t.offsetWidth-o)/2)+t.offsetLeft;r.style.left=`${e}px`,r.style.maxWidth=`${o}px`}else r.style.left=`${t.offsetLeft}px`,r.style.maxWidth=`${t.offsetWidth}px`;r.style.width=`8192px`,i&&(r.style.transition=`none`),r.offsetWidth,i&&(r.style.transition=``,r.style.opacity=`1`)}else{if(N([`left`,`maxWidth`,`width`]),typeof o==`number`&&t.offsetHeight>=o){let e=Math.floor((t.offsetHeight-o)/2)+t.offsetTop;r.style.top=`${e}px`,r.style.maxHeight=`${o}px`}else r.style.top=`${t.offsetTop}px`,r.style.maxHeight=`${t.offsetHeight}px`;r.style.height=`8192px`,i&&(r.style.transition=`none`),r.offsetHeight,i&&(r.style.transition=``,r.style.opacity=`1`)}}}function j(){if(e.type===`card`)return;let{value:t}=f;t&&(t.style.opacity=`0`)}function N(e){let{value:t}=f;if(t)for(let n of e)t.style[n]=``}function P(){if(e.type===`card`)return;let t=O();t?A(t):j()}function F(){let e=h.value?.$el;if(!e)return;let t=O();if(!t)return;let{scrollLeft:n,offsetWidth:r}=e,{offsetLeft:i,offsetWidth:a}=t;n>i?e.scrollTo({top:0,left:i,behavior:`smooth`}):i+a>n+r&&e.scrollTo({top:0,left:i+a-r,behavior:`smooth`})}let I=T(null),L=0,R=null;function z(e){let t=I.value;if(t){L=e.getBoundingClientRect().height;let n=`${L}px`,r=()=>{t.style.height=n,t.style.maxHeight=n};R?(r(),R(),R=null):R=r}}function ee(e){let t=I.value;if(t){let n=e.getBoundingClientRect().height,r=()=>{document.body.offsetHeight,t.style.maxHeight=`${n}px`,t.style.height=`${Math.max(L,n)}px`};R?(R(),R=null,r()):R=r}}function H(){let t=I.value;if(t){t.style.maxHeight=``,t.style.height=``;let{paneWrapperStyle:n}=e;if(typeof n==`string`)t.style.cssText=n;else if(n){let{maxHeight:e,height:r}=n;e!==void 0&&(t.style.maxHeight=e),r!==void 0&&(t.style.height=r)}}}let U={value:[]},G=T(`next`);function K(e){let t=C.value,n=`next`;for(let r of U.value){if(r===t)break;if(r===e){n=`prev`;break}}G.value=n,q(e)}function q(t){let{onActiveNameChange:n,onUpdateValue:r,"onUpdate:value":i}=e;n&&B(n,t),r&&B(r,t),i&&B(i,t),S.value=t}function te(t){let{onClose:n}=e;n&&B(n,t)}let re=!0;function ie(){let{value:e}=f;if(!e)return;re||=!1;let t=`transition-disabled`;e.classList.add(t),P(),e.classList.remove(t)}let J=T(null);function ae({transitionDisabled:e}){let t=u.value;if(!t)return;e&&t.classList.add(`transition-disabled`);let n=O();n&&J.value&&(J.value.style.width=`${n.offsetWidth}px`,J.value.style.height=`${n.offsetHeight}px`,J.value.style.transform=`translateX(${n.offsetLeft-ue(getComputedStyle(t).paddingLeft)}px)`,e&&J.value.offsetWidth),e&&t.classList.remove(`transition-disabled`)}o([C],()=>{e.type===`segment`&&r(()=>{ae({transitionDisabled:!1})})}),d(()=>{e.type===`segment`&&ae({transitionDisabled:!0})});let oe=0;function Y(t){if(t.contentRect.width===0&&t.contentRect.height===0||oe===t.contentRect.width)return;oe=t.contentRect.width;let{type:n}=e;if((n===`line`||n===`bar`)&&(re||e.justifyContent?.startsWith(`space`))&&ie(),n!==`segment`){let{placement:t}=e;ge((t===`top`||t===`bottom`?h.value?.$el:g.value)||null)}}let se=Ft(Y,64);o([()=>e.justifyContent,()=>e.size],()=>{r(()=>{let{type:t}=e;(t===`line`||t===`bar`)&&ie()})});let X=T(!1);function le(t){let{target:n,contentRect:{width:r,height:i}}=t,a=n.parentElement.parentElement.offsetWidth,o=n.parentElement.parentElement.offsetHeight,{placement:s}=e;if(!X.value)s===`top`||s===`bottom`?a<r&&(X.value=!0):o<i&&(X.value=!0);else{let{value:e}=m;if(!e)return;s===`top`||s===`bottom`?a-r>e.$el.offsetWidth&&(X.value=!1):o-i>e.$el.offsetHeight&&(X.value=!1)}ge(h.value?.$el||null)}let de=Ft(le,64);function pe(){let{onAdd:t}=e;t&&t(),r(()=>{let e=O(),{value:t}=h;!e||!t||t.scrollTo({left:e.offsetLeft,top:0,behavior:`smooth`})})}function ge(t){if(!t)return;let{placement:n}=e;if(n===`top`||n===`bottom`){let{scrollLeft:e,scrollWidth:n,offsetWidth:r}=t;_.value=e<=0,v.value=e+r>=n}else{let{scrollTop:e,scrollHeight:n,offsetHeight:r}=t;_.value=e<=0,v.value=e+r>=n}}let _e=Ft(e=>{ge(e.target)},64);s(kt,{triggerRef:E(e,`trigger`),tabStyleRef:E(e,`tabStyle`),tabClassRef:E(e,`tabClass`),addTabStyleRef:E(e,`addTabStyle`),addTabClassRef:E(e,`addTabClass`),paneClassRef:E(e,`paneClass`),paneStyleRef:E(e,`paneStyle`),mergedClsPrefixRef:n,typeRef:E(e,`type`),closableRef:E(e,`closable`),valueRef:C,tabChangeIdRef:w,onBeforeLeaveRef:E(e,`onBeforeLeave`),activateTab:K,handleClose:te,handleAdd:pe}),fe(()=>{P(),F()}),l(()=>{let{value:e}=p;if(!e)return;let{value:t}=n,r=`${t}-tabs-nav-scroll-wrapper--shadow-start`,i=`${t}-tabs-nav-scroll-wrapper--shadow-end`;_.value?e.classList.remove(r):e.classList.add(r),v.value?e.classList.remove(i):e.classList.add(i)});let Z={syncBarPosition:()=>{P()}},ye=()=>{ae({transitionDisabled:!0})},be=k(()=>{let{value:t}=b,{type:n}=e,r=`${t}${{card:`Card`,bar:`Bar`,line:`Line`,segment:`Segment`}[n]}`,{self:{barColor:i,closeIconColor:a,closeIconColorHover:o,closeIconColorPressed:s,tabColor:l,tabBorderColor:u,paneTextColor:d,tabFontWeight:f,tabBorderRadius:p,tabFontWeightActive:m,colorSegment:h,fontWeightStrong:g,tabColorSegment:_,closeSize:v,closeIconSize:y,closeColorHover:x,closeColorPressed:S,closeBorderRadius:C,[W(`panePadding`,t)]:w,[W(`tabPadding`,r)]:T,[W(`tabPaddingVertical`,r)]:E,[W(`tabGap`,r)]:D,[W(`tabGap`,`${r}Vertical`)]:O,[W(`tabTextColor`,n)]:k,[W(`tabTextColorActive`,n)]:A,[W(`tabTextColorHover`,n)]:j,[W(`tabTextColorDisabled`,n)]:M,[W(`tabFontSize`,t)]:N},common:{cubicBezierEaseInOut:P}}=c.value;return{"--n-bezier":P,"--n-color-segment":h,"--n-bar-color":i,"--n-tab-font-size":N,"--n-tab-text-color":k,"--n-tab-text-color-active":A,"--n-tab-text-color-disabled":M,"--n-tab-text-color-hover":j,"--n-pane-text-color":d,"--n-tab-border-color":u,"--n-tab-border-radius":p,"--n-close-size":v,"--n-close-icon-size":y,"--n-close-color-hover":x,"--n-close-color-pressed":S,"--n-close-border-radius":C,"--n-close-icon-color":a,"--n-close-icon-color-hover":o,"--n-close-icon-color-pressed":s,"--n-tab-color":l,"--n-tab-font-weight":f,"--n-tab-font-weight-active":m,"--n-tab-padding":T,"--n-tab-padding-vertical":E,"--n-tab-gap":D,"--n-tab-gap-vertical":O,"--n-pane-padding-left":V(w,`left`),"--n-pane-padding-right":V(w,`right`),"--n-pane-padding-top":V(w,`top`),"--n-pane-padding-bottom":V(w,`bottom`),"--n-font-weight-strong":g,"--n-tab-color-segment":_}}),Q=i?ce(`tabs`,k(()=>`${b.value[0]}${e.type[0]}`),be,e):void 0;return Object.assign({mergedClsPrefix:n,mergedValue:C,renderedNames:new Set,segmentCapsuleElRef:J,tabsPaneWrapperRef:I,tabsElRef:u,barElRef:f,addTabInstRef:m,xScrollInstRef:h,scrollWrapperElRef:p,addTabFixed:X,tabWrapperStyle:D,handleNavResize:se,mergedSize:b,handleScroll:_e,handleTabsResize:de,cssVars:i?void 0:be,themeClass:Q?.themeClass,animationDirection:G,renderNameListRef:U,yScrollElRef:g,handleSegmentResize:ye,onAnimationBeforeLeave:z,onAnimationEnter:ee,onAnimationAfterEnter:H,onRender:Q?.onRender},Z)},render(){let{mergedClsPrefix:e,type:t,placement:n,addTabFixed:r,addable:i,mergedSize:a,renderNameListRef:o,onRender:s,paneWrapperClass:c,paneWrapperStyle:l,$slots:{default:u,prefix:d,suffix:p}}=this;s?.();let m=u?me(u()).filter(e=>e.type.__TAB_PANE__===!0):[],h=u?me(u()).filter(e=>e.type.__TAB__===!0):[],g=!h.length,_=t===`card`,v=t===`segment`,y=!_&&!v&&this.justifyContent;o.value=[];let b=()=>{let t=f(`div`,{style:this.tabWrapperStyle,class:`${e}-tabs-wrapper`},y?null:f(`div`,{class:`${e}-tabs-scroll-padding`,style:n===`top`||n===`bottom`?{width:`${this.tabsPadding}px`}:{height:`${this.tabsPadding}px`}}),g?m.map((e,t)=>(o.value.push(e.props.name),Vt(f(Nt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0&&(!y||y===`center`||y===`start`||y===`end`)}),e.children?{default:e.children.tab}:void 0)))):h.map((e,t)=>(o.value.push(e.props.name),Vt(t!==0&&!y?Bt(e):e))),!r&&i&&_?zt(i,(g?m.length:h.length)!==0):null,y?null:f(`div`,{class:`${e}-tabs-scroll-padding`,style:{width:`${this.tabsPadding}px`}}));return f(`div`,{ref:`tabsElRef`,class:`${e}-tabs-nav-scroll-content`},_&&i?f(F,{onResize:this.handleTabsResize},{default:()=>t}):t,_?f(`div`,{class:`${e}-tabs-pad`}):null,_?null:f(`div`,{ref:`barElRef`,class:`${e}-tabs-bar`}))},x=v?`top`:n;return f(`div`,{class:[`${e}-tabs`,this.themeClass,`${e}-tabs--${t}-type`,`${e}-tabs--${a}-size`,y&&`${e}-tabs--flex`,`${e}-tabs--${x}`],style:this.cssVars},f(`div`,{class:[`${e}-tabs-nav--${t}-type`,`${e}-tabs-nav--${x}`,`${e}-tabs-nav`]},le(d,t=>t&&f(`div`,{class:`${e}-tabs-nav__prefix`},t)),v?f(F,{onResize:this.handleSegmentResize},{default:()=>f(`div`,{class:`${e}-tabs-rail`,ref:`tabsElRef`},f(`div`,{class:`${e}-tabs-capsule`,ref:`segmentCapsuleElRef`},f(`div`,{class:`${e}-tabs-wrapper`},f(`div`,{class:`${e}-tabs-tab`}))),g?m.map((e,t)=>(o.value.push(e.props.name),f(Nt,Object.assign({},e.props,{internalCreatedByPane:!0,internalLeftPadded:t!==0}),e.children?{default:e.children.tab}:void 0))):h.map((e,t)=>(o.value.push(e.props.name),t===0?e:Bt(e))))}):f(F,{onResize:this.handleNavResize},{default:()=>f(`div`,{class:`${e}-tabs-nav-scroll-wrapper`,ref:`scrollWrapperElRef`},[`top`,`bottom`].includes(x)?f(st,{ref:`xScrollInstRef`,onScroll:this.handleScroll},{default:b}):f(`div`,{class:`${e}-tabs-nav-y-scroll`,onScroll:this.handleScroll,ref:`yScrollElRef`},b()))}),r&&i&&_?zt(i,!0):null,le(p,t=>t&&f(`div`,{class:`${e}-tabs-nav__suffix`},t))),g&&(this.animated&&(x===`top`||x===`bottom`)?f(`div`,{ref:`tabsPaneWrapperRef`,style:l,class:[`${e}-tabs-pane-wrapper`,c]},Rt(m,this.mergedValue,this.renderedNames,this.onAnimationBeforeLeave,this.onAnimationEnter,this.onAnimationAfterEnter,this.animationDirection)):Rt(m,this.mergedValue,this.renderedNames)))}});function Rt(e,t,n,r,i,a,o){let s=[];return e.forEach(e=>{let{name:r,displayDirective:i,"display-directive":a}=e.props,o=e=>i===e||a===e,c=t===r;if(e.key!==void 0&&(e.key=r),c||o(`show`)||o(`show:lazy`)&&n.has(r)){n.has(r)||n.add(r);let t=!o(`if`);s.push(t?m(e,[[K,c]]):e)}}),o?f(se,{name:`${o}-transition`,onBeforeLeave:r,onEnter:i,onAfterEnter:a},{default:()=>s}):s}function zt(e,t){return f(Nt,{ref:`addTabInstRef`,key:`__addable`,name:`__addable`,internalCreatedByPane:!0,internalAddable:!0,internalLeftPadded:t,disabled:typeof e==`object`&&e.disabled})}function Bt(e){let t=C(e);return t.props?t.props.internalLeftPadded=!0:t.props={internalLeftPadded:!0},t}function Vt(e){return Array.isArray(e.dynamicProps)?e.dynamicProps.includes(`internalLeftPadded`)||e.dynamicProps.push(`internalLeftPadded`):e.dynamicProps=[`internalLeftPadded`],e}var Ht={key:0,class:`rag-muted`},Ut={key:2,class:`rag-muted`},Wt=O(j({__name:`AdminLifecycle`,props:{disabled:{type:Boolean}},setup(t){let n=t,r=T(),i=T(``),o=T(!1),s=T(``),l=Be(),u=k(()=>r.value?.mode===`trusted_local`&&r.value.available),d=k(()=>!!r.value?.available&&(u.value||!!i.value.trim())),f=k(()=>n.disabled||o.value||!d.value);it().then(e=>{r.value=e}).catch(e=>{s.value=e.message}),e(()=>{i.value=``});async function p(e){if(!f.value){o.value=!0;try{let t=await tt(e,i.value,r.value);if(!t.ok||t.action!==e)throw Error(`服务响应不符合预期`);l.success(`已发送`+(e===`restart`?`重启`:`关闭`)+`请求；服务断开后请检查运行状态。`),i.value=``}catch(e){l.error(`管理请求未确认：`+e.message)}finally{o.value=!1}}}return(e,n)=>(a(),b(v(De),{class:`lifecycle`,"default-expanded-names":[]},{default:c(()=>[g(v(Oe),{title:`高级管理 · 服务生命周期`,name:`lifecycle`},{default:c(()=>[s.value||r.value&&!r.value.available?(a(),b(v(Z),{key:0,type:`warning`},{default:c(()=>[x(A(s.value||`管理权限不可用，请检查部署配置。`),1)]),_:1})):(a(),b(v(He),{key:1,vertical:``},{default:c(()=>[u.value?(a(),w(`span`,Ht,`可信自用`)):r.value?.mode===`token`?(a(),b(v(Q),{key:1,value:i.value,"onUpdate:value":n[0]||=e=>i.value=e,placeholder:`ADMIN_TOKEN`,type:`password`,"show-password-on":`click`,clearable:``,"input-props":{autocomplete:`off`,"aria-label":`服务管理令牌`}},null,8,[`value`])):D(``,!0),t.disabled?(a(),w(`span`,Ut,`请先保存或撤销未保存的配置。`)):D(``,!0),g(v(He),{align:`center`,wrap:``},{default:c(()=>[g(v(We),{onPositiveClick:n[1]||=e=>p(`restart`)},{trigger:c(()=>[g(v(Y),{secondary:``,disabled:f.value,loading:o.value},{default:c(()=>[...n[3]||=[x(`重启后端`,-1)]]),_:1},8,[`disabled`,`loading`])]),default:c(()=>[n[4]||=x(` 正在使用的 MCP 与 Web 请求将中断，确认重启？ `,-1)]),_:1}),g(v(We),{onPositiveClick:n[2]||=e=>p(`shutdown`)},{trigger:c(()=>[g(v(Y),{secondary:``,type:`error`,disabled:f.value,loading:o.value},{default:c(()=>[...n[5]||=[x(`请求关闭后端`,-1)]]),_:1},8,[`disabled`,`loading`])]),default:c(()=>[n[6]||=x(` 所有请求将中断；容器的自动重启策略仍可能拉起服务。确认关闭？ `,-1)]),_:1})]),_:1})]),_:1}))]),_:1})]),_:1}))}}),[[`__scopeId`,`data-v-54b710aa`]]);function Gt(){let e=T(``),t=S(),n=S(),r=T(),i=T(``),a=T(``),s=T(``),c=k(()=>n.value&&JSON.stringify(Fe(n.value.rules))),l=k(()=>c.value!==JSON.stringify(r.value)),u=T(null),d=T([]),f=T([]),p=T(``);o(p,()=>{f.value=[]},{flush:`sync`});let m=S(),h=k(()=>{let e=n.value?.rules;if(!(l.value||!e||!u.value||!(d.value.length||f.value.length))&&!(!e.locations.some(e=>e.id===u.value)||!d.value.every(t=>e.categories.some(e=>e.id===t))))return{location:u.value,ids:[...d.value],catalogs:f.value.map(Number),provider:p.value||void 0}});o(h,()=>{m.value=void 0},{flush:`sync`});function g(){r.value=n.value&&Fe(n.value.rules),u.value=null,d.value=[],f.value=[],a.value=s.value=``}function _(){i.value||l.value||(e.value=``,n.value=void 0,g())}async function v(o){if(!(i.value||(o===`load`?l.value:!l.value))){i.value=o,s.value=a.value=``;try{let i=o===`load`?await at(e.value,void 0,t.value):await rt(e.value,Le(r.value,n.value.roots),t.value);n.value=je(i),g(),o===`save`&&(s.value=`已保存归档规则`)}catch(e){a.value=e.message}finally{i.value=``}}}async function y(n){let r=h.value;if(!(i.value||!r||!n&&!m.value?.directories.length)){i.value=n?`preview`:`create`,a.value=s.value=``,m.value=void 0;try{let i=await $e(e.value,r.location,r.ids,n,r.catalogs,r.provider,t.value);if(h.value!==r)return;if(i.directories.some(e=>!Me(e)))throw Error(`未收到有效的相对目录，请检查服务端配置`);n?m.value=i:s.value=`已创建 ${i.created} 个目录`}catch(e){h.value===r&&(a.value=e.message)}finally{i.value=``}}}return{token:e,adminAccess:t,config:n,draft:r,busy:i,dirty:l,error:a,notice:s,apply:v,revert:g,close:_,location:u,categoryIds:d,catalogIds:f,catalogProvider:p,selection:h,directories:m,prepare:y}}var Kt={class:`archive`,"aria-label":`手册归档`},qt={class:`access`},Jt={key:2,class:`rag-muted`},Yt={key:3,class:`rag-muted`},Xt=[`inert`],Zt={class:`options`},Qt={class:`toggle`},$t={class:`toggle`},en={class:`layout`},tn={key:0},nn={id:`archive-manufacturers`},rn=[`value`],an={class:`scroll`},on={key:0},sn={key:0,class:`scroll`},cn={key:0,class:`scroll`},ln={key:0,class:`scroll`},un={key:0},dn={key:0},fn={key:4},pn={class:`paths`,role:`status`},mn={key:6},hn={class:`status`},gn={key:1,class:`save-bar`},_n={role:`status`},vn=O(j({__name:`ArchiveSettings`,emits:[`dirty`],setup(e,{emit:t}){let n=t,{token:r,adminAccess:i,config:s,draft:l,busy:f,dirty:p,error:m,notice:S,apply:C,close:E,revert:O,location:j,categoryIds:M,catalogIds:N,catalogProvider:P,selection:F,directories:I,prepare:L}=Gt(),R=T([]),z=k(()=>i.value?.mode===`trusted_local`&&i.value.available),ee=k(()=>!!i.value?.available&&(z.value||!!r.value.trim())),B=k(()=>R.value.map(({name:e})=>({label:e,value:e}))),V=k(()=>R.value.filter(e=>e.enabled&&e.capabilities?.includes(`catalogs`)).map(({name:e})=>({label:e,value:e}))),{match:H,options:U,cursor:W,loading:G,error:K,load:q}=Ne(()=>P.value);d(async()=>{try{i.value=await it(),z.value&&await C(`load`)}catch(e){m.value=`未能加载管理权限：`+e.message}try{R.value=(await et()).providers,P.value=V.value[0]?.value??``}catch(e){m.value=`未能加载数据源列表：`+e.message}}),o(p,e=>n(`dirty`,e),{flush:`sync`});let te=k(()=>s.value?.roots.map(e=>({label:e,value:e}))??[]),ne=k(()=>s.value?Ie(s.value.rules):[]),re=k(()=>s.value?Pe(s.value.rules):[]),ie=k(()=>[`一级分类`,l.value?.second_level&&`二级分类`,l.value?.by_manufacturer&&`厂家`,`手册.pdf`].filter(Boolean).join(` / `)),J=[{label:`原厂`,value:`original`},{label:`首发时归属`,value:`historical`},{label:`当前归属`,value:`current`}],ae=[{label:`商品编号`,value:`product_id`},{label:`型号`,value:`model_no`},{label:`文件`,value:`file`}];function se(){l.value?.locations.push({id:Re(`loc`),root:`default`,path:``})}function X(){l.value?.categories.push({id:Re(`cat`),primary:``,secondary:``,catalog_ids:``,catalog_provider:P.value||void 0})}return(e,t)=>(a(),w(`section`,Kt,[y(`div`,qt,[t[22]||=y(`div`,null,[y(`h3`,null,`手册归档`),y(`p`,null,`目录规则只影响新导入，厂家别名和归属修正也可用于查找旧手册。`)],-1),g(v(He),{align:`center`,size:`small`},{default:c(()=>[!v(s)&&v(i)?.mode===`token`&&v(i).available?(a(),b(v(Q),{key:0,value:v(r),"onUpdate:value":t[0]||=e=>h(r)?r.value=e:null,type:`password`,"show-password-on":`click`,disabled:!!v(f),placeholder:`ADMIN_TOKEN`,"input-props":{autocomplete:`off`,"aria-label":`归档管理令牌`},onKeyup:t[1]||=oe(e=>v(C)(`load`),[`enter`])},null,8,[`value`,`disabled`])):D(``,!0),g(v(Y),{type:v(s)?`default`:`primary`,loading:v(f)===`load`,disabled:v(p)||!!v(f)||!ee.value,onClick:t[2]||=e=>v(C)(`load`)},{default:c(()=>[x(A(v(s)?`重新加载`:`加载归档规则`),1)]),_:1},8,[`type`,`loading`,`disabled`]),v(s)&&!z.value?(a(),b(v(Y),{key:1,disabled:v(p)||!!v(f),onClick:v(E)},{default:c(()=>[...t[21]||=[x(`清除令牌`,-1)]]),_:1},8,[`disabled`,`onClick`])):D(``,!0),z.value?(a(),w(`span`,Jt,`可信自用`)):v(i)&&!v(i).available?(a(),w(`span`,Yt,`管理权限未配置`)):D(``,!0)]),_:1})]),v(l)&&v(s)?(a(),w(`div`,{key:0,inert:!!v(f)},[y(`div`,Zt,[y(`label`,null,[t[23]||=x(`分类来源 `,-1),g(v($),{value:v(l).classification,"onUpdate:value":t[3]||=e=>v(l).classification=e,"aria-label":`分类来源`,options:[{label:`来源分类（兼容旧值）`,value:`lcsc`},{label:`来源分类`,value:`provider`},{label:`预设分类`,value:`preset`}]},null,8,[`value`])]),y(`label`,null,[t[24]||=x(`厂家归属`,-1),g(v($),{value:v(l).ownership,"onUpdate:value":t[4]||=e=>v(l).ownership=e,options:J,"aria-label":`厂家归属`},null,8,[`value`])]),y(`label`,Qt,[t[25]||=x(`二级分类`,-1),g(v(Ue),{value:v(l).second_level,"onUpdate:value":t[5]||=e=>v(l).second_level=e,"aria-label":`二级分类`},null,8,[`value`])]),y(`label`,$t,[t[26]||=x(`按厂家分目录`,-1),g(v(Ue),{value:v(l).by_manufacturer,"onUpdate:value":t[6]||=e=>v(l).by_manufacturer=e,"aria-label":`按厂家分目录`},null,8,[`value`])])]),y(`p`,en,[t[27]||=x(`目录结构 `,-1),y(`code`,null,A(ie.value),1)]),v(l).ownership===`historical`?(a(),w(`p`,tn,`按型号首发日期与收购日期判断归属。可在「单项修正」补充首发日期。`)):D(``,!0),y(`datalist`,nn,[(a(!0),w(_,null,u(v(l).manufacturers,(e,t)=>(a(),w(`option`,{key:t,value:e.name},null,8,rn))),128))]),g(v(De),{class:`sections`,"default-expanded-names":[`locations`]},{default:c(()=>[g(v(Oe),{name:`locations`,title:`存储位置 · ${v(l).locations.length}`},{default:c(()=>[t[31]||=y(`p`,null,`选择部署时登记的根名，前缀相对于该根目录。内置位置不可删除；要删除当前默认位置，请先改选默认项。`,-1),y(`div`,an,[g(v(Ge),{size:`small`,class:`locations`},{default:c(()=>[t[29]||=y(`thead`,null,[y(`tr`,null,[y(`th`,null,`默认`),y(`th`,null,`根名`),y(`th`,null,`相对前缀`),y(`th`,null,`操作`)])],-1),y(`tbody`,null,[(a(!0),w(_,null,u(v(l).locations,(e,n)=>(a(),w(`tr`,{key:e.id},[y(`td`,null,[g(v(Se),{name:`default-location`,checked:v(l).default_location===e.id,"aria-label":`设位置 ${n+1} 为默认`,"onUpdate:checked":t=>v(l).default_location=e.id},null,8,[`checked`,`aria-label`,`onUpdate:checked`])]),y(`td`,null,[g(v($),{value:e.root,"onUpdate:value":t=>e.root=t,size:`small`,options:te.value,disabled:e.id==="default","aria-label":`存储根名`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),y(`td`,null,[g(v(Q),{value:e.path,"onUpdate:value":t=>e.path=t,size:`small`,disabled:e.id==="default","input-props":{"aria-label":`相对前缀`},placeholder:e.id==="default"?`根目录`:`如 研发/手册，留空使用根目录`},null,8,[`value`,`onUpdate:value`,`disabled`,`placeholder`])]),y(`td`,null,[e.id==="default"?(a(),w(`span`,on,`内置`)):(a(),b(v(Y),{key:1,text:``,type:`error`,disabled:v(l).default_location===e.id,onClick:e=>v(l).locations.splice(n,1)},{default:c(()=>[...t[28]||=[x(`删除`,-1)]]),_:1},8,[`disabled`,`onClick`]))])]))),128))])]),_:1})]),g(v(Y),{size:`small`,secondary:``,onClick:se},{default:c(()=>[...t[30]||=[x(`添加位置`,-1)]]),_:1})]),_:1},8,[`title`]),g(v(Oe),{name:`categories`,title:`预设分类 · ${v(l).categories.length}`},{default:c(()=>[t[35]||=y(`p`,null,`使用预设分类时按所选数据源及其分类 ID 匹配。旧规则未指定来源时仍绑定立创。也可不填 ID，在导入时手动指定。关闭二级分类时保留已填的二级名称。`,-1),v(l).categories.length?(a(),w(`div`,sn,[g(v(Ge),{size:`small`},{default:c(()=>[t[33]||=y(`thead`,null,[y(`tr`,null,[y(`th`,null,`一级分类`),y(`th`,null,`二级分类（可选）`),y(`th`,null,`分类来源`),y(`th`,null,`来源分类 ID（可选）`),y(`th`,null,`操作`)])],-1),y(`tbody`,null,[(a(!0),w(_,null,u(v(l).categories,(e,n)=>(a(),w(`tr`,{key:e.id},[y(`td`,null,[g(v(Q),{value:e.primary,"onUpdate:value":t=>e.primary=t,size:`small`,placeholder:`如 模拟芯片`,"input-props":{"aria-label":`一级分类`}},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Q),{value:e.secondary,"onUpdate:value":t=>e.secondary=t,size:`small`,placeholder:`如 运放`,disabled:!v(l).second_level,"input-props":{"aria-label":`二级分类`}},null,8,[`value`,`onUpdate:value`,`disabled`])]),y(`td`,null,[g(v($),{value:e.catalog_provider??null,"onUpdate:value":t=>e.catalog_provider=t,options:B.value,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`分类来源`},null,8,[`value`,`onUpdate:value`,`options`])]),y(`td`,null,[g(v(Q),{value:e.catalog_ids,"onUpdate:value":t=>e.catalog_ids=t,size:`small`,placeholder:`多个用逗号分隔`,"input-props":{"aria-label":`来源分类 ID`}},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Y),{text:``,type:`error`,onClick:e=>v(l).categories.splice(n,1)},{default:c(()=>[...t[32]||=[x(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):D(``,!0),g(v(Y),{size:`small`,secondary:``,onClick:X},{default:c(()=>[...t[34]||=[x(`添加分类`,-1)]]),_:1})]),_:1},8,[`title`]),g(v(Oe),{name:`manufacturers`,title:`厂家别名与收购 · ${v(l).manufacturers.length}`},{default:c(()=>[t[40]||=y(`p`,null,`每行一个厂家，别名逐个添加，按回车确认。发生收购时，填写收购方名称和收购日期。`,-1),v(l).manufacturers.length?(a(),w(`div`,cn,[g(v(Ge),{size:`small`,class:`wide`},{default:c(()=>[t[38]||=y(`thead`,null,[y(`tr`,null,[y(`th`,null,`厂家名称`),y(`th`,null,`别名`),y(`th`,null,`收购方`),y(`th`,null,`收购日期`),y(`th`,null,`操作`)])],-1),y(`tbody`,null,[(a(!0),w(_,null,u(v(l).manufacturers,(e,n)=>(a(),w(`tr`,{key:n},[y(`td`,null,[g(v(Q),{value:e.name,"onUpdate:value":t=>e.name=t,size:`small`,placeholder:`标准名称`,"input-props":{"aria-label":`厂家名称`}},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Ot),{value:e.aliases,"onUpdate:value":t=>e.aliases=t,"input-props":{placeholder:`输入别名`}},{trigger:c(({activate:e})=>[g(v(Y),{size:`tiny`,secondary:``,onClick:e},{default:c(()=>[...t[36]||=[x(`添加别名`,-1)]]),_:1},8,[`onClick`])]),_:1},8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Q),{value:e.successor,"onUpdate:value":t=>e.successor=t,size:`small`,placeholder:`可选`,"input-props":{"aria-label":`收购方`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Q),{value:e.acquired_on,"onUpdate:value":t=>e.acquired_on=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`收购日期`}},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Y),{text:``,type:`error`,onClick:e=>v(l).manufacturers.splice(n,1)},{default:c(()=>[...t[37]||=[x(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):D(``,!0),g(v(Y),{size:`small`,secondary:``,onClick:t[7]||=e=>v(l).manufacturers.push({name:``,aliases:[],successor:``,acquired_on:``})},{default:c(()=>[...t[39]||=[x(`添加厂家`,-1)]]),_:1})]),_:1},8,[`title`]),g(v(Oe),{name:`overrides`,title:`单项修正 · ${v(l).overrides.length}`},{default:c(()=>[t[44]||=y(`p`,null,`每行只匹配一个条件。填写型号原厂或首发日期，也可两项都填。`,-1),v(l).overrides.length?(a(),w(`div`,ln,[g(v(Ge),{size:`small`,class:`wide`},{default:c(()=>[t[42]||=y(`thead`,null,[y(`tr`,null,[y(`th`,null,`匹配条件`),y(`th`,null,`商品来源`),y(`th`,null,`匹配值`),y(`th`,null,`型号原厂`),y(`th`,null,`首发日期`),y(`th`,null,`操作`)])],-1),y(`tbody`,null,[(a(!0),w(_,null,u(v(l).overrides,(e,n)=>(a(),w(`tr`,{key:n},[y(`td`,null,[g(v($),{value:e.field,"onUpdate:value":t=>e.field=t,size:`small`,options:ae,"aria-label":`匹配条件`},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v($),{value:e.provider??null,"onUpdate:value":t=>e.provider=t,options:B.value,disabled:e.field!==`product_id`,size:`small`,placeholder:`旧立创命名空间`,"aria-label":`商品来源`},null,8,[`value`,`onUpdate:value`,`options`,`disabled`])]),y(`td`,null,[g(v(Q),{value:e.value,"onUpdate:value":t=>e.value=t,size:`small`,placeholder:e.field===`file`?`文件相对路径`:`完整编号或型号`,"input-props":{"aria-label":`匹配值`}},null,8,[`value`,`onUpdate:value`,`placeholder`])]),y(`td`,null,[g(v(Q),{value:e.manufacturer,"onUpdate:value":t=>e.manufacturer=t,size:`small`,placeholder:`原厂名称`,"input-props":{"aria-label":`型号原厂`,list:`archive-manufacturers`}},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Q),{value:e.release_date,"onUpdate:value":t=>e.release_date=t,size:`small`,placeholder:`YYYY-MM-DD`,"input-props":{"aria-label":`首发日期`}},null,8,[`value`,`onUpdate:value`])]),y(`td`,null,[g(v(Y),{text:``,type:`error`,onClick:e=>v(l).overrides.splice(n,1)},{default:c(()=>[...t[41]||=[x(`删除`,-1)]]),_:1},8,[`onClick`])])]))),128))])]),_:1})])):D(``,!0),g(v(Y),{size:`small`,secondary:``,onClick:t[8]||=e=>v(l).overrides.push({field:`product_id`,value:``,provider:v(P)||void 0,manufacturer:``,release_date:``})},{default:c(()=>[...t[43]||=[x(`添加修正`,-1)]]),_:1})]),_:1},8,[`title`]),g(v(Oe),{name:`directories`,title:`预建目录`},{default:c(()=>[v(p)?(a(),w(`p`,un,`请先保存或撤销归档规则改动，再预览目录。`)):(a(),b(v(He),{key:1,vertical:``,size:12},{default:c(()=>[g(v($),{value:v(j),"onUpdate:value":t[9]||=e=>h(j)?j.value=e:null,clearable:``,options:ne.value,placeholder:`选择要预建目录的存储位置`,"aria-label":`预建位置`},null,8,[`value`,`options`]),re.value.length?(a(),w(`strong`,dn,`本地预设`)):D(``,!0),re.value.length?(a(),b(v(ke),{key:1,value:v(M),"onUpdate:value":t[10]||=e=>h(M)?M.value=e:null},{default:c(()=>[g(v(He),null,{default:c(()=>[(a(!0),w(_,null,u(re.value,e=>(a(),b(v(Ae),{key:e.value,value:e.value,label:e.label},null,8,[`value`,`label`]))),128))]),_:1})]),_:1},8,[`value`])):D(``,!0),g(v($),{value:v(P),"onUpdate:value":t[11]||=e=>h(P)?P.value=e:null,options:V.value,placeholder:`选择分类来源`,"aria-label":`预建分类来源`},null,8,[`value`,`options`]),g(v(He),{align:`center`,size:`small`},{default:c(()=>[g(v(Q),{value:v(H),"onUpdate:value":t[12]||=e=>h(H)?H.value=e:null,clearable:``,maxlength:200,placeholder:`来源分类名，如 MCU`,onKeyup:t[13]||=oe(e=>v(P)&&v(q)(),[`enter`])},null,8,[`value`]),g(v(Y),{loading:v(G),disabled:!v(P),onClick:t[14]||=e=>v(q)()},{default:c(()=>[...t[45]||=[x(`联网查来源分类`,-1)]]),_:1},8,[`loading`,`disabled`]),v(W)?(a(),b(v(Y),{key:0,size:`small`,disabled:v(G),onClick:t[15]||=e=>v(q)(!0)},{default:c(()=>[...t[46]||=[x(`加载更多`,-1)]]),_:1},8,[`disabled`])):D(``,!0)]),_:1}),v(K)?(a(),b(v(Z),{key:2,type:`warning`},{default:c(()=>[x(A(v(K)),1)]),_:1})):D(``,!0),v(U).length||v(N).length?(a(),b(v($),{key:3,value:v(N),"onUpdate:value":t[16]||=e=>h(N)?N.value=e:null,options:v(U),multiple:``,filterable:``,clearable:``,placeholder:`选择要预建的来源分类`,"aria-label":`来源分类目录`},null,8,[`value`,`options`])):D(``,!0),v(N).length?(a(),w(`p`,fn,`预览和创建时会查询来源分类树，按首、末级建目录，不下载手册。`)):D(``,!0),g(v(Y),{size:`small`,disabled:!v(F)||!!v(f),loading:v(f)===`preview`,onClick:t[17]||=e=>v(L)(!0)},{default:c(()=>[...t[47]||=[x(`预览目录`,-1)]]),_:1},8,[`disabled`,`loading`]),v(I)?(a(),w(_,{key:5},[y(`div`,pn,[y(`p`,null,`相对目录 · `+A(v(I).directories.length)+` 个`,1),(a(!0),w(_,null,u(v(I).directories,e=>(a(),w(`code`,{key:e},A(e),1))),128))]),v(I).directories.length?(a(),b(v(Y),{key:0,type:`primary`,size:`small`,onClick:t[18]||=e=>v(L)(!1)},{default:c(()=>[...t[48]||=[x(`确认批量创建`,-1)]]),_:1})):D(``,!0)],64)):D(``,!0),v(f)===`create`?(a(),w(`span`,mn,`正在创建目录…`)):D(``,!0)]),_:1}))]),_:1})]),_:1})],8,Xt)):D(``,!0),y(`div`,hn,[v(m)?(a(),b(v(Z),{key:0,type:`error`,closable:``,onClose:t[19]||=e=>m.value=``},{default:c(()=>[x(A(v(m)),1)]),_:1})):D(``,!0),v(s)?(a(),w(`footer`,gn,[y(`div`,_n,A(v(p)?`归档规则有未保存改动`:v(S)||`已加载归档规则`),1),g(v(He),null,{default:c(()=>[g(v(Y),{disabled:!v(p)||!!v(f),onClick:v(O)},{default:c(()=>[...t[49]||=[x(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),g(v(Y),{type:`primary`,disabled:!v(p)||!!v(f),loading:v(f)===`save`,onClick:t[20]||=e=>v(C)(`save`)},{default:c(()=>[...t[50]||=[x(`保存归档规则`,-1)]]),_:1},8,[`disabled`,`loading`])]),_:1})])):D(``,!0)])]))}}),[[`__scopeId`,`data-v-0cb8f4bc`]]),yn={class:`setting-info`},bn={class:`setting-title`},xn=[`for`],Sn={key:4,class:`category-label`},Cn={key:0,class:`variable`},wn={class:`description`},Tn={key:1,class:`disabled-reason`},En={class:`metadata`},Dn={key:0},On={key:1},kn={key:2},An={key:3,class:`risk`},jn={key:4,class:`risk`},Mn={key:5,class:`risk`},Nn={key:6},Pn=O(j({__name:`SettingField`,props:{name:{},spec:{},value:{type:[Number,Boolean,String]},dirty:{type:Boolean},disabled:{type:Boolean},disabledReason:{},busy:{type:Boolean},showVariables:{type:Boolean},category:{}},emits:[`change`,`reset`],setup(e,{emit:t}){let n=e,r=t,i=[{label:`本地 OCR 服务`,value:`local`},{label:`远程视觉模型`,value:`remote`}],o=k(()=>n.spec.choices??(n.name===`ocr_backend`?i:void 0)),s=k(()=>n.spec.lo!==null||n.spec.hi!==null?`${n.spec.lo??`不限`}–${n.spec.hi??`不限`}`:``),l=k(()=>n.spec.risk===`model_contract`||n.spec.risk===void 0&&[`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`].includes(n.name)),u=k(()=>n.spec.effect?{inactive:`当前已停用`,immediate:`保存后即时读取`,next_ingest:`下一轮索引生效`,query_and_ingest:`影响查询及后续索引`}[n.spec.effect]:n.spec.group===`索引吞吐`||n.spec.group===`文档提取`?`下一轮索引生效`:``),d=k(()=>n.spec.source?{override:`运行时覆盖`,environment:`环境配置`,default:`内置默认`}[n.spec.source]:``),f=k(()=>n.dirty?`撤销该项`:n.spec.automatic_on_reset?`恢复自动`:`恢复环境/默认`);return(t,n)=>(a(),w(`div`,{class:p([`setting-row`,{dirty:e.dirty,inactive:e.disabled}])},[y(`div`,yn,[y(`div`,bn,[y(`label`,{for:`setting-${e.name}`},A(e.spec.label),9,xn),e.dirty?(a(),b(v(ye),{key:0,size:`small`,type:`warning`,bordered:!1},{default:c(()=>[...n[5]||=[x(`未保存`,-1)]]),_:1})):e.spec.deprecated?(a(),b(v(ye),{key:1,size:`small`,type:`warning`,bordered:!1},{default:c(()=>[...n[6]||=[x(`兼容保留，已停用`,-1)]]),_:1})):e.spec.automatic?(a(),b(v(ye),{key:2,size:`small`,type:`info`,bordered:!1},{default:c(()=>[...n[7]||=[x(`自动`,-1)]]),_:1})):e.spec.overridden?(a(),b(v(ye),{key:3,size:`small`,bordered:!1},{default:c(()=>[...n[8]||=[x(`已自定义`,-1)]]),_:1})):D(``,!0),e.category?(a(),w(`span`,Sn,A(e.category),1)):D(``,!0)]),e.showVariables?(a(),w(`code`,Cn,[x(A(e.name),1),e.spec.env_key?(a(),w(_,{key:0},[x(` · `+A(e.spec.env_key),1)],64)):D(``,!0)])):D(``,!0),y(`div`,wn,A(e.spec.desc),1),e.disabled?(a(),w(`div`,Tn,A(e.disabledReason),1)):D(``,!0),y(`div`,En,[y(`span`,null,`默认：`+A(e.spec.default===``?`留空`:e.spec.default),1),d.value?(a(),w(`span`,Dn,`来源：`+A(d.value),1)):D(``,!0),e.spec.automatic_workers===void 0?D(``,!0):(a(),w(`span`,On,`自动推荐：`+A(e.spec.automatic_workers)+` 路（逻辑 CPU / 配额）`,1)),s.value?(a(),w(`span`,kn,`范围：`+A(s.value),1)):D(``,!0),l.value?(a(),w(`span`,An,`须与已有向量匹配`)):D(``,!0),e.spec.risk===`external_address`?(a(),w(`span`,jn,`实际请求目标，修改前确认可信`)):D(``,!0),e.spec.risk===`index_contract`?(a(),w(`span`,Mn,`已有文档不会自动重建`)):D(``,!0),u.value?(a(),w(`span`,Nn,A(u.value),1)):D(``,!0)])]),y(`div`,{class:p([`setting-control`,{wide:e.spec.kind===`str`}])},[e.spec.kind===`bool`?(a(),b(v(Ue),{key:0,value:!!e.value,disabled:e.disabled||e.busy,"aria-label":e.spec.label,"onUpdate:value":n[0]||=e=>r(`change`,e)},null,8,[`value`,`disabled`,`aria-label`])):o.value?(a(),b(v($),{key:1,value:String(e.value),options:o.value,filterable:``,disabled:e.disabled||e.busy,to:`.settings-page`,"aria-label":e.spec.label,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":n[1]||=e=>r(`change`,e)},null,8,[`value`,`options`,`disabled`,`aria-label`,`input-props`])):e.spec.kind===`int`||e.spec.kind===`float`?(a(),b(v(Ee),{key:2,value:Number(e.value),min:e.spec.lo??void 0,max:e.spec.hi??void 0,step:e.spec.kind===`int`?1:.1,precision:e.spec.kind===`int`?0:void 0,disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},"onUpdate:value":n[2]||=e=>e!==null&&r(`change`,e)},null,8,[`value`,`min`,`max`,`step`,`precision`,`disabled`,`input-props`])):(a(),b(v(Q),{key:3,value:String(e.value??``),disabled:e.disabled||e.busy,"input-props":{id:`setting-${e.name}`,"aria-label":e.spec.label},placeholder:`留空使用默认行为`,"onUpdate:value":n[3]||=e=>r(`change`,e)},null,8,[`value`,`disabled`,`input-props`])),e.spec.overridden||e.dirty?(a(),b(v(Y),{key:4,text:``,size:`small`,disabled:e.busy,class:`reset-button`,"aria-label":`${f.value}：${e.spec.label}`,onClick:n[4]||=e=>r(`reset`)},{default:c(()=>[x(A(f.value),1)]),_:1},8,[`disabled`,`aria-label`])):D(``,!0)],2)],2))}}),[[`__scopeId`,`data-v-a82d921c`]]),Fn=[{id:`services`,title:`服务与模型`,description:`接入服务、选择嵌入和重排模型。`,hint:`嵌入模型、维度和输入类型必须与已有向量分区匹配。切换不会自动重建索引；密钥仍由环境变量提供。`,primary:[`embed_base_url`,`embed_model`,`embed_dimensions`,`reranker_model`],advanced:[`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`,`vector_models_exclude`,`vector_coverage_min`]},{id:`index`,title:`索引与并发`,description:`调整本地解析、OCR 请求和向量化吞吐。`,hint:`本地解析进程可同时处理不同文档；OCR 通路为整轮共用，两者不相乘。高性能机器可提高解析并发，OCR 还受服务端算力和限流约束。保存后下一轮索引生效。`,primary:[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`],advanced:[`chunk_max_chars`,`chunk_overlap_chars`,`embed_attempts`]},{id:`ocr`,title:`OCR 与提取`,description:`配置识别后端、低文本页筛选和提取质量。`,hint:`优先配置后端与内容筛选；提高 DPI 会增加渲染、传输和识别成本。已有文档不会因改配置而自动重新索引。`,primary:[`ocr_backend`,`ocr_url`,`ocr_api_base`,`ocr_model`,`ocr_smart_filter`,`ocr_min_chars`],advanced:[`ocr_timeout`,`ocr_dpi`,`ocr_prompt`,`min_chars_per_page`,`table_min_ratio`,`table_regions`]},{id:`retrieval`,title:`检索效果`,description:`调整返回片段、候选深度和结果排序。`,hint:`先改常用项并到“检索测试”复核。融合权重和去重阈值属于高级调参，不建议无对照地批量修改。`,primary:[`snippet_width`,`max_per_doc`,`rerank_pool_floor`,`cand_floor`,`rerank_on_window`,`rerank_meta`],advanced:[`page_peak_per_channel`,`display_top_width`,`rrf_k`,`substring_bonus_rank`,`cand_mult`,`cand_mult_category`,`rerank_pool_mult`,`rerank_rank_weight`,`rerank_tie_tolerance`,`window_stride_div`,`num_unit_bonus`,`toc_scan_chars`,`penalty_cover`,`penalty_toc_rev`,`block_sim_threshold`]},{id:`performance`,title:`性能与连接`,description:`设置缓存、接口超时和连接池。`,primary:[`query_cache_ttl`,`query_cache_size`,`http_timeout`,`http_connect_timeout`],advanced:[`embed_cache_size`,`http_keepalive`,`http_max_conn`,`retry_attempts`,`retry_base_delay`,`page_max_chars`]}],In=[`extract_workers`,`ocr_workers`,`embed_workers`,`embed_batch`,`ocr_smart_filter`,`ocr_backend`,`embed_base_url`,`embed_model`,`reranker_model`,`snippet_width`,`max_per_doc`,`query_cache_ttl`];function Ln(e){return Fn.find(t=>[...t.primary,...t.advanced].includes(e))}function Rn(e,t,n){let r=Ln(e),i=[e,t.label,t.desc,t.env_key,t.group,r?.title??``].join(` `).toLowerCase();return n.trim().toLowerCase().split(/\s+/).every(e=>i.includes(e))}function zn(){let e=Be(),t=T(null),n=T({}),r=S(!1),i=S(!1),a=S(``),o=k(()=>t.value?.specs??{}),s=k(()=>Object.keys(n.value).filter(e=>o.value[e]&&n.value[e]!==o.value[e].value));function c(e,t){!i.value&&o.value[e]&&(n.value[e]=t)}function l(){n.value=Object.fromEntries(Object.entries(o.value).map(([e,t])=>[e,t.value]))}async function u(){r.value=!0,a.value=``;try{t.value=await Qe(),l()}catch(e){a.value=e.message}finally{r.value=!1}}async function f(){if(i.value)return;let r=Object.fromEntries(s.value.map(e=>[e,n.value[e]]));if(Object.keys(r).length){i.value=!0;try{let i=await nt(r);t.value&&(t.value.specs=i.specs);for(let e of Object.keys(r))n.value[e]=i.specs[e].value;e.success(`已保存 ${Object.keys(r).length} 项；索引设置在下一轮任务生效`)}catch(t){e.error(`保存失败：${t.message}`)}finally{i.value=!1}}}async function p(r){if(!i.value){i.value=!0;try{let i=await Ze(r);if(t.value&&(t.value.specs=i.specs),r)for(let e of r)n.value[e]=i.specs[e].value;else l();e.success(r?`该项已恢复默认`:`全部已恢复默认`)}catch(t){e.error(`重置失败：${t.message}`)}finally{i.value=!1}}}return d(u),{payload:t,specs:o,draft:n,loading:r,saving:i,error:a,dirtyNames:s,update:c,revert:l,load:u,save:f,reset:p}}var Bn={class:`page-header`},Vn={key:0,class:`header-tools`},Hn={class:`search-bar`},Un={key:0,class:`settings-layout`},Wn={class:`category-nav`,"aria-label":`配置分类`},Gn=[`aria-current`,`onClick`],Kn={class:`category-heading`},qn={key:0,class:`modified-dot`},Jn={class:`category-description`},Yn={class:`settings-content`},Xn={class:`section-header`},Zn={class:`field-list`},Qn={key:1,class:`save-bar`},$n={class:`save-actions`},er={key:0,class:`deployment-status`},tr={class:`rag-muted`},nr={class:`deployment-status`},rr=O(j({__name:`SettingsView`,setup(e){let n=ze(),{payload:r,specs:i,draft:o,loading:s,saving:l,error:f,dirtyNames:m,update:h,revert:C,load:E,save:O,reset:j}=zn(),M=Be(),N=T(null),P=T(`general`),F=T(!1),I=k(()=>F.value||!!m.value.length),L=S(`common`),R=S(``),z=S(!1),ee=T([]),B=S(localStorage.getItem(`settings_show_var`)===`1`),V=k(()=>R.value.trim().length>0),H=k(()=>Fn.find(e=>e.id===L.value)),U=k(()=>{let e=Fn.flatMap(e=>[...e.primary,...e.advanced]);return[...e.filter(e=>i.value[e]),...Object.keys(i.value).filter(t=>!e.includes(t))]}),W=k(()=>U.value.filter(e=>(!z.value||m.value.includes(e))&&Rn(e,i.value[e],R.value))),G=k(()=>V.value||z.value||L.value===`common`||L.value===`other`),K=k(()=>V.value||z.value?W.value:L.value===`common`?In.filter(e=>i.value[e]):L.value===`other`?U.value.filter(e=>!Ln(e)):H.value?.primary.filter(e=>i.value[e])??[]),q=k(()=>H.value?.advanced.filter(e=>i.value[e])??[]),te=k(()=>U.value.filter(e=>!Ln(e))),ne=k(()=>[{id:`common`,title:`常用设置`,description:`并发、模型和返回结果`,names:In.filter(e=>i.value[e])},...Fn.map(e=>({...e,names:[...e.primary,...e.advanced].filter(e=>i.value[e])})),...te.value.length?[{id:`other`,title:`其他设置`,description:`尚未分类的参数`,names:te.value}]:[]]),re=k(()=>V.value?`搜索结果（${K.value.length}）`:z.value?`未保存的改动`:L.value===`common`?`常用设置`:L.value===`other`?`其他设置`:H.value?.title),ie=k(()=>V.value?`已跨所有分类搜索，包含高级设置。支持中文名称、说明和变量名。`:z.value?`集中检查即将保存的值。切换分类不会丢失草稿。`:L.value===`common`?`先从最常调整的项目开始，其余参数按任务分类。`:H.value?.description);function J(e){L.value=e,R.value=``,z.value=!1,ee.value=[],N.value?.scrollIntoView({block:`start`})}async function ae(){let e=[`embed_base_url`,`embed_model`,`embed_dimensions`,`embed_input_type_doc`,`embed_input_type_query`,`vector_models_priority`];m.value.some(t=>i.value[t]?.risk&&i.value[t]?.risk!==`normal`||e.includes(t))&&!await n(`确认保存风险配置`,`将修改服务地址、模型或索引契约。请核对目标服务可信，文档与配置的凭据可能在后续请求中发送；已有分区须匹配模型契约。保存不会自动重建索引。`,`保存`)||await O()}function oe(e){if(m.value.includes(e)){o.value[e]=i.value[e].value,M.info(`已撤销该项未保存的改动。`);return}return j([e])}function se(){z.value=!z.value,z.value&&(R.value=``)}function X(e){return e.filter(e=>m.value.includes(e)).length}function ce(e){let t=i.value[e];if(t?.deprecated)return`仅保留旧配置兼容，当前已不参与运行。`;if(t?.requires){let e=Object.entries(t.requires).filter(([e,t])=>o.value[e]!==t);return e.length?`仅在 ${e.map(([e,t])=>`${i.value[e]?.label??e} = ${t}`).join(`、`)} 时生效。`:``}let n=String(o.value.ocr_backend??``).toLowerCase();return e===`ocr_url`&&n!==`local`?`当前选择远程后端，本机 OCR 地址不参与请求。`:[`ocr_api_base`,`ocr_model`,`ocr_prompt`].includes(e)&&n!==`remote`?`当前选择本地后端，切换为远程后可编辑。`:``}function le(e){B.value=e,localStorage.setItem(`settings_show_var`,e?`1`:`0`)}function ue(e){I.value&&(e.preventDefault(),e.returnValue=``)}return d(()=>window.addEventListener(`beforeunload`,ue)),t(()=>window.removeEventListener(`beforeunload`,ue)),Je(async()=>!I.value||await n(`未保存配置`,`有未保存的配置改动，确定离开并丢弃草稿吗？`,`丢弃并离开`)),(e,t)=>(a(),w(`div`,{ref_key:`page`,ref:N,class:`settings-page`},[y(`header`,Bn,[t[6]||=y(`div`,null,[y(`h2`,null,`配置中心`),y(`p`,null,`按任务查找设置，不必逐项翻阅参数。`)],-1),P.value===`general`?(a(),w(`div`,Vn,[t[5]||=y(`span`,null,`显示变量名`,-1),g(v(Ue),{value:B.value,size:`small`,"aria-label":`显示变量名`,"onUpdate:value":le},null,8,[`value`])])):D(``,!0)]),g(v(Lt),{value:P.value,"onUpdate:value":t[4]||=e=>P.value=e,type:`line`,"pane-style":`padding-top: 18px`},{default:c(()=>[g(v(jt),{name:`general`,tab:v(m).length?`运行参数（${v(m).length} 项未保存）`:`运行参数`,"display-directive":`show`},{default:c(()=>[y(`div`,Hn,[g(v(Q),{value:R.value,"onUpdate:value":t[0]||=e=>R.value=e,clearable:``,placeholder:`搜索设置，例如：并发、OCR、模型、超时…`,"input-props":{"aria-label":`搜索配置`}},null,8,[`value`]),g(v(Y),{type:z.value?`primary`:`default`,secondary:z.value,onClick:se},{default:c(()=>[x(`未保存 `+A(v(m).length),1)]),_:1},8,[`type`,`secondary`])]),v(f)?(a(),b(v(Z),{key:0,type:`error`,class:`notice`},{default:c(()=>[x(`读取配置失败：`+A(v(f))+` `,1),g(v(Y),{text:``,onClick:v(E)},{default:c(()=>[...t[7]||=[x(`重试`,-1)]]),_:1},8,[`onClick`])]),_:1})):D(``,!0),g(v(be),{show:v(s)},{default:c(()=>[v(r)?(a(),w(`div`,Un,[y(`nav`,Wn,[(a(!0),w(_,null,u(ne.value,e=>(a(),w(`button`,{key:e.id,type:`button`,class:p([`category-button`,{selected:L.value===e.id&&!V.value&&!z.value}]),"aria-current":L.value===e.id&&!V.value&&!z.value?`page`:void 0,onClick:t=>J(e.id)},[y(`span`,Kn,[x(A(e.title),1),X(e.names)?(a(),w(`span`,qn,A(X(e.names)),1)):D(``,!0)]),y(`span`,Jn,A(e.description),1)],10,Gn))),128)),t[8]||=y(`div`,{class:`nav-note`},[x(`检索参数保存后即时生效。`),y(`br`),x(`索引设置由下一轮任务使用。`)],-1)]),y(`main`,Yn,[y(`div`,Xn,[y(`div`,null,[y(`h3`,null,A(re.value),1),y(`p`,null,A(ie.value),1)]),g(v(ye),{bordered:!1},{default:c(()=>[x(A(K.value.length+(G.value?0:q.value.length))+` 项`,1)]),_:1})]),!G.value&&H.value?.hint?(a(),b(v(Z),{key:0,type:`info`,"show-icon":!1,class:`section-hint`},{default:c(()=>[x(A(H.value.hint),1)]),_:1})):D(``,!0),L.value===`common`&&!V.value&&!z.value?(a(),b(v(Z),{key:1,type:`info`,"show-icon":!1,class:`section-hint`},{default:c(()=>[...t[9]||=[x(`本地解析与 OCR 请求并发可独立设置。更换嵌入模型前，请确认已有向量分区与模型、维度匹配。`,-1)]]),_:1})):D(``,!0),y(`div`,Zn,[(a(!0),w(_,null,u(K.value,e=>(a(),b(Pn,{key:e,name:e,spec:v(i)[e],value:v(o)[e],dirty:v(m).includes(e),disabled:!!ce(e),"disabled-reason":ce(e),busy:v(l),"show-variables":B.value,category:G.value?v(Ln)(e)?.title:void 0,onChange:t=>v(h)(e,t),onReset:t=>oe(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`category`,`onChange`,`onReset`]))),128))]),!K.value.length&&G.value?(a(),b(v(we),{key:2,description:`没有匹配的设置。试试“并发”“OCR”或参数变量名。`,class:`empty-state`})):D(``,!0),!G.value&&q.value.length?(a(),b(v(De),{key:3,"expanded-names":ee.value,"onUpdate:expandedNames":t[1]||=e=>ee.value=e,class:`advanced`},{default:c(()=>[g(v(Oe),{name:`advanced`,title:`高级设置 · ${q.value.length} 项`},{default:c(()=>[t[10]||=y(`p`,{class:`advanced-note`},`通常无需修改；展开后仍保留原有说明、取值范围和默认值。`,-1),(a(!0),w(_,null,u(q.value,e=>(a(),b(Pn,{key:e,name:e,spec:v(i)[e],value:v(o)[e],dirty:v(m).includes(e),disabled:!!ce(e),"disabled-reason":ce(e),busy:v(l),"show-variables":B.value,onChange:t=>v(h)(e,t),onReset:t=>oe(e)},null,8,[`name`,`spec`,`value`,`dirty`,`disabled`,`disabled-reason`,`busy`,`show-variables`,`onChange`,`onReset`]))),128))]),_:1},8,[`title`])]),_:1},8,[`expanded-names`])):D(``,!0)])])):D(``,!0)]),_:1},8,[`show`]),v(r)?(a(),w(`footer`,Qn,[y(`div`,null,[y(`strong`,null,A(v(m).length?`${v(m).length} 项未保存`:`所有改动已保存`),1),t[11]||=y(`span`,{class:`save-hint`},`切换分类保留草稿；保存作用于全部分类。`,-1)]),y(`div`,$n,[g(v(We),{to:`.settings-page`,onPositiveClick:t[2]||=e=>v(j)()},{trigger:c(()=>[g(v(Y),{quaternary:``,disabled:v(l)},{default:c(()=>[...t[12]||=[x(`全部恢复默认`,-1)]]),_:1},8,[`disabled`])]),default:c(()=>[t[13]||=x(`恢复全部设置为环境变量或内置默认值，并立即保存？`,-1)]),_:1}),g(v(Y),{disabled:!v(m).length||v(l),onClick:v(C)},{default:c(()=>[...t[14]||=[x(`撤销改动`,-1)]]),_:1},8,[`disabled`,`onClick`]),g(v(Y),{type:`primary`,loading:v(l),disabled:!v(m).length,onClick:ae},{default:c(()=>[...t[15]||=[x(`保存全部改动`,-1)]]),_:1},8,[`loading`,`disabled`])])])):D(``,!0)]),_:1},8,[`tab`]),g(v(jt),{name:`archive`,tab:F.value?`手册归档（未保存）`:`手册归档`,"display-directive":`show:lazy`},{default:c(()=>[g(vn,{onDirty:t[3]||=e=>F.value=e})]),_:1},8,[`tab`]),g(v(jt),{name:`deployment`,tab:`部署与管理`},{default:c(()=>[g(v(Z),{type:`info`},{default:c(()=>[...t[16]||=[x(`部署参数由运行环境决定；密钥和物理路径不在网页显示。服务管理操作位于下方。`,-1)]]),_:1}),v(r)?.deployment?(a(),w(`dl`,er,[t[17]||=y(`dt`,null,`索引模式`,-1),y(`dd`,null,A(v(r).deployment.index_profile),1),t[18]||=y(`dt`,null,`外部存储根`,-1),y(`dd`,null,A(v(r).deployment.external_roots?.join(`、`)||`未知（请检查部署配置）`),1),t[19]||=y(`dt`,null,`单份下载上限`,-1),y(`dd`,null,A((v(r).deployment.external_max_bytes/1048576).toFixed(1))+` MiB`,1),t[20]||=y(`dt`,null,`跨进程模型预算`,-1),y(`dd`,null,A(v(r).deployment.model_max_concurrency||`不启用全局限额`)+A(v(r).deployment.model_max_concurrency?` 路`:``)+`；排队超时 `+A(v(r).deployment.model_queue_timeout)+` 秒`,1),t[21]||=y(`dt`,null,`MCP 进程`,-1),y(`dd`,null,A(v(r).deployment.mcp_inproc?`内嵌`:`独立部署`),1),t[22]||=y(`dt`,null,`嵌入／重排凭据`,-1),y(`dd`,null,A(v(r).deployment.credentials.embed?`已配置`:`未配置`),1),t[23]||=y(`dt`,null,`OCR 凭据`,-1),y(`dd`,null,A(v(r).deployment.credentials.ocr?`已配置`:`未配置`),1),t[24]||=y(`dt`,null,`管理模式`,-1),y(`dd`,null,A(v(r).deployment.admin_access?.mode===`trusted_local`?`可信自用（免令牌）`:v(r).deployment.admin_access?.mode===`unavailable`?`配置无效`:v(r).deployment.credentials.admin?`令牌模式`:`未配置令牌`),1),t[25]||=y(`dt`,null,`独立手册令牌`,-1),y(`dd`,null,A(v(r).deployment.credentials.manual?`已配置`:`未配置`),1)])):(a(),b(v(we),{key:1,description:`当前后端未提供部署状态`})),g(Wt,{disabled:I.value||v(l)},null,8,[`disabled`]),v(r)?.deployment?.providers?.length?(a(),b(v(De),{key:2,class:`advanced`},{default:c(()=>[g(v(Oe),{name:`provider-budgets`,title:`数据源部署预算（修改环境后重启）`},{default:c(()=>[(a(!0),w(_,null,u(v(r).deployment.providers,e=>(a(),w(`section`,{key:e.name},[y(`h3`,null,A(e.name)+` · `+A(e.enabled?`启用`:`未启用`),1),y(`p`,tr,A(e.enabled_setting)+`；这些仅是安全的有界预算，不包括凭据或 URL 白名单。`,1),y(`dl`,nr,[(a(!0),w(_,null,u(e.budgets,e=>(a(),w(_,{key:e.key},[y(`dt`,null,[y(`code`,null,A(e.key),1)]),y(`dd`,null,A(e.value)+`（默认 `+A(e.default)+`，范围 `+A(e.lo)+`–`+A(e.hi)+`）`,1)],64))),128))])]))),128))]),_:1})]),_:1})):D(``,!0)]),_:1})]),_:1},8,[`value`])],512))}}),[[`__scopeId`,`data-v-0a2b5549`]]);export{rr as default};