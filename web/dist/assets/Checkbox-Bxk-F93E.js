import{$ as e,$t as t,B as n,Ct as r,E as i,Et as a,J as o,Jt as s,Kn as c,Kt as l,M as u,Mn as d,Mt as f,Nt as p,Qt as m,Yn as h,Yt as g,Zt as _,bn as v,dn as y,k as b,kt as x,qt as S,vn as C,w,xn as T,z as E}from"./_plugin-vue_export-helper-De7gl354.js";import{ct as D}from"./api-D4DqKWWZ.js";import{b as O}from"./index-CXxax63Y.js";var k=r(`n-checkbox-group`),A=C({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(t){let{mergedClsPrefixRef:r}=n(t),i=D(t),{mergedSizeRef:o,mergedDisabledRef:s}=i,l=c(t.defaultValue),u=y(()=>t.value),f=a(u,l),p=y(()=>f.value?.length||0),m=y(()=>Array.isArray(f.value)?new Set(f.value):new Set);function g(n,r){let{nTriggerFormInput:a,nTriggerFormChange:o}=i,{onChange:s,"onUpdate:value":c,onUpdateValue:u}=t;if(Array.isArray(f.value)){let t=Array.from(f.value),i=t.findIndex(e=>e===r);n?~i||(t.push(r),u&&e(u,t,{actionType:`check`,value:r}),c&&e(c,t,{actionType:`check`,value:r}),a(),o(),l.value=t,s&&e(s,t)):~i&&(t.splice(i,1),u&&e(u,t,{actionType:`uncheck`,value:r}),c&&e(c,t,{actionType:`uncheck`,value:r}),s&&e(s,t),l.value=t,a(),o())}else n?(u&&e(u,[r],{actionType:`check`,value:r}),c&&e(c,[r],{actionType:`check`,value:r}),s&&e(s,[r]),l.value=[r],a(),o()):(u&&e(u,[],{actionType:`uncheck`,value:r}),c&&e(c,[],{actionType:`uncheck`,value:r}),s&&e(s,[]),l.value=[],a(),o())}return d(k,{checkedCountRef:p,maxRef:h(t,`max`),minRef:h(t,`min`),valueSetRef:m,disabledRef:s,mergedSizeRef:o,toggleCheckbox:g}),{mergedClsPrefix:r}},render(){return v(`div`,{class:`${this.mergedClsPrefix}-checkbox-group`,role:`group`},this.$slots)}}),j=()=>v(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},v(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})),M=()=>v(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},v(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})),N=l([S(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[g(`show-label`,`line-height: var(--n-label-line-height);`),l(`&:hover`,[S(`checkbox-box`,[s(`border`,`border: var(--n-border-checked);`)])]),l(`&:focus:not(:active)`,[S(`checkbox-box`,[s(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),g(`inside-table`,[S(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),g(`checked`,[S(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[S(`checkbox-icon`,[l(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),g(`indeterminate`,[S(`checkbox-box`,[S(`checkbox-icon`,[l(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),l(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),g(`checked, indeterminate`,[l(`&:focus:not(:active)`,[S(`checkbox-box`,[s(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),S(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[s(`border`,{border:`var(--n-border-checked)`})])]),g(`disabled`,{cursor:`not-allowed`},[g(`checked`,[S(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[s(`border`,{border:`var(--n-border-disabled-checked)`}),S(`checkbox-icon`,[l(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),S(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[s(`border`,`
 border: var(--n-border-disabled);
 `),S(`checkbox-icon`,[l(`.check-icon, .line-icon`,`
 fill: var(--n-check-mark-color-disabled);
 `)])]),s(`label`,`
 color: var(--n-text-color-disabled);
 `)]),S(`checkbox-box-wrapper`,`
 position: relative;
 width: var(--n-size);
 flex-shrink: 0;
 flex-grow: 0;
 user-select: none;
 -webkit-user-select: none;
 `),S(`checkbox-box`,`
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
 `,[s(`border`,`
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
 `),S(`checkbox-icon`,`
 display: flex;
 align-items: center;
 justify-content: center;
 position: absolute;
 left: 1px;
 right: 1px;
 top: 1px;
 bottom: 1px;
 `,[l(`.check-icon, .line-icon`,`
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
 `),w({left:`1px`,top:`1px`})])]),s(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[l(`&:empty`,{display:`none`})])]),m(S(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),t(S(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),P=Object.assign(Object.assign({},b.props),{size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]}),F=C({name:`Checkbox`,props:P,setup(t){let r=T(k,null),i=c(null),{mergedClsPrefixRef:o,inlineThemeDisabled:s,mergedRtlRef:l,mergedComponentPropsRef:d}=n(t),f=c(t.defaultChecked),m=h(t,`checked`),g=a(m,f),v=x(()=>{if(r){let e=r.valueSetRef.value;return e&&t.value!==void 0?e.has(t.value):!1}return g.value===t.checkedValue}),S=D(t,{mergedSize(e){let{size:n}=t;if(n!==void 0)return n;if(r){let{value:e}=r.mergedSizeRef;if(e!==void 0)return e}if(e){let{mergedSize:t}=e;if(t!==void 0)return t.value}return d?.value?.Checkbox?.size||`medium`},mergedDisabled(e){let{disabled:n}=t;if(n!==void 0)return n;if(r){if(r.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=r;if(e!==void 0&&t.value>=e&&!v.value)return!0;let{minRef:{value:n}}=r;if(n!==void 0&&t.value<=n&&v.value)return!0}return e?e.disabled.value:!1}}),{mergedDisabledRef:C,mergedSizeRef:w}=S,A=b(`Checkbox`,`-checkbox`,N,O,t,o);function j(n){if(r&&t.value!==void 0)r.toggleCheckbox(!v.value,t.value);else{let{onChange:r,"onUpdate:checked":i,onUpdateChecked:a}=t,{nTriggerFormInput:o,nTriggerFormChange:s}=S,c=v.value?t.uncheckedValue:t.checkedValue;i&&e(i,c,n),a&&e(a,c,n),r&&e(r,c,n),o(),s(),f.value=c}}function M(e){C.value||j(e)}function P(e){if(!C.value)switch(e.key){case` `:case`Enter`:j(e)}}function F(e){e.key===` `&&e.preventDefault()}let I={focus:()=>{var e;(e=i.value)==null||e.focus()},blur:()=>{var e;(e=i.value)==null||e.blur()}},L=u(`Checkbox`,l,o),R=y(()=>{let{value:e}=w,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:l,checkMarkColorDisabled:u,border:d,borderFocus:f,borderDisabled:p,borderChecked:m,boxShadowFocus:h,textColor:g,textColorDisabled:v,checkMarkColorDisabledChecked:y,colorDisabledChecked:b,borderDisabledChecked:x,labelPadding:S,labelLineHeight:C,labelFontWeight:T,[_(`fontSize`,e)]:E,[_(`size`,e)]:D}}=A.value;return{"--n-label-line-height":C,"--n-label-font-weight":T,"--n-size":D,"--n-bezier":t,"--n-border-radius":n,"--n-border":d,"--n-border-checked":m,"--n-border-focus":f,"--n-border-disabled":p,"--n-border-disabled-checked":x,"--n-box-shadow-focus":h,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":b,"--n-text-color":g,"--n-text-color-disabled":v,"--n-check-mark-color":l,"--n-check-mark-color-disabled":u,"--n-check-mark-color-disabled-checked":y,"--n-font-size":E,"--n-label-padding":S}}),z=s?E(`checkbox`,y(()=>w.value[0]),R,t):void 0;return Object.assign(S,I,{rtlEnabled:L,selfRef:i,mergedClsPrefix:o,mergedDisabled:C,renderedChecked:v,mergedTheme:A,labelId:p(),handleClick:M,handleKeyUp:P,handleKeyDown:F,cssVars:s?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender})},render(){var e;let{$slots:t,renderedChecked:n,mergedDisabled:r,indeterminate:a,privateInsideTable:s,cssVars:c,labelId:l,label:u,mergedClsPrefix:d,focusable:p,handleKeyUp:m,handleKeyDown:h,handleClick:g}=this;(e=this.onRender)==null||e.call(this);let _=o(t.default,e=>u||e?v(`span`,{class:`${d}-checkbox__label`,id:l},u||e):null);return v(`div`,{ref:`selfRef`,class:[`${d}-checkbox`,this.themeClass,this.rtlEnabled&&`${d}-checkbox--rtl`,n&&`${d}-checkbox--checked`,r&&`${d}-checkbox--disabled`,a&&`${d}-checkbox--indeterminate`,s&&`${d}-checkbox--inside-table`,_&&`${d}-checkbox--show-label`],tabindex:r||!p?void 0:0,role:`checkbox`,"aria-checked":a?`mixed`:n,"aria-labelledby":l,style:c,onKeyup:m,onKeydown:h,onClick:g,onMousedown:()=>{f(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},v(`div`,{class:`${d}-checkbox-box-wrapper`},`\xA0`,v(`div`,{class:`${d}-checkbox-box`},v(i,null,{default:()=>this.indeterminate?v(`div`,{key:`indeterminate`,class:`${d}-checkbox-icon`},M()):v(`div`,{key:`check`,class:`${d}-checkbox-icon`},j())}),v(`div`,{class:`${d}-checkbox-box__border`}))),_)}});export{A as n,F as t};