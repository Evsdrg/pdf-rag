import{$ as e,Dt as t,X as n,Y as r,et as i,f as a,ht as o,nt as s,rt as c,tt as l,wt as u}from"./_plugin-vue_export-helper-DgzEBiR0.js";import{D as d,E as f,x as p}from"./Button-DU5NCwSk.js";import{i as m}from"./index-CAMirb6O.js";var h=r([n(`table`,`
 font-size: var(--n-font-size);
 font-variant-numeric: tabular-nums;
 line-height: var(--n-line-height);
 width: 100%;
 border-radius: var(--n-border-radius) var(--n-border-radius) 0 0;
 text-align: left;
 border-collapse: separate;
 border-spacing: 0;
 overflow: hidden;
 background-color: var(--n-td-color);
 border-color: var(--n-merged-border-color);
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 --n-merged-border-color: var(--n-border-color);
 `,[r(`th`,`
 white-space: nowrap;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 text-align: inherit;
 padding: var(--n-th-padding);
 vertical-align: inherit;
 text-transform: none;
 border: 0px solid var(--n-merged-border-color);
 font-weight: var(--n-th-font-weight);
 color: var(--n-th-text-color);
 background-color: var(--n-th-color);
 border-bottom: 1px solid var(--n-merged-border-color);
 border-right: 1px solid var(--n-merged-border-color);
 `,[r(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),r(`td`,`
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 padding: var(--n-td-padding);
 color: var(--n-td-text-color);
 background-color: var(--n-td-color);
 border: 0px solid var(--n-merged-border-color);
 border-right: 1px solid var(--n-merged-border-color);
 border-bottom: 1px solid var(--n-merged-border-color);
 `,[r(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),e(`bordered`,`
 border: 1px solid var(--n-merged-border-color);
 border-radius: var(--n-border-radius);
 `,[r(`tr`,[r(`&:last-child`,[r(`td`,`
 border-bottom: 0 solid var(--n-merged-border-color);
 `)])])]),e(`single-line`,[r(`th`,`
 border-right: 0px solid var(--n-merged-border-color);
 `),r(`td`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),e(`single-column`,[r(`tr`,[r(`&:not(:last-child)`,[r(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])]),e(`striped`,[r(`tr:nth-of-type(even)`,[r(`td`,`background-color: var(--n-td-color-striped)`)])]),i(`bottom-bordered`,[r(`tr`,[r(`&:last-child`,[r(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])])]),s(n(`table`,`
 background-color: var(--n-td-color-modal);
 --n-merged-border-color: var(--n-border-color-modal);
 `,[r(`th`,`
 background-color: var(--n-th-color-modal);
 `),r(`td`,`
 background-color: var(--n-td-color-modal);
 `)])),c(n(`table`,`
 background-color: var(--n-td-color-popover);
 --n-merged-border-color: var(--n-border-color-popover);
 `,[r(`th`,`
 background-color: var(--n-th-color-popover);
 `),r(`td`,`
 background-color: var(--n-td-color-popover);
 `)]))]),g=Object.assign(Object.assign({},a.props),{bordered:{type:Boolean,default:!0},bottomBordered:{type:Boolean,default:!0},singleLine:{type:Boolean,default:!0},striped:Boolean,singleColumn:Boolean,size:String}),_=u({name:`Table`,props:g,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedRtlRef:r,mergedComponentPropsRef:i}=d(e),s=o(()=>e.size||i?.value?.Table?.size||`medium`),c=a(`Table`,`-table`,h,m,e,t),u=p(`Table`,r,t),g=o(()=>{let e=s.value,{self:{borderColor:t,tdColor:n,tdColorModal:r,tdColorPopover:i,thColor:a,thColorModal:o,thColorPopover:u,thTextColor:d,tdTextColor:f,borderRadius:p,thFontWeight:m,lineHeight:h,borderColorModal:g,borderColorPopover:_,tdColorStriped:v,tdColorStripedModal:y,tdColorStripedPopover:b,[l(`fontSize`,e)]:x,[l(`tdPadding`,e)]:S,[l(`thPadding`,e)]:C},common:{cubicBezierEaseInOut:w}}=c.value;return{"--n-bezier":w,"--n-td-color":n,"--n-td-color-modal":r,"--n-td-color-popover":i,"--n-td-text-color":f,"--n-border-color":t,"--n-border-color-modal":g,"--n-border-color-popover":_,"--n-border-radius":p,"--n-font-size":x,"--n-th-color":a,"--n-th-color-modal":o,"--n-th-color-popover":u,"--n-th-font-weight":m,"--n-th-text-color":d,"--n-line-height":h,"--n-td-padding":S,"--n-th-padding":C,"--n-td-color-striped":v,"--n-td-color-striped-modal":y,"--n-td-color-striped-popover":b}}),_=n?f(`table`,o(()=>s.value[0]),g,e):void 0;return{rtlEnabled:u,mergedClsPrefix:t,cssVars:n?void 0:g,themeClass:_?.themeClass,onRender:_?.onRender}},render(){var e;let{mergedClsPrefix:n}=this;return(e=this.onRender)==null||e.call(this),t(`table`,{class:[`${n}-table`,this.themeClass,{[`${n}-table--rtl`]:this.rtlEnabled,[`${n}-table--bottom-bordered`]:this.bottomBordered,[`${n}-table--bordered`]:this.bordered,[`${n}-table--single-line`]:this.singleLine,[`${n}-table--single-column`]:this.singleColumn,[`${n}-table--striped`]:this.striped}],style:this.cssVars},this.$slots)}});export{_ as t};