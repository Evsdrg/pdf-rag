import{S as e,u as t,y as n}from"./_plugin-vue_export-helper-gihqKkHL.js";import{$t as r,A as i,Gt as a,Kt as o,N as s,Qt as c,Xt as l,Yt as u,Zt as d,dt as f,ut as p}from"./light-B19rYdUI.js";import{r as m}from"./index-BY7ZsaLa.js";var h=a([o(`table`,`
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
 `,[a(`th`,`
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
 `,[a(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),a(`td`,`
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
 `,[a(`&:last-child`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),u(`bordered`,`
 border: 1px solid var(--n-merged-border-color);
 border-radius: var(--n-border-radius);
 `,[a(`tr`,[a(`&:last-child`,[a(`td`,`
 border-bottom: 0 solid var(--n-merged-border-color);
 `)])])]),u(`single-line`,[a(`th`,`
 border-right: 0px solid var(--n-merged-border-color);
 `),a(`td`,`
 border-right: 0px solid var(--n-merged-border-color);
 `)]),u(`single-column`,[a(`tr`,[a(`&:not(:last-child)`,[a(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])]),u(`striped`,[a(`tr:nth-of-type(even)`,[a(`td`,`background-color: var(--n-td-color-striped)`)])]),l(`bottom-bordered`,[a(`tr`,[a(`&:last-child`,[a(`td`,`
 border-bottom: 0px solid var(--n-merged-border-color);
 `)])])])]),c(o(`table`,`
 background-color: var(--n-td-color-modal);
 --n-merged-border-color: var(--n-border-color-modal);
 `,[a(`th`,`
 background-color: var(--n-th-color-modal);
 `),a(`td`,`
 background-color: var(--n-td-color-modal);
 `)])),r(o(`table`,`
 background-color: var(--n-td-color-popover);
 --n-merged-border-color: var(--n-border-color-popover);
 `,[a(`th`,`
 background-color: var(--n-th-color-popover);
 `),a(`td`,`
 background-color: var(--n-td-color-popover);
 `)]))]),g=Object.assign(Object.assign({},i.props),{bordered:{type:Boolean,default:!0},bottomBordered:{type:Boolean,default:!0},singleLine:{type:Boolean,default:!0},striped:Boolean,singleColumn:Boolean,size:String}),_=n({name:`Table`,props:g,setup(e){let{mergedClsPrefixRef:n,inlineThemeDisabled:r,mergedRtlRef:a,mergedComponentPropsRef:o}=f(e),c=t(()=>e.size||o?.value?.Table?.size||`medium`),l=i(`Table`,`-table`,h,m,e,n),u=s(`Table`,a,n),g=t(()=>{let e=c.value,{self:{borderColor:t,tdColor:n,tdColorModal:r,tdColorPopover:i,thColor:a,thColorModal:o,thColorPopover:s,thTextColor:u,tdTextColor:f,borderRadius:p,thFontWeight:m,lineHeight:h,borderColorModal:g,borderColorPopover:_,tdColorStriped:v,tdColorStripedModal:y,tdColorStripedPopover:b,[d(`fontSize`,e)]:x,[d(`tdPadding`,e)]:S,[d(`thPadding`,e)]:C},common:{cubicBezierEaseInOut:w}}=l.value;return{"--n-bezier":w,"--n-td-color":n,"--n-td-color-modal":r,"--n-td-color-popover":i,"--n-td-text-color":f,"--n-border-color":t,"--n-border-color-modal":g,"--n-border-color-popover":_,"--n-border-radius":p,"--n-font-size":x,"--n-th-color":a,"--n-th-color-modal":o,"--n-th-color-popover":s,"--n-th-font-weight":m,"--n-th-text-color":u,"--n-line-height":h,"--n-td-padding":S,"--n-th-padding":C,"--n-td-color-striped":v,"--n-td-color-striped-modal":y,"--n-td-color-striped-popover":b}}),_=r?p(`table`,t(()=>c.value[0]),g,e):void 0;return{rtlEnabled:u,mergedClsPrefix:n,cssVars:r?void 0:g,themeClass:_?.themeClass,onRender:_?.onRender}},render(){var t;let{mergedClsPrefix:n}=this;return(t=this.onRender)==null||t.call(this),e(`table`,{class:[`${n}-table`,this.themeClass,{[`${n}-table--rtl`]:this.rtlEnabled,[`${n}-table--bottom-bordered`]:this.bottomBordered,[`${n}-table--bordered`]:this.bordered,[`${n}-table--single-line`]:this.singleLine,[`${n}-table--single-column`]:this.singleColumn,[`${n}-table--striped`]:this.striped}],style:this.cssVars},this.$slots)}});export{_ as t};