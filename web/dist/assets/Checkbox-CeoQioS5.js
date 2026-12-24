import{Bt as e,Et as t,Fn as n,Ft as r,It as i,Mt as a,Nt as o,O as s,Rn as c,Rt as l,T as u,ct as d,en as f,gt as p,j as m,ln as h,lt as g,sn as _,st as v,un as y,vt as b,wt as x,xn as S,y as C,zt as w}from"./_plugin-vue_export-helper-6BoHutgM.js";import{h as T}from"./Spin-DDX6xpdg.js";import{r as E}from"./get-slot-Dqr9Qs1B.js";import{A as D,x as O}from"./index-51VasWR8.js";var k=x(`n-checkbox-group`),A=_({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(e){let{mergedClsPrefixRef:t}=g(e),r=v(e),{mergedSizeRef:i,mergedDisabledRef:a}=r,o=n(e.defaultValue),s=f(()=>e.value),l=E(s,o),u=f(()=>l.value?.length||0),d=f(()=>Array.isArray(l.value)?new Set(l.value):new Set);function p(t,n){let{nTriggerFormInput:i,nTriggerFormChange:a}=r,{onChange:s,"onUpdate:value":c,onUpdateValue:u}=e;if(Array.isArray(l.value)){let e=Array.from(l.value),r=e.findIndex(e=>e===n);t?~r||(e.push(n),u&&b(u,e,{actionType:`check`,value:n}),c&&b(c,e,{actionType:`check`,value:n}),i(),a(),o.value=e,s&&b(s,e)):~r&&(e.splice(r,1),u&&b(u,e,{actionType:`uncheck`,value:n}),c&&b(c,e,{actionType:`uncheck`,value:n}),s&&b(s,e),o.value=e,i(),a())}else t?(u&&b(u,[n],{actionType:`check`,value:n}),c&&b(c,[n],{actionType:`check`,value:n}),s&&b(s,[n]),o.value=[n],i(),a()):(u&&b(u,[],{actionType:`uncheck`,value:n}),c&&b(c,[],{actionType:`uncheck`,value:n}),s&&b(s,[]),o.value=[],i(),a())}return S(k,{checkedCountRef:u,maxRef:c(e,`max`),minRef:c(e,`min`),valueSetRef:d,disabledRef:a,mergedSizeRef:i,toggleCheckbox:p}),{mergedClsPrefix:t}},render(){return h(`div`,{class:`${this.mergedClsPrefix}-checkbox-group`,role:`group`},this.$slots)}}),j=()=>h(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},h(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})),M=()=>h(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},h(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})),N=a([o(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[i(`show-label`,`line-height: var(--n-label-line-height);`),a(`&:hover`,[o(`checkbox-box`,[r(`border`,`border: var(--n-border-checked);`)])]),a(`&:focus:not(:active)`,[o(`checkbox-box`,[r(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),i(`inside-table`,[o(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),i(`checked`,[o(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[o(`checkbox-icon`,[a(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),i(`indeterminate`,[o(`checkbox-box`,[o(`checkbox-icon`,[a(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),a(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),i(`checked, indeterminate`,[a(`&:focus:not(:active)`,[o(`checkbox-box`,[r(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),o(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[r(`border`,{border:`var(--n-border-checked)`})])]),i(`disabled`,{cursor:`not-allowed`},[i(`checked`,[o(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[r(`border`,{border:`var(--n-border-disabled-checked)`}),o(`checkbox-icon`,[a(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),o(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[r(`border`,`
 border: var(--n-border-disabled);
 `),o(`checkbox-icon`,[a(`.check-icon, .line-icon`,`
 fill: var(--n-check-mark-color-disabled);
 `)])]),r(`label`,`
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
 `,[r(`border`,`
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
 `,[a(`.check-icon, .line-icon`,`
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
 `),C({left:`1px`,top:`1px`})])]),r(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[a(`&:empty`,{display:`none`})])]),w(o(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),e(o(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),P=Object.assign(Object.assign({},s.props),{size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]}),F=_({name:`Checkbox`,props:P,setup(e){let r=y(k,null),i=n(null),{mergedClsPrefixRef:a,inlineThemeDisabled:o,mergedRtlRef:u,mergedComponentPropsRef:p}=g(e),h=n(e.defaultChecked),_=c(e,`checked`),x=E(_,h),S=t(()=>{if(r){let t=r.valueSetRef.value;return t&&e.value!==void 0?t.has(e.value):!1}return x.value===e.checkedValue}),C=v(e,{mergedSize(t){let{size:n}=e;if(n!==void 0)return n;if(r){let{value:e}=r.mergedSizeRef;if(e!==void 0)return e}if(t){let{mergedSize:e}=t;if(e!==void 0)return e.value}return p?.value?.Checkbox?.size||`medium`},mergedDisabled(t){let{disabled:n}=e;if(n!==void 0)return n;if(r){if(r.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=r;if(e!==void 0&&t.value>=e&&!S.value)return!0;let{minRef:{value:n}}=r;if(n!==void 0&&t.value<=n&&S.value)return!0}return t?t.disabled.value:!1}}),{mergedDisabledRef:w,mergedSizeRef:T}=C,A=s(`Checkbox`,`-checkbox`,N,O,e,a);function j(t){if(r&&e.value!==void 0)r.toggleCheckbox(!S.value,e.value);else{let{onChange:n,"onUpdate:checked":r,onUpdateChecked:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=C,s=S.value?e.uncheckedValue:e.checkedValue;r&&b(r,s,t),i&&b(i,s,t),n&&b(n,s,t),a(),o(),h.value=s}}function M(e){w.value||j(e)}function P(e){if(!w.value)switch(e.key){case` `:case`Enter`:j(e)}}function F(e){e.key===` `&&e.preventDefault()}let I={focus:()=>{var e;(e=i.value)==null||e.focus()},blur:()=>{var e;(e=i.value)==null||e.blur()}},L=m(`Checkbox`,u,a),R=f(()=>{let{value:e}=T,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:u,checkMarkColorDisabled:d,border:f,borderFocus:p,borderDisabled:m,borderChecked:h,boxShadowFocus:g,textColor:_,textColorDisabled:v,checkMarkColorDisabledChecked:y,colorDisabledChecked:b,borderDisabledChecked:x,labelPadding:S,labelLineHeight:C,labelFontWeight:w,[l(`fontSize`,e)]:E,[l(`size`,e)]:D}}=A.value;return{"--n-label-line-height":C,"--n-label-font-weight":w,"--n-size":D,"--n-bezier":t,"--n-border-radius":n,"--n-border":f,"--n-border-checked":h,"--n-border-focus":p,"--n-border-disabled":m,"--n-border-disabled-checked":x,"--n-box-shadow-focus":g,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":b,"--n-text-color":_,"--n-text-color-disabled":v,"--n-check-mark-color":u,"--n-check-mark-color-disabled":d,"--n-check-mark-color-disabled-checked":y,"--n-font-size":E,"--n-label-padding":S}}),z=o?d(`checkbox`,f(()=>T.value[0]),R,e):void 0;return Object.assign(C,I,{rtlEnabled:L,selfRef:i,mergedClsPrefix:a,mergedDisabled:w,renderedChecked:S,mergedTheme:A,labelId:D(),handleClick:M,handleKeyUp:P,handleKeyDown:F,cssVars:o?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender})},render(){var e;let{$slots:t,renderedChecked:n,mergedDisabled:r,indeterminate:i,privateInsideTable:a,cssVars:o,labelId:s,label:c,mergedClsPrefix:l,focusable:d,handleKeyUp:f,handleKeyDown:m,handleClick:g}=this;(e=this.onRender)==null||e.call(this);let _=p(t.default,e=>c||e?h(`span`,{class:`${l}-checkbox__label`,id:s},c||e):null);return h(`div`,{ref:`selfRef`,class:[`${l}-checkbox`,this.themeClass,this.rtlEnabled&&`${l}-checkbox--rtl`,n&&`${l}-checkbox--checked`,r&&`${l}-checkbox--disabled`,i&&`${l}-checkbox--indeterminate`,a&&`${l}-checkbox--inside-table`,_&&`${l}-checkbox--show-label`],tabindex:r||!d?void 0:0,role:`checkbox`,"aria-checked":i?`mixed`:n,"aria-labelledby":s,style:o,onKeyup:f,onKeydown:m,onClick:g,onMousedown:()=>{T(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},h(`div`,{class:`${l}-checkbox-box-wrapper`},`\xA0`,h(`div`,{class:`${l}-checkbox-box`},h(u,null,{default:()=>this.indeterminate?h(`div`,{key:`indeterminate`,class:`${l}-checkbox-icon`},M()):h(`div`,{key:`check`,class:`${l}-checkbox-icon`},j())}),h(`div`,{class:`${l}-checkbox-box__border`}))),_)}});export{A as n,F as t};