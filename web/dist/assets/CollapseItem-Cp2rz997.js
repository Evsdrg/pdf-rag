import{C as e,I as t,S as n,Y as r,nt as i,ot as a,u as o,y as s}from"./_plugin-vue_export-helper-gihqKkHL.js";import{A as c,At as l,Ct as u,Gt as d,Jt as f,Kt as p,Mt as m,N as h,O as g,St as _,Xt as v,Yt as y,an as b,bt as x,c as S,dt as C,ut as w,vt as T,y as E}from"./light-B19rYdUI.js";import{t as D}from"./happens-in-D4nrdV77.js";import{n as O,r as k}from"./flatten-BrF9_-87.js";import{n as A}from"./get-slot-CXdiXisf.js";import{t as j}from"./ChevronRight-CwM7gCo3.js";import{C as M}from"./index-BY7ZsaLa.js";var N=s({name:`ChevronLeft`,render(){return n(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},n(`path`,{d:`M10.3536 3.14645C10.5488 3.34171 10.5488 3.65829 10.3536 3.85355L6.20711 8L10.3536 12.1464C10.5488 12.3417 10.5488 12.6583 10.3536 12.8536C10.1583 13.0488 9.84171 13.0488 9.64645 12.8536L5.14645 8.35355C4.95118 8.15829 4.95118 7.84171 5.14645 7.64645L9.64645 3.14645C9.84171 2.95118 10.1583 2.95118 10.3536 3.14645Z`,fill:`currentColor`}))}}),P=p(`collapse`,`width: 100%;`,[p(`collapse-item`,`
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition:
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 margin: var(--n-item-margin);
 `,[y(`disabled`,[f(`header`,`cursor: not-allowed;`,[f(`header-main`,`
 color: var(--n-title-text-color-disabled);
 `),p(`collapse-item-arrow`,`
 color: var(--n-arrow-color-disabled);
 `)])]),p(`collapse-item`,`margin-left: 32px;`),d(`&:first-child`,`margin-top: 0;`),d(`&:first-child >`,[f(`header`,`padding-top: 0;`)]),y(`left-arrow-placement`,[f(`header`,[p(`collapse-item-arrow`,`margin-right: 4px;`)])]),y(`right-arrow-placement`,[f(`header`,[p(`collapse-item-arrow`,`margin-left: 4px;`)])]),f(`content-wrapper`,[f(`content-inner`,`padding-top: 16px;`),S({duration:`0.15s`})]),y(`active`,[f(`header`,[y(`active`,[p(`collapse-item-arrow`,`transform: rotate(90deg);`)])])]),d(`&:not(:first-child)`,`border-top: 1px solid var(--n-divider-color);`),v(`disabled`,[y(`trigger-area-main`,[f(`header`,[f(`header-main`,`cursor: pointer;`),p(`collapse-item-arrow`,`cursor: default;`)])]),y(`trigger-area-arrow`,[f(`header`,[p(`collapse-item-arrow`,`cursor: pointer;`)])]),y(`trigger-area-extra`,[f(`header`,[f(`header-extra`,`cursor: pointer;`)])])]),f(`header`,`
 font-size: var(--n-title-font-size);
 display: flex;
 flex-wrap: nowrap;
 align-items: center;
 transition: color .3s var(--n-bezier);
 position: relative;
 padding: var(--n-title-padding);
 color: var(--n-title-text-color);
 `,[f(`header-main`,`
 display: flex;
 flex-wrap: nowrap;
 align-items: center;
 font-weight: var(--n-title-font-weight);
 transition: color .3s var(--n-bezier);
 flex: 1;
 color: var(--n-title-text-color);
 `),f(`header-extra`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 `),p(`collapse-item-arrow`,`
 display: flex;
 transition:
 transform .15s var(--n-bezier),
 color .3s var(--n-bezier);
 font-size: 18px;
 color: var(--n-arrow-color);
 `)])])]),F=Object.assign(Object.assign({},c.props),{defaultExpandedNames:{type:[Array,String],default:null},expandedNames:[Array,String],arrowPlacement:{type:String,default:`left`},accordion:{type:Boolean,default:!1},displayDirective:{type:String,default:`if`},triggerAreas:{type:Array,default:()=>[`main`,`extra`,`arrow`]},onItemHeaderClick:[Function,Array],"onUpdate:expandedNames":[Function,Array],onUpdateExpandedNames:[Function,Array],onExpandedNamesChange:{type:[Function,Array],validator:()=>!0,default:void 0}}),I=l(`n-collapse`),L=s({name:`Collapse`,props:F,slots:Object,setup(e,{slots:n}){let{mergedClsPrefixRef:r,inlineThemeDisabled:a,mergedRtlRef:s}=C(e),l=i(e.defaultExpandedNames),u=o(()=>e.expandedNames),d=A(u,l),f=c(`Collapse`,`-collapse`,P,M,e,r);function p(t){let{"onUpdate:expandedNames":n,onUpdateExpandedNames:r,onExpandedNamesChange:i}=e;r&&_(r,t),n&&_(n,t),i&&_(i,t),l.value=t}function m(t){let{onItemHeaderClick:n}=e;n&&_(n,t)}function g(t,n,r){let{accordion:i}=e,{value:a}=d;if(i)t?(p([n]),m({name:n,expanded:!0,event:r})):(p([]),m({name:n,expanded:!1,event:r}));else if(!Array.isArray(a))p([n]),m({name:n,expanded:!0,event:r});else{let e=a.slice(),t=e.findIndex(e=>n===e);~t?(e.splice(t,1),p(e),m({name:n,expanded:!1,event:r})):(e.push(n),p(e),m({name:n,expanded:!0,event:r}))}}t(I,{props:e,mergedClsPrefixRef:r,expandedNamesRef:d,slots:n,toggleItem:g});let v=h(`Collapse`,s,r),y=o(()=>{let{common:{cubicBezierEaseInOut:e},self:{titleFontWeight:t,dividerColor:n,titlePadding:r,titleTextColor:i,titleTextColorDisabled:a,textColor:o,arrowColor:s,fontSize:c,titleFontSize:l,arrowColorDisabled:u,itemMargin:d}}=f.value;return{"--n-font-size":c,"--n-bezier":e,"--n-text-color":o,"--n-divider-color":n,"--n-title-padding":r,"--n-title-font-size":l,"--n-title-text-color":i,"--n-title-text-color-disabled":a,"--n-title-font-weight":t,"--n-arrow-color":s,"--n-arrow-color-disabled":u,"--n-item-margin":d}}),b=a?w(`collapse`,void 0,y,e):void 0;return{rtlEnabled:v,mergedTheme:f,mergedClsPrefix:r,cssVars:a?void 0:y,themeClass:b?.themeClass,onRender:b?.onRender}},render(){var e;return(e=this.onRender)==null||e.call(this),n(`div`,{class:[`${this.mergedClsPrefix}-collapse`,this.rtlEnabled&&`${this.mergedClsPrefix}-collapse--rtl`,this.themeClass],style:this.cssVars},this.$slots)}}),R=s({name:`CollapseItemContent`,props:{displayDirective:{type:String,required:!0},show:Boolean,clsPrefix:{type:String,required:!0}},setup(e){return{onceTrue:O(a(e,`show`))}},render(){return n(E,null,{default:()=>{let{show:e,displayDirective:t,onceTrue:i,clsPrefix:a}=this,o=t===`show`&&i,s=n(`div`,{class:`${a}-collapse-item__content-wrapper`},n(`div`,{class:`${a}-collapse-item__content-inner`},this.$slots));return o?r(s,[[b,e]]):e?s:null}})}}),z=s({name:`CollapseItem`,props:{title:String,name:[String,Number],disabled:Boolean,displayDirective:String},setup(t){let{mergedRtlRef:n}=C(t),r=k(),i=m(()=>t.name??r),s=e(I);s||u(`collapse-item`,"`n-collapse-item` must be placed inside `n-collapse`.");let{expandedNamesRef:c,props:l,mergedClsPrefixRef:d,slots:f}=s,p=o(()=>{let{value:e}=c;if(Array.isArray(e)){let{value:t}=i;return!~e.findIndex(e=>e===t)}if(e){let{value:t}=i;return t!==e}return!0});return{rtlEnabled:h(`Collapse`,n,d),collapseSlots:f,randomName:r,mergedClsPrefix:d,collapsed:p,triggerAreas:a(l,`triggerAreas`),mergedDisplayDirective:o(()=>{let{displayDirective:e}=t;return e||l.displayDirective}),arrowPlacement:o(()=>l.arrowPlacement),handleClick(e){let n=`main`;D(e,`arrow`)&&(n=`arrow`),D(e,`extra`)&&(n=`extra`),l.triggerAreas.includes(n)&&s&&!t.disabled&&s.toggleItem(p.value,i.value,e)}}},render(){let{collapseSlots:e,$slots:t,arrowPlacement:r,collapsed:i,mergedDisplayDirective:a,mergedClsPrefix:o,disabled:s,triggerAreas:c}=this,l=T(t.header,{collapsed:i},()=>[this.title]),u=t[`header-extra`]||e[`header-extra`],d=t.arrow||e.arrow;return n(`div`,{class:[`${o}-collapse-item`,`${o}-collapse-item--${r}-arrow-placement`,s&&`${o}-collapse-item--disabled`,!i&&`${o}-collapse-item--active`,c.map(e=>`${o}-collapse-item--trigger-area-${e}`)]},n(`div`,{class:[`${o}-collapse-item__header`,!i&&`${o}-collapse-item__header--active`]},n(`div`,{class:`${o}-collapse-item__header-main`,onClick:this.handleClick},r===`right`&&l,n(`div`,{class:`${o}-collapse-item-arrow`,key:+!this.rtlEnabled,"data-arrow":!0},T(d,{collapsed:i},()=>[n(g,{clsPrefix:o},{default:()=>this.rtlEnabled?n(N,null):n(j,null)})])),r===`left`&&l),x(u,{collapsed:i},e=>n(`div`,{class:`${o}-collapse-item__header-extra`,onClick:this.handleClick,"data-extra":!0},e))),n(R,{clsPrefix:o,displayDirective:a,show:!i},t))}});export{L as n,z as t};