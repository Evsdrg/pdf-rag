import{A as e,Bt as t,Ft as n,Ht as r,Lt as i,N as a,Nt as o,Pt as s,Rt as c,Vt as l,b as u,bt as d,dn as f,dt as p,ln as m,mt as h,nn as g,ut as _,vt as v}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{b as y,f as b,s as x}from"./Spin-BPmyOvaV.js";import{S}from"./index-DPDOUZEf.js";var C=n(`card-content`,`
 flex: 1;
 min-width: 0;
 box-sizing: border-box;
 padding: 0 var(--n-padding-left) var(--n-padding-bottom) var(--n-padding-left);
 font-size: var(--n-font-size);
`),w=s([n(`card`,`
 font-size: var(--n-font-size);
 line-height: var(--n-line-height);
 display: flex;
 flex-direction: column;
 width: 100%;
 box-sizing: border-box;
 position: relative;
 border-radius: var(--n-border-radius);
 background-color: var(--n-color);
 color: var(--n-text-color);
 word-break: break-word;
 transition: 
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[o({background:`var(--n-color-modal)`}),c(`hoverable`,[s(`&:hover`,`box-shadow: var(--n-box-shadow);`)]),c(`content-segmented`,[s(`>`,[n(`card-content`,`
 padding-top: var(--n-padding-bottom);
 `),i(`content-scrollbar`,[s(`>`,[n(`scrollbar-container`,[s(`>`,[n(`card-content`,`
 padding-top: var(--n-padding-bottom);
 `)])])])])])]),c(`content-soft-segmented`,[s(`>`,[n(`card-content`,`
 margin: 0 var(--n-padding-left);
 padding: var(--n-padding-bottom) 0;
 `),i(`content-scrollbar`,[s(`>`,[n(`scrollbar-container`,[s(`>`,[n(`card-content`,`
 margin: 0 var(--n-padding-left);
 padding: var(--n-padding-bottom) 0;
 `)])])])])])]),c(`footer-segmented`,[s(`>`,[i(`footer`,`
 padding-top: var(--n-padding-bottom);
 `)])]),c(`footer-soft-segmented`,[s(`>`,[i(`footer`,`
 padding: var(--n-padding-bottom) 0;
 margin: 0 var(--n-padding-left);
 `)])]),s(`>`,[n(`card-header`,`
 box-sizing: border-box;
 display: flex;
 align-items: center;
 font-size: var(--n-title-font-size);
 padding:
 var(--n-padding-top)
 var(--n-padding-left)
 var(--n-padding-bottom)
 var(--n-padding-left);
 `,[i(`main`,`
 font-weight: var(--n-title-font-weight);
 transition: color .3s var(--n-bezier);
 flex: 1;
 min-width: 0;
 color: var(--n-title-text-color);
 `),i(`extra`,`
 display: flex;
 align-items: center;
 font-size: var(--n-font-size);
 font-weight: 400;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 `),i(`close`,`
 margin: 0 0 0 8px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),i(`action`,`
 box-sizing: border-box;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 background-clip: padding-box;
 background-color: var(--n-action-color);
 `),C,n(`card-content`,[s(`&:first-child`,`
 padding-top: var(--n-padding-bottom);
 `)]),i(`content-scrollbar`,`
 display: flex;
 flex-direction: column;
 `,[s(`>`,[n(`scrollbar-container`,[s(`>`,[C])])]),s(`&:first-child >`,[n(`scrollbar-container`,[s(`>`,[n(`card-content`,`
 padding-top: var(--n-padding-bottom);
 `)])])])]),i(`footer`,`
 box-sizing: border-box;
 padding: 0 var(--n-padding-left) var(--n-padding-bottom) var(--n-padding-left);
 font-size: var(--n-font-size);
 `,[s(`&:first-child`,`
 padding-top: var(--n-padding-bottom);
 `)]),i(`action`,`
 background-color: var(--n-action-color);
 padding: var(--n-padding-bottom) var(--n-padding-left);
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `)]),n(`card-cover`,`
 overflow: hidden;
 width: 100%;
 border-radius: var(--n-border-radius) var(--n-border-radius) 0 0;
 `,[s(`img`,`
 display: block;
 width: 100%;
 `)]),c(`bordered`,`
 border: 1px solid var(--n-border-color);
 `,[s(`&:target`,`border-color: var(--n-color-target);`)]),c(`action-segmented`,[s(`>`,[i(`action`,[s(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)])])]),c(`content-segmented, content-soft-segmented`,[s(`>`,[n(`card-content`,`
 transition: border-color 0.3s var(--n-bezier);
 `,[s(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)]),i(`content-scrollbar`,`
 transition: border-color 0.3s var(--n-bezier);
 `,[s(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)])])]),c(`footer-segmented, footer-soft-segmented`,[s(`>`,[i(`footer`,`
 transition: border-color 0.3s var(--n-bezier);
 `,[s(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)])])]),c(`embedded`,`
 background-color: var(--n-color-embedded);
 `)]),l(n(`card`,`
 background: var(--n-color-modal);
 `,[c(`embedded`,`
 background-color: var(--n-color-embedded-modal);
 `)])),r(n(`card`,`
 background: var(--n-color-popover);
 `,[c(`embedded`,`
 background-color: var(--n-color-embedded-popover);
 `)]))]),T={title:[String,Function],contentClass:String,contentStyle:[Object,String],contentScrollable:Boolean,headerClass:String,headerStyle:[Object,String],headerExtraClass:String,headerExtraStyle:[Object,String],footerClass:String,footerStyle:[Object,String],embedded:Boolean,segmented:{type:[Boolean,Object],default:!1},size:String,bordered:{type:Boolean,default:!0},closable:Boolean,hoverable:Boolean,role:String,onClose:[Function,Array],tag:{type:String,default:`div`},cover:Function,content:[String,Function],footer:Function,action:Function,headerExtra:Function,closeFocusable:Boolean};b(T);var E=Object.assign(Object.assign({},e.props),T),D=m({name:`Card`,props:E,slots:Object,setup(n){let r=()=>{let{onClose:e}=n;e&&d(e)},{inlineThemeDisabled:i,mergedClsPrefixRef:o,mergedRtlRef:s,mergedComponentPropsRef:c}=p(n),l=e(`Card`,`-card`,w,S,n,o),u=a(`Card`,s,o),f=g(()=>n.size||c?.value?.Card?.size||`medium`),m=g(()=>{let e=f.value,{self:{color:n,colorModal:r,colorTarget:i,textColor:a,titleTextColor:o,titleFontWeight:s,borderColor:c,actionColor:u,borderRadius:d,lineHeight:p,closeIconColor:m,closeIconColorHover:h,closeIconColorPressed:g,closeColorHover:_,closeColorPressed:v,closeBorderRadius:b,closeIconSize:x,closeSize:S,boxShadow:C,colorPopover:w,colorEmbedded:T,colorEmbeddedModal:E,colorEmbeddedPopover:D,[t(`padding`,e)]:O,[t(`fontSize`,e)]:k,[t(`titleFontSize`,e)]:A},common:{cubicBezierEaseInOut:j}}=l.value,{top:M,left:N,bottom:P}=y(O);return{"--n-bezier":j,"--n-border-radius":d,"--n-color":n,"--n-color-modal":r,"--n-color-popover":w,"--n-color-embedded":T,"--n-color-embedded-modal":E,"--n-color-embedded-popover":D,"--n-color-target":i,"--n-text-color":a,"--n-line-height":p,"--n-action-color":u,"--n-title-text-color":o,"--n-title-font-weight":s,"--n-close-icon-color":m,"--n-close-icon-color-hover":h,"--n-close-icon-color-pressed":g,"--n-close-color-hover":_,"--n-close-color-pressed":v,"--n-border-color":c,"--n-box-shadow":C,"--n-padding-top":M,"--n-padding-bottom":P,"--n-padding-left":N,"--n-font-size":k,"--n-title-font-size":A,"--n-close-size":S,"--n-close-icon-size":x,"--n-close-border-radius":b}}),h=i?_(`card`,g(()=>f.value[0]),m,n):void 0;return{rtlEnabled:u,mergedClsPrefix:o,mergedTheme:l,handleCloseClick:r,cssVars:i?void 0:m,themeClass:h?.themeClass,onRender:h?.onRender}},render(){let{segmented:e,bordered:t,hoverable:n,mergedClsPrefix:r,rtlEnabled:i,onRender:a,embedded:o,tag:s,$slots:c}=this;return a?.(),f(s,{class:[`${r}-card`,this.themeClass,o&&`${r}-card--embedded`,{[`${r}-card--rtl`]:i,[`${r}-card--content-scrollable`]:this.contentScrollable,[`${r}-card--content${typeof e!=`boolean`&&e.content===`soft`?`-soft`:``}-segmented`]:e===!0||e!==!1&&e.content,[`${r}-card--footer${typeof e!=`boolean`&&e.footer===`soft`?`-soft`:``}-segmented`]:e===!0||e!==!1&&e.footer,[`${r}-card--action-segmented`]:e===!0||e!==!1&&e.action,[`${r}-card--bordered`]:t,[`${r}-card--hoverable`]:n}],style:this.cssVars,role:this.role},v(c.cover,e=>{let t=this.cover?h([this.cover()]):e;return t&&f(`div`,{class:`${r}-card-cover`,role:`none`},t)}),v(c.header,e=>{let{title:t}=this,n=t?h(typeof t==`function`?[t()]:[t]):e;return n||this.closable?f(`div`,{class:[`${r}-card-header`,this.headerClass],style:this.headerStyle,role:`heading`},f(`div`,{class:`${r}-card-header__main`,role:`heading`},n),v(c[`header-extra`],e=>{let t=this.headerExtra?h([this.headerExtra()]):e;return t&&f(`div`,{class:[`${r}-card-header__extra`,this.headerExtraClass],style:this.headerExtraStyle},t)}),this.closable&&f(u,{clsPrefix:r,class:`${r}-card-header__close`,onClick:this.handleCloseClick,focusable:this.closeFocusable,absolute:!0})):null}),v(c.default,e=>{let{content:t}=this,n=t?h(typeof t==`function`?[t()]:[t]):e;return n?this.contentScrollable?f(x,{class:`${r}-card__content-scrollbar`,contentClass:[`${r}-card-content`,this.contentClass],contentStyle:this.contentStyle},n):f(`div`,{class:[`${r}-card-content`,this.contentClass],style:this.contentStyle,role:`none`},n):null}),v(c.footer,e=>{let t=this.footer?h([this.footer()]):e;return t&&f(`div`,{class:[`${r}-card__footer`,this.footerClass],style:this.footerStyle,role:`none`},t)}),v(c.action,e=>{let t=this.action?h([this.action()]):e;return t&&f(`div`,{class:`${r}-card__action`,role:`none`},t)}))}});export{D as t};