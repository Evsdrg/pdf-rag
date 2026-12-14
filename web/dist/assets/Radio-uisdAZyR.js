import{$ as e,B as t,Ct as n,Et as r,J as i,Jt as a,Kn as o,Kt as s,M as c,Xt as l,Yn as u,Yt as d,Zt as f,bn as p,dn as m,k as h,kt as g,qt as _,vn as v,xn as y,z as b}from"./_plugin-vue_export-helper-De7gl354.js";import{it as x}from"./api-C4XhWWLX.js";import{m as S}from"./index-DbHzFIae.js";var C={tiny:`mini`,small:`tiny`,medium:`small`,large:`medium`,huge:`large`};function w(e){let t=C[e];if(t===void 0)throw Error(`${e} has no smaller size.`);return t}var T=_(`radio`,`
 line-height: var(--n-label-line-height);
 outline: none;
 position: relative;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 align-items: flex-start;
 flex-wrap: nowrap;
 font-size: var(--n-font-size);
 word-break: break-word;
`,[d(`checked`,[a(`dot`,`
 background-color: var(--n-color-active);
 `)]),a(`dot-wrapper`,`
 position: relative;
 flex-shrink: 0;
 flex-grow: 0;
 width: var(--n-radio-size);
 `),_(`radio-input`,`
 position: absolute;
 border: 0;
 width: 0;
 height: 0;
 opacity: 0;
 margin: 0;
 `),a(`dot`,`
 position: absolute;
 top: 50%;
 left: 0;
 transform: translateY(-50%);
 height: var(--n-radio-size);
 width: var(--n-radio-size);
 background: var(--n-color);
 box-shadow: var(--n-box-shadow);
 border-radius: 50%;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 `,[s(`&::before`,`
 content: "";
 opacity: 0;
 position: absolute;
 left: 4px;
 top: 4px;
 height: calc(100% - 8px);
 width: calc(100% - 8px);
 border-radius: 50%;
 transform: scale(.8);
 background: var(--n-dot-color-active);
 transition: 
 opacity .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 transform .3s var(--n-bezier);
 `),d(`checked`,{boxShadow:`var(--n-box-shadow-active)`},[s(`&::before`,`
 opacity: 1;
 transform: scale(1);
 `)])]),a(`label`,`
 color: var(--n-text-color);
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 display: inline-block;
 transition: color .3s var(--n-bezier);
 `),l(`disabled`,`
 cursor: pointer;
 `,[s(`&:hover`,[a(`dot`,{boxShadow:`var(--n-box-shadow-hover)`})]),d(`focus`,[s(`&:not(:active)`,[a(`dot`,{boxShadow:`var(--n-box-shadow-focus)`})])])]),d(`disabled`,`
 cursor: not-allowed;
 `,[a(`dot`,{boxShadow:`var(--n-box-shadow-disabled)`,backgroundColor:`var(--n-color-disabled)`},[s(`&::before`,{backgroundColor:`var(--n-dot-color-disabled)`}),d(`checked`,`
 opacity: 1;
 `)]),a(`label`,{color:`var(--n-text-color-disabled)`}),_(`radio-input`,`
 cursor: not-allowed;
 `)])]),E={name:String,value:{type:[String,Number,Boolean],default:`on`},checked:{type:Boolean,default:void 0},defaultChecked:Boolean,disabled:{type:Boolean,default:void 0},label:String,size:String,onUpdateChecked:[Function,Array],"onUpdate:checked":[Function,Array],checkedValue:{type:Boolean,default:void 0}},D=n(`n-radio-group`);function O(n){let i=y(D,null),{mergedClsPrefixRef:a,mergedComponentPropsRef:s}=t(n),c=x(n,{mergedSize(e){let{size:t}=n;if(t!==void 0)return t;if(i){let{mergedSizeRef:{value:e}}=i;if(e!==void 0)return e}return e?e.mergedSize.value:s?.value?.Radio?.size||`medium`},mergedDisabled(e){return!!(n.disabled||i?.disabledRef.value||e?.disabled.value)}}),{mergedSizeRef:l,mergedDisabledRef:d}=c,f=o(null),p=o(null),m=o(n.defaultChecked),h=u(n,`checked`),_=r(h,m),v=g(()=>i?i.valueRef.value===n.value:_.value),b=g(()=>{let{name:e}=n;if(e!==void 0)return e;if(i)return i.nameRef.value}),S=o(!1);function C(){if(i){let{doUpdateValue:t}=i,{value:r}=n;e(t,r)}else{let{onUpdateChecked:t,"onUpdate:checked":r}=n,{nTriggerFormInput:i,nTriggerFormChange:a}=c;t&&e(t,!0),r&&e(r,!0),i(),a(),m.value=!0}}function w(){d.value||v.value||C()}function T(){w(),f.value&&(f.value.checked=v.value)}function E(){S.value=!1}function O(){S.value=!0}return{mergedClsPrefix:i?i.mergedClsPrefixRef:a,inputRef:f,labelRef:p,mergedName:b,mergedDisabled:d,renderSafeChecked:v,focus:S,mergedSize:l,handleRadioInputChange:T,handleRadioInputBlur:E,handleRadioInputFocus:O}}var k=Object.assign(Object.assign({},h.props),E),A=v({name:`Radio`,props:k,setup(e){let n=O(e),r=h(`Radio`,`-radio`,T,S,e,n.mergedClsPrefix),i=m(()=>{let{mergedSize:{value:e}}=n,{common:{cubicBezierEaseInOut:t},self:{boxShadow:i,boxShadowActive:a,boxShadowDisabled:o,boxShadowFocus:s,boxShadowHover:c,color:l,colorDisabled:u,colorActive:d,textColor:p,textColorDisabled:m,dotColorActive:h,dotColorDisabled:g,labelPadding:_,labelLineHeight:v,labelFontWeight:y,[f(`fontSize`,e)]:b,[f(`radioSize`,e)]:x}}=r.value;return{"--n-bezier":t,"--n-label-line-height":v,"--n-label-font-weight":y,"--n-box-shadow":i,"--n-box-shadow-active":a,"--n-box-shadow-disabled":o,"--n-box-shadow-focus":s,"--n-box-shadow-hover":c,"--n-color":l,"--n-color-active":d,"--n-color-disabled":u,"--n-dot-color-active":h,"--n-dot-color-disabled":g,"--n-font-size":b,"--n-radio-size":x,"--n-text-color":p,"--n-text-color-disabled":m,"--n-label-padding":_}}),{inlineThemeDisabled:a,mergedClsPrefixRef:o,mergedRtlRef:s}=t(e),l=c(`Radio`,s,o),u=a?b(`radio`,m(()=>n.mergedSize.value[0]),i,e):void 0;return Object.assign(n,{rtlEnabled:l,cssVars:a?void 0:i,themeClass:u?.themeClass,onRender:u?.onRender})},render(){let{$slots:e,mergedClsPrefix:t,onRender:n,label:r}=this;return n?.(),p(`label`,{class:[`${t}-radio`,this.themeClass,this.rtlEnabled&&`${t}-radio--rtl`,this.mergedDisabled&&`${t}-radio--disabled`,this.renderSafeChecked&&`${t}-radio--checked`,this.focus&&`${t}-radio--focus`],style:this.cssVars},p(`div`,{class:`${t}-radio__dot-wrapper`},`\xA0`,p(`div`,{class:[`${t}-radio__dot`,this.renderSafeChecked&&`${t}-radio__dot--checked`]}),p(`input`,{ref:`inputRef`,type:`radio`,class:`${t}-radio-input`,value:this.value,name:this.mergedName,checked:this.renderSafeChecked,disabled:this.mergedDisabled,onChange:this.handleRadioInputChange,onFocus:this.handleRadioInputFocus,onBlur:this.handleRadioInputBlur})),i(e.default,e=>!e&&!r?null:p(`div`,{ref:`labelRef`,class:`${t}-radio__label`},e||r)))}});export{D as n,w as r,A as t};