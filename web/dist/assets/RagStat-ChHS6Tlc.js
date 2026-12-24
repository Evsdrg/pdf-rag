import{F as e,S as t,ct as n,f as r,t as i,u as a,y as o}from"./_plugin-vue_export-helper-gihqKkHL.js";import{A as s,Jt as c,Kt as l,N as u,dt as d,ut as f,yt as p}from"./light-B19rYdUI.js";import{a as m}from"./index-BY7ZsaLa.js";var h=l(`statistic`,[c(`label`,`
 font-weight: var(--n-label-font-weight);
 transition: .3s color var(--n-bezier);
 font-size: var(--n-label-font-size);
 color: var(--n-label-text-color);
 `),l(`statistic-value`,`
 margin-top: 4px;
 font-weight: var(--n-value-font-weight);
 `,[c(`prefix`,`
 margin: 0 4px 0 0;
 font-size: var(--n-value-font-size);
 transition: .3s color var(--n-bezier);
 color: var(--n-value-prefix-text-color);
 `,[l(`icon`,{verticalAlign:`-0.125em`})]),c(`content`,`
 font-size: var(--n-value-font-size);
 transition: .3s color var(--n-bezier);
 color: var(--n-value-text-color);
 `),c(`suffix`,`
 margin: 0 0 0 4px;
 font-size: var(--n-value-font-size);
 transition: .3s color var(--n-bezier);
 color: var(--n-value-suffix-text-color);
 `,[l(`icon`,{verticalAlign:`-0.125em`})])])]),g=Object.assign(Object.assign({},s.props),{tabularNums:Boolean,label:String,value:[String,Number]}),_=o({name:`Statistic`,props:g,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedRtlRef:r}=d(e),i=s(`Statistic`,`-statistic`,h,m,e,t),o=u(`Statistic`,r,t),c=a(()=>{let{self:{labelFontWeight:e,valueFontSize:t,valueFontWeight:n,valuePrefixTextColor:r,labelTextColor:a,valueSuffixTextColor:o,valueTextColor:s,labelFontSize:c},common:{cubicBezierEaseInOut:l}}=i.value;return{"--n-bezier":l,"--n-label-font-size":c,"--n-label-font-weight":e,"--n-label-text-color":a,"--n-value-font-weight":n,"--n-value-font-size":t,"--n-value-prefix-text-color":r,"--n-value-suffix-text-color":o,"--n-value-text-color":s}}),l=n?f(`statistic`,void 0,c,e):void 0;return{rtlEnabled:o,mergedClsPrefix:t,cssVars:n?void 0:c,themeClass:l?.themeClass,onRender:l?.onRender}},render(){var e;let{mergedClsPrefix:n,$slots:{default:r,label:i,prefix:a,suffix:o}}=this;return(e=this.onRender)==null||e.call(this),t(`div`,{class:[`${n}-statistic`,this.themeClass,this.rtlEnabled&&`${n}-statistic--rtl`],style:this.cssVars},p(i,e=>t(`div`,{class:`${n}-statistic__label`},this.label||e)),t(`div`,{class:`${n}-statistic-value`,style:{fontVariantNumeric:this.tabularNums?`tabular-nums`:``}},p(a,e=>e&&t(`span`,{class:`${n}-statistic-value__prefix`},e)),this.value===void 0?p(r,e=>e&&t(`span`,{class:`${n}-statistic-value__content`},e)):t(`span`,{class:`${n}-statistic-value__content`},this.value),p(o,e=>e&&t(`span`,{class:`${n}-statistic-value__suffix`},e))))}}),v=i(o({__name:`RagStat`,props:{label:{},value:{},tone:{default:`normal`},compact:{type:Boolean,default:!1}},setup(t){let i=t,o=a(()=>i.value==null?`—`:typeof i.value==`number`?Number.isFinite(i.value)?i.value.toLocaleString(`zh-CN`):`—`:i.value);return(i,a)=>(e(),r(n(_),{label:t.label,value:o.value,"tabular-nums":``,"theme-overrides":{labelFontSize:`13px`,labelTextColor:`var(--rag-muted)`,valueFontSize:t.compact?`clamp(18px, 2vw, 24px)`:`clamp(22px, 2.6vw, 32px)`,valueTextColor:t.tone===`warning`?`var(--rag-warning)`:t.tone===`error`?`var(--rag-error)`:`var(--rag-text)`,valueFontWeight:`650`},class:`rag-stat`},null,8,[`label`,`value`,`theme-overrides`]))}}),[[`__scopeId`,`data-v-c536a466`]]);export{v as t};