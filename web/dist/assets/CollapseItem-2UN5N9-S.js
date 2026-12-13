import{$t as e,Ct as t,D as n,Et as r,Gt as i,Ht as a,I as o,K as s,Kt as c,L as l,M as u,Mn as d,Rn as f,S as p,Tn as m,Tt as h,Ut as g,Vn as _,W as v,Wt as y,X as b,Z as x,an as S,bt as C,fn as w,hn as T,k as E,kt as D,mn as O}from"./_plugin-vue_export-helper-Bw7n2zJo.js";import{N as k,R as A,S as j,v as M}from"./index-DI29zkrP.js";var N=w({name:`ChevronLeft`,render(){return O(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},O(`path`,{d:`M10.3536 3.14645C10.5488 3.34171 10.5488 3.65829 10.3536 3.85355L6.20711 8L10.3536 12.1464C10.5488 12.3417 10.5488 12.6583 10.3536 12.8536C10.1583 13.0488 9.84171 13.0488 9.64645 12.8536L5.14645 8.35355C4.95118 8.15829 4.95118 7.84171 5.14645 7.64645L9.64645 3.14645C9.84171 2.95118 10.1583 2.95118 10.3536 3.14645Z`,fill:`currentColor`}))}}),P=g(`collapse`,`width: 100%;`,[g(`collapse-item`,`
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition:
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 margin: var(--n-item-margin);
 `,[i(`disabled`,[y(`header`,`cursor: not-allowed;`,[y(`header-main`,`
 color: var(--n-title-text-color-disabled);
 `),g(`collapse-item-arrow`,`
 color: var(--n-arrow-color-disabled);
 `)])]),g(`collapse-item`,`margin-left: 32px;`),a(`&:first-child`,`margin-top: 0;`),a(`&:first-child >`,[y(`header`,`padding-top: 0;`)]),i(`left-arrow-placement`,[y(`header`,[g(`collapse-item-arrow`,`margin-right: 4px;`)])]),i(`right-arrow-placement`,[y(`header`,[g(`collapse-item-arrow`,`margin-left: 4px;`)])]),y(`content-wrapper`,[y(`content-inner`,`padding-top: 16px;`),j({duration:`0.15s`})]),i(`active`,[y(`header`,[i(`active`,[g(`collapse-item-arrow`,`transform: rotate(90deg);`)])])]),a(`&:not(:first-child)`,`border-top: 1px solid var(--n-divider-color);`),c(`disabled`,[i(`trigger-area-main`,[y(`header`,[y(`header-main`,`cursor: pointer;`),g(`collapse-item-arrow`,`cursor: default;`)])]),i(`trigger-area-arrow`,[y(`header`,[g(`collapse-item-arrow`,`cursor: pointer;`)])]),i(`trigger-area-extra`,[y(`header`,[y(`header-extra`,`cursor: pointer;`)])])]),y(`header`,`
 font-size: var(--n-title-font-size);
 display: flex;
 flex-wrap: nowrap;
 align-items: center;
 transition: color .3s var(--n-bezier);
 position: relative;
 padding: var(--n-title-padding);
 color: var(--n-title-text-color);
 `,[y(`header-main`,`
 display: flex;
 flex-wrap: nowrap;
 align-items: center;
 font-weight: var(--n-title-font-weight);
 transition: color .3s var(--n-bezier);
 flex: 1;
 color: var(--n-title-text-color);
 `),y(`header-extra`,`
 display: flex;
 align-items: center;
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 `),g(`collapse-item-arrow`,`
 display: flex;
 transition:
 transform .15s var(--n-bezier),
 color .3s var(--n-bezier);
 font-size: 18px;
 color: var(--n-arrow-color);
 `)])])]),F=Object.assign(Object.assign({},E.props),{defaultExpandedNames:{type:[Array,String],default:null},expandedNames:[Array,String],arrowPlacement:{type:String,default:`left`},accordion:{type:Boolean,default:!1},displayDirective:{type:String,default:`if`},triggerAreas:{type:Array,default:()=>[`main`,`extra`,`arrow`]},onItemHeaderClick:[Function,Array],"onUpdate:expandedNames":[Function,Array],onUpdateExpandedNames:[Function,Array],onExpandedNamesChange:{type:[Function,Array],validator:()=>!0,default:void 0}}),I=C(`n-collapse`),L=w({name:`Collapse`,props:F,slots:Object,setup(e,{slots:n}){let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedRtlRef:a}=l(e),s=f(e.defaultExpandedNames),c=S(()=>e.expandedNames),d=t(c,s),p=E(`Collapse`,`-collapse`,P,M,e,r);function h(t){let{"onUpdate:expandedNames":n,onUpdateExpandedNames:r,onExpandedNamesChange:i}=e;r&&b(r,t),n&&b(n,t),i&&b(i,t),s.value=t}function g(t){let{onItemHeaderClick:n}=e;n&&b(n,t)}function _(t,n,r){let{accordion:i}=e,{value:a}=d;if(i)t?(h([n]),g({name:n,expanded:!0,event:r})):(h([]),g({name:n,expanded:!1,event:r}));else if(!Array.isArray(a))h([n]),g({name:n,expanded:!0,event:r});else{let e=a.slice(),t=e.findIndex(e=>n===e);~t?(e.splice(t,1),h(e),g({name:n,expanded:!1,event:r})):(e.push(n),h(e),g({name:n,expanded:!0,event:r}))}}m(I,{props:e,mergedClsPrefixRef:r,expandedNamesRef:d,slots:n,toggleItem:_});let v=u(`Collapse`,a,r),y=S(()=>{let{common:{cubicBezierEaseInOut:e},self:{titleFontWeight:t,dividerColor:n,titlePadding:r,titleTextColor:i,titleTextColorDisabled:a,textColor:o,arrowColor:s,fontSize:c,titleFontSize:l,arrowColorDisabled:u,itemMargin:d}}=p.value;return{"--n-font-size":c,"--n-bezier":e,"--n-text-color":o,"--n-divider-color":n,"--n-title-padding":r,"--n-title-font-size":l,"--n-title-text-color":i,"--n-title-text-color-disabled":a,"--n-title-font-weight":t,"--n-arrow-color":s,"--n-arrow-color-disabled":u,"--n-item-margin":d}}),x=i?o(`collapse`,void 0,y,e):void 0;return{rtlEnabled:v,mergedTheme:p,mergedClsPrefix:r,cssVars:i?void 0:y,themeClass:x?.themeClass,onRender:x?.onRender}},render(){var e;return(e=this.onRender)==null||e.call(this),O(`div`,{class:[`${this.mergedClsPrefix}-collapse`,this.rtlEnabled&&`${this.mergedClsPrefix}-collapse--rtl`,this.themeClass],style:this.cssVars},this.$slots)}}),R=w({name:`CollapseItemContent`,props:{displayDirective:{type:String,required:!0},show:Boolean,clsPrefix:{type:String,required:!0}},setup(e){return{onceTrue:r(_(e,`show`))}},render(){return O(p,null,{default:()=>{let{show:t,displayDirective:n,onceTrue:r,clsPrefix:i}=this,a=n===`show`&&r,o=O(`div`,{class:`${i}-collapse-item__content-wrapper`},O(`div`,{class:`${i}-collapse-item__content-inner`},this.$slots));return a?d(o,[[e,t]]):t?o:null}})}}),z=w({name:`CollapseItem`,props:{title:String,name:[String,Number],disabled:Boolean,displayDirective:String},setup(e){let{mergedRtlRef:t}=l(e),n=D(),r=h(()=>e.name??n),i=T(I);i||x(`collapse-item`,"`n-collapse-item` must be placed inside `n-collapse`.");let{expandedNamesRef:a,props:o,mergedClsPrefixRef:s,slots:c}=i,d=S(()=>{let{value:e}=a;if(Array.isArray(e)){let{value:t}=r;return!~e.findIndex(e=>e===t)}if(e){let{value:t}=r;return t!==e}return!0});return{rtlEnabled:u(`Collapse`,t,s),collapseSlots:c,randomName:n,mergedClsPrefix:s,collapsed:d,triggerAreas:_(o,`triggerAreas`),mergedDisplayDirective:S(()=>{let{displayDirective:t}=e;return t||o.displayDirective}),arrowPlacement:S(()=>o.arrowPlacement),handleClick(t){let n=`main`;A(t,`arrow`)&&(n=`arrow`),A(t,`extra`)&&(n=`extra`),o.triggerAreas.includes(n)&&i&&!e.disabled&&i.toggleItem(d.value,r.value,t)}}},render(){let{collapseSlots:e,$slots:t,arrowPlacement:r,collapsed:i,mergedDisplayDirective:a,mergedClsPrefix:o,disabled:c,triggerAreas:l}=this,u=v(t.header,{collapsed:i},()=>[this.title]),d=t[`header-extra`]||e[`header-extra`],f=t.arrow||e.arrow;return O(`div`,{class:[`${o}-collapse-item`,`${o}-collapse-item--${r}-arrow-placement`,c&&`${o}-collapse-item--disabled`,!i&&`${o}-collapse-item--active`,l.map(e=>`${o}-collapse-item--trigger-area-${e}`)]},O(`div`,{class:[`${o}-collapse-item__header`,!i&&`${o}-collapse-item__header--active`]},O(`div`,{class:`${o}-collapse-item__header-main`,onClick:this.handleClick},r===`right`&&u,O(`div`,{class:`${o}-collapse-item-arrow`,key:+!this.rtlEnabled,"data-arrow":!0},v(f,{collapsed:i},()=>[O(n,{clsPrefix:o},{default:()=>this.rtlEnabled?O(N,null):O(k,null)})])),r===`left`&&u),s(d,{collapsed:i},e=>O(`div`,{class:`${o}-collapse-item__header-extra`,onClick:this.handleClick,"data-extra":!0},e))),O(R,{clsPrefix:o,displayDirective:a,show:!i},t))}});export{L as n,z as t};