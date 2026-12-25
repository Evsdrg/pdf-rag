import{Bt as e,Dt as t,Q as n,X as r,_t as i,f as a,ht as o,pn as s,t as c,wt as l}from"./_plugin-vue_export-helper-DgzEBiR0.js";import{D as u,E as d,P as f,x as p}from"./Button-DU5NCwSk.js";import{o as m}from"./index-CAMirb6O.js";var h=r(`statistic`,[n(`label`,`
 font-weight: var(--n-label-font-weight);
 transition: .3s color var(--n-bezier);
 font-size: var(--n-label-font-size);
 color: var(--n-label-text-color);
 `),r(`statistic-value`,`
 margin-top: 4px;
 font-weight: var(--n-value-font-weight);
 `,[n(`prefix`,`
 margin: 0 4px 0 0;
 font-size: var(--n-value-font-size);
 transition: .3s color var(--n-bezier);
 color: var(--n-value-prefix-text-color);
 `,[r(`icon`,{verticalAlign:`-0.125em`})]),n(`content`,`
 font-size: var(--n-value-font-size);
 transition: .3s color var(--n-bezier);
 color: var(--n-value-text-color);
 `),n(`suffix`,`
 margin: 0 0 0 4px;
 font-size: var(--n-value-font-size);
 transition: .3s color var(--n-bezier);
 color: var(--n-value-suffix-text-color);
 `,[r(`icon`,{verticalAlign:`-0.125em`})])])]),g=Object.assign(Object.assign({},a.props),{tabularNums:Boolean,label:String,value:[String,Number]}),_=l({name:`Statistic`,props:g,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedRtlRef:r}=u(e),i=a(`Statistic`,`-statistic`,h,m,e,t),s=p(`Statistic`,r,t),c=o(()=>{let{self:{labelFontWeight:e,valueFontSize:t,valueFontWeight:n,valuePrefixTextColor:r,labelTextColor:a,valueSuffixTextColor:o,valueTextColor:s,labelFontSize:c},common:{cubicBezierEaseInOut:l}}=i.value;return{"--n-bezier":l,"--n-label-font-size":c,"--n-label-font-weight":e,"--n-label-text-color":a,"--n-value-font-weight":n,"--n-value-font-size":t,"--n-value-prefix-text-color":r,"--n-value-suffix-text-color":o,"--n-value-text-color":s}}),l=n?d(`statistic`,void 0,c,e):void 0;return{rtlEnabled:s,mergedClsPrefix:t,cssVars:n?void 0:c,themeClass:l?.themeClass,onRender:l?.onRender}},render(){var e;let{mergedClsPrefix:n,$slots:{default:r,label:i,prefix:a,suffix:o}}=this;return(e=this.onRender)==null||e.call(this),t(`div`,{class:[`${n}-statistic`,this.themeClass,this.rtlEnabled&&`${n}-statistic--rtl`],style:this.cssVars},f(i,e=>t(`div`,{class:`${n}-statistic__label`},this.label||e)),t(`div`,{class:`${n}-statistic-value`,style:{fontVariantNumeric:this.tabularNums?`tabular-nums`:``}},f(a,e=>e&&t(`span`,{class:`${n}-statistic-value__prefix`},e)),this.value===void 0?f(r,e=>e&&t(`span`,{class:`${n}-statistic-value__content`},e)):t(`span`,{class:`${n}-statistic-value__content`},this.value),f(o,e=>e&&t(`span`,{class:`${n}-statistic-value__suffix`},e))))}}),v=c(l({__name:`RagStat`,props:{label:{},value:{},tone:{default:`normal`},compact:{type:Boolean,default:!1}},setup(t){let n=t,r=o(()=>n.value==null?`—`:typeof n.value==`number`?Number.isFinite(n.value)?n.value.toLocaleString(`zh-CN`):`—`:n.value);return(n,a)=>(e(),i(s(_),{label:t.label,value:r.value,"tabular-nums":``,"theme-overrides":{labelFontSize:`13px`,labelTextColor:`var(--rag-muted)`,valueFontSize:t.compact?`clamp(18px, 2vw, 24px)`:`clamp(22px, 2.6vw, 32px)`,valueTextColor:t.tone===`warning`?`var(--rag-warning)`:t.tone===`error`?`var(--rag-error)`:`var(--rag-text)`,valueFontWeight:`650`},class:`rag-stat`},null,8,[`label`,`value`,`theme-overrides`]))}}),[[`__scopeId`,`data-v-c536a466`]]);export{v as t};