import{Bt as e,Ft as t,It as n,Mt as r,Nt as i,O as a,Rt as o,ct as s,en as c,ft as l,gt as u,j as d,jt as f,ln as p,lt as m,sn as h,v as g,vt as _,zt as v}from"./_plugin-vue_export-helper-6BoHutgM.js";import{o as y,u as b,v as x}from"./Spin-DDX6xpdg.js";import{S}from"./index-51VasWR8.js";var C=i(`card-content`,`
 flex: 1;
 min-width: 0;
 box-sizing: border-box;
 padding: 0 var(--n-padding-left) var(--n-padding-bottom) var(--n-padding-left);
 font-size: var(--n-font-size);
`),w=r([i(`card`,`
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
 `,[f({background:`var(--n-color-modal)`}),n(`hoverable`,[r(`&:hover`,`box-shadow: var(--n-box-shadow);`)]),n(`content-segmented`,[r(`>`,[i(`card-content`,`
 padding-top: var(--n-padding-bottom);
 `),t(`content-scrollbar`,[r(`>`,[i(`scrollbar-container`,[r(`>`,[i(`card-content`,`
 padding-top: var(--n-padding-bottom);
 `)])])])])])]),n(`content-soft-segmented`,[r(`>`,[i(`card-content`,`
 margin: 0 var(--n-padding-left);
 padding: var(--n-padding-bottom) 0;
 `),t(`content-scrollbar`,[r(`>`,[i(`scrollbar-container`,[r(`>`,[i(`card-content`,`
 margin: 0 var(--n-padding-left);
 padding: var(--n-padding-bottom) 0;
 `)])])])])])]),n(`footer-segmented`,[r(`>`,[t(`footer`,`
 padding-top: var(--n-padding-bottom);
 `)])]),n(`footer-soft-segmented`,[r(`>`,[t(`footer`,`
 padding: var(--n-padding-bottom) 0;
 margin: 0 var(--n-padding-left);
 `)])]),r(`>`,[i(`card-header`,`
 box-sizing: border-box;
 display: flex;
 align-items: center;
 font-size: var(--n-title-font-size);
 padding:
 var(--n-padding-top)
 var(--n-padding-left)
 var(--n-padding-bottom)
 var(--n-padding-left);
 `,[t(`main`,`
 font-weight: var(--n-title-font-weight);
 transition: color .3s var(--n-bezier);
 flex: 1;
 min-width: 0;
 color: var(--n-title-text-color);
 `),t(`extra`,`
 display: flex;
 align-items: center;
 font-size: var(--n-font-size);
 font-weight: 400;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 `),t(`close`,`
 margin: 0 0 0 8px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),t(`action`,`
 box-sizing: border-box;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 background-clip: padding-box;
 background-color: var(--n-action-color);
 `),C,i(`card-content`,[r(`&:first-child`,`
 padding-top: var(--n-padding-bottom);
 `)]),t(`content-scrollbar`,`
 display: flex;
 flex-direction: column;
 `,[r(`>`,[i(`scrollbar-container`,[r(`>`,[C])])]),r(`&:first-child >`,[i(`scrollbar-container`,[r(`>`,[i(`card-content`,`
 padding-top: var(--n-padding-bottom);
 `)])])])]),t(`footer`,`
 box-sizing: border-box;
 padding: 0 var(--n-padding-left) var(--n-padding-bottom) var(--n-padding-left);
 font-size: var(--n-font-size);
 `,[r(`&:first-child`,`
 padding-top: var(--n-padding-bottom);
 `)]),t(`action`,`
 background-color: var(--n-action-color);
 padding: var(--n-padding-bottom) var(--n-padding-left);
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `)]),i(`card-cover`,`
 overflow: hidden;
 width: 100%;
 border-radius: var(--n-border-radius) var(--n-border-radius) 0 0;
 `,[r(`img`,`
 display: block;
 width: 100%;
 `)]),n(`bordered`,`
 border: 1px solid var(--n-border-color);
 `,[r(`&:target`,`border-color: var(--n-color-target);`)]),n(`action-segmented`,[r(`>`,[t(`action`,[r(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)])])]),n(`content-segmented, content-soft-segmented`,[r(`>`,[i(`card-content`,`
 transition: border-color 0.3s var(--n-bezier);
 `,[r(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)]),t(`content-scrollbar`,`
 transition: border-color 0.3s var(--n-bezier);
 `,[r(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)])])]),n(`footer-segmented, footer-soft-segmented`,[r(`>`,[t(`footer`,`
 transition: border-color 0.3s var(--n-bezier);
 `,[r(`&:not(:first-child)`,`
 border-top: 1px solid var(--n-border-color);
 `)])])]),n(`embedded`,`
 background-color: var(--n-color-embedded);
 `)]),v(i(`card`,`
 background: var(--n-color-modal);
 `,[n(`embedded`,`
 background-color: var(--n-color-embedded-modal);
 `)])),e(i(`card`,`
 background: var(--n-color-popover);
 `,[n(`embedded`,`
 background-color: var(--n-color-embedded-popover);
 `)]))]),T={title:[String,Function],contentClass:String,contentStyle:[Object,String],contentScrollable:Boolean,headerClass:String,headerStyle:[Object,String],headerExtraClass:String,headerExtraStyle:[Object,String],footerClass:String,footerStyle:[Object,String],embedded:Boolean,segmented:{type:[Boolean,Object],default:!1},size:String,bordered:{type:Boolean,default:!0},closable:Boolean,hoverable:Boolean,role:String,onClose:[Function,Array],tag:{type:String,default:`div`},cover:Function,content:[String,Function],footer:Function,action:Function,headerExtra:Function,closeFocusable:Boolean};b(T);var E=Object.assign(Object.assign({},a.props),T),D=h({name:`Card`,props:E,slots:Object,setup(e){let t=()=>{let{onClose:t}=e;t&&_(t)},{inlineThemeDisabled:n,mergedClsPrefixRef:r,mergedRtlRef:i,mergedComponentPropsRef:l}=m(e),u=a(`Card`,`-card`,w,S,e,r),f=d(`Card`,i,r),p=c(()=>e.size||l?.value?.Card?.size||`medium`),h=c(()=>{let e=p.value,{self:{color:t,colorModal:n,colorTarget:r,textColor:i,titleTextColor:a,titleFontWeight:s,borderColor:c,actionColor:l,borderRadius:d,lineHeight:f,closeIconColor:m,closeIconColorHover:h,closeIconColorPressed:g,closeColorHover:_,closeColorPressed:v,closeBorderRadius:y,closeIconSize:b,closeSize:S,boxShadow:C,colorPopover:w,colorEmbedded:T,colorEmbeddedModal:E,colorEmbeddedPopover:D,[o(`padding`,e)]:O,[o(`fontSize`,e)]:k,[o(`titleFontSize`,e)]:A},common:{cubicBezierEaseInOut:j}}=u.value,{top:M,left:N,bottom:P}=x(O);return{"--n-bezier":j,"--n-border-radius":d,"--n-color":t,"--n-color-modal":n,"--n-color-popover":w,"--n-color-embedded":T,"--n-color-embedded-modal":E,"--n-color-embedded-popover":D,"--n-color-target":r,"--n-text-color":i,"--n-line-height":f,"--n-action-color":l,"--n-title-text-color":a,"--n-title-font-weight":s,"--n-close-icon-color":m,"--n-close-icon-color-hover":h,"--n-close-icon-color-pressed":g,"--n-close-color-hover":_,"--n-close-color-pressed":v,"--n-border-color":c,"--n-box-shadow":C,"--n-padding-top":M,"--n-padding-bottom":P,"--n-padding-left":N,"--n-font-size":k,"--n-title-font-size":A,"--n-close-size":S,"--n-close-icon-size":b,"--n-close-border-radius":y}}),g=n?s(`card`,c(()=>p.value[0]),h,e):void 0;return{rtlEnabled:f,mergedClsPrefix:r,mergedTheme:u,handleCloseClick:t,cssVars:n?void 0:h,themeClass:g?.themeClass,onRender:g?.onRender}},render(){let{segmented:e,bordered:t,hoverable:n,mergedClsPrefix:r,rtlEnabled:i,onRender:a,embedded:o,tag:s,$slots:c}=this;return a?.(),p(s,{class:[`${r}-card`,this.themeClass,o&&`${r}-card--embedded`,{[`${r}-card--rtl`]:i,[`${r}-card--content-scrollable`]:this.contentScrollable,[`${r}-card--content${typeof e!=`boolean`&&e.content===`soft`?`-soft`:``}-segmented`]:e===!0||e!==!1&&e.content,[`${r}-card--footer${typeof e!=`boolean`&&e.footer===`soft`?`-soft`:``}-segmented`]:e===!0||e!==!1&&e.footer,[`${r}-card--action-segmented`]:e===!0||e!==!1&&e.action,[`${r}-card--bordered`]:t,[`${r}-card--hoverable`]:n}],style:this.cssVars,role:this.role},u(c.cover,e=>{let t=this.cover?l([this.cover()]):e;return t&&p(`div`,{class:`${r}-card-cover`,role:`none`},t)}),u(c.header,e=>{let{title:t}=this,n=t?l(typeof t==`function`?[t()]:[t]):e;return n||this.closable?p(`div`,{class:[`${r}-card-header`,this.headerClass],style:this.headerStyle,role:`heading`},p(`div`,{class:`${r}-card-header__main`,role:`heading`},n),u(c[`header-extra`],e=>{let t=this.headerExtra?l([this.headerExtra()]):e;return t&&p(`div`,{class:[`${r}-card-header__extra`,this.headerExtraClass],style:this.headerExtraStyle},t)}),this.closable&&p(g,{clsPrefix:r,class:`${r}-card-header__close`,onClick:this.handleCloseClick,focusable:this.closeFocusable,absolute:!0})):null}),u(c.default,e=>{let{content:t}=this,n=t?l(typeof t==`function`?[t()]:[t]):e;return n?this.contentScrollable?p(y,{class:`${r}-card__content-scrollbar`,contentClass:[`${r}-card-content`,this.contentClass],contentStyle:this.contentStyle},n):p(`div`,{class:[`${r}-card-content`,this.contentClass],style:this.contentStyle,role:`none`},n):null}),u(c.footer,e=>{let t=this.footer?l([this.footer()]):e;return t&&p(`div`,{class:[`${r}-card__footer`,this.footerClass],style:this.footerStyle,role:`none`},t)}),u(c.action,e=>{let t=this.action?l([this.action()]):e;return t&&p(`div`,{class:`${r}-card__action`,role:`none`},t)}))}});export{D as t};