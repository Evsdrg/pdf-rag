import{A as e,An as t,Bn as n,Cn as r,Dt as i,Ft as a,Gt as o,Jt as s,Ln as c,Lt as l,M as u,N as d,On as f,Pn as p,Pt as m,Qt as h,Rt as g,Sn as _,Tt as v,Un as y,Vn as b,Wn as x,_n as S,an as C,b as w,bn as T,bt as E,cn as D,dn as O,dt as k,fn as A,i as j,in as M,jn as N,kn as P,ln as F,mn as I,nn as L,on as R,rn as z,sn as B,t as V,ut as H,vn as U,wn as ee,xt as te,zn as W}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{b as G,c as K,m as q,p as J,u as Y,v as X,w as ne,x as Z,y as re}from"./Popover-gKShwUvW.js";import{l as ie,r as ae}from"./Select-kGhbjo9F.js";import{l as oe,n as se,p as ce,r as le,s as ue,t as de}from"./Spin-DW1UF5bf.js";import{t as fe}from"./InputNumber-BUHe-2k0.js";import{t as pe}from"./Space-BQHrr7zq.js";import{s as me}from"./index-CUgofuNH.js";import{G as he,H as ge,K as _e,T as ve,Y as ye,f as be,q as xe,t as Se}from"./api-BN0A-rzX.js";var Ce=c(!1);function we(){Ce.value=!0}function Te(){Ce.value=!1}var Q=0;function Ee(){return v&&(S(()=>{Q||(window.addEventListener(`compositionstart`,we),window.addEventListener(`compositionend`,Te)),Q++}),U(()=>{Q<=1?(window.removeEventListener(`compositionstart`,we),window.removeEventListener(`compositionend`,Te),Q=0):Q--})),Ce}var $=0,De=``,Oe=``,ke=``,Ae=``,je=c(`0px`);function Me(e){if(typeof document>`u`)return;let t=document.documentElement,n,r=!1,i=()=>{t.style.marginRight=De,t.style.overflow=Oe,t.style.overflowX=ke,t.style.overflowY=Ae,je.value=`0px`};T(()=>{n=f(e,e=>{if(e){if(!$){let e=window.innerWidth-t.offsetWidth;e>0&&(De=t.style.marginRight,t.style.marginRight=`${e}px`,je.value=`${e}px`),Oe=t.style.overflow,ke=t.style.overflowX,Ae=t.style.overflowY,t.style.overflow=`hidden`,t.style.overflowX=`hidden`,t.style.overflowY=`hidden`}r=!0,$++}else $--,$||i(),r=!1},{immediate:!0})}),U(()=>{n?.(),r&&=($--,$||i(),!1)})}var Ne=F({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let t=c(!!e.show),n=c(null),i=A(Z),a=0,o=``,l=null,u=c(!1),p=c(!1),m=L(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:h,mergedRtlRef:g}=k(e),_=d(`Drawer`,g,h),v=D,y=e=>{p.value=!0,a=m.value?e.clientY:e.clientX,o=document.body.style.cursor,document.body.style.cursor=m.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,E),document.body.addEventListener(`mouseleave`,v),document.body.addEventListener(`mouseup`,D)},b=()=>{l!==null&&(window.clearTimeout(l),l=null),p.value?u.value=!0:l=window.setTimeout(()=>{u.value=!0},300)},x=()=>{l!==null&&(window.clearTimeout(l),l=null),u.value=!1},{doUpdateHeight:S,doUpdateWidth:C}=i,w=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},T=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function E(t){if(p.value)if(m.value){let r=n.value?.offsetHeight||0,i=a-t.clientY;r+=e.placement===`bottom`?i:-i,r=T(r),S(r),a=t.clientY}else{let r=n.value?.offsetWidth||0,i=a-t.clientX;r+=e.placement===`right`?i:-i,r=w(r),C(r),a=t.clientX}}function D(){p.value&&(a=0,p.value=!1,document.body.style.cursor=o,document.body.removeEventListener(`mousemove`,E),document.body.removeEventListener(`mouseup`,D),document.body.removeEventListener(`mouseleave`,v))}P(()=>{e.show&&(t.value=!0)}),f(()=>e.show,e=>{e||D()}),U(()=>{D()});let O=L(()=>{let{show:t}=e,n=[[s,t]];return e.showMask||n.push([q,e.onClickoutside,void 0,{capture:!0}]),n});function j(){var n;t.value=!1,(n=e.onAfterLeave)==null||n.call(e)}return Me(L(()=>e.blockScroll&&t.value)),r(G,n),r(X,null),r(re,null),{bodyRef:n,rtlEnabled:_,mergedClsPrefix:i.mergedClsPrefixRef,isMounted:i.isMountedRef,mergedTheme:i.mergedThemeRef,displayed:t,transitionName:L(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:j,bodyDirectives:O,handleMousedownResizeTrigger:y,handleMouseenterResizeTrigger:b,handleMouseleaveResizeTrigger:x,isDragging:p,isHoverOnResizeTrigger:u}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?N(O(`div`,{role:`none`},O(K,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>O(o,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>N(O(`div`,I(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?O(`div`,{class:[`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`],onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger}):null,this.nativeScrollbar?O(`div`,{class:[`${t}-drawer-content-wrapper`,this.contentClass],style:this.contentStyle,role:`none`},e):O(ue,Object.assign({},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),e)]),this.bodyDirectives)})})),[[s,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:Pe,cubicBezierEaseOut:Fe}=u;function Ie({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[m(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Pe}`}),m(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Fe}`}),m(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),m(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),m(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),m(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}var{cubicBezierEaseIn:Le,cubicBezierEaseOut:Re}=u;function ze({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[m(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Le}`}),m(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Re}`}),m(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),m(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),m(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),m(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}var{cubicBezierEaseIn:Be,cubicBezierEaseOut:Ve}=u;function He({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[m(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Be}`}),m(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Ve}`}),m(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),m(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),m(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),m(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}var{cubicBezierEaseIn:Ue,cubicBezierEaseOut:We}=u;function Ge({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[m(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Ue}`}),m(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${We}`}),m(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),m(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),m(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),m(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}var Ke=m([a(`drawer`,`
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
 `,[He(),ze(),Ge(),Ie(),g(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),g(`native-scrollbar`,[a(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),l(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[g(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),a(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),a(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[g(`native-scrollbar`,[a(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),a(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),a(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),a(`drawer-header`,`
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
 `,[l(`main`,`
 flex: 1;
 `),l(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),a(`drawer-footer`,`
 display: flex;
 justify-content: flex-end;
 border-top: var(--n-footer-border-top);
 transition: border .3s var(--n-bezier);
 padding: var(--n-footer-padding);
 `)]),g(`right-placement`,`
 top: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-bottom-left-radius: var(--n-border-radius);
 `,[l(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 left: 0;
 transform: translateX(-1.5px);
 cursor: ew-resize;
 `)]),g(`left-placement`,`
 top: 0;
 bottom: 0;
 left: 0;
 border-top-right-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[l(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 right: 0;
 transform: translateX(1.5px);
 cursor: ew-resize;
 `)]),g(`top-placement`,`
 top: 0;
 left: 0;
 right: 0;
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[l(`resize-trigger`,`
 width: 100%;
 height: 3px;
 bottom: 0;
 left: 0;
 transform: translateY(1.5px);
 cursor: ns-resize;
 `)]),g(`bottom-placement`,`
 left: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-top-right-radius: var(--n-border-radius);
 `,[l(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),m(`body`,[m(`>`,[a(`drawer-container`,`
 position: fixed;
 `)])]),a(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[m(`> *`,`
 pointer-events: all;
 `)]),a(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[g(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),oe({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),qe=Object.assign(Object.assign({},e.props),{show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function}),Je=F({name:`Drawer`,inheritAttrs:!1,props:qe,setup(t){let{mergedClsPrefixRef:a,namespaceRef:o,inlineThemeDisabled:s}=k(t),l=i(),u=e(`Drawer`,`-drawer`,Ke,me,t,a),d=c(t.defaultWidth),f=c(t.defaultHeight),p=ne(n(t,`width`),d),m=ne(n(t,`height`),f),h=L(()=>{let{placement:e}=t;return e===`top`||e===`bottom`?``:ce(p.value)}),g=L(()=>{let{placement:e}=t;return e===`left`||e===`right`?``:ce(m.value)}),_=e=>{let{onUpdateWidth:n,"onUpdate:width":r}=t;n&&E(n,e),r&&E(r,e),d.value=e},v=e=>{let{onUpdateHeight:n,"onUpdate:width":r}=t;n&&E(n,e),r&&E(r,e),f.value=e},y=L(()=>[{width:h.value,height:g.value},t.drawerStyle||``]);function b(e){let{onMaskClick:n,maskClosable:r}=t;r&&w(!1),n&&n(e)}function x(e){b(e)}let S=Ee();function C(e){var n;(n=t.onEsc)==null||n.call(t),t.show&&t.closeOnEsc&&ie(e)&&(S.value||w(!1))}function w(e){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=t;r&&E(r,e),i&&E(i,e),n&&!e&&E(n,e)}r(Z,{isMountedRef:l,mergedThemeRef:u,mergedClsPrefixRef:a,doUpdateShow:w,doUpdateHeight:v,doUpdateWidth:_});let T=L(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:s,footerPadding:c,borderRadius:l,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=u.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":l,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":s,"--n-body-padding":d,"--n-footer-padding":c,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),D=s?H(`drawer`,void 0,T,t):void 0;return{mergedClsPrefix:a,namespace:o,mergedBodyStyle:y,handleOutsideClick:x,handleMaskClick:b,handleEsc:C,mergedTheme:u,cssVars:s?void 0:T,themeClass:D?.themeClass,onRender:D?.onRender,isMounted:l}},render(){let{mergedClsPrefix:e}=this;return O(Y,{to:this.to,show:this.show},{default:()=>{var t;return(t=this.onRender)==null||t.call(this),N(O(`div`,{class:[`${e}-drawer-container`,this.namespace,this.themeClass],style:this.cssVars,role:`none`},this.showMask?O(o,{name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?O(`div`,{"aria-hidden":!0,class:[`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`],onClick:this.handleMaskClick}):null}):null,O(Ne,Object.assign({},this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),this.$slots)),[[J,{zIndex:this.zIndex,enabled:this.show}]])}})}}),Ye=F({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=A(Z,null);e||te(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;function n(){t(!1)}return{handleCloseClick:n,mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:t,nativeScrollbar:n,mergedTheme:r,bodyClass:i,bodyStyle:a,bodyContentClass:o,bodyContentStyle:s,headerClass:c,headerStyle:l,footerClass:u,footerStyle:d,scrollbarProps:f,closable:p,$slots:m}=this;return O(`div`,{role:`none`,class:[`${t}-drawer-content`,n&&`${t}-drawer-content--native-scrollbar`]},m.header||e||p?O(`div`,{class:[`${t}-drawer-header`,c],style:l,role:`none`},O(`div`,{class:`${t}-drawer-header__main`,role:`heading`,"aria-level":`1`},m.header===void 0?e:m.header()),p&&O(w,{onClick:this.handleCloseClick,clsPrefix:t,class:`${t}-drawer-header__close`,absolute:!0})):null,n?O(`div`,{class:[`${t}-drawer-body`,i],style:a,role:`none`},O(`div`,{class:[`${t}-drawer-body-content-wrapper`,o],style:s,role:`none`},m)):O(ue,Object.assign({themeOverrides:r.peerOverrides.Scrollbar,theme:r.peers.Scrollbar},f,{class:`${t}-drawer-body`,contentClass:[`${t}-drawer-body-content-wrapper`,o],contentStyle:s}),m),m.footer?O(`div`,{class:[`${t}-drawer-footer`,u],style:d,role:`none`},m.footer()):null)}});function Xe(e){let t=W(e.page),n=W(null),r=W(!1),i=W(``),a=L(()=>n.value?.warnings.map(e=>e.message).join(`；`)),o=null;async function s(a=!1){let s=a?n.value?.next_cursor:``;if(!e.show||!e.file||t.value<1||a&&!s)return;o?.abort();let c=new AbortController;o=c,r.value=!0,i.value=``,a||(n.value=null);try{let r=await he(e.file,t.value,c.signal,s??``,e.expectedMd5);if(o!==c)return;n.value=a&&n.value?{...r,text:n.value.text+r.text}:r}catch(e){if(o!==c||c.signal.aborted)return;e instanceof Se&&e.status===409&&e.code===`SOURCE_CHANGED`?(n.value=null,i.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`):e.name!==`AbortError`&&(i.value=`读取失败:${e.message}`)}finally{o===c&&(r.value=!1,o=null)}}f(()=>[e.show,e.file,e.page,e.expectedMd5],(a,c,l)=>{t.value=e.page,n.value=null,i.value=``,e.show&&s(),l(()=>{o?.abort(),o=null,r.value=!1})},{immediate:!0});function c(e){let n=t.value+e;if(!(n<1))return t.value=n,s()}function l(e){if(!(!Number.isInteger(e)||e<1||n.value?.total_pages&&e>n.value.total_pages))return t.value=e,s()}function u(){o?.abort(),o=null,n.value=null,r.value=!1,i.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`}return{current:t,content:n,loading:r,err:i,warning:a,turn:c,go:l,invalidateSource:u,readMore:()=>s(!0)}}var Ze={key:2,class:`page-warning`,role:`status`},Qe={key:3,class:`page-warning`,role:`alert`},$e={key:0,class:`page-text`},et={class:`advanced`},tt={key:0,class:`page-warning`,role:`alert`},nt={key:0},rt={key:1,class:`batch`},it={key:0},at={class:`note`},ot={class:`page-text`},st={key:0},ct=[`src`,`alt`],lt=V(F({__name:`PageDrawer`,props:{show:{type:Boolean},file:{default:``},page:{default:1},expectedMd5:{},width:{default:740},ocrLabel:{default:`OCR 识别`}},emits:[`update:show`],setup(e,{emit:n}){let r=e,i=n,a=L({get:()=>r.show,set:e=>i(`update:show`,e)}),{current:o,content:s,loading:l,err:u,warning:d,turn:m,go:g,invalidateSource:v,readMore:S}=Xe(r),w=c(r.page),T=c(``),E=c(``),O=c(``),k=W(),A=W(),N=c(``),P=c(``),F=W(),I=c(!1),V=c(``),H,U=L(()=>s.value?.page_basis===`h1_section`||be(r.file)===`md`?`节`:`页`),te=L(()=>be(r.file)===`pdf`);function G(){P.value&&URL.revokeObjectURL(P.value),P.value=``,F.value=void 0}function K(){H?.abort(),H=void 0,I.value=!1,V.value=``,k.value=A.value=void 0,N.value=``,G()}f(()=>[r.show,r.file,r.page,r.expectedMd5],K),f(o,e=>{w.value=e,G(),H?.abort(),H=void 0,I.value=!1}),f(u,e=>{e.includes(`源文件已变更`)&&K()}),p(K);async function q(e){if(!r.show||!r.file)return;H?.abort();let t=new AbortController;H=t,V.value=``,I.value=!0;try{let n=await e(t.signal);H===t&&!t.signal.aborted&&n()}catch(e){if(H!==t||t.signal.aborted)return;e instanceof Se&&e.code===`SOURCE_CHANGED`?(K(),v()):e instanceof Se&&[`STALE_CURSOR`,`INVALID_CURSOR`].includes(e.code??``)?(k.value=A.value=void 0,V.value=`原件或读取条件发生变化，已清除旧批次。请重新请求目录或文本。`):V.value=e.message}finally{H===t&&(I.value=!1,H=void 0)}}function J(e=``){return e||(k.value=void 0),q(async t=>{let n=await ve(r.file,e,r.expectedMd5,t);return()=>{k.value=n}})}function Y(e=``){let t=e?E.value:T.value.trim();if(!t){V.value=`请输入页码/节号，如 1,3-5`;return}return e||(A.value=void 0,N.value=``,E.value=t),q(async n=>{let i=await _e(r.file,t,e,r.expectedMd5,n);return()=>{A.value=i}})}function X(e,t=``){return t||(A.value=void 0,N.value=e),q(async n=>{let i=await xe(r.file,e,t,r.expectedMd5,n);return()=>{A.value=i}})}function ne(){let e=A.value?.next_cursor;e&&(N.value?X(N.value,e):Y(e))}function Z(){return G(),q(async e=>{let t;if(O.value.trim()){let e=O.value.split(`,`).map(e=>e.trim()?Number(e):NaN);if(e.length!==4||e.some(e=>!Number.isFinite(e)))throw Error(`裁剪坐标格式为 x0,y0,x1,y1；坐标范围由服务端校验`);t=e}let n=await ye(r.file,o.value,t,r.expectedMd5,e);return()=>{F.value=n.metadata,P.value=URL.createObjectURL(n.blob)}})}return(n,r)=>(_(),M(b(Je),{show:a.value,"onUpdate:show":r[9]||=e=>a.value=e,width:`min(${e.width}px, 100vw)`,placement:`right`},{default:t(()=>[e.file?(_(),M(b(Ye),{key:0,closable:``,title:`${e.file} 第${b(o)}${U.value}`},{default:t(()=>[D(b(pe),{class:`page-nav`,align:`center`,wrap:``},{default:t(()=>[D(b(j),{size:`small`,disabled:b(o)<=1,loading:b(l),onClick:r[0]||=e=>b(m)(-1)},{default:t(()=>[B(`上一`+x(U.value),1)]),_:1},8,[`disabled`,`loading`]),z(`span`,null,[B(`第 `+x(b(o))+` `+x(U.value),1),b(s)?.total_pages?(_(),R(h,{key:0},[B(` / `+x(b(s).total_pages),1)],64)):C(``,!0)]),D(b(j),{size:`small`,disabled:b(l)||!!b(s)?.total_pages&&b(o)>=b(s).total_pages,loading:b(l),onClick:r[1]||=e=>b(m)(1)},{default:t(()=>[B(`下一`+x(U.value),1)]),_:1},8,[`disabled`,`loading`]),D(b(fe),{value:w.value,"onUpdate:value":r[2]||=e=>w.value=e,min:1,max:b(s)?.total_pages||1e6,size:`small`,style:{width:`100px`},"aria-label":`跳转页/节`},null,8,[`value`,`max`]),D(b(j),{size:`small`,disabled:b(l)||w.value==null,onClick:r[3]||=e=>w.value!=null&&b(g)(w.value)},{default:t(()=>[...r[10]||=[B(`跳转`,-1)]]),_:1},8,[`disabled`]),b(s)?.ocr?(_(),M(b(le),{key:0,size:`small`,type:`warning`},{default:t(()=>[B(x(e.ocrLabel),1)]),_:1})):C(``,!0),D(b(j),{size:`small`,tag:`a`,href:b(ge)(e.file,b(o)),target:`_blank`,rel:`noopener`},{default:t(()=>[...r[11]||=[B(`打开当前原件（不核验版本）`,-1)]]),_:1},8,[`href`])]),_:1}),e.expectedMd5&&b(s)?.source_md5?(_(),M(b(se),{key:0,type:`success`},{default:t(()=>[...r[12]||=[B(`原件与该索引摘要匹配；并非参数正确性保证。`,-1)]]),_:1})):(_(),M(b(se),{key:1,type:`info`},{default:t(()=>[...r[13]||=[B(`未取得原件摘要核验结果；不能将当前原件与历史索引版本视为一致。`,-1)]]),_:1})),b(d)?(_(),R(`p`,Ze,x(b(d)),1)):C(``,!0),b(u)?(_(),R(`p`,Qe,x(b(u)),1)):C(``,!0),D(b(de),{show:b(l)},{default:t(()=>[!b(u)&&b(s)?(_(),R(`pre`,$e,x(b(s).text||`(空)`),1)):C(``,!0)]),_:1},8,[`show`]),b(s)?.next_cursor?(_(),M(b(j),{key:4,size:`small`,loading:b(l),onClick:b(S)},{default:t(()=>[B(`继续读取本`+x(U.value),1)]),_:1},8,[`loading`,`onClick`])):C(``,!0),z(`section`,et,[r[22]||=z(`h3`,null,`文档导航与回读`,-1),r[23]||=z(`p`,{class:`note`},`批量页/节及章节读取可能触发已配置的 OCR；目录、页图单独请求，不会自动调用向量模型。`,-1),D(b(pe),{wrap:``,align:`center`},{default:t(()=>[D(b(j),{size:`small`,loading:I.value,onClick:r[4]||=e=>J()},{default:t(()=>[...r[14]||=[B(`获取目录`,-1)]]),_:1},8,[`loading`]),D(b(ae),{value:T.value,"onUpdate:value":r[5]||=e=>T.value=e,"aria-label":`批量页码或节号`,placeholder:`1,3-5`,style:{width:`160px`}},null,8,[`value`]),D(b(j),{size:`small`,loading:I.value,onClick:r[6]||=e=>Y()},{default:t(()=>[...r[15]||=[B(`批量读取`,-1)]]),_:1},8,[`loading`])]),_:1}),V.value?(_(),R(`p`,tt,x(V.value),1)):C(``,!0),D(b(de),{show:I.value},{default:t(()=>[k.value?(_(),R(`div`,nt,[z(`p`,null,x(k.value.note||`本批 ${k.value.count} / 共 ${k.value.total} 个目录项`),1),(_(!0),R(h,null,ee(k.value.outline,e=>(_(),R(`div`,{key:e.section_id,class:`entry`},[z(`span`,{style:y({paddingLeft:Math.min(e.level-1,5)*10+`px`})},x(e.title)+` · `+x(U.value)+` `+x(e.page),5),D(b(j),{size:`tiny`,onClick:t=>b(g)(e.page)},{default:t(()=>[...r[16]||=[B(`跳转`,-1)]]),_:1},8,[`onClick`]),D(b(j),{size:`tiny`,onClick:t=>X(e.section_id)},{default:t(()=>[...r[17]||=[B(`读章节`,-1)]]),_:1},8,[`onClick`])]))),128)),k.value.next_cursor?(_(),M(b(j),{key:0,size:`small`,onClick:r[7]||=e=>J(k.value.next_cursor||``)},{default:t(()=>[...r[18]||=[B(`下一批目录`,-1)]]),_:1})):C(``,!0)])):C(``,!0),A.value?(_(),R(`div`,rt,[`title`in A.value?(_(),R(`p`,it,x(A.value.title)+`（`+x(A.value.section_basis===`bookmark_pages`?`书签页范围，共享页可能重复`:`标题范围`)+`）`,1)):C(``,!0),(_(!0),R(h,null,ee(A.value.pages,(e,n)=>(_(),R(`div`,{key:n},[z(`h4`,null,x(A.value.page_basis===`physical`?`页`:`节`)+` `+x(e.page),1),`error`in e?(_(),M(b(se),{key:0,type:`warning`},{default:t(()=>[B(x(e.error.message),1)]),_:2},1024)):(_(),R(h,{key:1},[z(`p`,at,`偏移 `+x(e.start_offset)+`–`+x(e.end_offset)+x(e.truncated?` · 截断`:``)+x(e.ocr?` · OCR`:``),1),z(`pre`,ot,x(e.text),1),(_(!0),R(h,null,ee(e.warnings,e=>(_(),R(`p`,{key:e.code,class:`page-warning`},x(e.message),1))),128))],64))]))),128)),A.value.next_cursor?(_(),M(b(j),{key:1,size:`small`,onClick:ne},{default:t(()=>[...r[19]||=[B(`下一批文本（替换当前批）`,-1)]]),_:1})):C(``,!0)])):C(``,!0)]),_:1},8,[`show`]),te.value?(_(),R(h,{key:1},[r[21]||=z(`h3`,null,`PDF 物理页图`,-1),D(b(pe),{wrap:``,align:`center`},{default:t(()=>[D(b(ae),{value:O.value,"onUpdate:value":r[8]||=e=>O.value=e,"aria-label":`归一化裁剪坐标`,placeholder:`可选 x0,y0,x1,y1（0–1）`,style:{width:`210px`}},null,8,[`value`]),D(b(j),{size:`small`,loading:I.value,onClick:Z},{default:t(()=>[...r[20]||=[B(`渲染当前页`,-1)]]),_:1},8,[`loading`])]),_:1}),F.value?(_(),R(`p`,st,x(F.value.width)+` × `+x(F.value.height)+` · 区域 `+x(F.value.clip.join(`, `)),1)):C(``,!0),P.value?(_(),R(`img`,{key:1,src:P.value,alt:`PDF 第 ${b(o)} 页渲染图`,class:`page-image`},null,8,ct)):C(``,!0)],64)):C(``,!0)])]),_:1},8,[`title`])):C(``,!0)]),_:1},8,[`show`,`width`]))}}),[[`__scopeId`,`data-v-0c913188`]]);export{lt as t};