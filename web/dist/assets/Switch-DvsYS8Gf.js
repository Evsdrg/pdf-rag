import{$ as e,B as t,E as n,Et as r,Ft as i,G as a,Ht as o,J as s,Jt as c,Kn as l,Kt as u,Xt as d,Yn as f,Yt as p,Zt as m,b as h,bn as g,dn as _,k as v,qt as y,v as b,vn as x,w as S,z as C,zt as w}from"./_plugin-vue_export-helper-De7gl354.js";import{ct as T}from"./api-BnCWEDkp.js";import{r as E}from"./index-qZKioM-I.js";function D(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:a}=e;return Object.assign(Object.assign({},E),{iconColor:a,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${i(t,{alpha:.2})}`})}var O={name:`Switch`,common:b,self:D},k=y(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[c(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),c(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),c(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),y(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[S({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),c(`checked, unchecked`,`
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
 `),c(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),c(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),u(`&:focus`,[c(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),p(`round`,[c(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[c(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),d(`disabled`,[d(`icon`,[p(`rubber-band`,[p(`pressed`,[c(`rail`,[c(`button`,`max-width: var(--n-button-width-pressed);`)])]),c(`rail`,[u(`&:active`,[c(`button`,`max-width: var(--n-button-width-pressed);`)])]),p(`active`,[p(`pressed`,[c(`rail`,[c(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),c(`rail`,[u(`&:active`,[c(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),p(`active`,[c(`rail`,[c(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),c(`rail`,`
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
 `,[c(`button-icon`,`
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
 `,[S()]),c(`button`,`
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
 `)]),p(`active`,[c(`rail`,`background-color: var(--n-rail-color-active);`)]),p(`loading`,[c(`rail`,`
 cursor: wait;
 `)]),p(`disabled`,[c(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),A=Object.assign(Object.assign({},v.props),{size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]}),j,M=x({name:`Switch`,props:A,slots:Object,setup(n){j===void 0&&(j=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedComponentPropsRef:s}=t(n),c=v(`Switch`,`-switch`,k,O,n,i),u=T(n,{mergedSize(e){return n.size===void 0?e?e.mergedSize.value:s?.value?.Switch?.size||`medium`:n.size}}),{mergedSizeRef:d,mergedDisabledRef:p}=u,h=l(n.defaultValue),g=f(n,`value`),y=r(g,h),b=_(()=>y.value===n.checkedValue),x=l(!1),S=l(!1),E=_(()=>{let{railStyle:e}=n;if(e)return e({focused:S.value,checked:b.value})});function D(t){let{"onUpdate:value":r,onChange:i,onUpdateValue:a}=n,{nTriggerFormInput:o,nTriggerFormChange:s}=u;r&&e(r,t),a&&e(a,t),i&&e(i,t),h.value=t,o(),s()}function A(){let{nTriggerFormFocus:e}=u;e()}function M(){let{nTriggerFormBlur:e}=u;e()}function N(){n.loading||p.value||(y.value===n.checkedValue?D(n.uncheckedValue):D(n.checkedValue))}function P(){S.value=!0,A()}function F(){S.value=!1,M(),x.value=!1}function I(e){n.loading||p.value||e.key===` `&&(y.value===n.checkedValue?D(n.uncheckedValue):D(n.checkedValue),x.value=!1)}function L(e){n.loading||p.value||e.key===` `&&(e.preventDefault(),x.value=!0)}let R=_(()=>{let{value:e}=d,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:s,loadingColor:l,textColor:u,iconColor:f,[m(`buttonHeight`,e)]:p,[m(`buttonWidth`,e)]:h,[m(`buttonWidthPressed`,e)]:g,[m(`railHeight`,e)]:_,[m(`railWidth`,e)]:v,[m(`railBorderRadius`,e)]:y,[m(`buttonBorderRadius`,e)]:b},common:{cubicBezierEaseInOut:x}}=c.value,S,C,T;return j?(S=`calc((${_} - ${p}) / 2)`,C=`max(${_}, ${p})`,T=`max(${v}, calc(${v} + ${p} - ${_}))`):(S=o((w(_)-w(p))/2),C=o(Math.max(w(_),w(p))),T=w(_)>w(p)?v:o(w(v)+w(p)-w(_))),{"--n-bezier":x,"--n-button-border-radius":b,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":h,"--n-button-width-pressed":g,"--n-button-height":p,"--n-height":C,"--n-offset":S,"--n-opacity-disabled":t,"--n-rail-border-radius":y,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":_,"--n-rail-width":v,"--n-width":T,"--n-box-shadow-focus":s,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":f}}),z=a?C(`switch`,_(()=>d.value[0]),R,n):void 0;return{handleClick:N,handleBlur:F,handleFocus:P,handleKeyup:I,handleKeydown:L,mergedRailStyle:E,pressed:x,mergedClsPrefix:i,mergedValue:y,checked:b,mergedDisabled:p,cssVars:a?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender}},render(){let{mergedClsPrefix:e,mergedDisabled:t,checked:r,mergedRailStyle:i,onRender:o,$slots:c}=this;o?.();let{checked:l,unchecked:u,icon:d,"checked-icon":f,"unchecked-icon":p}=c,m=!(a(d)&&a(f)&&a(p));return g(`div`,{role:`switch`,"aria-checked":r,class:[`${e}-switch`,this.themeClass,m&&`${e}-switch--icon`,r&&`${e}-switch--active`,t&&`${e}-switch--disabled`,this.round&&`${e}-switch--round`,this.loading&&`${e}-switch--loading`,this.pressed&&`${e}-switch--pressed`,this.rubberBand&&`${e}-switch--rubber-band`],tabindex:this.mergedDisabled?void 0:0,style:this.cssVars,onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},g(`div`,{class:`${e}-switch__rail`,"aria-hidden":`true`,style:i},s(l,t=>s(u,n=>t||n?g(`div`,{"aria-hidden":!0,class:`${e}-switch__children-placeholder`},g(`div`,{class:`${e}-switch__rail-placeholder`},g(`div`,{class:`${e}-switch__button-placeholder`}),t),g(`div`,{class:`${e}-switch__rail-placeholder`},g(`div`,{class:`${e}-switch__button-placeholder`}),n)):null)),g(`div`,{class:`${e}-switch__button`},s(d,t=>s(f,r=>s(p,i=>g(n,null,{default:()=>this.loading?g(h,Object.assign({key:`loading`,clsPrefix:e,strokeWidth:20},this.spinProps)):this.checked&&(r||t)?g(`div`,{class:`${e}-switch__button-icon`,key:r?`checked-icon`:`icon`},r||t):!this.checked&&(i||t)?g(`div`,{class:`${e}-switch__button-icon`,key:i?`unchecked-icon`:`icon`},i||t):null})))),s(l,t=>t&&g(`div`,{key:`checked`,class:`${e}-switch__checked`},t)),s(u,t=>t&&g(`div`,{key:`unchecked`,class:`${e}-switch__unchecked`},t)))))}});export{M as t};