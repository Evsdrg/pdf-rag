import{C as e,S as t,nt as n,ot as r,u as i,y as a}from"./_plugin-vue_export-helper-gihqKkHL.js";import{A as o,At as s,Gt as c,Jt as l,Kt as u,Mt as d,N as f,St as p,Xt as m,Yt as h,Zt as g,dt as _,lt as v,ut as y,yt as b}from"./light-B19rYdUI.js";import{n as x}from"./get-slot-CXdiXisf.js";import{g as S}from"./index-BY7ZsaLa.js";var C={tiny:`mini`,small:`tiny`,medium:`small`,large:`medium`,huge:`large`};function w(e){let t=C[e];if(t===void 0)throw Error(`${e} has no smaller size.`);return t}var T=u(`radio`,`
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
`,[h(`checked`,[l(`dot`,`
 background-color: var(--n-color-active);
 `)]),l(`dot-wrapper`,`
 position: relative;
 flex-shrink: 0;
 flex-grow: 0;
 width: var(--n-radio-size);
 `),u(`radio-input`,`
 position: absolute;
 border: 0;
 width: 0;
 height: 0;
 opacity: 0;
 margin: 0;
 `),l(`dot`,`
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
 `,[c(`&::before`,`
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
 `),h(`checked`,{boxShadow:`var(--n-box-shadow-active)`},[c(`&::before`,`
 opacity: 1;
 transform: scale(1);
 `)])]),l(`label`,`
 color: var(--n-text-color);
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 display: inline-block;
 transition: color .3s var(--n-bezier);
 `),m(`disabled`,`
 cursor: pointer;
 `,[c(`&:hover`,[l(`dot`,{boxShadow:`var(--n-box-shadow-hover)`})]),h(`focus`,[c(`&:not(:active)`,[l(`dot`,{boxShadow:`var(--n-box-shadow-focus)`})])])]),h(`disabled`,`
 cursor: not-allowed;
 `,[l(`dot`,{boxShadow:`var(--n-box-shadow-disabled)`,backgroundColor:`var(--n-color-disabled)`},[c(`&::before`,{backgroundColor:`var(--n-dot-color-disabled)`}),h(`checked`,`
 opacity: 1;
 `)]),l(`label`,{color:`var(--n-text-color-disabled)`}),u(`radio-input`,`
 cursor: not-allowed;
 `)])]),E={name:String,value:{type:[String,Number,Boolean],default:`on`},checked:{type:Boolean,default:void 0},defaultChecked:Boolean,disabled:{type:Boolean,default:void 0},label:String,size:String,onUpdateChecked:[Function,Array],"onUpdate:checked":[Function,Array],checkedValue:{type:Boolean,default:void 0}},D=s(`n-radio-group`);function O(t){let i=e(D,null),{mergedClsPrefixRef:a,mergedComponentPropsRef:o}=_(t),s=v(t,{mergedSize(e){let{size:n}=t;if(n!==void 0)return n;if(i){let{mergedSizeRef:{value:e}}=i;if(e!==void 0)return e}return e?e.mergedSize.value:o?.value?.Radio?.size||`medium`},mergedDisabled(e){return!!(t.disabled||i?.disabledRef.value||e?.disabled.value)}}),{mergedSizeRef:c,mergedDisabledRef:l}=s,u=n(null),f=n(null),m=n(t.defaultChecked),h=r(t,`checked`),g=x(h,m),y=d(()=>i?i.valueRef.value===t.value:g.value),b=d(()=>{let{name:e}=t;if(e!==void 0)return e;if(i)return i.nameRef.value}),S=n(!1);function C(){if(i){let{doUpdateValue:e}=i,{value:n}=t;p(e,n)}else{let{onUpdateChecked:e,"onUpdate:checked":n}=t,{nTriggerFormInput:r,nTriggerFormChange:i}=s;e&&p(e,!0),n&&p(n,!0),r(),i(),m.value=!0}}function w(){l.value||y.value||C()}function T(){w(),u.value&&(u.value.checked=y.value)}function E(){S.value=!1}function O(){S.value=!0}return{mergedClsPrefix:i?i.mergedClsPrefixRef:a,inputRef:u,labelRef:f,mergedName:b,mergedDisabled:l,renderSafeChecked:y,focus:S,mergedSize:c,handleRadioInputChange:T,handleRadioInputBlur:E,handleRadioInputFocus:O}}var k=Object.assign(Object.assign({},o.props),E),A=a({name:`Radio`,props:k,setup(e){let t=O(e),n=o(`Radio`,`-radio`,T,S,e,t.mergedClsPrefix),r=i(()=>{let{mergedSize:{value:e}}=t,{common:{cubicBezierEaseInOut:r},self:{boxShadow:i,boxShadowActive:a,boxShadowDisabled:o,boxShadowFocus:s,boxShadowHover:c,color:l,colorDisabled:u,colorActive:d,textColor:f,textColorDisabled:p,dotColorActive:m,dotColorDisabled:h,labelPadding:_,labelLineHeight:v,labelFontWeight:y,[g(`fontSize`,e)]:b,[g(`radioSize`,e)]:x}}=n.value;return{"--n-bezier":r,"--n-label-line-height":v,"--n-label-font-weight":y,"--n-box-shadow":i,"--n-box-shadow-active":a,"--n-box-shadow-disabled":o,"--n-box-shadow-focus":s,"--n-box-shadow-hover":c,"--n-color":l,"--n-color-active":d,"--n-color-disabled":u,"--n-dot-color-active":m,"--n-dot-color-disabled":h,"--n-font-size":b,"--n-radio-size":x,"--n-text-color":f,"--n-text-color-disabled":p,"--n-label-padding":_}}),{inlineThemeDisabled:a,mergedClsPrefixRef:s,mergedRtlRef:c}=_(e),l=f(`Radio`,c,s),u=a?y(`radio`,i(()=>t.mergedSize.value[0]),r,e):void 0;return Object.assign(t,{rtlEnabled:l,cssVars:a?void 0:r,themeClass:u?.themeClass,onRender:u?.onRender})},render(){let{$slots:e,mergedClsPrefix:n,onRender:r,label:i}=this;return r?.(),t(`label`,{class:[`${n}-radio`,this.themeClass,this.rtlEnabled&&`${n}-radio--rtl`,this.mergedDisabled&&`${n}-radio--disabled`,this.renderSafeChecked&&`${n}-radio--checked`,this.focus&&`${n}-radio--focus`],style:this.cssVars},t(`div`,{class:`${n}-radio__dot-wrapper`},`\xA0`,t(`div`,{class:[`${n}-radio__dot`,this.renderSafeChecked&&`${n}-radio__dot--checked`]}),t(`input`,{ref:`inputRef`,type:`radio`,class:`${n}-radio-input`,value:this.value,name:this.mergedName,checked:this.renderSafeChecked,disabled:this.mergedDisabled,onChange:this.handleRadioInputChange,onFocus:this.handleRadioInputFocus,onBlur:this.handleRadioInputBlur})),b(e.default,e=>!e&&!i?null:t(`div`,{ref:`labelRef`,class:`${n}-radio__label`},e||i)))}});export{D as n,w as r,A as t};