import{A as e,Ct as t,Dn as n,En as r,Fn as i,Ft as a,Hn as o,It as s,Kt as c,Ln as l,Mn as u,Mt as d,Nt as f,O as p,On as m,Rn as h,Sn as g,Tt as _,Ut as v,Vn as y,Xt as b,an as x,bn as S,ct as C,en as w,fn as T,gn as E,hn as D,i as O,in as k,j as A,kn as j,ln as M,lt as N,nn as P,on as F,rn as I,sn as L,t as R,tn as z,un as B,v as V,vn as H,vt as U,xn as W,yt as ee,zn as G}from"./_plugin-vue_export-helper-6BoHutgM.js";import{_ as K,b as q,f as J,l as Y,o as X,p as Z,s as te,v as ne,y as re}from"./Popover-rSHrE633.js";import{c as ie,n as ae,o as oe,r as se,t as ce}from"./Spin-DDX6xpdg.js";import{r as le}from"./get-slot-Dqr9Qs1B.js";import{l as ue,r as de}from"./Select-C00wGq1s.js";import{t as fe}from"./InputNumber-C7JklRGC.js";import{t as pe}from"./Space-BPbW7dVt.js";import{s as me}from"./index-51VasWR8.js";import{D as he,J as ge,W as _e,Y as ve,Z as ye,p as be,q as xe,t as Se}from"./api-Bxs6mn7x.js";var Ce=i(!1);function we(){Ce.value=!0}function Te(){Ce.value=!1}var Q=0;function Ee(){return t&&(D(()=>{Q||(window.addEventListener(`compositionstart`,we),window.addEventListener(`compositionend`,Te)),Q++}),E(()=>{Q<=1?(window.removeEventListener(`compositionstart`,we),window.removeEventListener(`compositionend`,Te),Q=0):Q--})),Ce}var $=0,De=``,Oe=``,ke=``,Ae=``,je=i(`0px`);function Me(e){if(typeof document>`u`)return;let t=document.documentElement,n,i=!1,a=()=>{t.style.marginRight=De,t.style.overflow=Oe,t.style.overflowX=ke,t.style.overflowY=Ae,je.value=`0px`};H(()=>{n=r(e,e=>{if(e){if(!$){let e=window.innerWidth-t.offsetWidth;e>0&&(De=t.style.marginRight,t.style.marginRight=`${e}px`,je.value=`${e}px`),Oe=t.style.overflow,ke=t.style.overflowX,Ae=t.style.overflowY,t.style.overflow=`hidden`,t.style.overflowX=`hidden`,t.style.overflowY=`hidden`}i=!0,$++}else $--,$||a(),i=!1},{immediate:!0})}),E(()=>{n?.(),i&&=($--,$||a(),!1)})}var Ne=L({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let t=i(!!e.show),a=i(null),o=B(q),s=0,l=``,u=null,d=i(!1),f=i(!1),p=w(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:m,mergedRtlRef:h}=N(e),g=A(`Drawer`,h,m),_=O,v=e=>{f.value=!0,s=p.value?e.clientY:e.clientX,l=document.body.style.cursor,document.body.style.cursor=p.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,D),document.body.addEventListener(`mouseleave`,_),document.body.addEventListener(`mouseup`,O)},y=()=>{u!==null&&(window.clearTimeout(u),u=null),f.value?d.value=!0:u=window.setTimeout(()=>{d.value=!0},300)},b=()=>{u!==null&&(window.clearTimeout(u),u=null),d.value=!1},{doUpdateHeight:x,doUpdateWidth:S}=o,C=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},T=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function D(t){if(f.value)if(p.value){let n=a.value?.offsetHeight||0,r=s-t.clientY;n+=e.placement===`bottom`?r:-r,n=T(n),x(n),s=t.clientY}else{let n=a.value?.offsetWidth||0,r=s-t.clientX;n+=e.placement===`right`?r:-r,n=C(n),S(n),s=t.clientX}}function O(){f.value&&(s=0,f.value=!1,document.body.style.cursor=l,document.body.removeEventListener(`mousemove`,D),document.body.removeEventListener(`mouseup`,O),document.body.removeEventListener(`mouseleave`,_))}n(()=>{e.show&&(t.value=!0)}),r(()=>e.show,e=>{e||O()}),E(()=>{O()});let k=w(()=>{let{show:t}=e,n=[[c,t]];return e.showMask||n.push([Z,e.onClickoutside,void 0,{capture:!0}]),n});function j(){var n;t.value=!1,(n=e.onAfterLeave)==null||n.call(e)}return Me(w(()=>e.blockScroll&&t.value)),W(re,a),W(K,null),W(ne,null),{bodyRef:a,rtlEnabled:g,mergedClsPrefix:o.mergedClsPrefixRef,isMounted:o.isMountedRef,mergedTheme:o.mergedThemeRef,displayed:t,transitionName:w(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:j,bodyDirectives:k,handleMousedownResizeTrigger:v,handleMouseenterResizeTrigger:y,handleMouseleaveResizeTrigger:b,isDragging:f,isHoverOnResizeTrigger:d}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?j(M(`div`,{role:`none`},M(te,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>M(v,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>j(M(`div`,T(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?M(`div`,{class:[`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`],onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger}):null,this.nativeScrollbar?M(`div`,{class:[`${t}-drawer-content-wrapper`,this.contentClass],style:this.contentStyle,role:`none`},e):M(oe,Object.assign({},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),e)]),this.bodyDirectives)})})),[[c,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:Pe,cubicBezierEaseOut:Fe}=e;function Ie({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[d(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Pe}`}),d(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Fe}`}),d(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),d(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),d(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),d(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}var{cubicBezierEaseIn:Le,cubicBezierEaseOut:Re}=e;function ze({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[d(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Le}`}),d(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Re}`}),d(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),d(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),d(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),d(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}var{cubicBezierEaseIn:Be,cubicBezierEaseOut:Ve}=e;function He({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[d(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Be}`}),d(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${Ve}`}),d(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),d(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),d(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),d(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}var{cubicBezierEaseIn:Ue,cubicBezierEaseOut:We}=e;function Ge({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[d(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${Ue}`}),d(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${We}`}),d(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),d(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),d(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),d(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}var Ke=d([f(`drawer`,`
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
 `,[He(),ze(),Ge(),Ie(),s(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),s(`native-scrollbar`,[f(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),a(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[s(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),f(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),f(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[s(`native-scrollbar`,[f(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),f(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),f(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),f(`drawer-header`,`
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
 `,[a(`main`,`
 flex: 1;
 `),a(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),f(`drawer-footer`,`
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
 `,[a(`resize-trigger`,`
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
 `,[a(`resize-trigger`,`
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
 `,[a(`resize-trigger`,`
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
 `,[a(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),d(`body`,[d(`>`,[f(`drawer-container`,`
 position: fixed;
 `)])]),f(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[d(`> *`,`
 pointer-events: all;
 `)]),f(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[s(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),ie({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),qe=Object.assign(Object.assign({},p.props),{show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function}),Je=L({name:`Drawer`,inheritAttrs:!1,props:qe,setup(e){let{mergedClsPrefixRef:t,namespaceRef:n,inlineThemeDisabled:r}=N(e),a=_(),o=p(`Drawer`,`-drawer`,Ke,me,e,t),s=i(e.defaultWidth),c=i(e.defaultHeight),l=le(h(e,`width`),s),u=le(h(e,`height`),c),d=w(()=>{let{placement:t}=e;return t===`top`||t===`bottom`?``:X(l.value)}),f=w(()=>{let{placement:t}=e;return t===`left`||t===`right`?``:X(u.value)}),m=t=>{let{onUpdateWidth:n,"onUpdate:width":r}=e;n&&U(n,t),r&&U(r,t),s.value=t},g=t=>{let{onUpdateHeight:n,"onUpdate:width":r}=e;n&&U(n,t),r&&U(r,t),c.value=t},v=w(()=>[{width:d.value,height:f.value},e.drawerStyle||``]);function y(t){let{onMaskClick:n,maskClosable:r}=e;r&&T(!1),n&&n(t)}function b(e){y(e)}let x=Ee();function S(t){var n;(n=e.onEsc)==null||n.call(e),e.show&&e.closeOnEsc&&ue(t)&&(x.value||T(!1))}function T(t){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=e;r&&U(r,t),i&&U(i,t),n&&!t&&U(n,t)}W(q,{isMountedRef:a,mergedThemeRef:o,mergedClsPrefixRef:t,doUpdateShow:T,doUpdateHeight:g,doUpdateWidth:m});let E=w(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:s,headerPadding:c,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=o.value;return{"--n-line-height":s,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":c,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),D=r?C(`drawer`,void 0,E,e):void 0;return{mergedClsPrefix:t,namespace:n,mergedBodyStyle:v,handleOutsideClick:b,handleMaskClick:y,handleEsc:S,mergedTheme:o,cssVars:r?void 0:E,themeClass:D?.themeClass,onRender:D?.onRender,isMounted:a}},render(){let{mergedClsPrefix:e}=this;return M(Y,{to:this.to,show:this.show},{default:()=>{var t;return(t=this.onRender)==null||t.call(this),j(M(`div`,{class:[`${e}-drawer-container`,this.namespace,this.themeClass],style:this.cssVars,role:`none`},this.showMask?M(v,{name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?M(`div`,{"aria-hidden":!0,class:[`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`],onClick:this.handleMaskClick}):null}):null,M(Ne,Object.assign({},this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),this.$slots)),[[J,{zIndex:this.zIndex,enabled:this.show}]])}})}}),Ye=L({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=B(q,null);e||ee(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;function n(){t(!1)}return{handleCloseClick:n,mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:t,nativeScrollbar:n,mergedTheme:r,bodyClass:i,bodyStyle:a,bodyContentClass:o,bodyContentStyle:s,headerClass:c,headerStyle:l,footerClass:u,footerStyle:d,scrollbarProps:f,closable:p,$slots:m}=this;return M(`div`,{role:`none`,class:[`${t}-drawer-content`,n&&`${t}-drawer-content--native-scrollbar`]},m.header||e||p?M(`div`,{class:[`${t}-drawer-header`,c],style:l,role:`none`},M(`div`,{class:`${t}-drawer-header__main`,role:`heading`,"aria-level":`1`},m.header===void 0?e:m.header()),p&&M(V,{onClick:this.handleCloseClick,clsPrefix:t,class:`${t}-drawer-header__close`,absolute:!0})):null,n?M(`div`,{class:[`${t}-drawer-body`,i],style:a,role:`none`},M(`div`,{class:[`${t}-drawer-body-content-wrapper`,o],style:s,role:`none`},m)):M(oe,Object.assign({themeOverrides:r.peerOverrides.Scrollbar,theme:r.peers.Scrollbar},f,{class:`${t}-drawer-body`,contentClass:[`${t}-drawer-body-content-wrapper`,o],contentStyle:s}),m),m.footer?M(`div`,{class:[`${t}-drawer-footer`,u],style:d,role:`none`},m.footer()):null)}});function Xe(e){let t=l(e.page),n=l(null),i=l(!1),a=l(``),o=w(()=>n.value?.warnings.map(e=>e.message).join(`；`)),s=null;async function c(r=!1){let o=r?n.value?.next_cursor:``;if(!e.show||!e.file||t.value<1||r&&!o)return;s?.abort();let c=new AbortController;s=c,i.value=!0,a.value=``,r||(n.value=null);try{let i=await xe(e.file,t.value,c.signal,o??``,e.expectedMd5);if(s!==c)return;n.value=r&&n.value?{...i,text:n.value.text+i.text}:i}catch(e){if(s!==c||c.signal.aborted)return;e instanceof Se&&e.status===409&&e.code===`SOURCE_CHANGED`?(n.value=null,a.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`):e.name!==`AbortError`&&(a.value=`读取失败:${e.message}`)}finally{s===c&&(i.value=!1,s=null)}}r(()=>[e.show,e.file,e.page,e.expectedMd5],(r,o,l)=>{t.value=e.page,n.value=null,a.value=``,e.show&&c(),l(()=>{s?.abort(),s=null,i.value=!1})},{immediate:!0});function u(e){let n=t.value+e;if(!(n<1))return t.value=n,c()}function d(e){if(!(!Number.isInteger(e)||e<1||n.value?.total_pages&&e>n.value.total_pages))return t.value=e,c()}function f(){s?.abort(),s=null,n.value=null,i.value=!1,a.value=`源文件已变更，与检索结果的版本不一致。请重新索引后再检索。`}return{current:t,content:n,loading:i,err:a,warning:o,turn:u,go:d,invalidateSource:f,readMore:()=>c(!0)}}var Ze={key:2,class:`page-warning`,role:`status`},Qe={key:3,class:`page-warning`,role:`alert`},$e={key:0,class:`page-text`},et={class:`advanced`},tt={key:0,class:`page-warning`,role:`alert`},nt={key:0},rt={key:1,class:`batch`},it={key:0},at={class:`note`},ot={class:`page-text`},st={key:0},ct=[`src`,`alt`],lt=R(L({__name:`PageDrawer`,props:{show:{type:Boolean},file:{default:``},page:{default:1},expectedMd5:{},width:{default:740},ocrLabel:{default:`OCR 识别`}},emits:[`update:show`],setup(e,{emit:t}){let n=e,a=t,s=w({get:()=>n.show,set:e=>a(`update:show`,e)}),{current:c,content:d,loading:f,err:p,warning:h,turn:_,go:v,invalidateSource:C,readMore:T}=Xe(n),E=i(n.page),D=i(``),A=i(``),j=i(``),M=l(),N=l(),L=i(``),R=i(``),B=l(),V=i(!1),H=i(``),U,W=w(()=>d.value?.page_basis===`h1_section`||be(n.file)===`md`?`节`:`页`),ee=w(()=>be(n.file)===`pdf`);function K(){R.value&&URL.revokeObjectURL(R.value),R.value=``,B.value=void 0}function q(){U?.abort(),U=void 0,V.value=!1,H.value=``,M.value=N.value=void 0,L.value=``,K()}r(()=>[n.show,n.file,n.page,n.expectedMd5],q),r(c,e=>{E.value=e,K(),U?.abort(),U=void 0,V.value=!1}),r(p,e=>{e.includes(`源文件已变更`)&&q()}),u(q);async function J(e){if(!n.show||!n.file)return;U?.abort();let t=new AbortController;U=t,H.value=``,V.value=!0;try{let n=await e(t.signal);U===t&&!t.signal.aborted&&n()}catch(e){if(U!==t||t.signal.aborted)return;e instanceof Se&&e.code===`SOURCE_CHANGED`?(q(),C()):e instanceof Se&&[`STALE_CURSOR`,`INVALID_CURSOR`].includes(e.code??``)?(M.value=N.value=void 0,H.value=`原件或读取条件发生变化，已清除旧批次。请重新请求目录或文本。`):H.value=e.message}finally{U===t&&(V.value=!1,U=void 0)}}function Y(e=``){return e||(M.value=void 0),J(async t=>{let r=await he(n.file,e,n.expectedMd5,t);return()=>{M.value=r}})}function X(e=``){let t=e?A.value:D.value.trim();if(!t){H.value=`请输入页码/节号，如 1,3-5`;return}return e||(N.value=void 0,L.value=``,A.value=t),J(async r=>{let i=await ge(n.file,t,e,n.expectedMd5,r);return()=>{N.value=i}})}function Z(e,t=``){return t||(N.value=void 0,L.value=e),J(async r=>{let i=await ve(n.file,e,t,n.expectedMd5,r);return()=>{N.value=i}})}function te(){let e=N.value?.next_cursor;e&&(L.value?Z(L.value,e):X(e))}function ne(){return K(),J(async e=>{let t;if(j.value.trim()){let e=j.value.split(`,`).map(e=>e.trim()?Number(e):NaN);if(e.length!==4||e.some(e=>!Number.isFinite(e)))throw Error(`裁剪坐标格式为 x0,y0,x1,y1；坐标范围由服务端校验`);t=e}let r=await ye(n.file,c.value,t,n.expectedMd5,e);return()=>{B.value=r.metadata,R.value=URL.createObjectURL(r.blob)}})}return(t,n)=>(S(),P(G(Je),{show:s.value,"onUpdate:show":n[9]||=e=>s.value=e,width:`min(${e.width}px, 100vw)`,placement:`right`},{default:m(()=>[e.file?(S(),P(G(Ye),{key:0,closable:``,title:`${e.file} 第${G(c)}${W.value}`},{default:m(()=>[F(G(pe),{class:`page-nav`,align:`center`,wrap:``},{default:m(()=>[F(G(O),{size:`small`,disabled:G(c)<=1,loading:G(f),onClick:n[0]||=e=>G(_)(-1)},{default:m(()=>[x(`上一`+o(W.value),1)]),_:1},8,[`disabled`,`loading`]),z(`span`,null,[x(`第 `+o(G(c))+` `+o(W.value),1),G(d)?.total_pages?(S(),k(b,{key:0},[x(` / `+o(G(d).total_pages),1)],64)):I(``,!0)]),F(G(O),{size:`small`,disabled:G(f)||!!G(d)?.total_pages&&G(c)>=G(d).total_pages,loading:G(f),onClick:n[1]||=e=>G(_)(1)},{default:m(()=>[x(`下一`+o(W.value),1)]),_:1},8,[`disabled`,`loading`]),F(G(fe),{value:E.value,"onUpdate:value":n[2]||=e=>E.value=e,min:1,max:G(d)?.total_pages||1e6,size:`small`,style:{width:`100px`},"aria-label":`跳转页/节`},null,8,[`value`,`max`]),F(G(O),{size:`small`,disabled:G(f)||E.value==null,onClick:n[3]||=e=>E.value!=null&&G(v)(E.value)},{default:m(()=>[...n[10]||=[x(`跳转`,-1)]]),_:1},8,[`disabled`]),G(d)?.ocr?(S(),P(G(se),{key:0,size:`small`,type:`warning`},{default:m(()=>[x(o(e.ocrLabel),1)]),_:1})):I(``,!0),F(G(O),{size:`small`,tag:`a`,href:G(_e)(e.file,G(c)),target:`_blank`,rel:`noopener`},{default:m(()=>[...n[11]||=[x(`打开当前原件（不核验版本）`,-1)]]),_:1},8,[`href`])]),_:1}),e.expectedMd5&&G(d)?.source_md5?(S(),P(G(ae),{key:0,type:`success`},{default:m(()=>[...n[12]||=[x(`原件与该索引摘要匹配；并非参数正确性保证。`,-1)]]),_:1})):(S(),P(G(ae),{key:1,type:`info`},{default:m(()=>[...n[13]||=[x(`未取得原件摘要核验结果；不能将当前原件与历史索引版本视为一致。`,-1)]]),_:1})),G(h)?(S(),k(`p`,Ze,o(G(h)),1)):I(``,!0),G(p)?(S(),k(`p`,Qe,o(G(p)),1)):I(``,!0),F(G(ce),{show:G(f)},{default:m(()=>[!G(p)&&G(d)?(S(),k(`pre`,$e,o(G(d).text||`(空)`),1)):I(``,!0)]),_:1},8,[`show`]),G(d)?.next_cursor?(S(),P(G(O),{key:4,size:`small`,loading:G(f),onClick:G(T)},{default:m(()=>[x(`继续读取本`+o(W.value),1)]),_:1},8,[`loading`,`onClick`])):I(``,!0),z(`section`,et,[n[22]||=z(`h3`,null,`文档导航与回读`,-1),n[23]||=z(`p`,{class:`note`},`批量页/节及章节读取可能触发已配置的 OCR；目录、页图单独请求，不会自动调用向量模型。`,-1),F(G(pe),{wrap:``,align:`center`},{default:m(()=>[F(G(O),{size:`small`,loading:V.value,onClick:n[4]||=e=>Y()},{default:m(()=>[...n[14]||=[x(`获取目录`,-1)]]),_:1},8,[`loading`]),F(G(de),{value:D.value,"onUpdate:value":n[5]||=e=>D.value=e,"aria-label":`批量页码或节号`,placeholder:`1,3-5`,style:{width:`160px`}},null,8,[`value`]),F(G(O),{size:`small`,loading:V.value,onClick:n[6]||=e=>X()},{default:m(()=>[...n[15]||=[x(`批量读取`,-1)]]),_:1},8,[`loading`])]),_:1}),H.value?(S(),k(`p`,tt,o(H.value),1)):I(``,!0),F(G(ce),{show:V.value},{default:m(()=>[M.value?(S(),k(`div`,nt,[z(`p`,null,o(M.value.note||`本批 ${M.value.count} / 共 ${M.value.total} 个目录项`),1),(S(!0),k(b,null,g(M.value.outline,e=>(S(),k(`div`,{key:e.section_id,class:`entry`},[z(`span`,{style:y({paddingLeft:Math.min(e.level-1,5)*10+`px`})},o(e.title)+` · `+o(W.value)+` `+o(e.page),5),F(G(O),{size:`tiny`,onClick:t=>G(v)(e.page)},{default:m(()=>[...n[16]||=[x(`跳转`,-1)]]),_:1},8,[`onClick`]),F(G(O),{size:`tiny`,onClick:t=>Z(e.section_id)},{default:m(()=>[...n[17]||=[x(`读章节`,-1)]]),_:1},8,[`onClick`])]))),128)),M.value.next_cursor?(S(),P(G(O),{key:0,size:`small`,onClick:n[7]||=e=>Y(M.value.next_cursor||``)},{default:m(()=>[...n[18]||=[x(`下一批目录`,-1)]]),_:1})):I(``,!0)])):I(``,!0),N.value?(S(),k(`div`,rt,[`title`in N.value?(S(),k(`p`,it,o(N.value.title)+`（`+o(N.value.section_basis===`bookmark_pages`?`书签页范围，共享页可能重复`:`标题范围`)+`）`,1)):I(``,!0),(S(!0),k(b,null,g(N.value.pages,(e,t)=>(S(),k(`div`,{key:t},[z(`h4`,null,o(N.value.page_basis===`physical`?`页`:`节`)+` `+o(e.page),1),`error`in e?(S(),P(G(ae),{key:0,type:`warning`},{default:m(()=>[x(o(e.error.message),1)]),_:2},1024)):(S(),k(b,{key:1},[z(`p`,at,`偏移 `+o(e.start_offset)+`–`+o(e.end_offset)+o(e.truncated?` · 截断`:``)+o(e.ocr?` · OCR`:``),1),z(`pre`,ot,o(e.text),1),(S(!0),k(b,null,g(e.warnings,e=>(S(),k(`p`,{key:e.code,class:`page-warning`},o(e.message),1))),128))],64))]))),128)),N.value.next_cursor?(S(),P(G(O),{key:1,size:`small`,onClick:te},{default:m(()=>[...n[19]||=[x(`下一批文本（替换当前批）`,-1)]]),_:1})):I(``,!0)])):I(``,!0)]),_:1},8,[`show`]),ee.value?(S(),k(b,{key:1},[n[21]||=z(`h3`,null,`PDF 物理页图`,-1),F(G(pe),{wrap:``,align:`center`},{default:m(()=>[F(G(de),{value:j.value,"onUpdate:value":n[8]||=e=>j.value=e,"aria-label":`归一化裁剪坐标`,placeholder:`可选 x0,y0,x1,y1（0–1）`,style:{width:`210px`}},null,8,[`value`]),F(G(O),{size:`small`,loading:V.value,onClick:ne},{default:m(()=>[...n[20]||=[x(`渲染当前页`,-1)]]),_:1},8,[`loading`])]),_:1}),B.value?(S(),k(`p`,st,o(B.value.width)+` × `+o(B.value.height)+` · 区域 `+o(B.value.clip.join(`, `)),1)):I(``,!0),R.value?(S(),k(`img`,{key:1,src:R.value,alt:`PDF 第 ${G(c)} 页渲染图`,class:`page-image`},null,8,ct)):I(``,!0)],64)):I(``,!0)])]),_:1},8,[`title`])):I(``,!0)]),_:1},8,[`show`,`width`]))}}),[[`__scopeId`,`data-v-0c913188`]]);export{lt as t};