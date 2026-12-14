import{A as e,An as t,C as n,D as r,E as i,G as a,Gt as o,H as s,Ht as c,I as l,Kt as u,L as d,Lt as f,M as p,Mt as m,Rn as h,Rt as g,S as _,Tn as v,Tt as y,Ut as b,Vn as x,Wt as S,X as C,Zt as w,_n as T,an as E,b as D,bn as O,bt as k,f as A,fn as j,hn as M,i as N,j as P,jt as F,k as I,mn as L,o as R,qt as z,r as B,v as ee,w as te,x as ne,xt as re,y as ie,z as ae}from"./_plugin-vue_export-helper-Bw7n2zJo.js";var V=typeof document<`u`&&typeof window<`u`;function H(e){return e.replace(/#|\(|\)|,|\s|\./g,`_`)}var oe=k(`n-form-item`);function se(e,{defaultSize:t=`medium`,mergedSize:n,mergedDisabled:r}={}){let i=M(oe,null);v(oe,null);let a=E(n?()=>n(i):()=>{let{size:n}=e;if(n)return n;if(i){let{mergedSize:e}=i;if(e.value!==void 0)return e.value}return t}),o=E(r?()=>r(i):()=>{let{disabled:t}=e;return t===void 0?i?i.disabled.value:!1:t}),s=E(()=>{let{status:t}=e;return t||i?.mergedValidationStatus.value});return O(()=>{i&&i.restoreValidation()}),{mergedSizeRef:a,mergedDisabledRef:o,mergedStatusRef:s,nTriggerFormBlur(){i&&i.handleContentBlur()},nTriggerFormChange(){i&&i.handleContentChange()},nTriggerFormFocus(){i&&i.handleContentFocus()},nTriggerFormInput(){i&&i.handleContentInput()}}}var ce={name:`en-US`,global:{undo:`Undo`,redo:`Redo`,confirm:`Confirm`,clear:`Clear`},Popconfirm:{positiveText:`Confirm`,negativeText:`Cancel`},Cascader:{placeholder:`Please Select`,loading:`Loading`,loadingRequiredMessage:e=>`Please load all ${e}'s descendants before checking it.`},Time:{dateFormat:`yyyy-MM-dd`,dateTimeFormat:`yyyy-MM-dd HH:mm:ss`},DatePicker:{yearFormat:`yyyy`,monthFormat:`MMM`,dayFormat:`eeeeee`,yearTypeFormat:`yyyy`,monthTypeFormat:`yyyy-MM`,dateFormat:`yyyy-MM-dd`,dateTimeFormat:`yyyy-MM-dd HH:mm:ss`,quarterFormat:`yyyy-qqq`,weekFormat:`YYYY-w`,clear:`Clear`,now:`Now`,confirm:`Confirm`,selectTime:`Select Time`,selectDate:`Select Date`,datePlaceholder:`Select Date`,datetimePlaceholder:`Select Date and Time`,monthPlaceholder:`Select Month`,yearPlaceholder:`Select Year`,quarterPlaceholder:`Select Quarter`,weekPlaceholder:`Select Week`,startDatePlaceholder:`Start Date`,endDatePlaceholder:`End Date`,startDatetimePlaceholder:`Start Date and Time`,endDatetimePlaceholder:`End Date and Time`,startMonthPlaceholder:`Start Month`,endMonthPlaceholder:`End Month`,monthBeforeYear:!0,firstDayOfWeek:6,today:`Today`},DataTable:{checkTableAll:`Select all in the table`,uncheckTableAll:`Unselect all in the table`,confirm:`Confirm`,clear:`Clear`},LegacyTransfer:{sourceTitle:`Source`,targetTitle:`Target`},Transfer:{selectAll:`Select all`,unselectAll:`Unselect all`,clearAll:`Clear`,total:e=>`Total ${e} items`,selected:e=>`${e} items selected`},Empty:{description:`No Data`},Select:{placeholder:`Please Select`},TimePicker:{placeholder:`Select Time`,positiveText:`OK`,negativeText:`Cancel`,now:`Now`,clear:`Clear`},Pagination:{goto:`Goto`,selectionSuffix:`page`},DynamicTags:{add:`Add`},Log:{loading:`Loading`},Input:{placeholder:`Please Input`},InputNumber:{placeholder:`Please Input`},DynamicInput:{create:`Create`},ThemeEditor:{title:`Theme Editor`,clearAllVars:`Clear All Variables`,clearSearch:`Clear Search`,filterCompName:`Filter Component Name`,filterVarName:`Filter Variable Name`,import:`Import`,export:`Export`,restore:`Reset to Default`},Image:{tipPrevious:`Previous picture (←)`,tipNext:`Next picture (→)`,tipCounterclockwise:`Counterclockwise`,tipClockwise:`Clockwise`,tipZoomOut:`Zoom out`,tipZoomIn:`Zoom in`,tipDownload:`Download`,tipClose:`Close (Esc)`,tipOriginalSize:`Zoom to original size`},Heatmap:{less:`less`,more:`more`,monthFormat:`MMM`,weekdayFormat:`eee`}};function U(e){return(t={})=>{let n=t.width?String(t.width):e.defaultWidth;return e.formats[n]||e.formats[e.defaultWidth]}}function W(e){return(t,n)=>{let r=n?.context?String(n.context):`standalone`,i;if(r===`formatting`&&e.formattingValues){let t=e.defaultFormattingWidth||e.defaultWidth,r=n?.width?String(n.width):t;i=e.formattingValues[r]||e.formattingValues[t]}else{let t=e.defaultWidth,r=n?.width?String(n.width):e.defaultWidth;i=e.values[r]||e.values[t]}let a=e.argumentCallback?e.argumentCallback(t):t;return i[a]}}function G(e){return(t,n={})=>{let r=n.width,i=r&&e.matchPatterns[r]||e.matchPatterns[e.defaultMatchWidth],a=t.match(i);if(!a)return null;let o=a[0],s=r&&e.parsePatterns[r]||e.parsePatterns[e.defaultParseWidth],c=Array.isArray(s)?ue(s,e=>e.test(o)):le(s,e=>e.test(o)),l;l=e.valueCallback?e.valueCallback(c):c,l=n.valueCallback?n.valueCallback(l):l;let u=t.slice(o.length);return{value:l,rest:u}}}function le(e,t){for(let n in e)if(Object.prototype.hasOwnProperty.call(e,n)&&t(e[n]))return n}function ue(e,t){for(let n=0;n<e.length;n++)if(t(e[n]))return n}function de(e){return(t,n={})=>{let r=t.match(e.matchPattern);if(!r)return null;let i=r[0],a=t.match(e.parsePattern);if(!a)return null;let o=e.valueCallback?e.valueCallback(a[0]):a[0];o=n.valueCallback?n.valueCallback(o):o;let s=t.slice(i.length);return{value:o,rest:s}}}var fe={lessThanXSeconds:{one:`less than a second`,other:`less than {{count}} seconds`},xSeconds:{one:`1 second`,other:`{{count}} seconds`},halfAMinute:`half a minute`,lessThanXMinutes:{one:`less than a minute`,other:`less than {{count}} minutes`},xMinutes:{one:`1 minute`,other:`{{count}} minutes`},aboutXHours:{one:`about 1 hour`,other:`about {{count}} hours`},xHours:{one:`1 hour`,other:`{{count}} hours`},xDays:{one:`1 day`,other:`{{count}} days`},aboutXWeeks:{one:`about 1 week`,other:`about {{count}} weeks`},xWeeks:{one:`1 week`,other:`{{count}} weeks`},aboutXMonths:{one:`about 1 month`,other:`about {{count}} months`},xMonths:{one:`1 month`,other:`{{count}} months`},aboutXYears:{one:`about 1 year`,other:`about {{count}} years`},xYears:{one:`1 year`,other:`{{count}} years`},overXYears:{one:`over 1 year`,other:`over {{count}} years`},almostXYears:{one:`almost 1 year`,other:`almost {{count}} years`}},pe=(e,t,n)=>{let r,i=fe[e];return r=typeof i==`string`?i:t===1?i.one:i.other.replace(`{{count}}`,t.toString()),n?.addSuffix?n.comparison&&n.comparison>0?`in `+r:r+` ago`:r},me={lastWeek:`'last' eeee 'at' p`,yesterday:`'yesterday at' p`,today:`'today at' p`,tomorrow:`'tomorrow at' p`,nextWeek:`eeee 'at' p`,other:`P`},he=(e,t,n,r)=>me[e],ge={ordinalNumber:(e,t)=>{let n=Number(e),r=n%100;if(r>20||r<10)switch(r%10){case 1:return n+`st`;case 2:return n+`nd`;case 3:return n+`rd`}return n+`th`},era:W({values:{narrow:[`B`,`A`],abbreviated:[`BC`,`AD`],wide:[`Before Christ`,`Anno Domini`]},defaultWidth:`wide`}),quarter:W({values:{narrow:[`1`,`2`,`3`,`4`],abbreviated:[`Q1`,`Q2`,`Q3`,`Q4`],wide:[`1st quarter`,`2nd quarter`,`3rd quarter`,`4th quarter`]},defaultWidth:`wide`,argumentCallback:e=>e-1}),month:W({values:{narrow:[`J`,`F`,`M`,`A`,`M`,`J`,`J`,`A`,`S`,`O`,`N`,`D`],abbreviated:[`Jan`,`Feb`,`Mar`,`Apr`,`May`,`Jun`,`Jul`,`Aug`,`Sep`,`Oct`,`Nov`,`Dec`],wide:[`January`,`February`,`March`,`April`,`May`,`June`,`July`,`August`,`September`,`October`,`November`,`December`]},defaultWidth:`wide`}),day:W({values:{narrow:[`S`,`M`,`T`,`W`,`T`,`F`,`S`],short:[`Su`,`Mo`,`Tu`,`We`,`Th`,`Fr`,`Sa`],abbreviated:[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`],wide:[`Sunday`,`Monday`,`Tuesday`,`Wednesday`,`Thursday`,`Friday`,`Saturday`]},defaultWidth:`wide`}),dayPeriod:W({values:{narrow:{am:`a`,pm:`p`,midnight:`mi`,noon:`n`,morning:`morning`,afternoon:`afternoon`,evening:`evening`,night:`night`},abbreviated:{am:`AM`,pm:`PM`,midnight:`midnight`,noon:`noon`,morning:`morning`,afternoon:`afternoon`,evening:`evening`,night:`night`},wide:{am:`a.m.`,pm:`p.m.`,midnight:`midnight`,noon:`noon`,morning:`morning`,afternoon:`afternoon`,evening:`evening`,night:`night`}},defaultWidth:`wide`,formattingValues:{narrow:{am:`a`,pm:`p`,midnight:`mi`,noon:`n`,morning:`in the morning`,afternoon:`in the afternoon`,evening:`in the evening`,night:`at night`},abbreviated:{am:`AM`,pm:`PM`,midnight:`midnight`,noon:`noon`,morning:`in the morning`,afternoon:`in the afternoon`,evening:`in the evening`,night:`at night`},wide:{am:`a.m.`,pm:`p.m.`,midnight:`midnight`,noon:`noon`,morning:`in the morning`,afternoon:`in the afternoon`,evening:`in the evening`,night:`at night`}},defaultFormattingWidth:`wide`})},_e={ordinalNumber:de({matchPattern:/^(\d+)(th|st|nd|rd)?/i,parsePattern:/\d+/i,valueCallback:e=>parseInt(e,10)}),era:G({matchPatterns:{narrow:/^(b|a)/i,abbreviated:/^(b\.?\s?c\.?|b\.?\s?c\.?\s?e\.?|a\.?\s?d\.?|c\.?\s?e\.?)/i,wide:/^(before christ|before common era|anno domini|common era)/i},defaultMatchWidth:`wide`,parsePatterns:{any:[/^b/i,/^(a|c)/i]},defaultParseWidth:`any`}),quarter:G({matchPatterns:{narrow:/^[1234]/i,abbreviated:/^q[1234]/i,wide:/^[1234](th|st|nd|rd)? quarter/i},defaultMatchWidth:`wide`,parsePatterns:{any:[/1/i,/2/i,/3/i,/4/i]},defaultParseWidth:`any`,valueCallback:e=>e+1}),month:G({matchPatterns:{narrow:/^[jfmasond]/i,abbreviated:/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,wide:/^(january|february|march|april|may|june|july|august|september|october|november|december)/i},defaultMatchWidth:`wide`,parsePatterns:{narrow:[/^j/i,/^f/i,/^m/i,/^a/i,/^m/i,/^j/i,/^j/i,/^a/i,/^s/i,/^o/i,/^n/i,/^d/i],any:[/^ja/i,/^f/i,/^mar/i,/^ap/i,/^may/i,/^jun/i,/^jul/i,/^au/i,/^s/i,/^o/i,/^n/i,/^d/i]},defaultParseWidth:`any`}),day:G({matchPatterns:{narrow:/^[smtwf]/i,short:/^(su|mo|tu|we|th|fr|sa)/i,abbreviated:/^(sun|mon|tue|wed|thu|fri|sat)/i,wide:/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/i},defaultMatchWidth:`wide`,parsePatterns:{narrow:[/^s/i,/^m/i,/^t/i,/^w/i,/^t/i,/^f/i,/^s/i],any:[/^su/i,/^m/i,/^tu/i,/^w/i,/^th/i,/^f/i,/^sa/i]},defaultParseWidth:`any`}),dayPeriod:G({matchPatterns:{narrow:/^(a|p|mi|n|(in the|at) (morning|afternoon|evening|night))/i,any:/^([ap]\.?\s?m\.?|midnight|noon|(in the|at) (morning|afternoon|evening|night))/i},defaultMatchWidth:`any`,parsePatterns:{any:{am:/^a/i,pm:/^p/i,midnight:/^mi/i,noon:/^no/i,morning:/morning/i,afternoon:/afternoon/i,evening:/evening/i,night:/night/i}},defaultParseWidth:`any`})},ve={name:`en-US`,locale:{code:`en-US`,formatDistance:pe,formatLong:{date:U({formats:{full:`EEEE, MMMM do, y`,long:`MMMM do, y`,medium:`MMM d, y`,short:`MM/dd/yyyy`},defaultWidth:`full`}),time:U({formats:{full:`h:mm:ss a zzzz`,long:`h:mm:ss a z`,medium:`h:mm:ss a`,short:`h:mm a`},defaultWidth:`full`}),dateTime:U({formats:{full:`{{date}} 'at' {{time}}`,long:`{{date}} 'at' {{time}}`,medium:`{{date}}, {{time}}`,short:`{{date}}, {{time}}`},defaultWidth:`full`})},formatRelative:he,localize:ge,match:_e,options:{weekStartsOn:0,firstWeekContainsDate:1}}};function ye(e){let{mergedLocaleRef:t,mergedDateLocaleRef:n}=M(ae,null)||{},r=E(()=>t?.value?.[e]??ce[e]);return{dateLocaleRef:E(()=>n?.value??ve),localeRef:r}}var be=j({name:`Empty`,render(){return L(`svg`,{viewBox:`0 0 28 28`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},L(`path`,{d:`M26 7.5C26 11.0899 23.0899 14 19.5 14C15.9101 14 13 11.0899 13 7.5C13 3.91015 15.9101 1 19.5 1C23.0899 1 26 3.91015 26 7.5ZM16.8536 4.14645C16.6583 3.95118 16.3417 3.95118 16.1464 4.14645C15.9512 4.34171 15.9512 4.65829 16.1464 4.85355L18.7929 7.5L16.1464 10.1464C15.9512 10.3417 15.9512 10.6583 16.1464 10.8536C16.3417 11.0488 16.6583 11.0488 16.8536 10.8536L19.5 8.20711L22.1464 10.8536C22.3417 11.0488 22.6583 11.0488 22.8536 10.8536C23.0488 10.6583 23.0488 10.3417 22.8536 10.1464L20.2071 7.5L22.8536 4.85355C23.0488 4.65829 23.0488 4.34171 22.8536 4.14645C22.6583 3.95118 22.3417 3.95118 22.1464 4.14645L19.5 6.79289L16.8536 4.14645Z`,fill:`currentColor`}),L(`path`,{d:`M25 22.75V12.5991C24.5572 13.0765 24.053 13.4961 23.5 13.8454V16H17.5L17.3982 16.0068C17.0322 16.0565 16.75 16.3703 16.75 16.75C16.75 18.2688 15.5188 19.5 14 19.5C12.4812 19.5 11.25 18.2688 11.25 16.75L11.2432 16.6482C11.1935 16.2822 10.8797 16 10.5 16H4.5V7.25C4.5 6.2835 5.2835 5.5 6.25 5.5H12.2696C12.4146 4.97463 12.6153 4.47237 12.865 4H6.25C4.45507 4 3 5.45507 3 7.25V22.75C3 24.5449 4.45507 26 6.25 26H21.75C23.5449 26 25 24.5449 25 22.75ZM4.5 22.75V17.5H9.81597L9.85751 17.7041C10.2905 19.5919 11.9808 21 14 21L14.215 20.9947C16.2095 20.8953 17.842 19.4209 18.184 17.5H23.5V22.75C23.5 23.7165 22.7165 24.5 21.75 24.5H6.25C5.2835 24.5 4.5 23.7165 4.5 22.75Z`,fill:`currentColor`}))}}),xe=b(`empty`,`
 display: flex;
 flex-direction: column;
 align-items: center;
 font-size: var(--n-font-size);
`,[S(`icon`,`
 width: var(--n-icon-size);
 height: var(--n-icon-size);
 font-size: var(--n-icon-size);
 line-height: var(--n-icon-size);
 color: var(--n-icon-color);
 transition:
 color .3s var(--n-bezier);
 `,[c(`+`,[S(`description`,`
 margin-top: 8px;
 `)])]),S(`description`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 `),S(`extra`,`
 text-align: center;
 transition: color .3s var(--n-bezier);
 margin-top: 12px;
 color: var(--n-extra-text-color);
 `)]),Se=Object.assign(Object.assign({},I.props),{description:String,showDescription:{type:Boolean,default:!0},showIcon:{type:Boolean,default:!0},size:{type:String,default:`medium`},renderIcon:Function}),Ce=j({name:`Empty`,props:Se,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=d(e),i=I(`Empty`,`-empty`,xe,A,e,t),{localeRef:a}=ye(`Empty`),o=E(()=>e.description??r?.value?.Empty?.description),s=E(()=>r?.value?.Empty?.renderIcon||(()=>L(be,null))),c=E(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:{[z(`iconSize`,t)]:r,[z(`fontSize`,t)]:a,textColor:o,iconColor:s,extraTextColor:c}}=i.value;return{"--n-icon-size":r,"--n-font-size":a,"--n-bezier":n,"--n-text-color":o,"--n-icon-color":s,"--n-extra-text-color":c}}),u=n?l(`empty`,E(()=>{let t=``,{size:n}=e;return t+=n[0],t}),c,e):void 0;return{mergedClsPrefix:t,mergedRenderIcon:s,localizedDescription:E(()=>o.value||a.value.description),cssVars:n?void 0:c,themeClass:u?.themeClass,onRender:u?.onRender}},render(){let{$slots:e,mergedClsPrefix:t,onRender:n}=this;return n?.(),L(`div`,{class:[`${t}-empty`,this.themeClass],style:this.cssVars},this.showIcon?L(`div`,{class:`${t}-empty__icon`},e.icon?e.icon():L(r,{clsPrefix:t},{default:this.mergedRenderIcon})):null,this.showDescription?L(`div`,{class:`${t}-empty__description`},e.default?e.default():this.localizedDescription):null,e.extra?L(`div`,{class:`${t}-empty__extra`},e.extra()):null)}});function we(e){let{textColor2:t,primaryColorHover:n,primaryColorPressed:r,primaryColor:i,infoColor:a,successColor:o,warningColor:s,errorColor:c,baseColor:l,borderColor:u,opacityDisabled:d,tagColor:f,closeIconColor:p,closeIconColorHover:m,closeIconColorPressed:h,borderRadiusSmall:g,fontSizeMini:_,fontSizeTiny:v,fontSizeSmall:y,fontSizeMedium:b,heightMini:x,heightTiny:S,heightSmall:C,heightMedium:w,closeColorHover:T,closeColorPressed:E,buttonColor2Hover:D,buttonColor2Pressed:O,fontWeightStrong:k}=e;return Object.assign(Object.assign({},R),{closeBorderRadius:g,heightTiny:x,heightSmall:S,heightMedium:C,heightLarge:w,borderRadius:g,opacityDisabled:d,fontSizeTiny:_,fontSizeSmall:v,fontSizeMedium:y,fontSizeLarge:b,fontWeightStrong:k,textColorCheckable:t,textColorHoverCheckable:t,textColorPressedCheckable:t,textColorChecked:l,colorCheckable:`#0000`,colorHoverCheckable:D,colorPressedCheckable:O,colorChecked:i,colorCheckedHover:n,colorCheckedPressed:r,border:`1px solid ${u}`,textColor:t,color:f,colorBordered:`rgb(250, 250, 252)`,closeIconColor:p,closeIconColorHover:m,closeIconColorPressed:h,closeColorHover:T,closeColorPressed:E,borderPrimary:`1px solid ${F(i,{alpha:.3})}`,textColorPrimary:i,colorPrimary:F(i,{alpha:.12}),colorBorderedPrimary:F(i,{alpha:.1}),closeIconColorPrimary:i,closeIconColorHoverPrimary:i,closeIconColorPressedPrimary:i,closeColorHoverPrimary:F(i,{alpha:.12}),closeColorPressedPrimary:F(i,{alpha:.18}),borderInfo:`1px solid ${F(a,{alpha:.3})}`,textColorInfo:a,colorInfo:F(a,{alpha:.12}),colorBorderedInfo:F(a,{alpha:.1}),closeIconColorInfo:a,closeIconColorHoverInfo:a,closeIconColorPressedInfo:a,closeColorHoverInfo:F(a,{alpha:.12}),closeColorPressedInfo:F(a,{alpha:.18}),borderSuccess:`1px solid ${F(o,{alpha:.3})}`,textColorSuccess:o,colorSuccess:F(o,{alpha:.12}),colorBorderedSuccess:F(o,{alpha:.1}),closeIconColorSuccess:o,closeIconColorHoverSuccess:o,closeIconColorPressedSuccess:o,closeColorHoverSuccess:F(o,{alpha:.12}),closeColorPressedSuccess:F(o,{alpha:.18}),borderWarning:`1px solid ${F(s,{alpha:.35})}`,textColorWarning:s,colorWarning:F(s,{alpha:.15}),colorBorderedWarning:F(s,{alpha:.12}),closeIconColorWarning:s,closeIconColorHoverWarning:s,closeIconColorPressedWarning:s,closeColorHoverWarning:F(s,{alpha:.12}),closeColorPressedWarning:F(s,{alpha:.18}),borderError:`1px solid ${F(c,{alpha:.23})}`,textColorError:c,colorError:F(c,{alpha:.1}),colorBorderedError:F(c,{alpha:.08}),closeIconColorError:c,closeIconColorHoverError:c,closeIconColorPressedError:c,closeColorHoverError:F(c,{alpha:.12}),closeColorPressedError:F(c,{alpha:.18})})}var Te={name:`Tag`,common:ee,self:we},Ee={color:Object,type:{type:String,default:`default`},round:Boolean,size:String,closable:Boolean,disabled:{type:Boolean,default:void 0}},De=b(`tag`,`
 --n-close-margin: var(--n-close-margin-top) var(--n-close-margin-right) var(--n-close-margin-bottom) var(--n-close-margin-left);
 white-space: nowrap;
 position: relative;
 box-sizing: border-box;
 cursor: default;
 display: inline-flex;
 align-items: center;
 flex-wrap: nowrap;
 padding: var(--n-padding);
 border-radius: var(--n-border-radius);
 color: var(--n-text-color);
 background-color: var(--n-color);
 transition: 
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 line-height: 1;
 height: var(--n-height);
 font-size: var(--n-font-size);
`,[o(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),S(`border`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border-radius: inherit;
 border: var(--n-border);
 transition: border-color .3s var(--n-bezier);
 `),S(`icon`,`
 display: flex;
 margin: 0 4px 0 0;
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 font-size: var(--n-avatar-size-override);
 `),S(`avatar`,`
 display: flex;
 margin: 0 6px 0 0;
 `),S(`close`,`
 margin: var(--n-close-margin);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),o(`round`,`
 padding: 0 calc(var(--n-height) / 3);
 border-radius: calc(var(--n-height) / 2);
 `,[S(`icon`,`
 margin: 0 4px 0 calc((var(--n-height) - 8px) / -2);
 `),S(`avatar`,`
 margin: 0 6px 0 calc((var(--n-height) - 8px) / -2);
 `),o(`closable`,`
 padding: 0 calc(var(--n-height) / 4) 0 calc(var(--n-height) / 3);
 `)]),o(`icon, avatar`,[o(`round`,`
 padding: 0 calc(var(--n-height) / 3) 0 calc(var(--n-height) / 2);
 `)]),o(`disabled`,`
 cursor: not-allowed !important;
 opacity: var(--n-opacity-disabled);
 `),o(`checkable`,`
 cursor: pointer;
 box-shadow: none;
 color: var(--n-text-color-checkable);
 background-color: var(--n-color-checkable);
 `,[u(`disabled`,[c(`&:hover`,`background-color: var(--n-color-hover-checkable);`,[u(`checked`,`color: var(--n-text-color-hover-checkable);`)]),c(`&:active`,`background-color: var(--n-color-pressed-checkable);`,[u(`checked`,`color: var(--n-text-color-pressed-checkable);`)])]),o(`checked`,`
 color: var(--n-text-color-checked);
 background-color: var(--n-color-checked);
 `,[u(`disabled`,[c(`&:hover`,`background-color: var(--n-color-checked-hover);`),c(`&:active`,`background-color: var(--n-color-checked-pressed);`)])])])]),Oe=Object.assign(Object.assign(Object.assign({},I.props),Ee),{bordered:{type:Boolean,default:void 0},checked:Boolean,checkable:Boolean,strong:Boolean,triggerClickOnClose:Boolean,onClose:[Array,Function],onMouseenter:Function,onMouseleave:Function,"onUpdate:checked":Function,onUpdateChecked:Function,internalCloseFocusable:{type:Boolean,default:!0},internalCloseIsButtonTag:{type:Boolean,default:!0},onCheckedChange:Function}),ke=k(`n-tag`),Ae=j({name:`Tag`,props:Oe,slots:Object,setup(e){let t=h(null),{mergedBorderedRef:n,mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedRtlRef:a,mergedComponentPropsRef:o}=d(e),s=E(()=>e.size||o?.value?.Tag?.size||`medium`),c=I(`Tag`,`-tag`,De,Te,e,r);v(ke,{roundRef:x(e,`round`)});function u(){if(!e.disabled&&e.checkable){let{checked:t,onCheckedChange:n,onUpdateChecked:r,"onUpdate:checked":i}=e;r&&r(!t),i&&i(!t),n&&n(!t)}}function m(t){if(e.triggerClickOnClose||t.stopPropagation(),!e.disabled){let{onClose:n}=e;n&&C(n,t)}}let g={setTextContent(e){let{value:n}=t;n&&(n.textContent=e)}},_=p(`Tag`,a,r),y=E(()=>{let{type:t,color:{color:r,textColor:i}={}}=e,a=s.value,{common:{cubicBezierEaseInOut:o},self:{padding:l,closeMargin:u,borderRadius:d,opacityDisabled:p,textColorCheckable:m,textColorHoverCheckable:h,textColorPressedCheckable:g,textColorChecked:_,colorCheckable:v,colorHoverCheckable:y,colorPressedCheckable:b,colorChecked:x,colorCheckedHover:S,colorCheckedPressed:C,closeBorderRadius:w,fontWeightStrong:T,[z(`colorBordered`,t)]:E,[z(`closeSize`,a)]:D,[z(`closeIconSize`,a)]:O,[z(`fontSize`,a)]:k,[z(`height`,a)]:A,[z(`color`,t)]:j,[z(`textColor`,t)]:M,[z(`border`,t)]:N,[z(`closeIconColor`,t)]:P,[z(`closeIconColorHover`,t)]:F,[z(`closeIconColorPressed`,t)]:I,[z(`closeColorHover`,t)]:L,[z(`closeColorPressed`,t)]:R}}=c.value,B=f(u);return{"--n-font-weight-strong":T,"--n-avatar-size-override":`calc(${A} - 8px)`,"--n-bezier":o,"--n-border-radius":d,"--n-border":N,"--n-close-icon-size":O,"--n-close-color-pressed":R,"--n-close-color-hover":L,"--n-close-border-radius":w,"--n-close-icon-color":P,"--n-close-icon-color-hover":F,"--n-close-icon-color-pressed":I,"--n-close-icon-color-disabled":P,"--n-close-margin-top":B.top,"--n-close-margin-right":B.right,"--n-close-margin-bottom":B.bottom,"--n-close-margin-left":B.left,"--n-close-size":D,"--n-color":r||(n.value?E:j),"--n-color-checkable":v,"--n-color-checked":x,"--n-color-checked-hover":S,"--n-color-checked-pressed":C,"--n-color-hover-checkable":y,"--n-color-pressed-checkable":b,"--n-font-size":k,"--n-height":A,"--n-opacity-disabled":p,"--n-padding":l,"--n-text-color":i||M,"--n-text-color-checkable":m,"--n-text-color-checked":_,"--n-text-color-hover-checkable":h,"--n-text-color-pressed-checkable":g}}),b=i?l(`tag`,E(()=>{let t=``,{type:r,color:{color:i,textColor:a}={}}=e;return t+=r[0],t+=s.value[0],i&&(t+=`a${H(i)}`),a&&(t+=`b${H(a)}`),n.value&&(t+=`c`),t}),y,e):void 0;return Object.assign(Object.assign({},g),{rtlEnabled:_,mergedClsPrefix:r,contentRef:t,mergedBordered:n,handleClick:u,handleCloseClick:m,cssVars:i?void 0:y,themeClass:b?.themeClass,onRender:b?.onRender})},render(){var e;let{mergedClsPrefix:t,rtlEnabled:r,closable:i,color:{borderColor:o}={},round:s,onRender:c,$slots:l}=this;c?.();let u=a(l.avatar,e=>e&&L(`div`,{class:`${t}-tag__avatar`},e)),d=a(l.icon,e=>e&&L(`div`,{class:`${t}-tag__icon`},e));return L(`div`,{class:[`${t}-tag`,this.themeClass,{[`${t}-tag--rtl`]:r,[`${t}-tag--strong`]:this.strong,[`${t}-tag--disabled`]:this.disabled,[`${t}-tag--checkable`]:this.checkable,[`${t}-tag--checked`]:this.checkable&&this.checked,[`${t}-tag--round`]:s,[`${t}-tag--avatar`]:u,[`${t}-tag--icon`]:d,[`${t}-tag--closable`]:i}],style:this.cssVars,onClick:this.handleClick,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},d||u,L(`span`,{class:`${t}-tag__content`,ref:`contentRef`},(e=this.$slots).default?.call(e)),!this.checkable&&i?L(n,{clsPrefix:t,class:`${t}-tag__close`,disabled:this.disabled,onClick:this.handleCloseClick,focusable:this.internalCloseFocusable,round:s,isButtonTag:this.internalCloseIsButtonTag,absolute:!0}):null,!this.checkable&&this.mergedBordered?L(`div`,{class:`${t}-tag__border`,style:{borderColor:o}}):null)}}),{cubicBezierEaseInOut:K}=P;function je({duration:e=`.2s`,delay:t=`.1s`}={}){return[c(`&.fade-in-width-expand-transition-leave-from, &.fade-in-width-expand-transition-enter-to`,{opacity:1}),c(`&.fade-in-width-expand-transition-leave-to, &.fade-in-width-expand-transition-enter-from`,`
 opacity: 0!important;
 margin-left: 0!important;
 margin-right: 0!important;
 `),c(`&.fade-in-width-expand-transition-leave-active`,`
 overflow: hidden;
 transition:
 opacity ${e} ${K},
 max-width ${e} ${K} ${t},
 margin-left ${e} ${K} ${t},
 margin-right ${e} ${K} ${t};
 `),c(`&.fade-in-width-expand-transition-enter-active`,`
 overflow: hidden;
 transition:
 opacity ${e} ${K} ${t},
 max-width ${e} ${K},
 margin-left ${e} ${K},
 margin-right ${e} ${K};
 `)]}var Me=b(`base-wave`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border-radius: inherit;
`),Ne=j({name:`BaseWave`,props:{clsPrefix:{type:String,required:!0}},setup(t){e(`-base-wave`,Me,x(t,`clsPrefix`));let n=h(null),r=h(!1),i=null;return O(()=>{i!==null&&window.clearTimeout(i)}),{active:r,selfRef:n,play(){i!==null&&(window.clearTimeout(i),r.value=!1,i=null),T(()=>{var e;(e=n.value)==null||e.offsetHeight,r.value=!0,i=window.setTimeout(()=>{r.value=!1,i=null},1e3)})}}},render(){let{clsPrefix:e}=this;return L(`div`,{ref:`selfRef`,"aria-hidden":!0,class:[`${e}-base-wave`,this.active&&`${e}-base-wave--active`]})}}),Pe=V&&`chrome`in window;V&&navigator.userAgent.includes(`Firefox`);var Fe=V&&navigator.userAgent.includes(`Safari`)&&!Pe;function q(e){return m(e,[255,255,255,.16])}function J(e){return m(e,[0,0,0,.12])}var Ie=k(`n-button-group`),Le=c([b(`button`,`
 margin: 0;
 font-weight: var(--n-font-weight);
 line-height: 1;
 font-family: inherit;
 padding: var(--n-padding);
 height: var(--n-height);
 font-size: var(--n-font-size);
 border-radius: var(--n-border-radius);
 color: var(--n-text-color);
 background-color: var(--n-color);
 width: var(--n-width);
 white-space: nowrap;
 outline: none;
 position: relative;
 z-index: auto;
 border: none;
 display: inline-flex;
 flex-wrap: nowrap;
 flex-shrink: 0;
 align-items: center;
 justify-content: center;
 user-select: none;
 -webkit-user-select: none;
 text-align: center;
 cursor: pointer;
 text-decoration: none;
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 opacity .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[o(`color`,[S(`border`,{borderColor:`var(--n-border-color)`}),o(`disabled`,[S(`border`,{borderColor:`var(--n-border-color-disabled)`})]),u(`disabled`,[c(`&:focus`,[S(`state-border`,{borderColor:`var(--n-border-color-focus)`})]),c(`&:hover`,[S(`state-border`,{borderColor:`var(--n-border-color-hover)`})]),c(`&:active`,[S(`state-border`,{borderColor:`var(--n-border-color-pressed)`})]),o(`pressed`,[S(`state-border`,{borderColor:`var(--n-border-color-pressed)`})])])]),o(`disabled`,{backgroundColor:`var(--n-color-disabled)`,color:`var(--n-text-color-disabled)`},[S(`border`,{border:`var(--n-border-disabled)`})]),u(`disabled`,[c(`&:focus`,{backgroundColor:`var(--n-color-focus)`,color:`var(--n-text-color-focus)`},[S(`state-border`,{border:`var(--n-border-focus)`})]),c(`&:hover`,{backgroundColor:`var(--n-color-hover)`,color:`var(--n-text-color-hover)`},[S(`state-border`,{border:`var(--n-border-hover)`})]),c(`&:active`,{backgroundColor:`var(--n-color-pressed)`,color:`var(--n-text-color-pressed)`},[S(`state-border`,{border:`var(--n-border-pressed)`})]),o(`pressed`,{backgroundColor:`var(--n-color-pressed)`,color:`var(--n-text-color-pressed)`},[S(`state-border`,{border:`var(--n-border-pressed)`})])]),o(`loading`,`cursor: wait;`),b(`base-wave`,`
 pointer-events: none;
 top: 0;
 right: 0;
 bottom: 0;
 left: 0;
 animation-iteration-count: 1;
 animation-duration: var(--n-ripple-duration);
 animation-timing-function: var(--n-bezier-ease-out), var(--n-bezier-ease-out);
 `,[o(`active`,{zIndex:1,animationName:`button-wave-spread, button-wave-opacity`})]),V&&`MozBoxSizing`in document.createElement(`div`).style?c(`&::moz-focus-inner`,{border:0}):null,S(`border, state-border`,`
 position: absolute;
 left: 0;
 top: 0;
 right: 0;
 bottom: 0;
 border-radius: inherit;
 transition: border-color .3s var(--n-bezier);
 pointer-events: none;
 `),S(`border`,`
 border: var(--n-border);
 `),S(`state-border`,`
 border: var(--n-border);
 border-color: #0000;
 z-index: 1;
 `),S(`icon`,`
 margin: var(--n-icon-margin);
 margin-left: 0;
 height: var(--n-icon-size);
 width: var(--n-icon-size);
 max-width: var(--n-icon-size);
 font-size: var(--n-icon-size);
 position: relative;
 flex-shrink: 0;
 `,[b(`icon-slot`,`
 height: var(--n-icon-size);
 width: var(--n-icon-size);
 position: absolute;
 left: 0;
 top: 50%;
 transform: translateY(-50%);
 display: flex;
 align-items: center;
 justify-content: center;
 `,[te({top:`50%`,originalTransform:`translateY(-50%)`})]),je()]),S(`content`,`
 display: flex;
 align-items: center;
 flex-wrap: nowrap;
 min-width: 0;
 `,[c(`~`,[S(`icon`,{margin:`var(--n-icon-margin)`,marginRight:0})])]),o(`block`,`
 display: flex;
 width: 100%;
 `),o(`dashed`,[S(`border, state-border`,{borderStyle:`dashed !important`})]),o(`disabled`,{cursor:`not-allowed`,opacity:`var(--n-opacity-disabled)`})]),c(`@keyframes button-wave-spread`,{from:{boxShadow:`0 0 0.5px 0 var(--n-ripple-color)`},to:{boxShadow:`0 0 0.5px 4.5px var(--n-ripple-color)`}}),c(`@keyframes button-wave-opacity`,{from:{opacity:`var(--n-wave-opacity)`},to:{opacity:0}})]),Re=Object.assign(Object.assign({},I.props),{color:String,textColor:String,text:Boolean,block:Boolean,loading:Boolean,disabled:Boolean,circle:Boolean,size:String,ghost:Boolean,round:Boolean,secondary:Boolean,tertiary:Boolean,quaternary:Boolean,strong:Boolean,focusable:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},tag:{type:String,default:`button`},type:{type:String,default:`default`},dashed:Boolean,renderIcon:Function,iconPlacement:{type:String,default:`left`},attrType:{type:String,default:`button`},bordered:{type:Boolean,default:!0},onClick:[Function,Array],nativeFocusBehavior:{type:Boolean,default:!Fe},spinProps:Object}),ze=j({name:`Button`,props:Re,slots:Object,setup(e){let t=h(null),n=h(null),r=h(!1),i=y(()=>!e.quaternary&&!e.tertiary&&!e.secondary&&!e.text&&(!e.color||e.ghost||e.dashed)&&e.bordered),a=M(Ie,{}),{inlineThemeDisabled:o,mergedClsPrefixRef:s,mergedRtlRef:c,mergedComponentPropsRef:u}=d(e),{mergedSizeRef:f}=se({},{defaultSize:`medium`,mergedSize:t=>{let{size:n}=e;if(n)return n;let{size:r}=a;if(r)return r;let{mergedSize:i}=t||{};return i?i.value:u?.value?.Button?.size||`medium`}}),m=E(()=>e.focusable&&!e.disabled),g=n=>{var r;m.value||n.preventDefault(),!e.nativeFocusBehavior&&(n.preventDefault(),!e.disabled&&m.value&&((r=t.value)==null||r.focus({preventScroll:!0})))},_=t=>{var r;if(!e.disabled&&!e.loading){let{onClick:i}=e;i&&C(i,t),e.text||(r=n.value)==null||r.play()}},v=t=>{if(t.key===`Enter`){if(!e.keyboard)return;r.value=!1}},b=t=>{if(t.key===`Enter`){if(!e.keyboard||e.loading){t.preventDefault();return}r.value=!0}},x=()=>{r.value=!1},S=I(`Button`,`-button`,Le,N,e,s),w=p(`Button`,c,s),T=E(()=>{let{common:{cubicBezierEaseInOut:t,cubicBezierEaseOut:n},self:r}=S.value,{rippleDuration:i,opacityDisabled:a,fontWeight:o,fontWeightStrong:s}=r,c=f.value,{dashed:l,type:u,ghost:d,text:p,color:m,round:h,circle:g,textColor:_,secondary:v,tertiary:y,quaternary:b,strong:x}=e,C={"--n-font-weight":x?s:o},w={"--n-color":`initial`,"--n-color-hover":`initial`,"--n-color-pressed":`initial`,"--n-color-focus":`initial`,"--n-color-disabled":`initial`,"--n-ripple-color":`initial`,"--n-text-color":`initial`,"--n-text-color-hover":`initial`,"--n-text-color-pressed":`initial`,"--n-text-color-focus":`initial`,"--n-text-color-disabled":`initial`},T=u===`tertiary`,E=u==="default",D=T?`default`:u;if(p){let e=_||m;w={"--n-color":`#0000`,"--n-color-hover":`#0000`,"--n-color-pressed":`#0000`,"--n-color-focus":`#0000`,"--n-color-disabled":`#0000`,"--n-ripple-color":`#0000`,"--n-text-color":e||r[z(`textColorText`,D)],"--n-text-color-hover":e?q(e):r[z(`textColorTextHover`,D)],"--n-text-color-pressed":e?J(e):r[z(`textColorTextPressed`,D)],"--n-text-color-focus":e?q(e):r[z(`textColorTextHover`,D)],"--n-text-color-disabled":e||r[z(`textColorTextDisabled`,D)]}}else if(d||l){let e=_||m;w={"--n-color":`#0000`,"--n-color-hover":`#0000`,"--n-color-pressed":`#0000`,"--n-color-focus":`#0000`,"--n-color-disabled":`#0000`,"--n-ripple-color":m||r[z(`rippleColor`,D)],"--n-text-color":e||r[z(`textColorGhost`,D)],"--n-text-color-hover":e?q(e):r[z(`textColorGhostHover`,D)],"--n-text-color-pressed":e?J(e):r[z(`textColorGhostPressed`,D)],"--n-text-color-focus":e?q(e):r[z(`textColorGhostHover`,D)],"--n-text-color-disabled":e||r[z(`textColorGhostDisabled`,D)]}}else if(v){let e=E?r.textColor:T?r.textColorTertiary:r[z(`color`,D)],t=m||e,n=u!=="default"&&u!==`tertiary`;w={"--n-color":n?F(t,{alpha:Number(r.colorOpacitySecondary)}):r.colorSecondary,"--n-color-hover":n?F(t,{alpha:Number(r.colorOpacitySecondaryHover)}):r.colorSecondaryHover,"--n-color-pressed":n?F(t,{alpha:Number(r.colorOpacitySecondaryPressed)}):r.colorSecondaryPressed,"--n-color-focus":n?F(t,{alpha:Number(r.colorOpacitySecondaryHover)}):r.colorSecondaryHover,"--n-color-disabled":r.colorSecondary,"--n-ripple-color":`#0000`,"--n-text-color":t,"--n-text-color-hover":t,"--n-text-color-pressed":t,"--n-text-color-focus":t,"--n-text-color-disabled":t}}else if(y||b){let e=E?r.textColor:T?r.textColorTertiary:r[z(`color`,D)],t=m||e;y?(w[`--n-color`]=r.colorTertiary,w[`--n-color-hover`]=r.colorTertiaryHover,w[`--n-color-pressed`]=r.colorTertiaryPressed,w[`--n-color-focus`]=r.colorSecondaryHover,w[`--n-color-disabled`]=r.colorTertiary):(w[`--n-color`]=r.colorQuaternary,w[`--n-color-hover`]=r.colorQuaternaryHover,w[`--n-color-pressed`]=r.colorQuaternaryPressed,w[`--n-color-focus`]=r.colorQuaternaryHover,w[`--n-color-disabled`]=r.colorQuaternary),w[`--n-ripple-color`]=`#0000`,w[`--n-text-color`]=t,w[`--n-text-color-hover`]=t,w[`--n-text-color-pressed`]=t,w[`--n-text-color-focus`]=t,w[`--n-text-color-disabled`]=t}else w={"--n-color":m||r[z(`color`,D)],"--n-color-hover":m?q(m):r[z(`colorHover`,D)],"--n-color-pressed":m?J(m):r[z(`colorPressed`,D)],"--n-color-focus":m?q(m):r[z(`colorFocus`,D)],"--n-color-disabled":m||r[z(`colorDisabled`,D)],"--n-ripple-color":m||r[z(`rippleColor`,D)],"--n-text-color":_||(m?r.textColorPrimary:T?r.textColorTertiary:r[z(`textColor`,D)]),"--n-text-color-hover":_||(m?r.textColorHoverPrimary:r[z(`textColorHover`,D)]),"--n-text-color-pressed":_||(m?r.textColorPressedPrimary:r[z(`textColorPressed`,D)]),"--n-text-color-focus":_||(m?r.textColorFocusPrimary:r[z(`textColorFocus`,D)]),"--n-text-color-disabled":_||(m?r.textColorDisabledPrimary:r[z(`textColorDisabled`,D)])};let O={"--n-border":`initial`,"--n-border-hover":`initial`,"--n-border-pressed":`initial`,"--n-border-focus":`initial`,"--n-border-disabled":`initial`};O=p?{"--n-border":`none`,"--n-border-hover":`none`,"--n-border-pressed":`none`,"--n-border-focus":`none`,"--n-border-disabled":`none`}:{"--n-border":r[z(`border`,D)],"--n-border-hover":r[z(`borderHover`,D)],"--n-border-pressed":r[z(`borderPressed`,D)],"--n-border-focus":r[z(`borderFocus`,D)],"--n-border-disabled":r[z(`borderDisabled`,D)]};let{[z(`height`,c)]:k,[z(`fontSize`,c)]:A,[z(`padding`,c)]:j,[z(`paddingRound`,c)]:M,[z(`iconSize`,c)]:N,[z(`borderRadius`,c)]:P,[z(`iconMargin`,c)]:I,waveOpacity:L}=r,R={"--n-width":g&&!p?k:`initial`,"--n-height":p?`initial`:k,"--n-font-size":A,"--n-padding":g||p?`initial`:h?M:j,"--n-icon-size":N,"--n-icon-margin":I,"--n-border-radius":p?`initial`:g||h?k:P};return Object.assign(Object.assign(Object.assign(Object.assign({"--n-bezier":t,"--n-bezier-ease-out":n,"--n-ripple-duration":i,"--n-opacity-disabled":a,"--n-wave-opacity":L},C),w),O),R)}),D=o?l(`button`,E(()=>{let t=``,{dashed:n,type:r,ghost:i,text:a,color:o,round:s,circle:c,textColor:l,secondary:u,tertiary:d,quaternary:p,strong:m}=e;n&&(t+=`a`),i&&(t+=`b`),a&&(t+=`c`),s&&(t+=`d`),c&&(t+=`e`),u&&(t+=`f`),d&&(t+=`g`),p&&(t+=`h`),m&&(t+=`i`),o&&(t+=`j${H(o)}`),l&&(t+=`k${H(l)}`);let{value:h}=f;return t+=`l${h[0]}`,t+=`m${r[0]}`,t}),T,e):void 0;return{selfElRef:t,waveElRef:n,mergedClsPrefix:s,mergedFocusable:m,mergedSize:f,showBorder:i,enterPressed:r,rtlEnabled:w,handleMousedown:g,handleKeydown:b,handleBlur:x,handleKeyup:v,handleClick:_,customColorCssVars:E(()=>{let{color:t}=e;if(!t)return null;let n=q(t);return{"--n-border-color":t,"--n-border-color-hover":n,"--n-border-color-pressed":J(t),"--n-border-color-focus":n,"--n-border-color-disabled":t}}),cssVars:o?void 0:T,themeClass:D?.themeClass,onRender:D?.onRender}},render(){let{mergedClsPrefix:e,tag:t,onRender:n}=this;n?.();let r=a(this.$slots.default,t=>t&&L(`span`,{class:`${e}-button__content`},t));return L(t,{ref:`selfElRef`,class:[this.themeClass,`${e}-button`,`${e}-button--${this.type}-type`,`${e}-button--${this.mergedSize}-type`,this.rtlEnabled&&`${e}-button--rtl`,this.disabled&&`${e}-button--disabled`,this.block&&`${e}-button--block`,this.enterPressed&&`${e}-button--pressed`,!this.text&&this.dashed&&`${e}-button--dashed`,this.color&&`${e}-button--color`,this.secondary&&`${e}-button--secondary`,this.loading&&`${e}-button--loading`,this.ghost&&`${e}-button--ghost`],tabindex:this.mergedFocusable?0:-1,type:this.attrType,style:this.cssVars,disabled:this.disabled,onClick:this.handleClick,onBlur:this.handleBlur,onMousedown:this.handleMousedown,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},this.iconPlacement===`right`&&r,L(_,{width:!0},{default:()=>a(this.$slots.icon,t=>(this.loading||this.renderIcon||t)&&L(`span`,{class:`${e}-button__icon`,style:{margin:s(this.$slots.default)?`0`:``}},L(i,null,{default:()=>this.loading?L(D,Object.assign({clsPrefix:e,key:`loading`,class:`${e}-icon-slot`,strokeWidth:20},this.spinProps)):L(`div`,{key:`icon`,class:`${e}-icon-slot`,role:`none`},this.renderIcon?this.renderIcon():t)})))}),this.iconPlacement===`left`&&r,this.text?null:L(Ne,{ref:`waveElRef`,clsPrefix:e}),this.showBorder?L(`div`,{"aria-hidden":!0,class:`${e}-button__border`,style:this.customColorCssVars}):null,this.showBorder?L(`div`,{"aria-hidden":!0,class:`${e}-button__state-border`,style:this.customColorCssVars}):null)}}),Be=ze,Ve=c([c(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),b(`spin-container`,`
 position: relative;
 `,[b(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[ie()])]),b(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),b(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[o(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),b(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),b(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[o(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),He={small:20,medium:18,large:16},Ue=Object.assign(Object.assign(Object.assign({},I.props),{contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number}),ne),We=j({name:`Spin`,props:Ue,slots:Object,setup(e){let{mergedClsPrefixRef:n,inlineThemeDisabled:r}=d(e),i=I(`Spin`,`-spin`,Ve,B,e,n),a=E(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:r}=i.value,{opacitySpinning:a,color:o,textColor:s}=r;return{"--n-bezier":n,"--n-opacity-spinning":a,"--n-size":typeof t==`number`?g(t):r[z(`size`,t)],"--n-color":o,"--n-text-color":s}}),o=r?l(`spin`,E(()=>{let{size:t}=e;return typeof t==`number`?String(t):t[0]}),a,e):void 0,s=re(e,[`spinning`,`show`]),c=h(!1);return t(t=>{let n;if(s.value){let{delay:r}=e;if(r){n=window.setTimeout(()=>{c.value=!0},r),t(()=>{clearTimeout(n)});return}}c.value=s.value}),{mergedClsPrefix:n,active:c,mergedStrokeWidth:E(()=>{let{strokeWidth:t}=e;if(t!==void 0)return t;let{size:n}=e;return He[typeof n==`number`?`medium`:n]}),cssVars:r?void 0:a,themeClass:o?.themeClass,onRender:o?.onRender}},render(){var e;let{$slots:t,mergedClsPrefix:n,description:r}=this,i=t.icon&&this.rotate,a=(r||t.description)&&L(`div`,{class:`${n}-spin-description`},r||t.description?.call(t)),o=t.icon?L(`div`,{class:[`${n}-spin-body`,this.themeClass]},L(`div`,{class:[`${n}-spin`,i&&`${n}-spin--rotate`],style:t.default?``:this.cssVars},t.icon()),a):L(`div`,{class:[`${n}-spin-body`,this.themeClass]},L(D,{clsPrefix:n,style:t.default?``:this.cssVars,stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:`${n}-spin`}),a);return(e=this.onRender)==null||e.call(this),t.default?L(`div`,{class:[`${n}-spin-container`,this.themeClass],style:this.cssVars},L(`div`,{class:[`${n}-spin-content`,this.active&&`${n}-spin-content--spinning`,this.contentClass],style:this.contentStyle},t),L(w,{name:`fade-in-transition`},{default:()=>this.active?o:null})):o}}),Y=`/api`;async function X(e,t,n){let r=await fetch(Y+e,{signal:t,cache:n});if(!r.ok)throw await Q(r);return r.json()}async function Z(e,t){let n=await fetch(Y+e,{method:`POST`,headers:t===void 0?void 0:{"Content-Type":`application/json`},body:t===void 0?void 0:JSON.stringify(t)});if(!n.ok)throw await Q(n);return n.json()}async function Ge(e,t,n){let r=await fetch(Y+e,{method:`POST`,headers:{[t]:n}});if(!r.ok)throw await Q(r);return r.json()}async function Ke(e){let t=await fetch(Y+e,{method:`DELETE`});if(!t.ok)throw await Q(t);return t.json()}async function qe(e,t){let n=await fetch(Y+e,{method:`PUT`,headers:{"Content-Type":`application/json`},body:JSON.stringify(t)});if(!n.ok)throw await Q(n);return n.json()}var Je=class extends Error{status;code;constructor(e,t,n){super(e),this.status=t,this.code=n}};async function Q(e){let t=await e.json().catch(()=>null);return new Je(t?.error?.message??t?.detail??`${e.status} ${e.statusText}`,e.status,t?.error?.code)}var Ye=()=>X(`/state`),Xe=()=>X(`/stats`),Ze=e=>X(`/v2/status`,e),Qe=async()=>(await X(`/v2/categories`)).categories;async function $e(e){let t=[],n=``;do{let r=new URLSearchParams({limit:`100`});e&&r.set(`category`,e),n&&r.set(`cursor`,n);let i=await X(`/v2/files?`+r);t.push(...i.files),n=i.next_cursor??``}while(n);return t}var $=new Map,et=3e5;function tt(e,t,n){let r=$.get(e);return r&&(n(r.value),Date.now()-r.at<et)?Promise.resolve():t().then(t=>{$.set(e,{at:Date.now(),value:t}),n(t)})}function nt(e=``){for(let t of[...$.keys()])t.startsWith(e)&&$.delete(t)}function rt(e){if(e===void 0)return;let t=e;if(typeof e==`string`)try{t=JSON.parse(e)}catch{t=[e]}return!Array.isArray(t)||!t.every(e=>typeof e==`string`&&e.trim())?[]:[...new Set(t)]}function it({notice:e,warnings:t}){let n=t.map(({message:e})=>e),r=n.join(`; `);return e&&r!==e&&!r.startsWith(e+`; `)&&n.unshift(e),[...new Set(n)]}var at=(e,t,n=5,r=`mixed`,i=!0,a,o=0,s,c=!1,l)=>{let u=new URLSearchParams({query:e,top_k:String(n),mode:r,rerank:String(i),structured:String(c)});t&&u.set(`category`,t),a&&u.set(`file`,a),o>0&&u.set(`max_per_doc`,String(o)),l?.length===0&&u.set(`files`,``);for(let e of l??[])u.append(`files`,e);return X(`/v2/search?`+u.toString(),s)};async function ot(e,t,n,r=``,i){let a=new URLSearchParams({file:e,page:String(t)});r&&a.set(`cursor`,r),i&&a.set(`expected_md5`,i);let o=await X(`/v2/page?`+a,n,i?`no-store`:void 0);if(i&&o.source_md5&&o.source_md5.toLowerCase()!==i.toLowerCase())throw new Je(`原件与检索证据版本不一致`,409,`SOURCE_CHANGED`);return o}var st=(e=!1)=>Z(`/ingest`+(e?`?rebuild=true`:``)),ct=(e,t)=>`/api/pdf?`+new URLSearchParams({file:e}).toString()+(t&&t>1&&!/\.(md|markdown)$/i.test(e)?`#page=${t}`:``),lt=(e,t)=>t===`md`||t===`pdf`?t:/\.(md|markdown)$/i.test(e)?`md`:`pdf`,ut=(e,t)=>lt(e,t)===`md`?`MD`:`PDF`,dt=e=>Z(`/ingest/files`,{files:e}),ft=(e=200)=>X(`/extract/report?limit=${e}`),pt=()=>X(`/ocr/health`),mt=()=>X(`/config`),ht=e=>qe(`/config`,{values:e}),gt=e=>Z(`/config/reset`,e?{names:e}:{}),_t=()=>X(`/providers`),vt=(e,t,n=30)=>X(`/providers/${encodeURIComponent(e)}/search?`+new URLSearchParams({query:t,limit:String(n)})),yt=(e,t)=>X(`/providers/${encodeURIComponent(e)}/products/${encodeURIComponent(t)}`),bt=(e,t,n=!1)=>X(`/providers/${encodeURIComponent(e)}/products/${encodeURIComponent(t)}/documents`+(n?`?local_only=true`:``),void 0,n?`no-store`:void 0);function xt(e){if(e.external)try{let t=new URL(e.url);if([`http:`,`https:`].includes(t.protocol)&&!t.username&&!t.password)return t.href}catch{}}var St=(e,t)=>Ge(`/providers/${encodeURIComponent(e)}/sync`,`X-Admin-Token`,t),Ct=(e,t,n,r)=>Ge(`/providers/${encodeURIComponent(e)}/products/${encodeURIComponent(t)}/import/${encodeURIComponent(n)}`,`X-Admin-Token`,r),wt=()=>`${Y}/export/config`,Tt=e=>Z(`/import/config`,e),Et=()=>X(`/export/bundles`),Dt=(e,t,n=!1)=>Z(`/export/bundle?include_docs=${e}&include_external=${n}&level=${t}`);function Ot(e){let t=e.missing_documents??[],n=e.warnings??[];if(!t.length&&!n.length)return null;let r=t.slice(0,3).join(`、`)+(t.length>3?` 等`:``);return{title:t.length?`缺少 ${t.length} 份原件`:`数据包有警告`,detail:n.join(`；`)||`以下原件未打包：${r}`}}var kt=e=>Ke(`/export/bundle?name=${encodeURIComponent(e)}`),At=e=>`${Y}/export/download?name=${encodeURIComponent(e)}`,jt=e=>Z(`/import/inspect`,{name:e});function Mt(e,t,n,r){return n?r?e.blocking_if_apply:e.blocking_if_keep:e.blocking_if_apply||(t?``:`未指定要恢复的内容`)}var Nt=(e,t,n,r)=>Z(`/import/bundle`,{name:e,restore_docs:t,replace_index:n,apply_provider:n&&r});export{ot as A,ze as B,Ct as C,rt as D,Et as E,at as F,ye as G,Fe as H,it as I,se as K,vt as L,gt as M,st as N,ct as O,ht as P,St as R,Tt as S,nt as T,Ae as U,Be as V,Ce as W,yt as _,Mt as a,Ye as b,kt as c,mt as d,ft as f,bt as g,pt as h,At as i,dt as j,xt as k,ut as l,Ze as m,Nt as n,Ot as o,$e as p,V as q,Dt as r,wt as s,Je as t,Qe as u,_t as v,jt as w,Xe as x,tt as y,We as z};