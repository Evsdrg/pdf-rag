import{Et as e,Fn as t,Ft as n,It as r,Lt as i,Mt as a,Nt as o,O as s,Rn as c,Rt as l,ct as u,en as d,gt as f,j as p,ln as m,lt as h,sn as g,st as _,un as v,vt as y,wt as b}from"./_plugin-vue_export-helper-6BoHutgM.js";import{r as x}from"./get-slot-Dqr9Qs1B.js";import{p as S}from"./index-51VasWR8.js";var C={tiny:`mini`,small:`tiny`,medium:`small`,large:`medium`,huge:`large`};function w(e){let t=C[e];if(t===void 0)throw Error(`${e} has no smaller size.`);return t}var T=o(`radio`,`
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
`,[r(`checked`,[n(`dot`,`
 background-color: var(--n-color-active);
 `)]),n(`dot-wrapper`,`
 position: relative;
 flex-shrink: 0;
 flex-grow: 0;
 width: var(--n-radio-size);
 `),o(`radio-input`,`
 position: absolute;
 border: 0;
 width: 0;
 height: 0;
 opacity: 0;
 margin: 0;
 `),n(`dot`,`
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
 `,[a(`&::before`,`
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
 `),r(`checked`,{boxShadow:`var(--n-box-shadow-active)`},[a(`&::before`,`
 opacity: 1;
 transform: scale(1);
 `)])]),n(`label`,`
 color: var(--n-text-color);
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 display: inline-block;
 transition: color .3s var(--n-bezier);
 `),i(`disabled`,`
 cursor: pointer;
 `,[a(`&:hover`,[n(`dot`,{boxShadow:`var(--n-box-shadow-hover)`})]),r(`focus`,[a(`&:not(:active)`,[n(`dot`,{boxShadow:`var(--n-box-shadow-focus)`})])])]),r(`disabled`,`
 cursor: not-allowed;
 `,[n(`dot`,{boxShadow:`var(--n-box-shadow-disabled)`,backgroundColor:`var(--n-color-disabled)`},[a(`&::before`,{backgroundColor:`var(--n-dot-color-disabled)`}),r(`checked`,`
 opacity: 1;
 `)]),n(`label`,{color:`var(--n-text-color-disabled)`}),o(`radio-input`,`
 cursor: not-allowed;
 `)])]),E={name:String,value:{type:[String,Number,Boolean],default:`on`},checked:{type:Boolean,default:void 0},defaultChecked:Boolean,disabled:{type:Boolean,default:void 0},label:String,size:String,onUpdateChecked:[Function,Array],"onUpdate:checked":[Function,Array],checkedValue:{type:Boolean,default:void 0}},D=b(`n-radio-group`);function O(n){let r=v(D,null),{mergedClsPrefixRef:i,mergedComponentPropsRef:a}=h(n),o=_(n,{mergedSize(e){let{size:t}=n;if(t!==void 0)return t;if(r){let{mergedSizeRef:{value:e}}=r;if(e!==void 0)return e}return e?e.mergedSize.value:a?.value?.Radio?.size||`medium`},mergedDisabled(e){return!!(n.disabled||r?.disabledRef.value||e?.disabled.value)}}),{mergedSizeRef:s,mergedDisabledRef:l}=o,u=t(null),d=t(null),f=t(n.defaultChecked),p=c(n,`checked`),m=x(p,f),g=e(()=>r?r.valueRef.value===n.value:m.value),b=e(()=>{let{name:e}=n;if(e!==void 0)return e;if(r)return r.nameRef.value}),S=t(!1);function C(){if(r){let{doUpdateValue:e}=r,{value:t}=n;y(e,t)}else{let{onUpdateChecked:e,"onUpdate:checked":t}=n,{nTriggerFormInput:r,nTriggerFormChange:i}=o;e&&y(e,!0),t&&y(t,!0),r(),i(),f.value=!0}}function w(){l.value||g.value||C()}function T(){w(),u.value&&(u.value.checked=g.value)}function E(){S.value=!1}function O(){S.value=!0}return{mergedClsPrefix:r?r.mergedClsPrefixRef:i,inputRef:u,labelRef:d,mergedName:b,mergedDisabled:l,renderSafeChecked:g,focus:S,mergedSize:s,handleRadioInputChange:T,handleRadioInputBlur:E,handleRadioInputFocus:O}}var k=Object.assign(Object.assign({},s.props),E),A=g({name:`Radio`,props:k,setup(e){let t=O(e),n=s(`Radio`,`-radio`,T,S,e,t.mergedClsPrefix),r=d(()=>{let{mergedSize:{value:e}}=t,{common:{cubicBezierEaseInOut:r},self:{boxShadow:i,boxShadowActive:a,boxShadowDisabled:o,boxShadowFocus:s,boxShadowHover:c,color:u,colorDisabled:d,colorActive:f,textColor:p,textColorDisabled:m,dotColorActive:h,dotColorDisabled:g,labelPadding:_,labelLineHeight:v,labelFontWeight:y,[l(`fontSize`,e)]:b,[l(`radioSize`,e)]:x}}=n.value;return{"--n-bezier":r,"--n-label-line-height":v,"--n-label-font-weight":y,"--n-box-shadow":i,"--n-box-shadow-active":a,"--n-box-shadow-disabled":o,"--n-box-shadow-focus":s,"--n-box-shadow-hover":c,"--n-color":u,"--n-color-active":f,"--n-color-disabled":d,"--n-dot-color-active":h,"--n-dot-color-disabled":g,"--n-font-size":b,"--n-radio-size":x,"--n-text-color":p,"--n-text-color-disabled":m,"--n-label-padding":_}}),{inlineThemeDisabled:i,mergedClsPrefixRef:a,mergedRtlRef:o}=h(e),c=p(`Radio`,o,a),f=i?u(`radio`,d(()=>t.mergedSize.value[0]),r,e):void 0;return Object.assign(t,{rtlEnabled:c,cssVars:i?void 0:r,themeClass:f?.themeClass,onRender:f?.onRender})},render(){let{$slots:e,mergedClsPrefix:t,onRender:n,label:r}=this;return n?.(),m(`label`,{class:[`${t}-radio`,this.themeClass,this.rtlEnabled&&`${t}-radio--rtl`,this.mergedDisabled&&`${t}-radio--disabled`,this.renderSafeChecked&&`${t}-radio--checked`,this.focus&&`${t}-radio--focus`],style:this.cssVars},m(`div`,{class:`${t}-radio__dot-wrapper`},`\xA0`,m(`div`,{class:[`${t}-radio__dot`,this.renderSafeChecked&&`${t}-radio__dot--checked`]}),m(`input`,{ref:`inputRef`,type:`radio`,class:`${t}-radio-input`,value:this.value,name:this.mergedName,checked:this.renderSafeChecked,disabled:this.mergedDisabled,onChange:this.handleRadioInputChange,onFocus:this.handleRadioInputFocus,onBlur:this.handleRadioInputBlur})),f(e.default,e=>!e&&!r?null:m(`div`,{ref:`labelRef`,class:`${t}-radio__label`},e||r)))}});export{D as n,w as r,A as t};