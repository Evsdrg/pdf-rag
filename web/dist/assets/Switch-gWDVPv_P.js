import{Ct as e,E as t,Ft as n,G as r,Gt as i,H as a,Ht as o,I as s,Kt as c,L as l,Rn as u,Rt as d,Ut as f,Vn as p,Wt as m,X as h,an as g,b as _,fn as v,jt as y,k as b,mn as x,qt as S,v as C,w}from"./_plugin-vue_export-helper-Bw7n2zJo.js";import{H as T}from"./api-C5yY8es4.js";import{n as E}from"./index-DI29zkrP.js";function D(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return Object.assign(Object.assign({},E),{iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${y(t,{alpha:.2})}`})}var O={name:`Switch`,common:C,self:D},k=f(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[m(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),m(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),m(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),f(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[w({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),m(`checked, unchecked`,`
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
 `),m(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),m(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),o(`&:focus`,[m(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),i(`round`,[m(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[m(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),c(`disabled`,[c(`icon`,[i(`rubber-band`,[i(`pressed`,[m(`rail`,[m(`button`,`max-width: var(--n-button-width-pressed);`)])]),m(`rail`,[o(`&:active`,[m(`button`,`max-width: var(--n-button-width-pressed);`)])]),i(`active`,[i(`pressed`,[m(`rail`,[m(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),m(`rail`,[o(`&:active`,[m(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),i(`active`,[m(`rail`,[m(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),m(`rail`,`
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
 `,[m(`button-icon`,`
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
 `,[w()]),m(`button`,`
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
 `)]),i(`active`,[m(`rail`,`background-color: var(--n-rail-color-active);`)]),i(`loading`,[m(`rail`,`
 cursor: wait;
 `)]),i(`disabled`,[m(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),A=Object.assign(Object.assign({},b.props),{size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]}),j,M=v({name:`Switch`,props:A,slots:Object,setup(t){j===void 0&&(j=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedComponentPropsRef:a}=l(t),o=b(`Switch`,`-switch`,k,O,t,r),c=T(t,{mergedSize(e){return t.size===void 0?e?e.mergedSize.value:a?.value?.Switch?.size||`medium`:t.size}}),{mergedSizeRef:f,mergedDisabledRef:m}=c,_=u(t.defaultValue),v=p(t,`value`),y=e(v,_),x=g(()=>y.value===t.checkedValue),C=u(!1),w=u(!1),E=g(()=>{let{railStyle:e}=t;if(e)return e({focused:w.value,checked:x.value})});function D(e){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=t,{nTriggerFormInput:a,nTriggerFormChange:o}=c;n&&h(n,e),i&&h(i,e),r&&h(r,e),_.value=e,a(),o()}function A(){let{nTriggerFormFocus:e}=c;e()}function M(){let{nTriggerFormBlur:e}=c;e()}function N(){t.loading||m.value||(y.value===t.checkedValue?D(t.uncheckedValue):D(t.checkedValue))}function P(){w.value=!0,A()}function F(){w.value=!1,M(),C.value=!1}function I(e){t.loading||m.value||e.key===` `&&(y.value===t.checkedValue?D(t.uncheckedValue):D(t.checkedValue),C.value=!1)}function L(e){t.loading||m.value||e.key===` `&&(e.preventDefault(),C.value=!0)}let R=g(()=>{let{value:e}=f,{self:{opacityDisabled:t,railColor:r,railColorActive:i,buttonBoxShadow:a,buttonColor:s,boxShadowFocus:c,loadingColor:l,textColor:u,iconColor:p,[S(`buttonHeight`,e)]:m,[S(`buttonWidth`,e)]:h,[S(`buttonWidthPressed`,e)]:g,[S(`railHeight`,e)]:_,[S(`railWidth`,e)]:v,[S(`railBorderRadius`,e)]:y,[S(`buttonBorderRadius`,e)]:b},common:{cubicBezierEaseInOut:x}}=o.value,C,w,T;return j?(C=`calc((${_} - ${m}) / 2)`,w=`max(${_}, ${m})`,T=`max(${v}, calc(${v} + ${m} - ${_}))`):(C=d((n(_)-n(m))/2),w=d(Math.max(n(_),n(m))),T=n(_)>n(m)?v:d(n(v)+n(m)-n(_))),{"--n-bezier":x,"--n-button-border-radius":b,"--n-button-box-shadow":a,"--n-button-color":s,"--n-button-width":h,"--n-button-width-pressed":g,"--n-button-height":m,"--n-height":w,"--n-offset":C,"--n-opacity-disabled":t,"--n-rail-border-radius":y,"--n-rail-color":r,"--n-rail-color-active":i,"--n-rail-height":_,"--n-rail-width":v,"--n-width":T,"--n-box-shadow-focus":c,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":p}}),z=i?s(`switch`,g(()=>f.value[0]),R,t):void 0;return{handleClick:N,handleBlur:F,handleFocus:P,handleKeyup:I,handleKeydown:L,mergedRailStyle:E,pressed:C,mergedClsPrefix:r,mergedValue:y,checked:x,mergedDisabled:m,cssVars:i?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender}},render(){let{mergedClsPrefix:e,mergedDisabled:n,checked:i,mergedRailStyle:o,onRender:s,$slots:c}=this;s?.();let{checked:l,unchecked:u,icon:d,"checked-icon":f,"unchecked-icon":p}=c,m=!(a(d)&&a(f)&&a(p));return x(`div`,{role:`switch`,"aria-checked":i,class:[`${e}-switch`,this.themeClass,m&&`${e}-switch--icon`,i&&`${e}-switch--active`,n&&`${e}-switch--disabled`,this.round&&`${e}-switch--round`,this.loading&&`${e}-switch--loading`,this.pressed&&`${e}-switch--pressed`,this.rubberBand&&`${e}-switch--rubber-band`],tabindex:this.mergedDisabled?void 0:0,style:this.cssVars,onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},x(`div`,{class:`${e}-switch__rail`,"aria-hidden":`true`,style:o},r(l,t=>r(u,n=>t||n?x(`div`,{"aria-hidden":!0,class:`${e}-switch__children-placeholder`},x(`div`,{class:`${e}-switch__rail-placeholder`},x(`div`,{class:`${e}-switch__button-placeholder`}),t),x(`div`,{class:`${e}-switch__rail-placeholder`},x(`div`,{class:`${e}-switch__button-placeholder`}),n)):null)),x(`div`,{class:`${e}-switch__button`},r(d,n=>r(f,i=>r(p,r=>x(t,null,{default:()=>this.loading?x(_,Object.assign({key:`loading`,clsPrefix:e,strokeWidth:20},this.spinProps)):this.checked&&(i||n)?x(`div`,{class:`${e}-switch__button-icon`,key:i?`checked-icon`:`icon`},i||n):!this.checked&&(r||n)?x(`div`,{class:`${e}-switch__button-icon`,key:r?`unchecked-icon`:`icon`},r||n):null})))),r(l,t=>t&&x(`div`,{key:`checked`,class:`${e}-switch__checked`},t)),r(u,t=>t&&x(`div`,{key:`unchecked`,class:`${e}-switch__unchecked`},t)))))}});export{M as t};