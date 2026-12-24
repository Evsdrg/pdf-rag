import{$ as e,A as t,C as n,Ct as r,E as i,F as a,G as o,I as s,J as c,K as l,L as u,S as d,Y as f,_ as p,a as m,ct as h,d as g,f as _,g as v,it as y,m as b,nt as x,ot as S,p as C,t as w,u as T,wt as E,y as D}from"./_plugin-vue_export-helper-gihqKkHL.js";import{A as O,Ct as k,Gt as A,Jt as j,Kt as M,M as N,N as P,St as F,Yt as I,an as L,b as R,d as z,dt as B,g as V,jt as H,nn as U,r as W,ut as G}from"./light-B19rYdUI.js";import{_ as K,c as q,f as J,g as Y,l as X,o as Z,p as Q,s as ee}from"./light-BgQbPf7W.js";import{n as $}from"./get-slot-CXdiXisf.js";import{n as te,r as ne,t as re}from"./Spin-CvwGrDM5.js";import{r as ie}from"./Select-BKz_ti4l.js";import{t as ae}from"./format-length-CJHG8KFQ.js";import{t as oe}from"./InputNumber-kTEtbpB4.js";import{t as se}from"./Space-BIdVQ4rL.js";import{B as ce,L as le,l as ue,z as de}from"./index-BY7ZsaLa.js";import{D as fe,J as pe,W as me,Y as he,Z as ge,p as _e,q as ve,t as ye}from"./api-Bxs6mn7x.js";var be=D({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let r=x(!!e.show),i=x(null),a=n(K),c=0,u=``,d=null,f=x(!1),p=x(!1),m=T(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:h,mergedRtlRef:g}=B(e),_=P(`Drawer`,g,h),v=k,y=e=>{p.value=!0,c=m.value?e.clientY:e.clientX,u=document.body.style.cursor,document.body.style.cursor=m.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,O),document.body.addEventListener(`mouseleave`,v),document.body.addEventListener(`mouseup`,k)},b=()=>{d!==null&&(window.clearTimeout(d),d=null),p.value?f.value=!0:d=window.setTimeout(()=>{f.value=!0},300)},S=()=>{d!==null&&(window.clearTimeout(d),d=null),f.value=!1},{doUpdateHeight:C,doUpdateWidth:w}=a,E=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},D=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function O(t){if(p.value)if(m.value){let n=i.value?.offsetHeight||0,r=c-t.clientY;n+=e.placement===`bottom`?r:-r,n=D(n),C(n),c=t.clientY}else{let n=i.value?.offsetWidth||0,r=c-t.clientX;n+=e.placement===`right`?r:-r,n=E(n),w(n),c=t.clientX}}function k(){p.value&&(c=0,p.value=!1,document.body.style.cursor=u,document.body.removeEventListener(`mousemove`,O),document.body.removeEventListener(`mouseup`,k),document.body.removeEventListener(`mouseleave`,v))}l(()=>{e.show&&(r.value=!0)}),o(()=>e.show,e=>{e||k()}),t(()=>{k()});let A=T(()=>{let{show:t}=e,n=[[L,t]];return e.showMask||n.push([X,e.onClickoutside,void 0,{capture:!0}]),n});function j(){var t;r.value=!1,(t=e.onAfterLeave)==null||t.call(e)}return de(T(()=>e.blockScroll&&r.value)),s(Y,i),s(J,null),s(Q,null),{bodyRef:i,rtlEnabled:_,mergedClsPrefix:a.mergedClsPrefixRef,isMounted:a.isMountedRef,mergedTheme:a.mergedThemeRef,displayed:r,transitionName:T(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:j,bodyDirectives:A,handleMousedownResizeTrigger:y,handleMouseenterResizeTrigger:b,handleMouseleaveResizeTrigger:S,isDragging:p,isHoverOnResizeTrigger:f}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?f(d(`div`,{role:`none`},d(Z,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>d(U,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>f(d(`div`,i(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?d(`div`,{class:[`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`],onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger}):null,this.nativeScrollbar?d(`div`,{class:[`${t}-drawer-content-wrapper`,this.contentClass],style:this.contentStyle,role:`none`},e):d(z,Object.assign({},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),e)]),this.bodyDirectives)})})),[[L,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:xe,cubicBezierEaseOut:Se}=N;function Ce({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${xe}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Se}`}),A(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}var{cubicBezierEaseIn:we,cubicBezierEaseOut:Te}=N;function Ee({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${we}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Te}`}),A(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}var{cubicBezierEaseIn:De,cubicBezierEaseOut:Oe}=N;function ke({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${De}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Oe}`}),A(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}var{cubicBezierEaseIn:Ae,cubicBezierEaseOut:je}=N;function Me({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Ae}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${je}`}),A(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}var Ne=A([M(`drawer`,`
 word-break: break-word;
 line-height: var(--n-line-height);
 position: absolute;
 pointer-events: all;
 box-shadow: var(--n-box-shadow);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 background-color: var(--n-color);
 color: var(--n-text-color);
 box-sizing: border-box;
 `,[ke(),Ee(),Me(),Ce(),I(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),I(`native-scrollbar`,[M(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),j(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[I(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),M(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),M(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[I(`native-scrollbar`,[M(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),M(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),M(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),M(`drawer-header`,`
 font-weight: var(--n-title-font-weight);
 line-height: 1;
 font-size: var(--n-title-font-size);
 color: var(--n-title-text-color);
 padding: var(--n-header-padding);
 transition: border .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-divider-color);
 border-bottom: var(--n-header-border-bottom);
 display: flex;
 justify-content: space-between;
 align-items: center;
 `,[j(`main`,`
 flex: 1;
 `),j(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),M(`drawer-footer`,`
 display: flex;
 justify-content: flex-end;
 border-top: var(--n-footer-border-top);
 transition: border .3s var(--n-bezier);
 padding: var(--n-footer-padding);
 `)]),I(`right-placement`,`
 top: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-bottom-left-radius: var(--n-border-radius);
 `,[j(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 left: 0;
 transform: translateX(-1.5px);
 cursor: ew-resize;
 `)]),I(`left-placement`,`
 top: 0;
 bottom: 0;
 left: 0;
 border-top-right-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[j(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 right: 0;
 transform: translateX(1.5px);
 cursor: ew-resize;
 `)]),I(`top-placement`,`
 top: 0;
 left: 0;
 right: 0;
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[j(`resize-trigger`,`
 width: 100%;
 height: 3px;
 bottom: 0;
 left: 0;
 transform: translateY(1.5px);
 cursor: ns-resize;
 `)]),I(`bottom-placement`,`
 left: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-top-right-radius: var(--n-border-radius);
 `,[j(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),A(`body`,[A(`>`,[M(`drawer-container`,`
 position: fixed;
 `)])]),M(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[A(`> *`,`
 pointer-events: all;
 `)]),M(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[I(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),V({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),Pe=Object.assign(Object.assign({},O.props),{show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function}),Fe=D({name:`Drawer`,inheritAttrs:!1,props:Pe,setup(e){let{mergedClsPrefixRef:t,namespaceRef:n,inlineThemeDisabled:r}=B(e),i=H(),a=O(`Drawer`,`-drawer`,Ne,ue,e,t),o=x(e.defaultWidth),c=x(e.defaultHeight),l=$(S(e,`width`),o),u=$(S(e,`height`),c),d=T(()=>{let{placement:t}=e;return t===`top`||t===`bottom`?``:ae(l.value)}),f=T(()=>{let{placement:t}=e;return t===`left`||t===`right`?``:ae(u.value)}),p=t=>{let{onUpdateWidth:n,"onUpdate:width":r}=e;n&&F(n,t),r&&F(r,t),o.value=t},m=t=>{let{onUpdateHeight:n,"onUpdate:width":r}=e;n&&F(n,t),r&&F(r,t),c.value=t},h=T(()=>[{width:d.value,height:f.value},e.drawerStyle||``]);function g(t){let{onMaskClick:n,maskClosable:r}=e;r&&b(!1),n&&n(t)}function _(e){g(e)}let v=ce();function y(t){var n;(n=e.onEsc)==null||n.call(e),e.show&&e.closeOnEsc&&le(t)&&(v.value||b(!1))}function b(t){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=e;r&&F(r,t),i&&F(i,t),n&&!t&&F(n,t)}s(K,{isMountedRef:i,mergedThemeRef:a,mergedClsPrefixRef:t,doUpdateShow:b,doUpdateHeight:m,doUpdateWidth:p});let C=T(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:o,lineHeight:s,headerPadding:c,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=a.value;return{"--n-line-height":s,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":o,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":c,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),w=r?G(`drawer`,void 0,C,e):void 0;return{mergedClsPrefix:t,namespace:n,mergedBodyStyle:h,handleOutsideClick:_,handleMaskClick:g,handleEsc:y,mergedTheme:a,cssVars:r?void 0:C,themeClass:w?.themeClass,onRender:w?.onRender,isMounted:i}},render(){let{mergedClsPrefix:e}=this;return d(ee,{to:this.to,show:this.show},{default:()=>{var t;return(t=this.onRender)==null||t.call(this),f(d(`div`,{class:[`${e}-drawer-container`,this.namespace,this.themeClass],style:this.cssVars,role:`none`},this.showMask?d(U,{name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?d(`div`,{"aria-hidden":!0,class:[`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`],onClick:this.handleMaskClick}):null}):null,d(be,Object.assign({},this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),this.$slots)),[[q,{zIndex:this.zIndex,enabled:this.show}]])}})}}),Ie=D({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=n(K,null);e||k(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;function r(){t(!1)}return{handleCloseClick:r,mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:t,nativeScrollbar:n,mergedTheme:r,bodyClass:i,bodyStyle:a,bodyContentClass:o,bodyContentStyle:s,headerClass:c,headerStyle:l,footerClass:u,footerStyle:f,scrollbarProps:p,closable:m,$slots:h}=this;return d(`div`,{role:`none`,class:[`${t}-drawer-content`,n&&`${t}-drawer-content--native-scrollbar`]},h.header||e||m?d(`div`,{class:[`${t}-drawer-header`,c],style:l,role:`none`},d(`div`,{class:`${t}-drawer-header__main`,role:`heading`,"aria-level":`1`},h.header===void 0?e:h.header()),m&&d(R,{onClick:this.handleCloseClick,clsPrefix:t,class:`${t}-drawer-header__close`,absolute:!0})):null,n?d(`div`,{class:[`${t}-drawer-body`,i],style:a,role:`none`},d(`div`,{class:[`${t}-drawer-body-content-wrapper`,o],style:s,role:`none`},h)):d(z,Object.assign({themeOverrides:r.peerOverrides.Scrollbar,theme:r.peers.Scrollbar},p,{class:`${t}-drawer-body`,contentClass:[`${t}-drawer-body-content-wrapper`,o],contentStyle:s}),h),h.footer?d(`div`,{class:[`${t}-drawer-footer`,u],style:f,role:`none`},h.footer()):null)}});function Le(e){let t=y(e.page),n=y(null),r=y(!1),i=y(``),a=T(()=>n.value?.warnings.map(e=>e.message).join(`；`)),s=null;async function c(a=!1){let o=a?n.value?.next_cursor:``;if(!e.show||!e.file||t.value<1||a&&!o)return;s?.abort();let c=new AbortController;s=c,r.value=!0,i.value=``,a||(n.value=null);try{let r=await ve(e.file,t.value,c.signal,o??``,e.expectedMd5);if(s!==c)return;n.value=a&&n.value?{...r,text:n.value.text+r.text}:r}catch(e){if(s!==c||c.signal.aborted)return;e instanceof ye&&e.status===409&&e.code===`SOURCE_CHANGED`?(n.value=null,i.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`):e.name!==`AbortError`&&(i.value=`读取失败:${e.message}`)}finally{s===c&&(r.value=!1,s=null)}}o(()=>[e.show,e.file,e.page,e.expectedMd5],(a,o,l)=>{t.value=e.page,n.value=null,i.value=``,e.show&&c(),l(()=>{s?.abort(),s=null,r.value=!1})},{immediate:!0});function l(e){let n=t.value+e;if(!(n<1))return t.value=n,c()}function u(e){if(!(!Number.isInteger(e)||e<1||n.value?.total_pages&&e>n.value.total_pages))return t.value=e,c()}function d(){s?.abort(),s=null,n.value=null,r.value=!1,i.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`}return{current:t,content:n,loading:r,err:i,warning:a,turn:l,go:u,invalidateSource:d,readMore:()=>c(!0)}}var Re={key:2,class:`page-warning`,role:`status`},ze={key:3,class:`page-warning`,role:`alert`},Be={key:0,class:`page-text`},Ve={class:`advanced`},He={key:0,class:`page-warning`,role:`alert`},Ue={key:0},We={key:1,class:`batch`},Ge={key:0},Ke={class:`note`},qe={class:`page-text`},Je={key:0},Ye=[`src`,`alt`],Xe=w(D({__name:`PageDrawer`,props:{show:{type:Boolean},file:{default:``},page:{default:1},expectedMd5:{},width:{default:740},ocrLabel:{default:`OCR 识别`}},emits:[`update:show`],setup(t,{emit:n}){let i=t,s=n,l=T({get:()=>i.show,set:e=>s(`update:show`,e)}),{current:d,content:f,loading:S,err:w,warning:D,turn:O,go:k,invalidateSource:A,readMore:j}=Le(i),M=x(i.page),N=x(``),P=x(``),F=x(``),I=y(),L=y(),R=x(``),z=x(``),B=y(),V=x(!1),H=x(``),U,G=T(()=>f.value?.page_basis===`h1_section`||_e(i.file)===`md`?`节`:`页`),K=T(()=>_e(i.file)===`pdf`);function q(){z.value&&URL.revokeObjectURL(z.value),z.value=``,B.value=void 0}function J(){U?.abort(),U=void 0,V.value=!1,H.value=``,I.value=L.value=void 0,R.value=``,q()}o(()=>[i.show,i.file,i.page,i.expectedMd5],J),o(d,e=>{M.value=e,q(),U?.abort(),U=void 0,V.value=!1}),o(w,e=>{e.includes(`源文件已变更`)&&J()}),e(J);async function Y(e){if(!i.show||!i.file)return;U?.abort();let t=new AbortController;U=t,H.value=``,V.value=!0;try{let n=await e(t.signal);U===t&&!t.signal.aborted&&n()}catch(e){if(U!==t||t.signal.aborted)return;e instanceof ye&&e.code===`SOURCE_CHANGED`?(J(),A()):e instanceof ye&&[`STALE_CURSOR`,`INVALID_CURSOR`].includes(e.code??``)?(I.value=L.value=void 0,H.value=`原件或读取条件发生变化，已清除旧批次。请重新请求目录或文本。`):H.value=e.message}finally{U===t&&(V.value=!1,U=void 0)}}function X(e=``){return e||(I.value=void 0),Y(async t=>{let n=await fe(i.file,e,i.expectedMd5,t);return()=>{I.value=n}})}function Z(e=``){let t=e?P.value:N.value.trim();if(!t){H.value=`请输入页码/节号，如 1,3-5`;return}return e||(L.value=void 0,R.value=``,P.value=t),Y(async n=>{let r=await pe(i.file,t,e,i.expectedMd5,n);return()=>{L.value=r}})}function Q(e,t=``){return t||(L.value=void 0,R.value=e),Y(async n=>{let r=await he(i.file,e,t,i.expectedMd5,n);return()=>{L.value=r}})}function ee(){let e=L.value?.next_cursor;e&&(R.value?Q(R.value,e):Z(e))}function $(){return q(),Y(async e=>{let t;if(F.value.trim()){let e=F.value.split(`,`).map(e=>e.trim()?Number(e):NaN);if(e.length!==4||e.some(e=>!Number.isFinite(e)))throw Error(`裁剪坐标格式为 x0,y0,x1,y1；坐标范围由服务端校验`);t=e}let n=await ge(i.file,d.value,t,i.expectedMd5,e);return()=>{B.value=n.metadata,z.value=URL.createObjectURL(n.blob)}})}return(e,n)=>(a(),_(h(Fe),{show:l.value,"onUpdate:show":n[9]||=e=>l.value=e,width:`min(${t.width}px, 100vw)`,placement:`right`},{default:c(()=>[t.file?(a(),_(h(Ie),{key:0,closable:``,title:`${t.file} 第${h(d)}${G.value}`},{default:c(()=>[p(h(se),{class:`page-nav`,align:`center`,wrap:``},{default:c(()=>[p(h(W),{size:`small`,disabled:h(d)<=1,loading:h(S),onClick:n[0]||=e=>h(O)(-1)},{default:c(()=>[v(`上一`+E(G.value),1)]),_:1},8,[`disabled`,`loading`]),g(`span`,null,[v(`第 `+E(h(d))+` `+E(G.value),1),h(f)?.total_pages?(a(),b(m,{key:0},[v(` / `+E(h(f).total_pages),1)],64)):C(``,!0)]),p(h(W),{size:`small`,disabled:h(S)||!!h(f)?.total_pages&&h(d)>=h(f).total_pages,loading:h(S),onClick:n[1]||=e=>h(O)(1)},{default:c(()=>[v(`下一`+E(G.value),1)]),_:1},8,[`disabled`,`loading`]),p(h(oe),{value:M.value,"onUpdate:value":n[2]||=e=>M.value=e,min:1,max:h(f)?.total_pages||1e6,size:`small`,style:{width:`100px`},"input-props":{"aria-label":`跳转页/节`}},null,8,[`value`,`max`]),p(h(W),{size:`small`,disabled:h(S)||M.value==null,onClick:n[3]||=e=>M.value!=null&&h(k)(M.value)},{default:c(()=>[...n[10]||=[v(`跳转`,-1)]]),_:1},8,[`disabled`]),h(f)?.ocr?(a(),_(h(ne),{key:0,size:`small`,type:`warning`},{default:c(()=>[v(E(t.ocrLabel),1)]),_:1})):C(``,!0),p(h(W),{size:`small`,tag:`a`,href:h(me)(t.file,h(d)),target:`_blank`,rel:`noopener`},{default:c(()=>[...n[11]||=[v(`打开当前原件（不核验版本）`,-1)]]),_:1},8,[`href`])]),_:1}),t.expectedMd5&&h(f)?.source_md5?(a(),_(h(te),{key:0,type:`success`},{default:c(()=>[...n[12]||=[v(`原件与该索引摘要匹配；并非参数正确性保证。`,-1)]]),_:1})):(a(),_(h(te),{key:1,type:`info`},{default:c(()=>[...n[13]||=[v(`未取得原件摘要核验结果；不能将当前原件与历史索引版本视为一致。`,-1)]]),_:1})),h(D)?(a(),b(`p`,Re,E(h(D)),1)):C(``,!0),h(w)?(a(),b(`p`,ze,E(h(w)),1)):C(``,!0),p(h(re),{show:h(S)},{default:c(()=>[!h(w)&&h(f)?(a(),b(`pre`,Be,E(h(f).text||`(空)`),1)):C(``,!0)]),_:1},8,[`show`]),h(f)?.next_cursor?(a(),_(h(W),{key:4,size:`small`,loading:h(S),onClick:h(j)},{default:c(()=>[v(`继续读取本`+E(G.value),1)]),_:1},8,[`loading`,`onClick`])):C(``,!0),g(`section`,Ve,[n[22]||=g(`h3`,null,`文档导航与回读`,-1),n[23]||=g(`p`,{class:`note`},`批量页/节及章节读取可能触发已配置的 OCR；目录、页图单独请求，不会自动调用向量模型。`,-1),p(h(se),{wrap:``,align:`center`},{default:c(()=>[p(h(W),{size:`small`,loading:V.value,onClick:n[4]||=e=>X()},{default:c(()=>[...n[14]||=[v(`获取目录`,-1)]]),_:1},8,[`loading`]),p(h(ie),{value:N.value,"onUpdate:value":n[5]||=e=>N.value=e,"input-props":{"aria-label":`批量页码或节号`},placeholder:`1,3-5`,style:{width:`160px`}},null,8,[`value`]),p(h(W),{size:`small`,loading:V.value,onClick:n[6]||=e=>Z()},{default:c(()=>[...n[15]||=[v(`批量读取`,-1)]]),_:1},8,[`loading`])]),_:1}),H.value?(a(),b(`p`,He,E(H.value),1)):C(``,!0),p(h(re),{show:V.value},{default:c(()=>[I.value?(a(),b(`div`,Ue,[g(`p`,null,E(I.value.note||`本批 ${I.value.count} / 共 ${I.value.total} 个目录项`),1),(a(!0),b(m,null,u(I.value.outline,e=>(a(),b(`div`,{key:e.section_id,class:`entry`},[g(`span`,{style:r({paddingLeft:Math.min(e.level-1,5)*10+`px`})},E(e.title)+` · `+E(G.value)+` `+E(e.page),5),p(h(W),{size:`tiny`,onClick:t=>h(k)(e.page)},{default:c(()=>[...n[16]||=[v(`跳转`,-1)]]),_:1},8,[`onClick`]),p(h(W),{size:`tiny`,onClick:t=>Q(e.section_id)},{default:c(()=>[...n[17]||=[v(`读章节`,-1)]]),_:1},8,[`onClick`])]))),128)),I.value.next_cursor?(a(),_(h(W),{key:0,size:`small`,onClick:n[7]||=e=>X(I.value.next_cursor||``)},{default:c(()=>[...n[18]||=[v(`下一批目录`,-1)]]),_:1})):C(``,!0)])):C(``,!0),L.value?(a(),b(`div`,We,[`title`in L.value?(a(),b(`p`,Ge,E(L.value.title)+`（`+E(L.value.section_basis===`bookmark_pages`?`书签页范围，共享页可能重复`:`标题范围`)+`）`,1)):C(``,!0),(a(!0),b(m,null,u(L.value.pages,(e,t)=>(a(),b(`div`,{key:t},[g(`h4`,null,E(L.value.page_basis===`physical`?`页`:`节`)+` `+E(e.page),1),`error`in e?(a(),_(h(te),{key:0,type:`warning`},{default:c(()=>[v(E(e.error.message),1)]),_:2},1024)):(a(),b(m,{key:1},[g(`p`,Ke,`偏移 `+E(e.start_offset)+`–`+E(e.end_offset)+E(e.truncated?` · 截断`:``)+E(e.ocr?` · OCR`:``),1),g(`pre`,qe,E(e.text),1),(a(!0),b(m,null,u(e.warnings,e=>(a(),b(`p`,{key:e.code,class:`page-warning`},E(e.message),1))),128))],64))]))),128)),L.value.next_cursor?(a(),_(h(W),{key:1,size:`small`,onClick:ee},{default:c(()=>[...n[19]||=[v(`下一批文本（替换当前批）`,-1)]]),_:1})):C(``,!0)])):C(``,!0)]),_:1},8,[`show`]),K.value?(a(),b(m,{key:1},[n[21]||=g(`h3`,null,`PDF 物理页图`,-1),p(h(se),{wrap:``,align:`center`},{default:c(()=>[p(h(ie),{value:F.value,"onUpdate:value":n[8]||=e=>F.value=e,"input-props":{"aria-label":`归一化裁剪坐标`},placeholder:`可选 x0,y0,x1,y1（0–1）`,style:{width:`210px`}},null,8,[`value`]),p(h(W),{size:`small`,loading:V.value,onClick:$},{default:c(()=>[...n[20]||=[v(`渲染当前页`,-1)]]),_:1},8,[`loading`])]),_:1}),B.value?(a(),b(`p`,Je,E(B.value.width)+` × `+E(B.value.height)+` · 区域 `+E(B.value.clip.join(`, `)),1)):C(``,!0),z.value?(a(),b(`img`,{key:1,src:z.value,alt:`PDF 第 ${h(d)} 页渲染图`,class:`page-image`},null,8,Ye)):C(``,!0)],64)):C(``,!0)])]),_:1},8,[`title`])):C(``,!0)]),_:1},8,[`show`,`width`]))}}),[[`__scopeId`,`data-v-64219e74`]]);export{Xe as t};