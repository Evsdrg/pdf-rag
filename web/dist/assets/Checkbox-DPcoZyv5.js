import{C as e,I as t,S as n,nt as r,ot as i,u as a,y as o}from"./_plugin-vue_export-helper-gihqKkHL.js";import{$t as s,A as c,At as l,D as u,Gt as d,Jt as f,Kt as p,Mt as m,N as h,Pt as g,Qt as _,St as v,Yt as y,Zt as b,dt as x,lt as S,ut as C,x as w,yt as T}from"./light-B19rYdUI.js";import{r as E}from"./flatten-BrF9_-87.js";import{n as D}from"./get-slot-CXdiXisf.js";import{w as O}from"./index-BY7ZsaLa.js";var k=l(`n-checkbox-group`),A=o({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(e){let{mergedClsPrefixRef:n}=x(e),o=S(e),{mergedSizeRef:s,mergedDisabledRef:c}=o,l=r(e.defaultValue),u=a(()=>e.value),d=D(u,l),f=a(()=>d.value?.length||0),p=a(()=>Array.isArray(d.value)?new Set(d.value):new Set);function m(t,n){let{nTriggerFormInput:r,nTriggerFormChange:i}=o,{onChange:a,"onUpdate:value":s,onUpdateValue:c}=e;if(Array.isArray(d.value)){let e=Array.from(d.value),o=e.findIndex(e=>e===n);t?~o||(e.push(n),c&&v(c,e,{actionType:`check`,value:n}),s&&v(s,e,{actionType:`check`,value:n}),r(),i(),l.value=e,a&&v(a,e)):~o&&(e.splice(o,1),c&&v(c,e,{actionType:`uncheck`,value:n}),s&&v(s,e,{actionType:`uncheck`,value:n}),a&&v(a,e),l.value=e,r(),i())}else t?(c&&v(c,[n],{actionType:`check`,value:n}),s&&v(s,[n],{actionType:`check`,value:n}),a&&v(a,[n]),l.value=[n],r(),i()):(c&&v(c,[],{actionType:`uncheck`,value:n}),s&&v(s,[],{actionType:`uncheck`,value:n}),a&&v(a,[]),l.value=[],r(),i())}return t(k,{checkedCountRef:f,maxRef:i(e,`max`),minRef:i(e,`min`),valueSetRef:p,disabledRef:c,mergedSizeRef:s,toggleCheckbox:m}),{mergedClsPrefix:n}},render(){return n(`div`,{class:`${this.mergedClsPrefix}-checkbox-group`,role:`group`},this.$slots)}}),j=()=>n(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},n(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})),M=()=>n(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},n(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})),N=d([p(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[y(`show-label`,`line-height: var(--n-label-line-height);`),d(`&:hover`,[p(`checkbox-box`,[f(`border`,`border: var(--n-border-checked);`)])]),d(`&:focus:not(:active)`,[p(`checkbox-box`,[f(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),y(`inside-table`,[p(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),y(`checked`,[p(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[p(`checkbox-icon`,[d(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),y(`indeterminate`,[p(`checkbox-box`,[p(`checkbox-icon`,[d(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),d(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),y(`checked, indeterminate`,[d(`&:focus:not(:active)`,[p(`checkbox-box`,[f(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),p(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[f(`border`,{border:`var(--n-border-checked)`})])]),y(`disabled`,{cursor:`not-allowed`},[y(`checked`,[p(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[f(`border`,{border:`var(--n-border-disabled-checked)`}),p(`checkbox-icon`,[d(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),p(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[f(`border`,`
 border: var(--n-border-disabled);
 `),p(`checkbox-icon`,[d(`.check-icon, .line-icon`,`
 fill: var(--n-check-mark-color-disabled);
 `)])]),f(`label`,`
 color: var(--n-text-color-disabled);
 `)]),p(`checkbox-box-wrapper`,`
 position: relative;
 width: var(--n-size);
 flex-shrink: 0;
 flex-grow: 0;
 user-select: none;
 -webkit-user-select: none;
 `),p(`checkbox-box`,`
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
 `,[f(`border`,`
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
 `),p(`checkbox-icon`,`
 display: flex;
 align-items: center;
 justify-content: center;
 position: absolute;
 left: 1px;
 right: 1px;
 top: 1px;
 bottom: 1px;
 `,[d(`.check-icon, .line-icon`,`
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
 `),w({left:`1px`,top:`1px`})])]),f(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[d(`&:empty`,{display:`none`})])]),_(p(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),s(p(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),P=Object.assign(Object.assign({},c.props),{size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]}),F=o({name:`Checkbox`,props:P,setup(t){let n=e(k,null),o=r(null),{mergedClsPrefixRef:s,inlineThemeDisabled:l,mergedRtlRef:u,mergedComponentPropsRef:d}=x(t),f=r(t.defaultChecked),p=i(t,`checked`),g=D(p,f),_=m(()=>{if(n){let e=n.valueSetRef.value;return e&&t.value!==void 0?e.has(t.value):!1}return g.value===t.checkedValue}),y=S(t,{mergedSize(e){let{size:r}=t;if(r!==void 0)return r;if(n){let{value:e}=n.mergedSizeRef;if(e!==void 0)return e}if(e){let{mergedSize:t}=e;if(t!==void 0)return t.value}return d?.value?.Checkbox?.size||`medium`},mergedDisabled(e){let{disabled:r}=t;if(r!==void 0)return r;if(n){if(n.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=n;if(e!==void 0&&t.value>=e&&!_.value)return!0;let{minRef:{value:r}}=n;if(r!==void 0&&t.value<=r&&_.value)return!0}return e?e.disabled.value:!1}}),{mergedDisabledRef:w,mergedSizeRef:T}=y,A=c(`Checkbox`,`-checkbox`,N,O,t,s);function j(e){if(n&&t.value!==void 0)n.toggleCheckbox(!_.value,t.value);else{let{onChange:n,"onUpdate:checked":r,onUpdateChecked:i}=t,{nTriggerFormInput:a,nTriggerFormChange:o}=y,s=_.value?t.uncheckedValue:t.checkedValue;r&&v(r,s,e),i&&v(i,s,e),n&&v(n,s,e),a(),o(),f.value=s}}function M(e){w.value||j(e)}function P(e){if(!w.value)switch(e.key){case` `:case`Enter`:j(e)}}function F(e){e.key===` `&&e.preventDefault()}let I={focus:()=>{var e;(e=o.value)==null||e.focus()},blur:()=>{var e;(e=o.value)==null||e.blur()}},L=h(`Checkbox`,u,s),R=a(()=>{let{value:e}=T,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:l,checkMarkColorDisabled:u,border:d,borderFocus:f,borderDisabled:p,borderChecked:m,boxShadowFocus:h,textColor:g,textColorDisabled:_,checkMarkColorDisabledChecked:v,colorDisabledChecked:y,borderDisabledChecked:x,labelPadding:S,labelLineHeight:C,labelFontWeight:w,[b(`fontSize`,e)]:E,[b(`size`,e)]:D}}=A.value;return{"--n-label-line-height":C,"--n-label-font-weight":w,"--n-size":D,"--n-bezier":t,"--n-border-radius":n,"--n-border":d,"--n-border-checked":m,"--n-border-focus":f,"--n-border-disabled":p,"--n-border-disabled-checked":x,"--n-box-shadow-focus":h,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":y,"--n-text-color":g,"--n-text-color-disabled":_,"--n-check-mark-color":l,"--n-check-mark-color-disabled":u,"--n-check-mark-color-disabled-checked":v,"--n-font-size":E,"--n-label-padding":S}}),z=l?C(`checkbox`,a(()=>T.value[0]),R,t):void 0;return Object.assign(y,I,{rtlEnabled:L,selfRef:o,mergedClsPrefix:s,mergedDisabled:w,renderedChecked:_,mergedTheme:A,labelId:E(),handleClick:M,handleKeyUp:P,handleKeyDown:F,cssVars:l?void 0:R,themeClass:z?.themeClass,onRender:z?.onRender})},render(){var e;let{$slots:t,renderedChecked:r,mergedDisabled:i,indeterminate:a,privateInsideTable:o,cssVars:s,labelId:c,label:l,mergedClsPrefix:d,focusable:f,handleKeyUp:p,handleKeyDown:m,handleClick:h}=this;(e=this.onRender)==null||e.call(this);let _=T(t.default,e=>l||e?n(`span`,{class:`${d}-checkbox__label`,id:c},l||e):null);return n(`div`,{ref:`selfRef`,class:[`${d}-checkbox`,this.themeClass,this.rtlEnabled&&`${d}-checkbox--rtl`,r&&`${d}-checkbox--checked`,i&&`${d}-checkbox--disabled`,a&&`${d}-checkbox--indeterminate`,o&&`${d}-checkbox--inside-table`,_&&`${d}-checkbox--show-label`],tabindex:i||!f?void 0:0,role:`checkbox`,"aria-checked":a?`mixed`:r,"aria-labelledby":c,style:s,onKeyup:p,onKeydown:m,onClick:h,onMousedown:()=>{g(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},n(`div`,{class:`${d}-checkbox-box-wrapper`},`\xA0`,n(`div`,{class:`${d}-checkbox-box`},n(u,null,{default:()=>this.indeterminate?n(`div`,{key:`indeterminate`,class:`${d}-checkbox-icon`},M()):n(`div`,{key:`check`,class:`${d}-checkbox-icon`},j())}),n(`div`,{class:`${d}-checkbox-box__border`}))),_)}});export{A as n,F as t};