import{$ as e,$t as t,An as n,Bn as r,C as i,Ct as a,Gn as o,Gt as s,Hn as c,Ht as l,I as u,L as d,M as f,Mn as p,Rn as m,Sn as h,St as g,Tn as _,Ut as v,Vn as y,Wt as b,X as x,Z as S,Zt as C,_t as w,an as T,bn as E,cn as D,ct as O,dn as k,et as A,fn as j,gn as M,gt as ee,hn as N,ht as te,it as P,j as F,jn as I,k as L,kn as R,ln as z,lt as ne,m as B,mn as V,mt as re,on as ie,sn as H,t as ae,un as U,wn as W,y as oe,yn as se}from"./_plugin-vue_export-helper-Bw7n2zJo.js";import{A as ce,B as G,O as le,U as ue,q as de,t as fe}from"./api-DWxxrIa7.js";import{s as pe}from"./Select-DYANUl9R.js";import{t as me}from"./Space-DqT9HKQR.js";import{o as he}from"./index-D2ygGvH1.js";var K=m(!1);function q(){K.value=!0}function J(){K.value=!1}var Y=0;function ge(){return de&&(se(()=>{Y||(window.addEventListener(`compositionstart`,q),window.addEventListener(`compositionend`,J)),Y++}),E(()=>{Y<=1?(window.removeEventListener(`compositionstart`,q),window.removeEventListener(`compositionend`,J),Y=0):Y--})),K}var X=0,Z=``,Q=``,$=``,_e=``,ve=m(`0px`);function ye(e){if(typeof document>`u`)return;let t=document.documentElement,n,r=!1,i=()=>{t.style.marginRight=Z,t.style.overflow=Q,t.style.overflowX=$,t.style.overflowY=_e,ve.value=`0px`};h(()=>{n=R(e,e=>{if(e){if(!X){let e=window.innerWidth-t.offsetWidth;e>0&&(Z=t.style.marginRight,t.style.marginRight=`${e}px`,ve.value=`${e}px`),Q=t.style.overflow,$=t.style.overflowX,_e=t.style.overflowY,t.style.overflow=`hidden`,t.style.overflowX=`hidden`,t.style.overflowY=`hidden`}r=!0,X++}else X--,X||i(),r=!1},{immediate:!0})}),E(()=>{n?.(),r&&=(X--,X||i(),!1)})}var be=j({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let r=m(!!e.show),i=m(null),a=N(w),o=0,s=``,c=null,l=m(!1),u=m(!1),p=T(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:h,mergedRtlRef:g}=d(e),v=f(`Drawer`,g,h),y=j,b=e=>{u.value=!0,o=p.value?e.clientY:e.clientX,s=document.body.style.cursor,document.body.style.cursor=p.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,A),document.body.addEventListener(`mouseleave`,y),document.body.addEventListener(`mouseup`,j)},x=()=>{c!==null&&(window.clearTimeout(c),c=null),u.value?l.value=!0:c=window.setTimeout(()=>{l.value=!0},300)},S=()=>{c!==null&&(window.clearTimeout(c),c=null),l.value=!1},{doUpdateHeight:C,doUpdateWidth:D}=a,O=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},k=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function A(t){if(u.value)if(p.value){let n=i.value?.offsetHeight||0,r=o-t.clientY;n+=e.placement===`bottom`?r:-r,n=k(n),C(n),o=t.clientY}else{let n=i.value?.offsetWidth||0,r=o-t.clientX;n+=e.placement===`right`?r:-r,n=O(n),D(n),o=t.clientX}}function j(){u.value&&(o=0,u.value=!1,document.body.style.cursor=s,document.body.removeEventListener(`mousemove`,A),document.body.removeEventListener(`mouseup`,j),document.body.removeEventListener(`mouseleave`,y))}n(()=>{e.show&&(r.value=!0)}),R(()=>e.show,e=>{e||j()}),E(()=>{j()});let M=T(()=>{let{show:n}=e,r=[[t,n]];return e.showMask||r.push([ne,e.onClickoutside,void 0,{capture:!0}]),r});function P(){var t;r.value=!1,(t=e.onAfterLeave)==null||t.call(e)}return ye(T(()=>e.blockScroll&&r.value)),_(ee,i),_(re,null),_(te,null),{bodyRef:i,rtlEnabled:v,mergedClsPrefix:a.mergedClsPrefixRef,isMounted:a.isMountedRef,mergedTheme:a.mergedThemeRef,displayed:r,transitionName:T(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:P,bodyDirectives:M,handleMousedownResizeTrigger:b,handleMouseenterResizeTrigger:x,handleMouseleaveResizeTrigger:S,isDragging:u,isHoverOnResizeTrigger:l}},render(){let{$slots:e,mergedClsPrefix:n}=this;return this.displayDirective===`show`||this.displayed||this.show?p(V(`div`,{role:`none`},V(A,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>V(C,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>p(V(`div`,M(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${n}-drawer`,this.rtlEnabled&&`${n}-drawer--rtl`,`${n}-drawer--${this.placement}-placement`,this.isDragging&&`${n}-drawer--unselectable`,this.nativeScrollbar&&`${n}-drawer--native-scrollbar`]}),[this.resizable?V(`div`,{class:[`${n}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${n}-drawer__resize-trigger--hover`],onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger}):null,this.nativeScrollbar?V(`div`,{class:[`${n}-drawer-content-wrapper`,this.contentClass],style:this.contentStyle,role:`none`},e):V(B,Object.assign({},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${n}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),e)]),this.bodyDirectives)})})),[[t,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:xe,cubicBezierEaseOut:Se}=F;function Ce({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[l(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${xe}`}),l(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Se}`}),l(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),l(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),l(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),l(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}var{cubicBezierEaseIn:we,cubicBezierEaseOut:Te}=F;function Ee({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[l(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${we}`}),l(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Te}`}),l(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),l(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),l(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),l(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}var{cubicBezierEaseIn:De,cubicBezierEaseOut:Oe}=F;function ke({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[l(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${De}`}),l(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Oe}`}),l(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),l(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),l(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),l(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}var{cubicBezierEaseIn:Ae,cubicBezierEaseOut:je}=F;function Me({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[l(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Ae}`}),l(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${je}`}),l(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),l(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),l(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),l(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}var Ne=l([v(`drawer`,`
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
 `,[ke(),Ee(),Me(),Ce(),s(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),s(`native-scrollbar`,[v(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),b(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[s(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),v(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),v(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[s(`native-scrollbar`,[v(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),v(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),v(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),v(`drawer-header`,`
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
 `,[b(`main`,`
 flex: 1;
 `),b(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),v(`drawer-footer`,`
 display: flex;
 justify-content: flex-end;
 border-top: var(--n-footer-border-top);
 transition: border .3s var(--n-bezier);
 padding: var(--n-footer-padding);
 `)]),s(`right-placement`,`
 top: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-bottom-left-radius: var(--n-border-radius);
 `,[b(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 left: 0;
 transform: translateX(-1.5px);
 cursor: ew-resize;
 `)]),s(`left-placement`,`
 top: 0;
 bottom: 0;
 left: 0;
 border-top-right-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[b(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 right: 0;
 transform: translateX(1.5px);
 cursor: ew-resize;
 `)]),s(`top-placement`,`
 top: 0;
 left: 0;
 right: 0;
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[b(`resize-trigger`,`
 width: 100%;
 height: 3px;
 bottom: 0;
 left: 0;
 transform: translateY(1.5px);
 cursor: ns-resize;
 `)]),s(`bottom-placement`,`
 left: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-top-right-radius: var(--n-border-radius);
 `,[b(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),l(`body`,[l(`>`,[v(`drawer-container`,`
 position: fixed;
 `)])]),v(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[l(`> *`,`
 pointer-events: all;
 `)]),v(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[s(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),oe({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),Pe=Object.assign(Object.assign({},L.props),{show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function}),Fe=j({name:`Drawer`,inheritAttrs:!1,props:Pe,setup(t){let{mergedClsPrefixRef:n,namespaceRef:r,inlineThemeDisabled:i}=d(t),o=g(),s=L(`Drawer`,`-drawer`,Ne,he,t,n),c=m(t.defaultWidth),l=m(t.defaultHeight),f=a(y(t,`width`),c),p=a(y(t,`height`),l),h=T(()=>{let{placement:n}=t;return n===`top`||n===`bottom`?``:e(f.value)}),v=T(()=>{let{placement:n}=t;return n===`left`||n===`right`?``:e(p.value)}),b=e=>{let{onUpdateWidth:n,"onUpdate:width":r}=t;n&&x(n,e),r&&x(r,e),c.value=e},S=e=>{let{onUpdateHeight:n,"onUpdate:width":r}=t;n&&x(n,e),r&&x(r,e),l.value=e},C=T(()=>[{width:h.value,height:v.value},t.drawerStyle||``]);function E(e){let{onMaskClick:n,maskClosable:r}=t;r&&A(!1),n&&n(e)}function D(e){E(e)}let O=ge();function k(e){var n;(n=t.onEsc)==null||n.call(t),t.show&&t.closeOnEsc&&pe(e)&&(O.value||A(!1))}function A(e){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=t;r&&x(r,e),i&&x(i,e),n&&!e&&x(n,e)}_(w,{isMountedRef:o,mergedThemeRef:s,mergedClsPrefixRef:n,doUpdateShow:A,doUpdateHeight:S,doUpdateWidth:b});let j=T(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:c,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=s.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":c,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),M=i?u(`drawer`,void 0,j,t):void 0;return{mergedClsPrefix:n,namespace:r,mergedBodyStyle:C,handleOutsideClick:D,handleMaskClick:E,handleEsc:k,mergedTheme:s,cssVars:i?void 0:j,themeClass:M?.themeClass,onRender:M?.onRender,isMounted:o}},render(){let{mergedClsPrefix:e}=this;return V(P,{to:this.to,show:this.show},{default:()=>{var t;return(t=this.onRender)==null||t.call(this),p(V(`div`,{class:[`${e}-drawer-container`,this.namespace,this.themeClass],style:this.cssVars,role:`none`},this.showMask?V(C,{name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?V(`div`,{"aria-hidden":!0,class:[`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`],onClick:this.handleMaskClick}):null}):null,V(be,Object.assign({},this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),this.$slots)),[[O,{zIndex:this.zIndex,enabled:this.show}]])}})}}),Ie=j({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=N(w,null);e||S(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;function n(){t(!1)}return{handleCloseClick:n,mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:t,nativeScrollbar:n,mergedTheme:r,bodyClass:a,bodyStyle:o,bodyContentClass:s,bodyContentStyle:c,headerClass:l,headerStyle:u,footerClass:d,footerStyle:f,scrollbarProps:p,closable:m,$slots:h}=this;return V(`div`,{role:`none`,class:[`${t}-drawer-content`,n&&`${t}-drawer-content--native-scrollbar`]},h.header||e||m?V(`div`,{class:[`${t}-drawer-header`,l],style:u,role:`none`},V(`div`,{class:`${t}-drawer-header__main`,role:`heading`,"aria-level":`1`},h.header===void 0?e:h.header()),m&&V(i,{onClick:this.handleCloseClick,clsPrefix:t,class:`${t}-drawer-header__close`,absolute:!0})):null,n?V(`div`,{class:[`${t}-drawer-body`,a],style:o,role:`none`},V(`div`,{class:[`${t}-drawer-body-content-wrapper`,s],style:c,role:`none`},h)):V(B,Object.assign({themeOverrides:r.peerOverrides.Scrollbar,theme:r.peers.Scrollbar},p,{class:`${t}-drawer-body`,contentClass:[`${t}-drawer-body-content-wrapper`,s],contentStyle:c}),h),h.footer?V(`div`,{class:[`${t}-drawer-footer`,d],style:f,role:`none`},h.footer()):null)}});function Le(e){let t=r(e.page),n=r(null),i=r(!1),a=r(``),o=T(()=>n.value?.warnings.map(e=>e.message).join(`；`)),s=null;async function c(r=!1){let o=r?n.value?.next_cursor:``;if(!e.show||!e.file||t.value<1||r&&!o)return;s?.abort();let c=new AbortController;s=c,i.value=!0,a.value=``,r||(n.value=null);try{let i=await ce(e.file,t.value,c.signal,o??``,e.expectedMd5);if(s!==c)return;n.value=r&&n.value?{...i,text:n.value.text+i.text}:i}catch(e){if(s!==c||c.signal.aborted)return;e instanceof fe&&e.status===409&&e.code===`SOURCE_CHANGED`?(n.value=null,a.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`):e.name!==`AbortError`&&(a.value=`读取失败:${e.message}`)}finally{s===c&&(i.value=!1,s=null)}}R(()=>[e.show,e.file,e.page,e.expectedMd5],(r,o,l)=>{t.value=e.page,n.value=null,a.value=``,e.show&&c(),l(()=>{s?.abort(),s=null,i.value=!1})},{immediate:!0});function l(e){let n=t.value+e;if(!(n<1))return t.value=n,c()}return{current:t,content:n,loading:i,err:a,warning:o,turn:l,readMore:()=>c(!0)}}var Re={key:0,class:`page-warning`,role:`status`},ze={key:1,class:`page-warning`,role:`alert`},Be={key:2,class:`page-text`},Ve=ae(j({__name:`PageDrawer`,props:{show:{type:Boolean},file:{default:``},page:{default:1},expectedMd5:{},width:{default:740},ocrLabel:{default:`OCR 识别`}},emits:[`update:show`],setup(e,{emit:t}){let n=e,r=t,i=T({get:()=>n.show,set:e=>r(`update:show`,e)}),{current:a,content:s,loading:l,err:u,warning:d,turn:f,readMore:p}=Le(n);return(t,n)=>(W(),H(c(Fe),{show:i.value,"onUpdate:show":n[2]||=e=>i.value=e,width:e.width,placement:`right`},{default:I(()=>[e.file?(W(),H(c(Ie),{key:0,closable:``,title:`${e.file} 第${c(a)}页`},{default:I(()=>[k(c(me),{class:`page-nav`,align:`center`},{default:I(()=>[k(c(G),{size:`small`,disabled:c(a)<=1,loading:c(l),onClick:n[0]||=e=>c(f)(-1)},{default:I(()=>[...n[3]||=[U(`上一页`,-1)]]),_:1},8,[`disabled`,`loading`]),ie(`span`,null,`第 `+o(c(a))+` 页`,1),k(c(G),{size:`small`,disabled:c(l)||!!c(s)?.total_pages&&c(a)>=c(s).total_pages,loading:c(l),onClick:n[1]||=e=>c(f)(1)},{default:I(()=>[...n[4]||=[U(`下一页`,-1)]]),_:1},8,[`disabled`,`loading`]),c(s)?.ocr?(W(),H(c(ue),{key:0,size:`small`,type:`warning`,round:``},{default:I(()=>[U(o(e.ocrLabel),1)]),_:1})):D(``,!0),k(c(G),{size:`small`,tag:`a`,href:c(le)(e.file,c(a)),target:`_blank`},{default:I(()=>[...n[5]||=[U(`打开原文`,-1)]]),_:1},8,[`href`])]),_:1}),c(d)?(W(),z(`p`,Re,o(c(d)),1)):D(``,!0),c(u)?(W(),z(`p`,ze,o(c(u)),1)):c(s)?(W(),z(`pre`,Be,o(c(s).text||`(空)`),1)):D(``,!0),c(s)?.next_cursor?(W(),H(c(G),{key:3,size:`small`,loading:c(l),onClick:c(p)},{default:I(()=>[...n[6]||=[U(`继续读取本页`,-1)]]),_:1},8,[`loading`,`onClick`])):D(``,!0)]),_:1},8,[`title`])):D(``,!0)]),_:1},8,[`show`,`width`]))}}),[[`__scopeId`,`data-v-525edb6d`]]);export{Ve as t};