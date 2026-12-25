import{$ as e,Dt as t,Ot as n,Q as r,U as i,Vt as a,X as o,Y as s,dn as c,f as l,ht as u,nt as d,rt as f,sn as p,tt as m,wt as h}from"./_plugin-vue_export-helper-DgzEBiR0.js";import{D as g,E as _,L as v,P as y,T as b,Y as x,f as S,q as C,v as w,x as T}from"./Button-DU5NCwSk.js";import{O as E,ct as D,dt as O}from"./index-CAMirb6O.js";var k=i(`n-checkbox-group`),A=h({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(e){let{mergedClsPrefixRef:t}=g(e),n=b(e),{mergedSizeRef:r,mergedDisabledRef:i}=n,o=p(e.defaultValue),s=u(()=>e.value),l=D(s,o),d=u(()=>l.value?.length||0),f=u(()=>Array.isArray(l.value)?new Set(l.value):new Set);function m(t,r){let{nTriggerFormInput:i,nTriggerFormChange:a}=n,{onChange:s,"onUpdate:value":c,onUpdateValue:u}=e;if(Array.isArray(l.value)){let e=Array.from(l.value),n=e.findIndex(e=>e===r);t?~n||(e.push(r),u&&v(u,e,{actionType:`check`,value:r}),c&&v(c,e,{actionType:`check`,value:r}),i(),a(),o.value=e,s&&v(s,e)):~n&&(e.splice(n,1),u&&v(u,e,{actionType:`uncheck`,value:r}),c&&v(c,e,{actionType:`uncheck`,value:r}),s&&v(s,e),o.value=e,i(),a())}else t?(u&&v(u,[r],{actionType:`check`,value:r}),c&&v(c,[r],{actionType:`check`,value:r}),s&&v(s,[r]),o.value=[r],i(),a()):(u&&v(u,[],{actionType:`uncheck`,value:r}),c&&v(c,[],{actionType:`uncheck`,value:r}),s&&v(s,[]),o.value=[],i(),a())}return a(k,{checkedCountRef:d,maxRef:c(e,`max`),minRef:c(e,`min`),valueSetRef:f,disabledRef:i,mergedSizeRef:r,toggleCheckbox:m}),{mergedClsPrefix:t}},render(){return t(`div`,{class:`${this.mergedClsPrefix}-checkbox-group`,role:`group`},this.$slots)}}),j=()=>t(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},t(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})),M=()=>t(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},t(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})),N=s([o(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[e(`show-label`,`line-height: var(--n-label-line-height);`),s(`&:hover`,[o(`checkbox-box`,[r(`border`,`border: var(--n-border-checked);`)])]),s(`&:focus:not(:active)`,[o(`checkbox-box`,[r(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),e(`inside-table`,[o(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),e(`checked`,[o(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[o(`checkbox-icon`,[s(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),e(`indeterminate`,[o(`checkbox-box`,[o(`checkbox-icon`,[s(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),s(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),e(`checked, indeterminate`,[s(`&:focus:not(:active)`,[o(`checkbox-box`,[r(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),o(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[r(`border`,{border:`var(--n-border-checked)`})])]),e(`disabled`,{cursor:`not-allowed`},[e(`checked`,[o(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[r(`border`,{border:`var(--n-border-disabled-checked)`}),o(`checkbox-icon`,[s(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),o(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[r(`border`,`
 border: var(--n-border-disabled);
 `),o(`checkbox-icon`,[s(`.check-icon, .line-icon`,`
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
 `,[s(`.check-icon, .line-icon`,`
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
 `),S({left:`1px`,top:`1px`})])]),r(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[s(`&:empty`,{display:`none`})])]),d(o(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),f(o(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),P=Object.assign(Object.assign({},l.props),{size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]}),F=h({name:`Checkbox`,props:P,setup(e){let t=n(k,null),r=p(null),{mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedRtlRef:o,mergedComponentPropsRef:s}=g(e),d=p(e.defaultChecked),f=c(e,`checked`),h=D(f,d),y=C(()=>{if(t){let n=t.valueSetRef.value;return n&&e.value!==void 0?n.has(e.value):!1}return h.value===e.checkedValue}),x=b(e,{mergedSize(n){let{size:r}=e;if(r!==void 0)return r;if(t){let{value:e}=t.mergedSizeRef;if(e!==void 0)return e}if(n){let{mergedSize:e}=n;if(e!==void 0)return e.value}return s?.value?.Checkbox?.size||`medium`},mergedDisabled(n){let{disabled:r}=e;if(r!==void 0)return r;if(t){if(t.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:n}=t;if(e!==void 0&&n.value>=e&&!y.value)return!0;let{minRef:{value:r}}=t;if(r!==void 0&&n.value<=r&&y.value)return!0}return n?n.disabled.value:!1}}),{mergedDisabledRef:S,mergedSizeRef:w}=x,A=l(`Checkbox`,`-checkbox`,N,E,e,i);function j(n){if(t&&e.value!==void 0)t.toggleCheckbox(!y.value,e.value);else{let{onChange:t,"onUpdate:checked":r,onUpdateChecked:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=x,s=y.value?e.uncheckedValue:e.checkedValue;r&&v(r,s,n),i&&v(i,s,n),t&&v(t,s,n),a(),o(),d.value=s}}function M(e){S.value||j(e)}function P(e){if(!S.value)switch(e.key){case` `:case`Enter`:j(e)}}function F(e){e.key===` `&&e.preventDefault()}let I={focus:()=>{var e;(e=r.value)==null||e.focus()},blur:()=>{var e;(e=r.value)==null||e.blur()}},L=T(`Checkbox`,o,i),R=u(()=>{let{value:e}=w,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:l,checkMarkColorDisabled:u,border:d,borderFocus:f,borderDisabled:p,borderChecked:h,boxShadowFocus:g,textColor:_,textColorDisabled:v,checkMarkColorDisabledChecked:y,colorDisabledChecked:b,borderDisabledChecked:x,labelPadding:S,labelLineHeight:C,labelFontWeight:T,[m(`fontSize`,e)]:E,[m(`size`,e)]:D}}=A.value;return{"--n-label-line-height":C,"--n-label-font-weight":T,"--n-size":D,"--n-bezier":t,"--n-border-radius":n,"--n-border":d,"--n-border-checked":h,"--n-border-focus":f,"--n-border-disabled":p,"--n-border-disabled-checked":x,"--n-box-shadow-focus":g,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":b,"--n-text-color":_,"--n-text-color-disabled":v,"--n-check-mark-color":l,"--n-check-mark-color-disabled":u,"--n-check-mark-color-disabled-checked":y,"--n-font-size":E,"--n-label-padding":S}}),z=a?_(`checkbox`,u(()=>w.value[0]),R,e):void 0;return Object.assign(x,I,{rtlEnabled:L,selfRef:r,mergedClsPrefix:i,mergedDisabled:S,renderedChecked:y,mergedTheme:A,labelId:O(),handleClick:M,handleKeyUp:P,handleKeyDown:F,cssVars:a?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender})},render(){var e;let{$slots:n,renderedChecked:r,mergedDisabled:i,indeterminate:a,privateInsideTable:o,cssVars:s,labelId:c,label:l,mergedClsPrefix:u,focusable:d,handleKeyUp:f,handleKeyDown:p,handleClick:m}=this;(e=this.onRender)==null||e.call(this);let h=y(n.default,e=>l||e?t(`span`,{class:`${u}-checkbox__label`,id:c},l||e):null);return t(`div`,{ref:`selfRef`,class:[`${u}-checkbox`,this.themeClass,this.rtlEnabled&&`${u}-checkbox--rtl`,r&&`${u}-checkbox--checked`,i&&`${u}-checkbox--disabled`,a&&`${u}-checkbox--indeterminate`,o&&`${u}-checkbox--inside-table`,h&&`${u}-checkbox--show-label`],tabindex:i||!d?void 0:0,role:`checkbox`,"aria-checked":a?`mixed`:r,"aria-labelledby":c,style:s,onKeyup:f,onKeydown:p,onClick:m,onMousedown:()=>{x(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},t(`div`,{class:`${u}-checkbox-box-wrapper`},`\xA0`,t(`div`,{class:`${u}-checkbox-box`},t(w,null,{default:()=>this.indeterminate?t(`div`,{key:`indeterminate`,class:`${u}-checkbox-icon`},M()):t(`div`,{key:`check`,class:`${u}-checkbox-icon`},j())}),t(`div`,{class:`${u}-checkbox-box__border`}))),h)}});export{A as n,F as t};