import{Dt as e,Fn as t,Ft as n,It as r,Lt as i,Mt as a,Nt as o,O as s,Rn as c,Rt as l,T as u,ct as d,en as f,gt as p,h as m,ln as h,lt as g,m as _,pt as v,sn as y,st as b,vt as x,y as S}from"./_plugin-vue_export-helper-6BoHutgM.js";import{g as C,y as w}from"./Spin-DDX6xpdg.js";import{r as T}from"./get-slot-Dqr9Qs1B.js";import{r as E}from"./index-51VasWR8.js";function D(t){let{primaryColor:n,opacityDisabled:r,borderRadius:i,textColor3:a}=t;return Object.assign(Object.assign({},E),{iconColor:a,textColor:`white`,loadingColor:n,opacityDisabled:r,railColor:`rgba(0, 0, 0, .14)`,railColorActive:n,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:i,railBorderRadiusMedium:i,railBorderRadiusLarge:i,buttonBorderRadiusSmall:i,buttonBorderRadiusMedium:i,buttonBorderRadiusLarge:i,boxShadowFocus:`0 0 0 2px ${e(n,{alpha:.2})}`})}var O={name:`Switch`,common:_,self:D},k=o(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[n(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),n(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),n(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),o(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[S({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),n(`checked, unchecked`,`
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
 `),n(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),n(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),a(`&:focus`,[n(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),r(`round`,[n(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[n(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),i(`disabled`,[i(`icon`,[r(`rubber-band`,[r(`pressed`,[n(`rail`,[n(`button`,`max-width: var(--n-button-width-pressed);`)])]),n(`rail`,[a(`&:active`,[n(`button`,`max-width: var(--n-button-width-pressed);`)])]),r(`active`,[r(`pressed`,[n(`rail`,[n(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),n(`rail`,[a(`&:active`,[n(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),r(`active`,[n(`rail`,[n(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),n(`rail`,`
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
 `,[n(`button-icon`,`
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
 `,[S()]),n(`button`,`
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
 `)]),r(`active`,[n(`rail`,`background-color: var(--n-rail-color-active);`)]),r(`loading`,[n(`rail`,`
 cursor: wait;
 `)]),r(`disabled`,[n(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),A=Object.assign(Object.assign({},s.props),{size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]}),j,M=y({name:`Switch`,props:A,slots:Object,setup(e){j===void 0&&(j=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:n,inlineThemeDisabled:r,mergedComponentPropsRef:i}=g(e),a=s(`Switch`,`-switch`,k,O,e,n),o=b(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:i?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:u,mergedDisabledRef:p}=o,m=t(e.defaultValue),h=c(e,`value`),_=T(h,m),v=f(()=>_.value===e.checkedValue),y=t(!1),S=t(!1),E=f(()=>{let{railStyle:t}=e;if(t)return t({focused:S.value,checked:v.value})});function D(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:s}=o;n&&x(n,t),i&&x(i,t),r&&x(r,t),m.value=t,a(),s()}function A(){let{nTriggerFormFocus:e}=o;e()}function M(){let{nTriggerFormBlur:e}=o;e()}function N(){e.loading||p.value||(_.value===e.checkedValue?D(e.uncheckedValue):D(e.checkedValue))}function P(){S.value=!0,A()}function F(){S.value=!1,M(),y.value=!1}function I(t){e.loading||p.value||t.key===` `&&(_.value===e.checkedValue?D(e.uncheckedValue):D(e.checkedValue),y.value=!1)}function L(t){e.loading||p.value||t.key===` `&&(t.preventDefault(),y.value=!0)}let R=f(()=>{let{value:e}=u,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:o,boxShadowFocus:s,loadingColor:c,textColor:d,iconColor:f,[l(`buttonHeight`,e)]:p,[l(`buttonWidth`,e)]:m,[l(`buttonWidthPressed`,e)]:h,[l(`railHeight`,e)]:g,[l(`railWidth`,e)]:_,[l(`railBorderRadius`,e)]:v,[l(`buttonBorderRadius`,e)]:y},common:{cubicBezierEaseInOut:b}}=a.value,x,S,T;return j?(x=`calc((${g} - ${p}) / 2)`,S=`max(${g}, ${p})`,T=`max(${_}, calc(${_} + ${p} - ${g}))`):(x=w((C(g)-C(p))/2),S=w(Math.max(C(g),C(p))),T=C(g)>C(p)?_:w(C(_)+C(p)-C(g))),{"--n-bezier":b,"--n-button-border-radius":y,"--n-button-box-shadow":i,"--n-button-color":o,"--n-button-width":m,"--n-button-width-pressed":h,"--n-button-height":p,"--n-height":S,"--n-offset":x,"--n-opacity-disabled":t,"--n-rail-border-radius":v,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":g,"--n-rail-width":_,"--n-width":T,"--n-box-shadow-focus":s,"--n-loading-color":c,"--n-text-color":d,"--n-icon-color":f}}),z=r?d(`switch`,f(()=>u.value[0]),R,e):void 0;return{handleClick:N,handleBlur:F,handleFocus:P,handleKeyup:I,handleKeydown:L,mergedRailStyle:E,pressed:y,mergedClsPrefix:n,mergedValue:_,checked:v,mergedDisabled:p,cssVars:r?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender}},render(){let{mergedClsPrefix:e,mergedDisabled:t,checked:n,mergedRailStyle:r,onRender:i,$slots:a}=this;i?.();let{checked:o,unchecked:s,icon:c,"checked-icon":l,"unchecked-icon":d}=a,f=!(v(c)&&v(l)&&v(d));return h(`div`,{role:`switch`,"aria-checked":n,class:[`${e}-switch`,this.themeClass,f&&`${e}-switch--icon`,n&&`${e}-switch--active`,t&&`${e}-switch--disabled`,this.round&&`${e}-switch--round`,this.loading&&`${e}-switch--loading`,this.pressed&&`${e}-switch--pressed`,this.rubberBand&&`${e}-switch--rubber-band`],tabindex:this.mergedDisabled?void 0:0,style:this.cssVars,onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},h(`div`,{class:`${e}-switch__rail`,"aria-hidden":`true`,style:r},p(o,t=>p(s,n=>t||n?h(`div`,{"aria-hidden":!0,class:`${e}-switch__children-placeholder`},h(`div`,{class:`${e}-switch__rail-placeholder`},h(`div`,{class:`${e}-switch__button-placeholder`}),t),h(`div`,{class:`${e}-switch__rail-placeholder`},h(`div`,{class:`${e}-switch__button-placeholder`}),n)):null)),h(`div`,{class:`${e}-switch__button`},p(c,t=>p(l,n=>p(d,r=>h(u,null,{default:()=>this.loading?h(m,Object.assign({key:`loading`,clsPrefix:e,strokeWidth:20},this.spinProps)):this.checked&&(n||t)?h(`div`,{class:`${e}-switch__button-icon`,key:n?`checked-icon`:`icon`},n||t):!this.checked&&(r||t)?h(`div`,{class:`${e}-switch__button-icon`,key:r?`unchecked-icon`:`icon`},r||t):null})))),p(o,t=>t&&h(`div`,{key:`checked`,class:`${e}-switch__checked`},t)),p(s,t=>t&&h(`div`,{key:`unchecked`,class:`${e}-switch__unchecked`},t)))))}});export{M as t};