import{A as e,Bn as t,Bt as n,Cn as r,D as i,Et as a,Ft as o,Ht as s,Ln as c,Lt as l,N as u,Ot as d,Pt as f,Rt as p,Vt as m,bt as h,dn as g,dt as _,fn as v,ln as y,lt as b,nn as x,ut as S,vt as C,x as w}from"./_plugin-vue_export-helper-BFwPYhpu.js";import{w as T}from"./Popover-gKShwUvW.js";import{v as E}from"./Spin-DW1UF5bf.js";import{r as D}from"./light-ox5xDTvR.js";import{x as O}from"./index-CUgofuNH.js";var k=a(`n-checkbox-group`),A=y({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(e){let{mergedClsPrefixRef:n}=_(e),i=b(e),{mergedSizeRef:a,mergedDisabledRef:o}=i,s=c(e.defaultValue),l=x(()=>e.value),u=T(l,s),d=x(()=>u.value?.length||0),f=x(()=>Array.isArray(u.value)?new Set(u.value):new Set);function p(t,n){let{nTriggerFormInput:r,nTriggerFormChange:a}=i,{onChange:o,"onUpdate:value":c,onUpdateValue:l}=e;if(Array.isArray(u.value)){let e=Array.from(u.value),i=e.findIndex(e=>e===n);t?~i||(e.push(n),l&&h(l,e,{actionType:`check`,value:n}),c&&h(c,e,{actionType:`check`,value:n}),r(),a(),s.value=e,o&&h(o,e)):~i&&(e.splice(i,1),l&&h(l,e,{actionType:`uncheck`,value:n}),c&&h(c,e,{actionType:`uncheck`,value:n}),o&&h(o,e),s.value=e,r(),a())}else t?(l&&h(l,[n],{actionType:`check`,value:n}),c&&h(c,[n],{actionType:`check`,value:n}),o&&h(o,[n]),s.value=[n],r(),a()):(l&&h(l,[],{actionType:`uncheck`,value:n}),c&&h(c,[],{actionType:`uncheck`,value:n}),o&&h(o,[]),s.value=[],r(),a())}return r(k,{checkedCountRef:d,maxRef:t(e,`max`),minRef:t(e,`min`),valueSetRef:f,disabledRef:o,mergedSizeRef:a,toggleCheckbox:p}),{mergedClsPrefix:n}},render(){return g(`div`,{class:`${this.mergedClsPrefix}-checkbox-group`,role:`group`},this.$slots)}}),j=()=>g(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},g(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})),M=()=>g(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},g(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})),N=f([o(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[p(`show-label`,`line-height: var(--n-label-line-height);`),f(`&:hover`,[o(`checkbox-box`,[l(`border`,`border: var(--n-border-checked);`)])]),f(`&:focus:not(:active)`,[o(`checkbox-box`,[l(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),p(`inside-table`,[o(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),p(`checked`,[o(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[o(`checkbox-icon`,[f(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),p(`indeterminate`,[o(`checkbox-box`,[o(`checkbox-icon`,[f(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),f(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),p(`checked, indeterminate`,[f(`&:focus:not(:active)`,[o(`checkbox-box`,[l(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),o(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[l(`border`,{border:`var(--n-border-checked)`})])]),p(`disabled`,{cursor:`not-allowed`},[p(`checked`,[o(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[l(`border`,{border:`var(--n-border-disabled-checked)`}),o(`checkbox-icon`,[f(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),o(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[l(`border`,`
 border: var(--n-border-disabled);
 `),o(`checkbox-icon`,[f(`.check-icon, .line-icon`,`
 fill: var(--n-check-mark-color-disabled);
 `)])]),l(`label`,`
 color: var(--n-text-color-disabled);
 `)]),o(`checkbox-box-wrapper`,`
 position: relative;
 width: var(--n-size);
 flex-shrink: 0;
 flex-grow: 0;
 user-select: none;
 -webkit-user-select: none;
 `),o(`checkbox-box`,`
 position: absolute;
 left: 0;
 top: 50%;
 transform: translateY(-50%);
 height: var(--n-size);
 width: var(--n-size);
 display: inline-block;
 box-sizing: border-box;
 border-radius: var(--n-border-radius);
 background-color: var(--n-color);
 transition: background-color 0.3s var(--n-bezier);
 `,[l(`border`,`
 transition:
 border-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border: var(--n-border);
 `),o(`checkbox-icon`,`
 display: flex;
 align-items: center;
 justify-content: center;
 position: absolute;
 left: 1px;
 right: 1px;
 top: 1px;
 bottom: 1px;
 `,[f(`.check-icon, .line-icon`,`
 width: 100%;
 fill: var(--n-check-mark-color);
 opacity: 0;
 transform: scale(0.5);
 transform-origin: center;
 transition:
 fill 0.3s var(--n-bezier),
 transform 0.3s var(--n-bezier),
 opacity 0.3s var(--n-bezier),
 border-color 0.3s var(--n-bezier);
 `),w({left:`1px`,top:`1px`})])]),l(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[f(`&:empty`,{display:`none`})])]),m(o(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),s(o(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),P=Object.assign(Object.assign({},e.props),{size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]}),F=y({name:`Checkbox`,props:P,setup(r){let i=v(k,null),a=c(null),{mergedClsPrefixRef:o,inlineThemeDisabled:s,mergedRtlRef:l,mergedComponentPropsRef:f}=_(r),p=c(r.defaultChecked),m=t(r,`checked`),g=T(m,p),y=d(()=>{if(i){let e=i.valueSetRef.value;return e&&r.value!==void 0?e.has(r.value):!1}return g.value===r.checkedValue}),C=b(r,{mergedSize(e){let{size:t}=r;if(t!==void 0)return t;if(i){let{value:e}=i.mergedSizeRef;if(e!==void 0)return e}if(e){let{mergedSize:t}=e;if(t!==void 0)return t.value}return f?.value?.Checkbox?.size||`medium`},mergedDisabled(e){let{disabled:t}=r;if(t!==void 0)return t;if(i){if(i.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=i;if(e!==void 0&&t.value>=e&&!y.value)return!0;let{minRef:{value:n}}=i;if(n!==void 0&&t.value<=n&&y.value)return!0}return e?e.disabled.value:!1}}),{mergedDisabledRef:w,mergedSizeRef:E}=C,A=e(`Checkbox`,`-checkbox`,N,O,r,o);function j(e){if(i&&r.value!==void 0)i.toggleCheckbox(!y.value,r.value);else{let{onChange:t,"onUpdate:checked":n,onUpdateChecked:i}=r,{nTriggerFormInput:a,nTriggerFormChange:o}=C,s=y.value?r.uncheckedValue:r.checkedValue;n&&h(n,s,e),i&&h(i,s,e),t&&h(t,s,e),a(),o(),p.value=s}}function M(e){w.value||j(e)}function P(e){if(!w.value)switch(e.key){case` `:case`Enter`:j(e)}}function F(e){e.key===` `&&e.preventDefault()}let I={focus:()=>{var e;(e=a.value)==null||e.focus()},blur:()=>{var e;(e=a.value)==null||e.blur()}},L=u(`Checkbox`,l,o),R=x(()=>{let{value:e}=E,{common:{cubicBezierEaseInOut:t},self:{borderRadius:r,color:i,colorChecked:a,colorDisabled:o,colorTableHeader:s,colorTableHeaderModal:c,colorTableHeaderPopover:l,checkMarkColor:u,checkMarkColorDisabled:d,border:f,borderFocus:p,borderDisabled:m,borderChecked:h,boxShadowFocus:g,textColor:_,textColorDisabled:v,checkMarkColorDisabledChecked:y,colorDisabledChecked:b,borderDisabledChecked:x,labelPadding:S,labelLineHeight:C,labelFontWeight:w,[n(`fontSize`,e)]:T,[n(`size`,e)]:D}}=A.value;return{"--n-label-line-height":C,"--n-label-font-weight":w,"--n-size":D,"--n-bezier":t,"--n-border-radius":r,"--n-border":f,"--n-border-checked":h,"--n-border-focus":p,"--n-border-disabled":m,"--n-border-disabled-checked":x,"--n-box-shadow-focus":g,"--n-color":i,"--n-color-checked":a,"--n-color-table":s,"--n-color-table-modal":c,"--n-color-table-popover":l,"--n-color-disabled":o,"--n-color-disabled-checked":b,"--n-text-color":_,"--n-text-color-disabled":v,"--n-check-mark-color":u,"--n-check-mark-color-disabled":d,"--n-check-mark-color-disabled-checked":y,"--n-font-size":T,"--n-label-padding":S}}),z=s?S(`checkbox`,x(()=>E.value[0]),R,r):void 0;return Object.assign(C,I,{rtlEnabled:L,selfRef:a,mergedClsPrefix:o,mergedDisabled:w,renderedChecked:y,mergedTheme:A,labelId:D(),handleClick:M,handleKeyUp:P,handleKeyDown:F,cssVars:s?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender})},render(){var e;let{$slots:t,renderedChecked:n,mergedDisabled:r,indeterminate:a,privateInsideTable:o,cssVars:s,labelId:c,label:l,mergedClsPrefix:u,focusable:d,handleKeyUp:f,handleKeyDown:p,handleClick:m}=this;(e=this.onRender)==null||e.call(this);let h=C(t.default,e=>l||e?g(`span`,{class:`${u}-checkbox__label`,id:c},l||e):null);return g(`div`,{ref:`selfRef`,class:[`${u}-checkbox`,this.themeClass,this.rtlEnabled&&`${u}-checkbox--rtl`,n&&`${u}-checkbox--checked`,r&&`${u}-checkbox--disabled`,a&&`${u}-checkbox--indeterminate`,o&&`${u}-checkbox--inside-table`,h&&`${u}-checkbox--show-label`],tabindex:r||!d?void 0:0,role:`checkbox`,"aria-checked":a?`mixed`:n,"aria-labelledby":c,style:s,onKeyup:f,onKeydown:p,onClick:m,onMousedown:()=>{E(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},g(`div`,{class:`${u}-checkbox-box-wrapper`},`\xA0`,g(`div`,{class:`${u}-checkbox-box`},g(i,null,{default:()=>this.indeterminate?g(`div`,{key:`indeterminate`,class:`${u}-checkbox-icon`},M()):g(`div`,{key:`check`,class:`${u}-checkbox-icon`},j())}),g(`div`,{class:`${u}-checkbox-box__border`}))),h)}});export{A as n,F as t};