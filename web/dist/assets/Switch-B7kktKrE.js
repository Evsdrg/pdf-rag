import{A as e,Bn as t,Bt as n,D as r,Ft as i,Ln as a,Lt as o,Pt as s,Rt as c,_ as l,bt as u,dn as d,dt as f,g as p,ht as m,kt as h,ln as g,lt as _,nn as v,ut as y,vt as b,x,zt as S}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{T as C}from"./Popover-CLf0UyIH.js";import{v as w,x as T}from"./Spin-BPmyOvaV.js";import{r as E}from"./index-DPDOUZEf.js";function D(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return Object.assign(Object.assign({},E),{iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${h(t,{alpha:.2})}`})}var O={name:`Switch`,common:p,self:D},k=i(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[o(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),o(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),o(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),i(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[x({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),o(`checked, unchecked`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 box-sizing: border-box;
 position: absolute;
 white-space: nowrap;
 top: 0;
 bottom: 0;
 display: flex;
 align-items: center;
 line-height: 1;
 `),o(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),o(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),s(`&:focus`,[o(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),c(`round`,[o(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[o(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),S(`disabled`,[S(`icon`,[c(`rubber-band`,[c(`pressed`,[o(`rail`,[o(`button`,`max-width: var(--n-button-width-pressed);`)])]),o(`rail`,[s(`&:active`,[o(`button`,`max-width: var(--n-button-width-pressed);`)])]),c(`active`,[c(`pressed`,[o(`rail`,[o(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),o(`rail`,[s(`&:active`,[o(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),c(`active`,[o(`rail`,[o(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),o(`rail`,`
 overflow: hidden;
 height: var(--n-rail-height);
 min-width: var(--n-rail-width);
 border-radius: var(--n-rail-border-radius);
 cursor: pointer;
 position: relative;
 transition:
 opacity .3s var(--n-bezier),
 background .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-rail-color);
 `,[o(`button-icon`,`
 color: var(--n-icon-color);
 transition: color .3s var(--n-bezier);
 font-size: calc(var(--n-button-height) - 4px);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 display: flex;
 justify-content: center;
 align-items: center;
 line-height: 1;
 `,[x()]),o(`button`,`
 align-items: center; 
 top: var(--n-offset);
 left: var(--n-offset);
 height: var(--n-button-height);
 width: var(--n-button-width-pressed);
 max-width: var(--n-button-width);
 border-radius: var(--n-button-border-radius);
 background-color: var(--n-button-color);
 box-shadow: var(--n-button-box-shadow);
 box-sizing: border-box;
 cursor: inherit;
 content: "";
 position: absolute;
 transition:
 background-color .3s var(--n-bezier),
 left .3s var(--n-bezier),
 opacity .3s var(--n-bezier),
 max-width .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 `)]),c(`active`,[o(`rail`,`background-color: var(--n-rail-color-active);`)]),c(`loading`,[o(`rail`,`
 cursor: wait;
 `)]),c(`disabled`,[o(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),A=Object.assign(Object.assign({},e.props),{size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]}),j,M=g({name:`Switch`,props:A,slots:Object,setup(r){j===void 0&&(j=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:i,inlineThemeDisabled:o,mergedComponentPropsRef:s}=f(r),c=e(`Switch`,`-switch`,k,O,r,i),l=_(r,{mergedSize(e){return r.size===void 0?e?e.mergedSize.value:s?.value?.Switch?.size||`medium`:r.size}}),{mergedSizeRef:d,mergedDisabledRef:p}=l,m=a(r.defaultValue),h=t(r,`value`),g=C(h,m),b=v(()=>g.value===r.checkedValue),x=a(!1),S=a(!1),E=v(()=>{let{railStyle:e}=r;if(e)return e({focused:S.value,checked:b.value})});function D(e){let{"onUpdate:value":t,onChange:n,onUpdateValue:i}=r,{nTriggerFormInput:a,nTriggerFormChange:o}=l;t&&u(t,e),i&&u(i,e),n&&u(n,e),m.value=e,a(),o()}function A(){let{nTriggerFormFocus:e}=l;e()}function M(){let{nTriggerFormBlur:e}=l;e()}function N(){r.loading||p.value||(g.value===r.checkedValue?D(r.uncheckedValue):D(r.checkedValue))}function P(){S.value=!0,A()}function F(){S.value=!1,M(),x.value=!1}function I(e){r.loading||p.value||e.key===` `&&(g.value===r.checkedValue?D(r.uncheckedValue):D(r.checkedValue),x.value=!1)}function L(e){r.loading||p.value||e.key===` `&&(e.preventDefault(),x.value=!0)}let R=v(()=>{let{value:e}=d,{self:{opacityDisabled:t,railColor:r,railColorActive:i,buttonBoxShadow:a,buttonColor:o,boxShadowFocus:s,loadingColor:l,textColor:u,iconColor:f,[n(`buttonHeight`,e)]:p,[n(`buttonWidth`,e)]:m,[n(`buttonWidthPressed`,e)]:h,[n(`railHeight`,e)]:g,[n(`railWidth`,e)]:_,[n(`railBorderRadius`,e)]:v,[n(`buttonBorderRadius`,e)]:y},common:{cubicBezierEaseInOut:b}}=c.value,x,S,C;return j?(x=`calc((${g} - ${p}) / 2)`,S=`max(${g}, ${p})`,C=`max(${_}, calc(${_} + ${p} - ${g}))`):(x=T((w(g)-w(p))/2),S=T(Math.max(w(g),w(p))),C=w(g)>w(p)?_:T(w(_)+w(p)-w(g))),{"--n-bezier":b,"--n-button-border-radius":y,"--n-button-box-shadow":a,"--n-button-color":o,"--n-button-width":m,"--n-button-width-pressed":h,"--n-button-height":p,"--n-height":S,"--n-offset":x,"--n-opacity-disabled":t,"--n-rail-border-radius":v,"--n-rail-color":r,"--n-rail-color-active":i,"--n-rail-height":g,"--n-rail-width":_,"--n-width":C,"--n-box-shadow-focus":s,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":f}}),z=o?y(`switch`,v(()=>d.value[0]),R,r):void 0;return{handleClick:N,handleBlur:F,handleFocus:P,handleKeyup:I,handleKeydown:L,mergedRailStyle:E,pressed:x,mergedClsPrefix:i,mergedValue:g,checked:b,mergedDisabled:p,cssVars:o?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender}},render(){let{mergedClsPrefix:e,mergedDisabled:t,checked:n,mergedRailStyle:i,onRender:a,$slots:o}=this;a?.();let{checked:s,unchecked:c,icon:u,"checked-icon":f,"unchecked-icon":p}=o,h=!(m(u)&&m(f)&&m(p));return d(`div`,{role:`switch`,"aria-checked":n,class:[`${e}-switch`,this.themeClass,h&&`${e}-switch--icon`,n&&`${e}-switch--active`,t&&`${e}-switch--disabled`,this.round&&`${e}-switch--round`,this.loading&&`${e}-switch--loading`,this.pressed&&`${e}-switch--pressed`,this.rubberBand&&`${e}-switch--rubber-band`],tabindex:this.mergedDisabled?void 0:0,style:this.cssVars,onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},d(`div`,{class:`${e}-switch__rail`,"aria-hidden":`true`,style:i},b(s,t=>b(c,n=>t||n?d(`div`,{"aria-hidden":!0,class:`${e}-switch__children-placeholder`},d(`div`,{class:`${e}-switch__rail-placeholder`},d(`div`,{class:`${e}-switch__button-placeholder`}),t),d(`div`,{class:`${e}-switch__rail-placeholder`},d(`div`,{class:`${e}-switch__button-placeholder`}),n)):null)),d(`div`,{class:`${e}-switch__button`},b(u,t=>b(f,n=>b(p,i=>d(r,null,{default:()=>this.loading?d(l,Object.assign({key:`loading`,clsPrefix:e,strokeWidth:20},this.spinProps)):this.checked&&(n||t)?d(`div`,{class:`${e}-switch__button-icon`,key:n?`checked-icon`:`icon`},n||t):!this.checked&&(i||t)?d(`div`,{class:`${e}-switch__button-icon`,key:i?`unchecked-icon`:`icon`},i||t):null})))),b(s,t=>t&&d(`div`,{key:`checked`,class:`${e}-switch__checked`},t)),b(c,t=>t&&d(`div`,{key:`unchecked`,class:`${e}-switch__unchecked`},t)))))}});export{M as t};