import{$ as e,$n as t,B as n,Bn as r,C as i,Cn as a,Dn as o,En as s,Et as c,Jn as l,Jt as u,Kn as d,Kt as f,Ln as p,M as m,Mn as h,Rn as g,Tt as _,Xn as v,Yn as y,Yt as b,_n as x,_t as S,bn as C,bt as w,dn as T,dt as E,et as D,fn as O,ft as k,gn as A,hn as j,in as ee,j as M,jn as N,k as P,kn as F,m as I,mn as L,nt as R,pn as z,qt as B,rt as te,st as ne,t as re,tn as V,vn as H,vt as ie,xn as U,y as ae,yt as oe,z as se,zn as W}from"./_plugin-vue_export-helper-De7gl354.js";import{R as ce,V as le,et as G,rt as ue,t as de,ut as fe}from"./api-D4DqKWWZ.js";import{s as pe}from"./Select-Coo2GY1H.js";import{t as me}from"./Space-DeYPvtDg.js";import{s as he}from"./index-CXxax63Y.js";var K=d(!1);function q(){K.value=!0}function J(){K.value=!1}var Y=0;function ge(){return fe&&(s(()=>{Y||(window.addEventListener(`compositionstart`,q),window.addEventListener(`compositionend`,J)),Y++}),o(()=>{Y<=1?(window.removeEventListener(`compositionstart`,q),window.removeEventListener(`compositionend`,J),Y=0):Y--})),K}var X=0,Z=``,Q=``,$=``,_e=``,ve=d(`0px`);function ye(e){if(typeof document>`u`)return;let t=document.documentElement,n,r=!1,i=()=>{t.style.marginRight=Z,t.style.overflow=Q,t.style.overflowX=$,t.style.overflowY=_e,ve.value=`0px`};F(()=>{n=p(e,e=>{if(e){if(!X){let e=window.innerWidth-t.offsetWidth;e>0&&(Z=t.style.marginRight,t.style.marginRight=`${e}px`,ve.value=`${e}px`),Q=t.style.overflow,$=t.style.overflowX,_e=t.style.overflowY,t.style.overflow=`hidden`,t.style.overflowX=`hidden`,t.style.overflowY=`hidden`}r=!0,X++}else X--,X||i(),r=!1},{immediate:!0})}),o(()=>{n?.(),r&&=(X--,X||i(),!1)})}var be=H({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let t=d(!!e.show),r=d(null),i=U(w),a=0,s=``,c=null,l=d(!1),u=d(!1),f=T(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:_,mergedRtlRef:v}=n(e),y=m(`Drawer`,v,_),b=N,x=e=>{u.value=!0,a=f.value?e.clientY:e.clientX,s=document.body.style.cursor,document.body.style.cursor=f.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,M),document.body.addEventListener(`mouseleave`,b),document.body.addEventListener(`mouseup`,N)},C=()=>{c!==null&&(window.clearTimeout(c),c=null),u.value?l.value=!0:c=window.setTimeout(()=>{l.value=!0},300)},E=()=>{c!==null&&(window.clearTimeout(c),c=null),l.value=!1},{doUpdateHeight:D,doUpdateWidth:O}=i,A=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},j=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function M(t){if(u.value)if(f.value){let n=r.value?.offsetHeight||0,i=a-t.clientY;n+=e.placement===`bottom`?i:-i,n=j(n),D(n),a=t.clientY}else{let n=r.value?.offsetWidth||0,i=a-t.clientX;n+=e.placement===`right`?i:-i,n=A(n),O(n),a=t.clientX}}function N(){u.value&&(a=0,u.value=!1,document.body.style.cursor=s,document.body.removeEventListener(`mousemove`,M),document.body.removeEventListener(`mouseup`,N),document.body.removeEventListener(`mouseleave`,b))}g(()=>{e.show&&(t.value=!0)}),p(()=>e.show,e=>{e||N()}),o(()=>{N()});let P=T(()=>{let{show:t}=e,n=[[ee,t]];return e.showMask||n.push([k,e.onClickoutside,void 0,{capture:!0}]),n});function F(){var n;t.value=!1,(n=e.onAfterLeave)==null||n.call(e)}return ye(T(()=>e.blockScroll&&t.value)),h(oe,r),h(S,null),h(ie,null),{bodyRef:r,rtlEnabled:y,mergedClsPrefix:i.mergedClsPrefixRef,isMounted:i.isMountedRef,mergedTheme:i.mergedThemeRef,displayed:t,transitionName:T(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:F,bodyDirectives:P,handleMousedownResizeTrigger:x,handleMouseenterResizeTrigger:C,handleMouseleaveResizeTrigger:E,isDragging:u,isHoverOnResizeTrigger:l}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?r(C(`div`,{role:`none`},C(te,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>C(V,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>r(C(`div`,a(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?C(`div`,{class:[`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`],onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger}):null,this.nativeScrollbar?C(`div`,{class:[`${t}-drawer-content-wrapper`,this.contentClass],style:this.contentStyle,role:`none`},e):C(I,Object.assign({},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),e)]),this.bodyDirectives)})})),[[ee,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:xe,cubicBezierEaseOut:Se}=M;function Ce({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[f(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${xe}`}),f(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Se}`}),f(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),f(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),f(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),f(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}var{cubicBezierEaseIn:we,cubicBezierEaseOut:Te}=M;function Ee({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[f(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${we}`}),f(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Te}`}),f(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),f(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),f(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),f(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}var{cubicBezierEaseIn:De,cubicBezierEaseOut:Oe}=M;function ke({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[f(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${De}`}),f(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Oe}`}),f(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),f(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),f(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),f(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}var{cubicBezierEaseIn:Ae,cubicBezierEaseOut:je}=M;function Me({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[f(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Ae}`}),f(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${je}`}),f(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),f(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),f(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),f(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}var Ne=f([B(`drawer`,`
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
 `,[ke(),Ee(),Me(),Ce(),b(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),b(`native-scrollbar`,[B(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),u(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[b(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),B(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),B(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[b(`native-scrollbar`,[B(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),B(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),B(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),B(`drawer-header`,`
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
 `,[u(`main`,`
 flex: 1;
 `),u(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),B(`drawer-footer`,`
 display: flex;
 justify-content: flex-end;
 border-top: var(--n-footer-border-top);
 transition: border .3s var(--n-bezier);
 padding: var(--n-footer-padding);
 `)]),b(`right-placement`,`
 top: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-bottom-left-radius: var(--n-border-radius);
 `,[u(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 left: 0;
 transform: translateX(-1.5px);
 cursor: ew-resize;
 `)]),b(`left-placement`,`
 top: 0;
 bottom: 0;
 left: 0;
 border-top-right-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[u(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 right: 0;
 transform: translateX(1.5px);
 cursor: ew-resize;
 `)]),b(`top-placement`,`
 top: 0;
 left: 0;
 right: 0;
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[u(`resize-trigger`,`
 width: 100%;
 height: 3px;
 bottom: 0;
 left: 0;
 transform: translateY(1.5px);
 cursor: ns-resize;
 `)]),b(`bottom-placement`,`
 left: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-top-right-radius: var(--n-border-radius);
 `,[u(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),f(`body`,[f(`>`,[B(`drawer-container`,`
 position: fixed;
 `)])]),B(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[f(`> *`,`
 pointer-events: all;
 `)]),B(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[b(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),ae({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),Pe=Object.assign(Object.assign({},P.props),{show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function}),Fe=H({name:`Drawer`,inheritAttrs:!1,props:Pe,setup(t){let{mergedClsPrefixRef:r,namespaceRef:i,inlineThemeDisabled:a}=n(t),o=_(),s=P(`Drawer`,`-drawer`,Ne,he,t,r),l=d(t.defaultWidth),u=d(t.defaultHeight),f=c(y(t,`width`),l),p=c(y(t,`height`),u),m=T(()=>{let{placement:e}=t;return e===`top`||e===`bottom`?``:R(f.value)}),g=T(()=>{let{placement:e}=t;return e===`left`||e===`right`?``:R(p.value)}),v=n=>{let{onUpdateWidth:r,"onUpdate:width":i}=t;r&&e(r,n),i&&e(i,n),l.value=n},b=n=>{let{onUpdateHeight:r,"onUpdate:width":i}=t;r&&e(r,n),i&&e(i,n),u.value=n},x=T(()=>[{width:m.value,height:g.value},t.drawerStyle||``]);function S(e){let{onMaskClick:n,maskClosable:r}=t;r&&O(!1),n&&n(e)}function C(e){S(e)}let E=ge();function D(e){var n;(n=t.onEsc)==null||n.call(t),t.show&&t.closeOnEsc&&pe(e)&&(E.value||O(!1))}function O(n){let{onHide:r,onUpdateShow:i,"onUpdate:show":a}=t;i&&e(i,n),a&&e(a,n),r&&!n&&e(r,n)}h(w,{isMountedRef:o,mergedThemeRef:s,mergedClsPrefixRef:r,doUpdateShow:O,doUpdateHeight:b,doUpdateWidth:v});let k=T(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:c,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=s.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":c,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),A=a?se(`drawer`,void 0,k,t):void 0;return{mergedClsPrefix:r,namespace:i,mergedBodyStyle:x,handleOutsideClick:C,handleMaskClick:S,handleEsc:D,mergedTheme:s,cssVars:a?void 0:k,themeClass:A?.themeClass,onRender:A?.onRender,isMounted:o}},render(){let{mergedClsPrefix:e}=this;return C(ne,{to:this.to,show:this.show},{default:()=>{var t;return(t=this.onRender)==null||t.call(this),r(C(`div`,{class:[`${e}-drawer-container`,this.namespace,this.themeClass],style:this.cssVars,role:`none`},this.showMask?C(V,{name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?C(`div`,{"aria-hidden":!0,class:[`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`],onClick:this.handleMaskClick}):null}):null,C(be,Object.assign({},this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),this.$slots)),[[E,{zIndex:this.zIndex,enabled:this.show}]])}})}}),Ie=H({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=U(w,null);e||D(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;function n(){t(!1)}return{handleCloseClick:n,mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:t,nativeScrollbar:n,mergedTheme:r,bodyClass:a,bodyStyle:o,bodyContentClass:s,bodyContentStyle:c,headerClass:l,headerStyle:u,footerClass:d,footerStyle:f,scrollbarProps:p,closable:m,$slots:h}=this;return C(`div`,{role:`none`,class:[`${t}-drawer-content`,n&&`${t}-drawer-content--native-scrollbar`]},h.header||e||m?C(`div`,{class:[`${t}-drawer-header`,l],style:u,role:`none`},C(`div`,{class:`${t}-drawer-header__main`,role:`heading`,"aria-level":`1`},h.header===void 0?e:h.header()),m&&C(i,{onClick:this.handleCloseClick,clsPrefix:t,class:`${t}-drawer-header__close`,absolute:!0})):null,n?C(`div`,{class:[`${t}-drawer-body`,a],style:o,role:`none`},C(`div`,{class:[`${t}-drawer-body-content-wrapper`,s],style:c,role:`none`},h)):C(I,Object.assign({themeOverrides:r.peerOverrides.Scrollbar,theme:r.peers.Scrollbar},p,{class:`${t}-drawer-body`,contentClass:[`${t}-drawer-body-content-wrapper`,s],contentStyle:c}),h),h.footer?C(`div`,{class:[`${t}-drawer-footer`,d],style:f,role:`none`},h.footer()):null)}});function Le(e){let t=l(e.page),n=l(null),r=l(!1),i=l(``),a=T(()=>n.value?.warnings.map(e=>e.message).join(`；`)),o=null;async function s(a=!1){let s=a?n.value?.next_cursor:``;if(!e.show||!e.file||t.value<1||a&&!s)return;o?.abort();let c=new AbortController;o=c,r.value=!0,i.value=``,a||(n.value=null);try{let r=await le(e.file,t.value,c.signal,s??``,e.expectedMd5);if(o!==c)return;n.value=a&&n.value?{...r,text:n.value.text+r.text}:r}catch(e){if(o!==c||c.signal.aborted)return;e instanceof de&&e.status===409&&e.code===`SOURCE_CHANGED`?(n.value=null,i.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`):e.name!==`AbortError`&&(i.value=`读取失败:${e.message}`)}finally{o===c&&(r.value=!1,o=null)}}p(()=>[e.show,e.file,e.page,e.expectedMd5],(a,c,l)=>{t.value=e.page,n.value=null,i.value=``,e.show&&s(),l(()=>{o?.abort(),o=null,r.value=!1})},{immediate:!0});function c(e){let n=t.value+e;if(!(n<1))return t.value=n,s()}return{current:t,content:n,loading:r,err:i,warning:a,turn:c,readMore:()=>s(!0)}}var Re={key:0,class:`page-warning`,role:`status`},ze={key:1,class:`page-warning`,role:`alert`},Be={key:2,class:`page-text`},Ve=re(H({__name:`PageDrawer`,props:{show:{type:Boolean},file:{default:``},page:{default:1},expectedMd5:{},width:{default:740},ocrLabel:{default:`OCR 识别`}},emits:[`update:show`],setup(e,{emit:n}){let r=e,i=n,a=T({get:()=>r.show,set:e=>i(`update:show`,e)}),{current:o,content:s,loading:c,err:l,warning:u,turn:d,readMore:f}=Le(r);return(n,r)=>(N(),z(v(Fe),{show:a.value,"onUpdate:show":r[2]||=e=>a.value=e,width:e.width,placement:`right`},{default:W(()=>[e.file?(N(),z(v(Ie),{key:0,closable:``,title:`${e.file} 第${v(o)}页`},{default:W(()=>[x(v(me),{class:`page-nav`,align:`center`},{default:W(()=>[x(v(G),{size:`small`,disabled:v(o)<=1,loading:v(c),onClick:r[0]||=e=>v(d)(-1)},{default:W(()=>[...r[3]||=[A(`上一页`,-1)]]),_:1},8,[`disabled`,`loading`]),O(`span`,null,`第 `+t(v(o))+` 页`,1),x(v(G),{size:`small`,disabled:v(c)||!!v(s)?.total_pages&&v(o)>=v(s).total_pages,loading:v(c),onClick:r[1]||=e=>v(d)(1)},{default:W(()=>[...r[4]||=[A(`下一页`,-1)]]),_:1},8,[`disabled`,`loading`]),v(s)?.ocr?(N(),z(v(ue),{key:0,size:`small`,type:`warning`,round:``},{default:W(()=>[A(t(e.ocrLabel),1)]),_:1})):L(``,!0),x(v(G),{size:`small`,tag:`a`,href:v(ce)(e.file,v(o)),target:`_blank`},{default:W(()=>[...r[5]||=[A(`打开原文`,-1)]]),_:1},8,[`href`])]),_:1}),v(u)?(N(),j(`p`,Re,t(v(u)),1)):L(``,!0),v(l)?(N(),j(`p`,ze,t(v(l)),1)):v(s)?(N(),j(`pre`,Be,t(v(s).text||`(空)`),1)):L(``,!0),v(s)?.next_cursor?(N(),z(v(G),{key:3,size:`small`,loading:v(c),onClick:v(f)},{default:W(()=>[...r[6]||=[A(`继续读取本页`,-1)]]),_:1},8,[`loading`,`onClick`])):L(``,!0)]),_:1},8,[`title`])):L(``,!0)]),_:1},8,[`show`,`width`]))}}),[[`__scopeId`,`data-v-525edb6d`]]);export{Ve as t};