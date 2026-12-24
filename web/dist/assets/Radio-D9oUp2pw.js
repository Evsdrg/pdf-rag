import{A as e,Bn as t,Bt as n,Et as r,Ft as i,Ln as a,Lt as o,N as s,Ot as c,Pt as l,Rt as u,bt as d,dn as f,dt as p,fn as m,ln as h,lt as g,nn as _,ut as v,vt as y,zt as b}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{T as x}from"./Popover-CLf0UyIH.js";import{p as S}from"./index-DPDOUZEf.js";var C={tiny:`mini`,small:`tiny`,medium:`small`,large:`medium`,huge:`large`};function w(e){let t=C[e];if(t===void 0)throw Error(`${e} has no smaller size.`);return t}var T=i(`radio`,`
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
`,[u(`checked`,[o(`dot`,`
 background-color: var(--n-color-active);
 `)]),o(`dot-wrapper`,`
 position: relative;
 flex-shrink: 0;
 flex-grow: 0;
 width: var(--n-radio-size);
 `),i(`radio-input`,`
 position: absolute;
 border: 0;
 width: 0;
 height: 0;
 opacity: 0;
 margin: 0;
 `),o(`dot`,`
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
 `,[l(`&::before`,`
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
 `),u(`checked`,{boxShadow:`var(--n-box-shadow-active)`},[l(`&::before`,`
 opacity: 1;
 transform: scale(1);
 `)])]),o(`label`,`
 color: var(--n-text-color);
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 display: inline-block;
 transition: color .3s var(--n-bezier);
 `),b(`disabled`,`
 cursor: pointer;
 `,[l(`&:hover`,[o(`dot`,{boxShadow:`var(--n-box-shadow-hover)`})]),u(`focus`,[l(`&:not(:active)`,[o(`dot`,{boxShadow:`var(--n-box-shadow-focus)`})])])]),u(`disabled`,`
 cursor: not-allowed;
 `,[o(`dot`,{boxShadow:`var(--n-box-shadow-disabled)`,backgroundColor:`var(--n-color-disabled)`},[l(`&::before`,{backgroundColor:`var(--n-dot-color-disabled)`}),u(`checked`,`
 opacity: 1;
 `)]),o(`label`,{color:`var(--n-text-color-disabled)`}),i(`radio-input`,`
 cursor: not-allowed;
 `)])]),E={name:String,value:{type:[String,Number,Boolean],default:`on`},checked:{type:Boolean,default:void 0},defaultChecked:Boolean,disabled:{type:Boolean,default:void 0},label:String,size:String,onUpdateChecked:[Function,Array],"onUpdate:checked":[Function,Array],checkedValue:{type:Boolean,default:void 0}},D=r(`n-radio-group`);function O(e){let n=m(D,null),{mergedClsPrefixRef:r,mergedComponentPropsRef:i}=p(e),o=g(e,{mergedSize(t){let{size:r}=e;if(r!==void 0)return r;if(n){let{mergedSizeRef:{value:e}}=n;if(e!==void 0)return e}return t?t.mergedSize.value:i?.value?.Radio?.size||`medium`},mergedDisabled(t){return!!(e.disabled||n?.disabledRef.value||t?.disabled.value)}}),{mergedSizeRef:s,mergedDisabledRef:l}=o,u=a(null),f=a(null),h=a(e.defaultChecked),_=t(e,`checked`),v=x(_,h),y=c(()=>n?n.valueRef.value===e.value:v.value),b=c(()=>{let{name:t}=e;if(t!==void 0)return t;if(n)return n.nameRef.value}),S=a(!1);function C(){if(n){let{doUpdateValue:t}=n,{value:r}=e;d(t,r)}else{let{onUpdateChecked:t,"onUpdate:checked":n}=e,{nTriggerFormInput:r,nTriggerFormChange:i}=o;t&&d(t,!0),n&&d(n,!0),r(),i(),h.value=!0}}function w(){l.value||y.value||C()}function T(){w(),u.value&&(u.value.checked=y.value)}function E(){S.value=!1}function O(){S.value=!0}return{mergedClsPrefix:n?n.mergedClsPrefixRef:r,inputRef:u,labelRef:f,mergedName:b,mergedDisabled:l,renderSafeChecked:y,focus:S,mergedSize:s,handleRadioInputChange:T,handleRadioInputBlur:E,handleRadioInputFocus:O}}var k=Object.assign(Object.assign({},e.props),E),A=h({name:`Radio`,props:k,setup(t){let r=O(t),i=e(`Radio`,`-radio`,T,S,t,r.mergedClsPrefix),a=_(()=>{let{mergedSize:{value:e}}=r,{common:{cubicBezierEaseInOut:t},self:{boxShadow:a,boxShadowActive:o,boxShadowDisabled:s,boxShadowFocus:c,boxShadowHover:l,color:u,colorDisabled:d,colorActive:f,textColor:p,textColorDisabled:m,dotColorActive:h,dotColorDisabled:g,labelPadding:_,labelLineHeight:v,labelFontWeight:y,[n(`fontSize`,e)]:b,[n(`radioSize`,e)]:x}}=i.value;return{"--n-bezier":t,"--n-label-line-height":v,"--n-label-font-weight":y,"--n-box-shadow":a,"--n-box-shadow-active":o,"--n-box-shadow-disabled":s,"--n-box-shadow-focus":c,"--n-box-shadow-hover":l,"--n-color":u,"--n-color-active":f,"--n-color-disabled":d,"--n-dot-color-active":h,"--n-dot-color-disabled":g,"--n-font-size":b,"--n-radio-size":x,"--n-text-color":p,"--n-text-color-disabled":m,"--n-label-padding":_}}),{inlineThemeDisabled:o,mergedClsPrefixRef:c,mergedRtlRef:l}=p(t),u=s(`Radio`,l,c),d=o?v(`radio`,_(()=>r.mergedSize.value[0]),a,t):void 0;return Object.assign(r,{rtlEnabled:u,cssVars:o?void 0:a,themeClass:d?.themeClass,onRender:d?.onRender})},render(){let{$slots:e,mergedClsPrefix:t,onRender:n,label:r}=this;return n?.(),f(`label`,{class:[`${t}-radio`,this.themeClass,this.rtlEnabled&&`${t}-radio--rtl`,this.mergedDisabled&&`${t}-radio--disabled`,this.renderSafeChecked&&`${t}-radio--checked`,this.focus&&`${t}-radio--focus`],style:this.cssVars},f(`div`,{class:`${t}-radio__dot-wrapper`},`\xA0`,f(`div`,{class:[`${t}-radio__dot`,this.renderSafeChecked&&`${t}-radio__dot--checked`]}),f(`input`,{ref:`inputRef`,type:`radio`,class:`${t}-radio-input`,value:this.value,name:this.mergedName,checked:this.renderSafeChecked,disabled:this.mergedDisabled,onChange:this.handleRadioInputChange,onFocus:this.handleRadioInputFocus,onBlur:this.handleRadioInputBlur})),y(e.default,e=>!e&&!r?null:f(`div`,{ref:`labelRef`,class:`${t}-radio__label`},e||r)))}});export{D as n,w as r,A as t};