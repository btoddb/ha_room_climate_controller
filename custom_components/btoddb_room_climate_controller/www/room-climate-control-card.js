function e(e,t,i,s){var r,o=arguments.length,n=o<3?t:null===s?s=Object.getOwnPropertyDescriptor(t,i):s;if("object"==typeof Reflect&&"function"==typeof Reflect.decorate)n=Reflect.decorate(e,t,i,s);else for(var a=e.length-1;a>=0;a--)(r=e[a])&&(n=(o<3?r(n):o>3?r(t,i,n):r(t,i))||n);return o>3&&n&&Object.defineProperty(t,i,n),n}"function"==typeof SuppressedError&&SuppressedError;
/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t=globalThis,i=t.ShadowRoot&&(void 0===t.ShadyCSS||t.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,s=Symbol(),r=new WeakMap;let o=class{constructor(e,t,i){if(this._$cssResult$=!0,i!==s)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o;const t=this.t;if(i&&void 0===e){const i=void 0!==t&&1===t.length;i&&(e=r.get(t)),void 0===e&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&r.set(t,e))}return e}toString(){return this.cssText}};const n=(e,...t)=>{const i=1===e.length?e[0]:t.reduce((t,i,s)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if("number"==typeof e)return e;throw Error("Value passed to 'css' function must be a 'css' function result: "+e+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+e[s+1],e[0]);return new o(i,e,s)},a=i?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t="";for(const i of e.cssRules)t+=i.cssText;return(e=>new o("string"==typeof e?e:e+"",void 0,s))(t)})(e):e,{is:l,defineProperty:d,getOwnPropertyDescriptor:c,getOwnPropertyNames:h,getOwnPropertySymbols:p,getPrototypeOf:u}=Object,f=globalThis,m=f.trustedTypes,g=m?m.emptyScript:"",_=f.reactiveElementPolyfillSupport,v=(e,t)=>e,y={toAttribute(e,t){switch(t){case Boolean:e=e?g:null;break;case Object:case Array:e=null==e?e:JSON.stringify(e)}return e},fromAttribute(e,t){let i=e;switch(t){case Boolean:i=null!==e;break;case Number:i=null===e?null:Number(e);break;case Object:case Array:try{i=JSON.parse(e)}catch(e){i=null}}return i}},b=(e,t)=>!l(e,t),$={attribute:!0,type:String,converter:y,reflect:!1,useDefault:!1,hasChanged:b};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */Symbol.metadata??=Symbol("metadata"),f.litPropertyMetadata??=new WeakMap;let x=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=$){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){const i=Symbol(),s=this.getPropertyDescriptor(e,i,t);void 0!==s&&d(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){const{get:s,set:r}=c(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:s,set(t){const o=s?.call(this);r?.call(this,t),this.requestUpdate(e,o,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??$}static _$Ei(){if(this.hasOwnProperty(v("elementProperties")))return;const e=u(this);e.finalize(),void 0!==e.l&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(v("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(v("properties"))){const e=this.properties,t=[...h(e),...p(e)];for(const i of t)this.createProperty(i,e[i])}const e=this[Symbol.metadata];if(null!==e){const t=litPropertyMetadata.get(e);if(void 0!==t)for(const[e,i]of t)this.elementProperties.set(e,i)}this._$Eh=new Map;for(const[e,t]of this.elementProperties){const i=this._$Eu(e,t);void 0!==i&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){const t=[];if(Array.isArray(e)){const i=new Set(e.flat(1/0).reverse());for(const e of i)t.unshift(a(e))}else void 0!==e&&t.push(a(e));return t}static _$Eu(e,t){const i=t.attribute;return!1===i?void 0:"string"==typeof i?i:"string"==typeof e?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),void 0!==this.renderRoot&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){const e=new Map,t=this.constructor.elementProperties;for(const i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){const e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return((e,s)=>{if(i)e.adoptedStyleSheets=s.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(const i of s){const s=document.createElement("style"),r=t.litNonce;void 0!==r&&s.setAttribute("nonce",r),s.textContent=i.cssText,e.appendChild(s)}})(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){const i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(void 0!==s&&!0===i.reflect){const r=(void 0!==i.converter?.toAttribute?i.converter:y).toAttribute(t,i.type);this._$Em=e,null==r?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){const i=this.constructor,s=i._$Eh.get(e);if(void 0!==s&&this._$Em!==s){const e=i.getPropertyOptions(s),r="function"==typeof e.converter?{fromAttribute:e.converter}:void 0!==e.converter?.fromAttribute?e.converter:y;this._$Em=s;const o=r.fromAttribute(t,e.type);this[s]=o??this._$Ej?.get(s)??o,this._$Em=null}}requestUpdate(e,t,i,s=!1,r){if(void 0!==e){const o=this.constructor;if(!1===s&&(r=this[e]),i??=o.getPropertyOptions(e),!((i.hasChanged??b)(r,t)||i.useDefault&&i.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,i))))return;this.C(e,t,i)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:r},o){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),!0!==r||void 0!==o)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),!0===s&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}const e=this.scheduleUpdate();return null!=e&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(const[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}const e=this.constructor.elementProperties;if(e.size>0)for(const[t,i]of e){const{wrapped:e}=i,s=this[t];!0!==e||this._$AL.has(t)||void 0===s||this.C(t,void 0,i,s)}}let e=!1;const t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};x.elementStyles=[],x.shadowRootOptions={mode:"open"},x[v("elementProperties")]=new Map,x[v("finalized")]=new Map,_?.({ReactiveElement:x}),(f.reactiveElementVersions??=[]).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const w=globalThis,E=e=>e,A=w.trustedTypes,k=A?A.createPolicy("lit-html",{createHTML:e=>e}):void 0,C="$lit$",S=`lit$${Math.random().toFixed(9).slice(2)}$`,N="?"+S,O=`<${N}>`,P=document,I=()=>P.createComment(""),T=e=>null===e||"object"!=typeof e&&"function"!=typeof e,F=Array.isArray,M="[ \t\n\f\r]",H=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,R=/-->/g,D=/>/g,U=RegExp(`>|${M}(?:([^\\s"'>=/]+)(${M}*=${M}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),z=/'/g,j=/"/g,B=/^(?:script|style|textarea|title)$/i,L=(e=>(t,...i)=>({_$litType$:e,strings:t,values:i}))(1),G=Symbol.for("lit-noChange"),K=Symbol.for("lit-nothing"),V=new WeakMap,W=P.createTreeWalker(P,129);function q(e,t){if(!F(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==k?k.createHTML(t):t}class X{constructor({strings:e,_$litType$:t},i){let s;this.parts=[];let r=0,o=0;const n=e.length-1,a=this.parts,[l,d]=((e,t)=>{const i=e.length-1,s=[];let r,o=2===t?"<svg>":3===t?"<math>":"",n=H;for(let t=0;t<i;t++){const i=e[t];let a,l,d=-1,c=0;for(;c<i.length&&(n.lastIndex=c,l=n.exec(i),null!==l);)c=n.lastIndex,n===H?"!--"===l[1]?n=R:void 0!==l[1]?n=D:void 0!==l[2]?(B.test(l[2])&&(r=RegExp("</"+l[2],"g")),n=U):void 0!==l[3]&&(n=U):n===U?">"===l[0]?(n=r??H,d=-1):void 0===l[1]?d=-2:(d=n.lastIndex-l[2].length,a=l[1],n=void 0===l[3]?U:'"'===l[3]?j:z):n===j||n===z?n=U:n===R||n===D?n=H:(n=U,r=void 0);const h=n===U&&e[t+1].startsWith("/>")?" ":"";o+=n===H?i+O:d>=0?(s.push(a),i.slice(0,d)+C+i.slice(d)+S+h):i+S+(-2===d?t:h)}return[q(e,o+(e[i]||"<?>")+(2===t?"</svg>":3===t?"</math>":"")),s]})(e,t);if(this.el=X.createElement(l,i),W.currentNode=this.el.content,2===t||3===t){const e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;null!==(s=W.nextNode())&&a.length<n;){if(1===s.nodeType){if(s.hasAttributes())for(const e of s.getAttributeNames())if(e.endsWith(C)){const t=d[o++],i=s.getAttribute(e).split(S),n=/([.?@])?(.*)/.exec(t);a.push({type:1,index:r,name:n[2],strings:i,ctor:"."===n[1]?ee:"?"===n[1]?te:"@"===n[1]?ie:Q}),s.removeAttribute(e)}else e.startsWith(S)&&(a.push({type:6,index:r}),s.removeAttribute(e));if(B.test(s.tagName)){const e=s.textContent.split(S),t=e.length-1;if(t>0){s.textContent=A?A.emptyScript:"";for(let i=0;i<t;i++)s.append(e[i],I()),W.nextNode(),a.push({type:2,index:++r});s.append(e[t],I())}}}else if(8===s.nodeType)if(s.data===N)a.push({type:2,index:r});else{let e=-1;for(;-1!==(e=s.data.indexOf(S,e+1));)a.push({type:7,index:r}),e+=S.length-1}r++}}static createElement(e,t){const i=P.createElement("template");return i.innerHTML=e,i}}function J(e,t,i=e,s){if(t===G)return t;let r=void 0!==s?i._$Co?.[s]:i._$Cl;const o=T(t)?void 0:t._$litDirective$;return r?.constructor!==o&&(r?._$AO?.(!1),void 0===o?r=void 0:(r=new o(e),r._$AT(e,i,s)),void 0!==s?(i._$Co??=[])[s]=r:i._$Cl=r),void 0!==r&&(t=J(e,r._$AS(e,t.values),r,s)),t}class Z{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){const{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??P).importNode(t,!0);W.currentNode=s;let r=W.nextNode(),o=0,n=0,a=i[0];for(;void 0!==a;){if(o===a.index){let t;2===a.type?t=new Y(r,r.nextSibling,this,e):1===a.type?t=new a.ctor(r,a.name,a.strings,this,e):6===a.type&&(t=new se(r,this,e)),this._$AV.push(t),a=i[++n]}o!==a?.index&&(r=W.nextNode(),o++)}return W.currentNode=P,s}p(e){let t=0;for(const i of this._$AV)void 0!==i&&(void 0!==i.strings?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}}class Y{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=K,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode;const t=this._$AM;return void 0!==t&&11===e?.nodeType&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=J(this,e,t),T(e)?e===K||null==e||""===e?(this._$AH!==K&&this._$AR(),this._$AH=K):e!==this._$AH&&e!==G&&this._(e):void 0!==e._$litType$?this.$(e):void 0!==e.nodeType?this.T(e):(e=>F(e)||"function"==typeof e?.[Symbol.iterator])(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==K&&T(this._$AH)?this._$AA.nextSibling.data=e:this.T(P.createTextNode(e)),this._$AH=e}$(e){const{values:t,_$litType$:i}=e,s="number"==typeof i?this._$AC(e):(void 0===i.el&&(i.el=X.createElement(q(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{const e=new Z(s,this),i=e.u(this.options);e.p(t),this.T(i),this._$AH=e}}_$AC(e){let t=V.get(e.strings);return void 0===t&&V.set(e.strings,t=new X(e)),t}k(e){F(this._$AH)||(this._$AH=[],this._$AR());const t=this._$AH;let i,s=0;for(const r of e)s===t.length?t.push(i=new Y(this.O(I()),this.O(I()),this,this.options)):i=t[s],i._$AI(r),s++;s<t.length&&(this._$AR(i&&i._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){const t=E(e).nextSibling;E(e).remove(),e=t}}setConnected(e){void 0===this._$AM&&(this._$Cv=e,this._$AP?.(e))}}class Q{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,r){this.type=1,this._$AH=K,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,i.length>2||""!==i[0]||""!==i[1]?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=K}_$AI(e,t=this,i,s){const r=this.strings;let o=!1;if(void 0===r)e=J(this,e,t,0),o=!T(e)||e!==this._$AH&&e!==G,o&&(this._$AH=e);else{const s=e;let n,a;for(e=r[0],n=0;n<r.length-1;n++)a=J(this,s[i+n],t,n),a===G&&(a=this._$AH[n]),o||=!T(a)||a!==this._$AH[n],a===K?e=K:e!==K&&(e+=(a??"")+r[n+1]),this._$AH[n]=a}o&&!s&&this.j(e)}j(e){e===K?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}}class ee extends Q{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===K?void 0:e}}class te extends Q{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==K)}}class ie extends Q{constructor(e,t,i,s,r){super(e,t,i,s,r),this.type=5}_$AI(e,t=this){if((e=J(this,e,t,0)??K)===G)return;const i=this._$AH,s=e===K&&i!==K||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,r=e!==K&&(i===K||s);s&&this.element.removeEventListener(this.name,this,i),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){"function"==typeof this._$AH?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}}class se{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){J(this,e)}}const re={I:Y},oe=w.litHtmlPolyfillSupport;oe?.(X,Y),(w.litHtmlVersions??=[]).push("3.3.3");const ne=globalThis;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */let ae=class extends x{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){const e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){const t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=((e,t,i)=>{const s=i?.renderBefore??t;let r=s._$litPart$;if(void 0===r){const e=i?.renderBefore??null;s._$litPart$=r=new Y(t.insertBefore(I(),e),e,void 0,i??{})}return r._$AI(e),r})(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return G}};ae._$litElement$=!0,ae.finalized=!0,ne.litElementHydrateSupport?.({LitElement:ae});const le=ne.litElementPolyfillSupport;le?.({LitElement:ae}),(ne.litElementVersions??=[]).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const de=e=>(t,i)=>{void 0!==i?i.addInitializer(()=>{customElements.define(e,t)}):customElements.define(e,t)},ce={attribute:!0,type:String,converter:y,reflect:!1,hasChanged:b},he=(e=ce,t,i)=>{const{kind:s,metadata:r}=i;let o=globalThis.litPropertyMetadata.get(r);if(void 0===o&&globalThis.litPropertyMetadata.set(r,o=new Map),"setter"===s&&((e=Object.create(e)).wrapped=!0),o.set(i.name,e),"accessor"===s){const{name:s}=i;return{set(i){const r=t.get.call(this);t.set.call(this,i),this.requestUpdate(s,r,e,!0,i)},init(t){return void 0!==t&&this.C(s,void 0,e,t),t}}}if("setter"===s){const{name:s}=i;return function(i){const r=this[s];t.call(this,i),this.requestUpdate(s,r,e,!0,i)}}throw Error("Unsupported decorator location: "+s)};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function pe(e){return(t,i)=>"object"==typeof i?he(e,t,i):((e,t,i)=>{const s=t.hasOwnProperty(i);return t.constructor.createProperty(i,e),s?Object.getOwnPropertyDescriptor(t,i):void 0})(e,t,i)}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function ue(e){return pe({...e,state:!0,attribute:!1})}const fe="sensor.outdoor_temperature";const me=["rgb(0,180,160)","rgb(120,200,60)","rgb(160,100,220)","rgb(230,160,40)"];function ge(e,t,i,s){if(!e)return null;const r="fan"===s?'(\n    (state && state.state) ||\n    y\n  ) === "off" ? 0 : 1':function(e){return`(\n    (state && state.attributes && state.attributes.hvac_mode) ||\n    (state && state.state) ||\n    y\n  ) === "${"cooling"===e?"cool":"heat"}" ? 1 : 0`}(s);return{entity:e,filters:[{map_y:r}],name:`$ex ${JSON.stringify(`${t}: `)} + (Number(ys.at(-1)) === 1 ? 'On' : Number(ys.at(-1)) === 0 ? 'Off' : '—')`,hovertemplate:"%{x|%H:%M}: %{y}<extra></extra>",yaxis:"y2",visible:`$ex hass.states['${e}'] !== undefined`,line:{shape:"hv",color:i,width:1.5}}}function _e(e){return Boolean(e&&e.trim())}function ve(e,t,i="—"){if(!_e(t)||!e.states[t])return i;const s=e.states[t];if("unavailable"===s.state||"unknown"===s.state)return i;const r=s.attributes.unit_of_measurement||"",o=parseFloat(s.state);return Number.isNaN(o)?e.formatEntityState(s):`${Number.isInteger(o)?o:o.toFixed(1)}${r?` ${r}`:""}`}function ye(e,t){if(!_e(t)||!e.states[t])return"—";const i=e.states[t].state;if("unavailable"===i||"unknown"===i)return"—";const s=Math.round(parseFloat(i));return Number.isNaN(s)?"—":`${s} W now`}function be(e,t,i){const s=function(e,t){const i=e.states[t];if(!i)return"—";const s=i.attributes.hvac_mode||i.state;return s?s.replace(/_/g," ").replace(/\b\w/g,e=>e.toUpperCase()):"—"}(e,t);if("—"===s||!_e(i))return s;const r=e.states[i];if(!r||"active"!==r.state)return s;const o=ke(r.attributes.until);return void 0===o?s:`${s} · hold until ${o}`}function $e(e,t,i=72){return xe(e,t)??i}function xe(e,t){const i=e.states[t];if(!i)return;const s=parseFloat(i.state);return Number.isNaN(s)?void 0:Math.round(s)}function we(e,t){const i=e.states[t]?.attributes??{},s=Number(i.min??i.native_min_value),r=Number(i.max??i.native_max_value);return{min:Number.isFinite(s)?s:-1/0,max:Number.isFinite(r)?r:1/0}}function Ee(e,t,i){if("Unavailable"===t||"Unknown"===t||"—"===t)return t;if(!Ce(e,i))return t;const s=ke(e.states[i].attributes.until);return void 0===s?t:`${t} · override until ${s}`}function Ae(e,t,i=!1,s){return Ee(e,function(e,t,i=!1){const s=e.states[t];if(!s)return"—";if("off"===s.state)return"Off";const r=s.attributes.direction,o=s.attributes.preset_mode;let n="";"forward"===r||"reverse"===r?n="reverse"===r?" (Reverse)":" (Forward)":i&&null!=o&&(n="reverse"===o?" (Reverse)":" (Forward)");const a=s.attributes.percentage;return null!=a?`${a}%${n}`:s.state?s.state.replace(/\b\w/g,e=>e.toUpperCase())+n:"—"}(e,t,i),s)}function ke(e){if("string"!=typeof e||!e)return;const t=new Date(e);return Number.isNaN(t.getTime())?void 0:Oe(`${t.getHours()}:${t.getMinutes()}`)}function Ce(e,t){if(!_e(t))return!1;const i=e.states[t]?.state;return"active"===i||"on"===i||"off"===i}function Se(e,t,i){const s=t.split(".")[0];e.callService(s,"set_value",{entity_id:t,value:i})}function Ne(e){if(!e||"unknown"===e||"unavailable"===e)return"";const t=e.split(":");return t.length>=2?`${t[0].padStart(2,"0")}:${t[1].padStart(2,"0")}`:e}function Oe(e){if(!e)return"";const t=e.split(":");if(t.length<2)return e;const i=parseInt(t[0],10),s=t[1].padStart(2,"0").slice(0,2);if(Number.isNaN(i))return e;return`${i%12==0?12:i%12}:${s} ${i>=12?"PM":"AM"}`}function Pe(e,t){e.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:t}}))}async function Ie(e,t){if(!await async function(e,t=15e3){if(customElements.get(e))return!0;try{return await Promise.race([customElements.whenDefined(e),new Promise((i,s)=>{setTimeout(()=>s(new Error(`Timed out waiting for ${e}`)),t)})]),!0}catch{return!1}}("plotly-graph"))return null;const{type:i,...s}=t,r=document.createElement("plotly-graph");return r.setConfig(s),r.hass=e,r}function Te(e,t){return e.states[t]}function Fe(e,t,i=0){const s=parseFloat(e.states[t]?.state??"");return Number.isNaN(s)?i:s}function Me(e,t,i,s){if(!_e(t)||!_e(i))return null;const r=Fe(e,t),o=Fe(e,i,1);return s?r-o:r+o}function He(e,t,i,s="°F"){const r=Te(e,t);if(!r)return K;const o=Number(r.attributes.min??0),n=Number(r.attributes.max??100),a=Number(r.attributes.step??1),l=Fe(e,t);return L`
    <div class="settings-row">
      <span class="settings-row-label">${i}</span>
      <div class="settings-row-control settings-target-control">
        <input
          type="number"
          class="settings-target-input"
          min=${o}
          max=${n}
          step=${a}
          .value=${String(l)}
          @change=${i=>{const s=parseFloat(i.target.value);Number.isNaN(s)||Se(e,t,s)}}
        />
        <span class="settings-unit">${s}</span>
      </div>
    </div>
  `}function Re(e,t,i,s,r="°F"){const o=Te(e,t);if(!o)return K;const n=Number(o.attributes.min??1),a=Number(o.attributes.max??20),l=Number(o.attributes.step??1),d=Fe(e,t,n);return L`
    <div class="settings-row">
      <div class="settings-row-label-block">
        <span class="settings-row-label">${i}</span>
        ${null!==s?L`<span class="settings-computed">→ ${s.toFixed(0)}${r}</span>`:K}
      </div>
      <div class="settings-row-control settings-slider-control">
        <input
          type="range"
          class="settings-slider"
          min=${n}
          max=${a}
          step=${l}
          .value=${String(d)}
          @input=${i=>{const s=parseFloat(i.target.value);Number.isNaN(s)||Se(e,t,s)}}
        />
        <span class="settings-offset-value">${d}${r}</span>
      </div>
    </div>
  `}function De(e,t,i="Reverse"){if(!t||!_e(t))return K;const s=Te(e,t);return s?L`
    <div class="settings-row">
      <span class="settings-row-label">${i}</span>
      <div class="settings-row-control">
        <ha-entity-toggle .hass=${e} .stateObj=${s}></ha-entity-toggle>
      </div>
    </div>
  `:K}function Ue(e,t){const i=1===t.fans.length?t.fans[0].target:void 0,s=i?Me(e,i,t.mediumOffset,!1):null,r=i?Me(e,i,t.highOffset,!1):null,o=t.fans.length>1;return L`
    <div class="settings-section">
      <div class="settings-section-title">Fan</div>
      ${t.fans.map(t=>L`
          ${He(e,t.target,t.label)}
          ${t.reversible?De(e,t.reverse,o?`${t.label} reverse`:"Reverse"):K}
          ${_e(t.humidity_target)?function(e,t){const i=Me(e,t.humidity_target,t.humidity_medium_offset,!1),s=Me(e,t.humidity_target,t.humidity_high_offset,!1);return L`
    ${He(e,t.humidity_target,`${t.label} humidity`,"%")}
    ${Re(e,t.humidity_medium_offset,`${t.label} humidity medium offset`,i,"%")}
    ${Re(e,t.humidity_high_offset,`${t.label} humidity high offset`,s,"%")}
  `}(e,t):K}
        `)}
      ${Re(e,t.mediumOffset,"Medium offset",s)}
      ${Re(e,t.highOffset,"High offset",r)}
    </div>
  `}const ze="room-climate-overlay-styles";class je{get isOpen(){return Boolean(this.root)}open(e,t){this._removeDom(),function(){if(document.getElementById(ze))return;const e=document.createElement("style");e.id=ze,e.textContent="\n  .rcc-overlay {\n    position: fixed;\n    inset: 0;\n    z-index: 2000;\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    background: rgba(0, 0, 0, 0.5);\n    padding: 16px;\n  }\n\n  .rcc-overlay-panel {\n    background: var(--card-background-color, #fff);\n    color: var(--primary-text-color, #212121);\n    border-radius: 12px;\n    width: min(920px, 95vw);\n    max-height: 90vh;\n    overflow: hidden;\n    display: flex;\n    flex-direction: column;\n    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);\n  }\n\n  .rcc-overlay-header {\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    padding: 16px 20px 8px;\n    font-size: 1.25rem;\n    font-weight: 500;\n  }\n\n  .rcc-overlay-close {\n    border: none;\n    background: transparent;\n    cursor: pointer;\n    color: inherit;\n    padding: 4px;\n    border-radius: 50%;\n    display: flex;\n  }\n\n  .rcc-overlay-close:hover {\n    background: var(--secondary-background-color, rgba(0, 0, 0, 0.08));\n  }\n\n  .rcc-overlay-body {\n    padding: 0 16px 16px;\n    overflow-y: auto;\n    max-height: calc(90vh - 56px);\n  }\n\n  .rcc-overlay-graph-host {\n    min-height: 400px;\n  }\n\n  .rcc-overlay-power-now {\n    padding: 8px 16px;\n    color: var(--secondary-text-color, #666);\n  }\n",document.head.appendChild(e)}(),this.onClose=t,this.root=document.createElement("div"),this.root.className="rcc-overlay",this.root.addEventListener("click",e=>{e.target===this.root&&this.close()});const i=document.createElement("div");i.className="rcc-overlay-panel";const s=document.createElement("div");s.className="rcc-overlay-header",s.textContent=e;const r=document.createElement("button");return r.className="rcc-overlay-close",r.setAttribute("aria-label","Close"),r.innerHTML='<ha-icon icon="mdi:close"></ha-icon>',r.addEventListener("click",()=>this.close()),s.appendChild(r),this.body=document.createElement("div"),this.body.className="rcc-overlay-body",i.appendChild(s),i.appendChild(this.body),this.root.appendChild(i),document.body.appendChild(this.root),this.body}close(){this._removeDom();const e=this.onClose;this.onClose=void 0,e?.()}_removeDom(){this.root&&(this.root.remove(),this.root=void 0,this.body=void 0)}}const Be=n`
  :host {
    display: block;
  }

  ha-card {
    overflow: hidden;
  }

  .header {
    text-align: center;
    padding: 16px 16px 8px;
    font-size: 2.25rem;
    font-weight: 700;
    line-height: 1.1;
  }

  .sensor-row {
    display: flex;
    gap: 8px;
    padding: 0 16px 8px;
  }

  .sensor-item {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 8px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
  }

  .sensor-value {
    font-size: 1.1rem;
    font-weight: 500;
  }

  .devices-section {
    border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
  }

  .device-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
  }

  .devices-section .device-row:first-child {
    border-top: none;
  }

  .device-toggles {
    flex-shrink: 0;
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 4px;
  }

  .toggle-spacer {
    flex-shrink: 0;
    width: 48px;
  }

  .temp-arrows {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 36px;
    flex-shrink: 0;
  }

  .temp-arrow-btn {
    width: 32px;
    height: 20px;
    padding: 0;
    --mdc-icon-size: 18px;
  }

  /* A value+arrows column (temp or humidity, UX-9): the target value sits above
     the arrow pair in a fixed line-height so rows never shift whether a row's
     humidity stack is present or replaced by a spacer (UX-6). */
  .target-stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 36px;
    flex-shrink: 0;
  }

  .target-stack-spacer {
    width: 36px;
    flex-shrink: 0;
  }

  .target-value {
    font-size: 0.7rem;
    line-height: 14px;
    color: var(--secondary-text-color);
    white-space: nowrap;
  }

  .device-info {
    flex: 1;
    min-width: 0;
    cursor: pointer;
  }

  .device-label {
    font-weight: 500;
  }

  .device-secondary {
    font-size: 0.85rem;
    color: var(--secondary-text-color);
  }

  .device-meta-sep {
    margin: 0 4px;
    color: var(--secondary-text-color);
  }

  .use-toggle {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 48px;
  }

  .use-label {
    font-size: 0.75rem;
    color: var(--secondary-text-color);
  }

  /* Use toggle disabled while the window is open (UX-26). pointer-events: none
     because ha-entity-toggle has no disabled prop; value stays displayed. */
  .rcc-suppressed {
    opacity: 0.5;
    pointer-events: none;
  }

  /* Window status banner shown above Manual Mode (UX-26).
     Layout/padding/border come from .device-row; only color varies. */
  .window-status-row {
    color: var(--secondary-text-color);
  }

  .window-status-row.window-status-open {
    color: var(--warning-color, var(--secondary-text-color));
  }

  .footer {
    display: flex;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
  }

  /* Shared button style for card footer and settings dialogs */
  .rcc-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 10px 8px;
    border: none;
    border-radius: 8px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    color: var(--primary-text-color);
    cursor: pointer;
    font: inherit;
  }

  .rcc-btn:hover:not(:disabled) {
    filter: brightness(1.04);
  }

  .rcc-btn:active:not(:disabled) {
    filter: brightness(0.96);
  }

  .rcc-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    filter: none;
  }

  .footer-btn {
    flex: 1;
  }

  .rcc-btn--block {
    width: 100%;
    flex-direction: row;
    font-weight: 500;
  }

  .footer-secondary {
    font-size: 0.7rem;
    color: var(--secondary-text-color);
  }

  ha-dialog {
    --dialog-content-padding: 0;
    --mdc-dialog-max-width: min(920px, 95vw);
  }

  .dialog-body {
    padding: 0 16px 16px;
    max-height: 75vh;
    overflow-y: auto;
  }

  .settings-section {
    margin-bottom: 12px;
    border-radius: var(--ha-card-border-radius, 12px);
    background: var(--card-background-color);
    overflow: hidden;
    box-shadow: var(
      --ha-card-box-shadow,
      0px 2px 1px -1px rgba(0, 0, 0, 0.2),
      0px 1px 1px 0px rgba(0, 0, 0, 0.14),
      0px 1px 3px 0px rgba(0, 0, 0, 0.12)
    );
  }

  .settings-section-title {
    padding: 12px 16px 4px;
    font-size: 1rem;
    font-weight: 500;
    color: var(--primary-text-color);
  }

  .settings-row,
  .settings-readout-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 16px;
    min-height: 48px;
    box-sizing: border-box;
  }

  .settings-readout-row {
    border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
  }

  .settings-row + .settings-row {
    border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
  }

  .settings-row-label-block {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .settings-row-label {
    color: var(--primary-text-color);
    font-size: 0.95rem;
  }

  .settings-computed {
    color: var(--secondary-text-color);
    font-size: 0.8rem;
  }

  .settings-readout-value {
    color: var(--primary-text-color);
    font-weight: 500;
  }

  .settings-row-control {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .settings-target-control {
    gap: 4px;
  }

  .settings-target-input {
    width: 4rem;
    text-align: right;
    font: inherit;
    color: inherit;
    background: var(--card-background-color);
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
    border-radius: 4px;
    padding: 4px 6px;
  }

  .settings-unit,
  .settings-offset-value {
    color: var(--secondary-text-color);
    font-size: 0.9rem;
    min-width: 2.5rem;
    text-align: right;
  }

  .settings-slider-control {
    min-width: 10rem;
  }

  .settings-slider {
    flex: 1;
    min-width: 6rem;
    accent-color: var(--primary-color, #03a9f4);
  }

  .dialog-graph-host {
    min-height: 400px;
  }

  .power-now {
    padding: 8px 16px;
    color: var(--secondary-text-color);
  }

  .config-error {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 16px;
    color: var(--error-color, #b00020);
  }

  /* UX-38: small, visually quiet inline Resume button on a row's status
     line; line-height 1 keeps the status line from growing (UX-6). */
  .resume-btn {
    margin-left: 6px;
    padding: 1px 6px;
    font: inherit;
    font-size: 0.75em;
    line-height: 1;
    color: var(--primary-color);
    background: transparent;
    border: 1px solid var(--divider-color, currentColor);
    border-radius: 4px;
    cursor: pointer;
    vertical-align: middle;
  }
`;function Le(e){return e.callWS({type:"btoddb_room_climate_controller/rooms/list"})}function Ge(e){return e.callWS({type:"btoddb_room_climate_controller/profiles/list"})}function Ke(e){if(e&&"object"==typeof e&&"message"in e){const t=e.message;if("string"==typeof t)return t.trim()}return""}let Ve=[],We=[],qe=!1,Xe=null;const Je=new Set;function Ze(e){return Je.add(e),()=>Je.delete(e)}async function Ye(e){return Xe||(Xe=(async()=>{try{const[t,i]=await Promise.all([Le(e),Ge(e)]);Ve=t.rooms??[],We=i.profiles??[],qe=!0,function(){for(const e of Je)e()}()}catch{}finally{Xe=null}})(),Xe)}function Qe(){return Ve}function et(e){return Ve.find(t=>t.key===e)}function tt(){return Ve.map(e=>({key:e.key,label:e.label,has_heating:e.has_heating,has_fan:e.has_fan,has_vent_fan:e.has_vent_fan}))}function it(e){const t=e.entities.presets??{},i=t.vent_fan,s={name:et(e.room)?.label??e.room,roomKey:e.room,has_heating:e.has_heating,has_fan:e.has_fan,has_vent_fan:et(e.room)?.has_vent_fan,useCooling:t.cooling?.use_entity??void 0,useHeating:t.heating?.use_entity??void 0,fanOverride:e.entities.fan_override??void 0,managedCooling:t.cooling?.device_managed_entity??void 0,managedHeating:t.heating?.device_managed_entity??void 0,cooling:t.cooling?.temp_entity??"",heating:t.heating?.temp_entity??void 0,fans:(e.entities.fan_presets??[]).map(e=>({slug:e.slug,label:e.label,use:e.use,temp:e.temp,reverse:e.reverse,reversible:e.reversible,useEntity:e.use_entity??"",tempEntity:e.temp_entity??"",reverseEntity:e.reverse_entity??"",humidity:e.humidity??null,humidityEntity:e.humidity_entity??""})),vent:i?{use:i.use,temp:i.temp,humidity:i.humidity??null,useEntity:i.use_entity??"",tempEntity:i.temp_entity??"",humidityEntity:i.humidity_entity??""}:void 0};return{profileId:e.id,name:e.name,enabled:e.entities.enabled??"",time:e.entities.time??"",roomKey:e.room,room:s}}function st(e){return We.filter(t=>t.room===e).map(it).sort((e,t)=>{const i=rt(e.profileId),s=rt(t.profileId);return i!==s?i.localeCompare(s):e.profileId.localeCompare(t.profileId,void 0,{numeric:!0})})}function rt(e){return We.find(t=>t.id===e)?.time??"99:99"}const ot={use:null,target:null,medium_offset:null,high_offset:null};function nt(e){return e.room?.trim()||e.profile_room_key?.trim()||void 0}function at(e){const t=nt(e);if(!t)return;const i=et(t);if(!i)return;const s=i.entities,r=e=>s.live[e]??ot,o=r("cooling"),n=r("heating"),a=r("vent_fan"),l=s.fan_offsets;return function(e={}){return{type:"custom:room-climate-control",room_name:"Room",temp_sensor:"",use_ac:"",use_heater:"",fans:[],manual_mode:"",target_cooling:"",cooling_medium_offset:"",cooling_high_offset:"",target_heating:"",heating_medium_offset:"",heating_high_offset:"",fan_medium_offset:"",fan_high_offset:"",use_vent_fan:"",target_vent_fan:"",vent_humidity_target:"",outdoor_sensor:fe,time_range:"",...e}}({type:"custom:room-climate-control",room:t,profile_room_key:t,room_name:i.label,temp_sensor:s.temperature??"",humidity_sensor:s.humidity??"",power_sensor:s.power??"",ac_entity:s.ac_entity??"",heater_entity:s.heater_entity??"",window_sensors:s.window_sensors??[],manual_mode:s.manual_mode??"",ac_fan_only_override:s.ac_fan_only_override??"",heater_fan_only_override:s.heater_fan_only_override??"",ac_device_managed:s.ac_device_managed??"",heater_device_managed:s.heater_device_managed??"",fans:(s.fans??[]).map(e=>({entity_id:e.entity_id,slug:e.slug,label:e.label,reversible:e.reversible??!1,use:e.use??"",target:e.target??"",reverse:e.reverse??"",humidity_target:e.humidity_target??"",humidity_medium_offset:e.humidity_medium_offset??"",humidity_high_offset:e.humidity_high_offset??"",override:e.override??""})),use_ac:o.use??"",target_cooling:o.target??"",cooling_medium_offset:o.medium_offset??"",cooling_high_offset:o.high_offset??"",use_heater:n.use??"",target_heating:n.target??"",heating_medium_offset:n.medium_offset??"",heating_high_offset:n.high_offset??"",fan_medium_offset:l?.medium_offset??"",fan_high_offset:l?.high_offset??"",vent_fan_entity:s.vent_fan_entity??"",vent_fan_override:s.vent_fan_override??"",ac_setpoint_hold:s.ac_setpoint_hold??"",heater_setpoint_hold:s.heater_setpoint_hold??"",resume_control:s.resume_control??"",use_vent_fan:a.use??"",target_vent_fan:a.target??"",vent_humidity_target:a.humidity_target??"",outdoor_sensor:e.outdoor_sensor??s.outdoor??fe,time_range:e.time_range??s.time_range??""})}let lt=class extends ae{constructor(){super(...arguments),this._settingsOpen=!1,this._graphDialog=null,this._graphOverlay=new je}setConfig(e){if(this._userConfig=e,!nt(e))return this._config=void 0,void(this._configError="Select a room in the card editor.");this._configError=void 0,this._resolveRoom()}_resolveRoom(){const e=at(this._userConfig);if(e)return this._config=e,void(this._configError=void 0);const t=nt(this._userConfig);Qe().length>0&&t&&!function(e){return Qe().some(t=>t.key===e)}(t)&&(this._config=void 0,this._configError=`Unknown room "${t}". Add it in the Room Climate integration.`)}getCardSize(){return 6}static getConfigElement(){return document.createElement("room-climate-control-editor")}static getStubConfig(){const e=Qe()[0]?.key;return{type:"custom:room-climate-control",room:e??""}}connectedCallback(){super.connectedCallback(),Ye(this.hass),this._unsubRooms??=Ze(()=>{this._resolveRoom(),this.requestUpdate()})}disconnectedCallback(){super.disconnectedCallback(),this._graphOverlay.close(),this._unsubRooms?.(),this._unsubRooms=void 0}updated(e){if(!(e.has("hass")&&this._graphDialog&&this.hass&&this._config))return;this._overlayGraphEl&&(this._overlayGraphEl.hass=this.hass),this._overlayPowerNowEl&&_e(this._config.power_sensor)&&(this._overlayPowerNowEl.textContent=ye(this.hass,this._config.power_sensor));const t=this._config.time_range||"",i=this.hass.states[t]?.state;i&&i!==this._lastGraphHours&&(this._lastGraphHours=i,this._mountGraphOverlay())}render(){if(!this.hass)return L``;if(this._configError)return L`
        <ha-card>
          <div class="config-error">
            <ha-icon icon="mdi:alert-circle"></ha-icon>
            <span>${this._configError}</span>
          </div>
        </ha-card>
      `;if(!this._config)return L`
        <ha-card>
          <div class="config-error">
            <ha-icon icon="mdi:progress-clock"></ha-icon>
            <span>Loading room…</span>
          </div>
        </ha-card>
      `;const e=this._config;return L`
      <ha-card>
        <div class="header">${e.room_name}</div>
        <div class="sensor-row">
          <div class="sensor-item">
            <span class="sensor-value">${ve(this.hass,e.temp_sensor)}</span>
          </div>
          ${_e(e.humidity_sensor)?L`
                <div class="sensor-item">
                  <span class="sensor-value"
                    >${ve(this.hass,e.humidity_sensor)}</span
                  >
                </div>
              `:K}
        </div>

        ${this._renderDevicesPanel(e)}

        <div class="footer">
          <button class="rcc-btn footer-btn" @click=${()=>this._openSettings()}>
            <ha-icon icon="mdi:cog"></ha-icon>
            <span>Settings</span>
          </button>
          <button
            class="rcc-btn footer-btn"
            ?disabled=${!_e(e.power_sensor)}
            @click=${()=>this._openGraphDialog("energy")}
          >
            <ha-icon icon="mdi:flash"></ha-icon>
            <span>Energy Use</span>
            <span class="footer-secondary"
              >${ye(this.hass,e.power_sensor)}</span
            >
          </button>
          <button class="rcc-btn footer-btn" @click=${()=>this._openGraphDialog("history")}>
            <ha-icon icon="mdi:chart-line"></ha-icon>
            <span>History</span>
          </button>
        </div>

        ${this._renderProfilesPanel(e)}
      </ha-card>
      ${this._settingsOpen?this._renderSettingsDialog():K}
    `}_renderProfilesPanel(e){const t=function(e){const t=e.profile_room_key?.trim();if(t)return t;const i=e.manual_mode?.trim();if(i){const e=Qe().find(e=>e.entities.manual_mode===i);if(e)return e.key}const s=e.manual_mode?.match(/^input_boolean\.([a-z0-9_]+)_climate_manual_mode$/);return s&&Qe().some(e=>e.key===s[1])?s[1]:void 0}(e);return t?L`
      <room-climate-profiles-panel
        .hass=${this.hass}
        .config=${e}
        .roomKey=${t}
      ></room-climate-profiles-panel>
    `:K}_ventFanLabel(e){return(_e(e.vent_fan_entity)?Te(this.hass,e.vent_fan_entity)?.attributes.friendly_name:void 0)||"Vent Fan"}_renderDevicesPanel(e){const t=[],i=(s=this.hass,(e.window_sensors??[]).some(e=>_e(e)&&"on"===s.states[e]?.state));var s;const r=e.fans.some(e=>_e(e.humidity_target))||_e(e.vent_fan_entity)&&_e(e.vent_humidity_target),o=[e.ac_device_managed,e.heater_device_managed].some(e=>_e(e)&&void 0!==Te(this.hass,e)),n=(e,t,i,s,r,o,n)=>L`
      <div class="target-stack">
        <span class="target-value">${e}${s}</span>
        <div class="temp-arrows">
          <button
            class="rcc-btn temp-arrow-btn"
            aria-label=${r}
            .disabled=${e>=i}
            @click=${()=>n(1)}
          >
            <ha-icon icon="mdi:menu-up"></ha-icon>
          </button>
          <button
            class="rcc-btn temp-arrow-btn"
            aria-label=${o}
            .disabled=${e<=t}
            @click=${()=>n(-1)}
          >
            <ha-icon icon="mdi:menu-down"></ha-icon>
          </button>
        </div>
      </div>
    `,a=i=>{const{label:s,targetDevice:a,deviceEntity:l,useToggle:d,targetHelper:c,highOffsetHelper:h,modeFn:p,fanOnlyOverrideToggle:u,deviceManagedToggle:f,suppressed:m=!1,humidityTargetHelper:g,humidityHighOffsetHelper:_,resume:v}=i;if(!_e(l)||!function(e,t){if(!_e(t))return!1;const i=e.states[t];return!!i&&"unavailable"!==i.state&&"unknown"!==i.state}(this.hass,l))return;const y=Te(this.hass,d);if(!y)return;const b=l,$=$e(this.hass,c),x="cooling"===a&&_e(e.heater_entity)?xe(this.hass,e.target_heating):"heating"===a&&_e(e.ac_entity)?xe(this.hass,e.target_cooling):void 0,{min:w,max:E}=function(e,t,i,s){const r={...t};return void 0!==s&&Number.isFinite(s)&&("cooling"===e||"fan"===e?r.max=Math.min(r.max,t.max-s):"heating"===e&&(r.min=Math.max(r.min,t.min+s))),void 0!==i&&Number.isFinite(i)?"cooling"===e?{...r,min:Math.max(r.min,i+1)}:"heating"===e?{...r,max:Math.min(r.max,i-1)}:r:r}(a,we(this.hass,c),x,h?xe(this.hass,h):void 0),A=p(this.hass,b),k=_e(u),C=k?Te(this.hass,u):void 0,S=_e(f)?Te(this.hass,f):void 0,N=_e(g);let O=K;if(N){const e=$e(this.hass,g,60),t=_?xe(this.hass,_):void 0,i=(P=we(this.hass,g),I=t,{min:P.min,max:Math.min(P.max,100-(I??0))}),r=t=>{const s=Math.min(i.max,Math.max(i.min,e+t));s!==e&&Se(this.hass,g,s)};O=n(e,i.min,i.max,"%",`Raise ${s} humidity target`,`Lower ${s} humidity target`,r)}var P,I;t.push(L`
        <div class="device-row">
          <div
            class="device-info"
            role="button"
            tabindex="0"
            @click=${()=>Pe(this,b)}
            @keydown=${e=>{"Enter"!==e.key&&" "!==e.key||(e.preventDefault(),Pe(this,b))}}
          >
            <div class="device-label">${s}</div>
            <div class="device-secondary">
              <span>${A}</span>
              ${v?.active&&v.buttonId?L`<button
                    class="resume-btn"
                    type="button"
                    title="Resume automatic control"
                    @click=${e=>{e.stopPropagation(),function(e,t){e.callService("button","press",{entity_id:t})}(this.hass,v.buttonId)}}
                    @keydown=${e=>{"Enter"!==e.key&&" "!==e.key||e.stopPropagation()}}
                  >
                    Resume
                  </button>`:K}
            </div>
          </div>
          <div class="device-toggles">
            ${r?N?O:L`<div class="target-stack-spacer" aria-hidden="true"></div>`:K}
            ${n($,w,E,"°F",`Raise ${s} target`,`Lower ${s} target`,e=>{const t=Math.min(E,Math.max(w,$+e));t!==$&&Se(this.hass,c,t)})}
            ${S?L`
                  <div class="use-toggle">
                    <span class="use-label">Dev Mgd</span>
                    <ha-entity-toggle
                      .hass=${this.hass}
                      .stateObj=${S}
                    ></ha-entity-toggle>
                  </div>
                `:o?L`<div class="toggle-spacer" aria-hidden="true"></div>`:K}
            ${k&&C?L`
                  <div class="use-toggle">
                    <span class="use-label">Fan Ovr</span>
                    <ha-entity-toggle
                      .hass=${this.hass}
                      .stateObj=${C}
                    ></ha-entity-toggle>
                  </div>
                `:L`<div class="toggle-spacer" aria-hidden="true"></div>`}
            <div class="use-toggle">
              <span class="use-label">Use</span>
              <div
                class=${m?"rcc-suppressed":""}
                aria-disabled=${m?"true":K}
                title=${m?"Disabled while the window is open":K}
              >
                <ha-entity-toggle .hass=${this.hass} .stateObj=${y}></ha-entity-toggle>
              </div>
            </div>
          </div>
        </div>
      `)},l=_e(e.ac_entity)&&_e(e.heater_entity)&&e.ac_entity===e.heater_entity;a({label:"Cooling",targetDevice:"cooling",deviceEntity:e.ac_entity,useToggle:e.use_ac,targetHelper:e.target_cooling,highOffsetHelper:e.cooling_high_offset,modeFn:(t,i)=>be(t,i,e.ac_setpoint_hold),fanOnlyOverrideToggle:e.ac_fan_only_override,deviceManagedToggle:e.ac_device_managed,suppressed:i,resume:{active:Ce(this.hass,e.ac_setpoint_hold),buttonId:e.resume_control??""}}),a({label:"Heating",targetDevice:"heating",deviceEntity:e.heater_entity,useToggle:e.use_heater,targetHelper:e.target_heating,highOffsetHelper:e.heating_high_offset,modeFn:(t,i)=>be(t,i,e.heater_setpoint_hold),deviceManagedToggle:l?void 0:e.heater_device_managed,fanOnlyOverrideToggle:l?void 0:e.heater_fan_only_override,suppressed:i,resume:{active:Ce(this.hass,e.heater_setpoint_hold),buttonId:e.resume_control??""}});for(const t of e.fans)a({label:t.label,targetDevice:"fan",deviceEntity:t.entity_id,useToggle:t.use,targetHelper:t.target,highOffsetHelper:e.fan_high_offset,modeFn:(e,i)=>Ae(e,i,t.reversible,t.override),humidityTargetHelper:t.humidity_target,humidityHighOffsetHelper:t.humidity_high_offset,resume:{active:Ce(this.hass,t.override),buttonId:e.resume_control??""}});if(_e(e.vent_fan_entity)&&a({label:this._ventFanLabel(e),targetDevice:"vent",deviceEntity:e.vent_fan_entity,useToggle:e.use_vent_fan,targetHelper:e.target_vent_fan,modeFn:(t,i)=>function(e,t,i){return Ee(e,function(e,t){const i=e.states[t];return i?"unavailable"===i.state||"unknown"===i.state?"Unavailable":"on"===i.state?"On":"Off":"Unavailable"}(e,t),i)}(t,i,e.vent_fan_override),humidityTargetHelper:e.vent_humidity_target,resume:{active:Ce(this.hass,e.vent_fan_override),buttonId:e.resume_control??""}}),0===t.length)return K;(e.window_sensors??[]).length>0&&t.unshift(L`
        <div class="device-row window-status-row ${i?"window-status-open":""}">
          <span>🪟</span>
          <span class="device-label"
            >${i?"A window is open":"Windows are closed"}</span
          >
        </div>
      `);const d=Te(this.hass,e.manual_mode);return d&&t.push(L`
        <div class="device-row manual-row">
          <div class="device-info">
            <div class="device-label">Manual Mode</div>
          </div>
          <div class="device-toggles">
            ${r?L`<div class="target-stack-spacer" aria-hidden="true"></div>`:K}
            <div class="target-stack-spacer" aria-hidden="true"></div>
            ${o?L`<div class="toggle-spacer" aria-hidden="true"></div>`:K}
            <div class="toggle-spacer" aria-hidden="true"></div>
            <div class="use-toggle">
              <span class="use-label">Use</span>
              <ha-entity-toggle .hass=${this.hass} .stateObj=${d}></ha-entity-toggle>
            </div>
          </div>
        </div>
      `),L`<div class="devices-section">${t}</div>`}_renderSettingsDialog(){if(!this._config)return K;const e=function(e){const t=[];return _e(e.ac_entity)&&t.push({title:"Cooling",target:e.target_cooling,mediumOffset:e.cooling_medium_offset,highOffset:e.cooling_high_offset}),_e(e.heater_entity)&&t.push({title:"Heating",target:e.target_heating,mediumOffset:e.heating_medium_offset,highOffset:e.heating_high_offset,subtractOffsets:!0}),t}(this._config),t=0===(i=this._config).fans.length?null:{fans:i.fans,mediumOffset:i.fan_medium_offset,highOffset:i.fan_high_offset};var i;const s=function(e){return _e(e.vent_fan_entity)?{target:e.target_vent_fan,humidityTarget:e.vent_humidity_target}:null}(this._config);return L`
      <ha-dialog
        open
        .heading=${`${this._config.room_name} · Settings`}
        @closed=${this._closeSettings}
        hideActions
      >
        <div class="dialog-body">
          ${function(e,t){const i=[];return _e(t.temp_sensor)&&i.push(L`
      <div class="settings-readout-row">
        <span class="settings-row-label">Temperature</span>
        <span class="settings-readout-value"
          >${ve(e,t.temp_sensor)}</span
        >
      </div>
    `),_e(t.humidity_sensor)&&i.push(L`
      <div class="settings-readout-row">
        <span class="settings-row-label">Humidity</span>
        <span class="settings-readout-value"
          >${ve(e,t.humidity_sensor)}</span
        >
      </div>
    `),0===i.length?K:L`
    <div class="settings-section">
      <div class="settings-section-title">Room</div>
      ${i}
    </div>
  `}(this.hass,this._config)}
          ${e.map(e=>function(e,t){const i=Boolean(t.subtractOffsets),s=Me(e,t.target,t.mediumOffset,i),r=Me(e,t.target,t.highOffset,i);return L`
    <div class="settings-section">
      <div class="settings-section-title">${t.title}</div>
      ${He(e,t.target,"Target")}
      ${Re(e,t.mediumOffset,"Medium offset",s)}
      ${Re(e,t.highOffset,"High offset",r)}
      ${De(e,t.reverseToggle)}
    </div>
  `}(this.hass,e))}
          ${t?Ue(this.hass,t):K}
          ${s?(r=this.hass,o=s,L`
    <div class="settings-section">
      <div class="settings-section-title">Vent Fan</div>
      ${He(r,o.target,"Target")}
      ${_e(o.humidityTarget)?He(r,o.humidityTarget,"Humidity target","%"):K}
    </div>
  `):K}
        </div>
      </ha-dialog>
    `;var r,o}_openSettings(){this._closeGraphDialog(),this._settingsOpen=!0}_closeSettings(){this._settingsOpen=!1}_openGraphDialog(e){this._config&&(this._closeSettings(),this._graphDialog=e,this._lastGraphHours=this.hass.states[this._config.time_range||""]?.state,this._mountGraphOverlay())}_closeGraphDialog(){this._graphOverlay.isOpen?this._graphOverlay.close():this._clearGraphDialogState()}_clearGraphDialogState(){this._graphDialog=null,this._lastGraphHours=void 0,this._overlayGraphEl=void 0,this._overlayPowerNowEl=void 0}async _mountGraphOverlay(){if(!this._graphDialog||!this.hass||!this._config)return;const e=this._config,t={energy:`${e.room_name} · Energy Use`,history:`${e.room_name} · History`},i=this._graphOverlay.open(t[this._graphDialog],()=>{this._clearGraphDialogState()});i.innerHTML="",this._overlayGraphEl=void 0,this._overlayPowerNowEl=void 0;const s=e.time_range||"",r=parseInt(this.hass.states[s]?.state||"24",10)||24;if(s){const e=await async function(e,t){if(!window.loadCardHelpers)return null;const i=await window.loadCardHelpers(),s=await i.createCardElement(t);return s&&(s.hass=e),s}(this.hass,function(e){return{type:"entities",entities:[{entity:e,name:"Time range (hours)"}]}}(s));e&&i.appendChild(e)}if("energy"===this._graphDialog){if(_e(e.power_sensor)){const t=document.createElement("div");t.className="rcc-overlay-power-now",t.textContent=ye(this.hass,e.power_sensor),i.appendChild(t),this._overlayPowerNowEl=t}const t=document.createElement("div");t.className="rcc-overlay-graph-host",i.appendChild(t);const o=await Ie(this.hass,function(e,t){return{type:"custom:plotly-graph",hours_to_show:t,refresh_interval:60,config:{displayModeBar:!1,scrollZoom:!1},entities:[{entity:e.power_sensor,filters:["force_numeric"],name:"$ex 'Power: ' + (ys.at(-1) != null ? Math.round(ys.at(-1)) + ' W' : '—')",hovertemplate:"%{x|%H:%M}: %{y:.0f} W<extra></extra>",line:{color:"rgb(255,165,0)",width:2}}],layout:{dragmode:!1,height:400,legend:{orientation:"h",yanchor:"bottom",y:1.02,xanchor:"center",x:.5},margin:{t:40,r:20},yaxis:{title:"Watts",showgrid:!1,zeroline:!1,rangemode:"tozero",fixedrange:!0},xaxis:{showgrid:!1,fixedrange:!0}}}}(e,r));return o?(t.appendChild(o),this._overlayGraphEl=o):t.textContent="Unable to load energy graph (plotly-graph unavailable).",void(this._lastGraphHours=this.hass.states[s]?.state)}const o=document.createElement("div");o.className="rcc-overlay-graph-host",i.appendChild(o);const n=await Ie(this.hass,function(e,t,i){const s=e.outdoor_sensor||fe,r=e.humidity_sensor?.trim()?e.humidity_sensor:null,o=[{entity:e.temp_sensor,filters:["force_numeric",{fn:"({ xs, ys, vars }) => {\n            vars._roomTempVals = ys.map(Number).filter((n) => !isNaN(n));\n            return { xs, ys };\n          }"}],name:"$ex 'Room: ' + (ys.at(-1) != null ? ys.at(-1).toFixed(1) + ' °F' : '—')",hovertemplate:"%{x|%H:%M}: %{y:.1f} °F<extra></extra>",yaxis:"y",line:{color:"rgb(255,165,0)",width:2}}];r&&o.push({entity:r,filters:["force_numeric",{fn:"({ xs, ys, vars }) => {\n            vars._humidityVals = ys.map(Number).filter((n) => !isNaN(n));\n            return { xs, ys };\n          }"}],name:"$ex 'Humidity: ' + (ys.at(-1) != null ? ys.at(-1).toFixed(0) + ' %' : '—')",hovertemplate:"%{x|%H:%M}: %{y:.0f} %<extra></extra>",yaxis:"y",line:{color:"rgb(0,190,230)",width:2,dash:"dot"}}),o.push({entity:s,filters:["force_numeric",{fn:"({ xs, ys, vars }) => {\n            const outdoor = ys.map(Number).filter((n) => !isNaN(n));\n            const all = [\n              ...(vars._roomTempVals || []),\n              ...(vars._humidityVals || []),\n              ...outdoor,\n            ];\n            if (all.length) {\n              const dmin = Math.min(...all);\n              const dmax = Math.max(...all);\n              vars.tempYRange = [Math.min(20, dmin) - 1, Math.max(100, dmax) + 1];\n            } else {\n              vars.tempYRange = [20, 100];\n            }\n            return { xs, ys };\n          }"}],name:"$ex 'Outdoor: ' + (ys.at(-1) != null ? ys.at(-1).toFixed(1) + ' °F' : '—')",hovertemplate:"%{x|%H:%M}: %{y:.1f} °F<extra></extra>",yaxis:"y",line:{color:"rgb(100,180,255)",width:2}});const n=ge(e.ac_entity,"Cooling","rgb(30,144,255)","cooling"),a=ge(e.heater_entity,"Heating","rgb(220,60,60)","heating");if(n&&o.push(n),a&&o.push(a),e.fans.forEach((e,t)=>{const i=ge(e.entity_id,e.label,me[t%me.length],"fan");i&&o.push(i)}),e.vent_fan_entity?.trim()){const t=ge(e.vent_fan_entity,i??"Vent Fan",me[e.fans.length%me.length],"fan");t&&o.push(t)}return{type:"custom:plotly-graph",hours_to_show:t,refresh_interval:60,config:{displayModeBar:!1,scrollZoom:!1},entities:o,layout:{dragmode:!1,height:400,legend:{orientation:"h",yanchor:"bottom",y:1.02,xanchor:"center",x:.5},margin:{t:0,r:60},yaxis:{title:r?"°F / %":"°F",showgrid:!1,zeroline:!1,range:"$ex vars.tempYRange || [20, 100]",autorange:!1,fixedrange:!0},yaxis2:{title:"State",showgrid:!1,zeroline:!1,overlaying:"y",side:"right",range:[0,1.2],autorange:!1,fixedrange:!0,tickvals:[0,1],ticktext:["Off","On"]},xaxis:{showgrid:!1,fixedrange:!0}}}}(e,r,this._ventFanLabel(e)));n?(o.appendChild(n),this._overlayGraphEl=n):o.textContent="Unable to load history graph (plotly-graph unavailable).",this._lastGraphHours=this.hass.states[s]?.state}static get styles(){return Be}};e([pe({attribute:!1})],lt.prototype,"hass",void 0),e([ue()],lt.prototype,"_config",void 0),e([ue()],lt.prototype,"_configError",void 0),e([ue()],lt.prototype,"_settingsOpen",void 0),e([ue()],lt.prototype,"_graphDialog",void 0),lt=e([de("room-climate-control")],lt);const dt={room:"Room",outdoor_sensor:"Outdoor temperature sensor",time_range:"Graph time-range helper"},ct=["outdoor_sensor","time_range"],ht=[{name:"outdoor_sensor",selector:{entity:{filter:[{domain:"sensor",device_class:"temperature"}]}}},{name:"time_range",selector:{entity:{filter:[{domain:"select"},{domain:"input_select"}]}}}];let pt=class extends ae{constructor(){super(...arguments),this._schemaKey="",this._computeLabel=e=>dt[e.name]||e.name}setConfig(e){this._config={...e,type:"custom:room-climate-control"}}connectedCallback(){super.connectedCallback(),this.hass&&Ye(this.hass),this._unsub??=Ze(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this._unsub?.(),this._unsub=void 0}_getSchema(e){const t=e.map(e=>e.key).join(",");return this._schema&&t===this._schemaKey||(this._schema=function(e){return[{name:"room",required:!0,selector:{select:{mode:"dropdown",options:e.map(e=>({value:e.key,label:e.label}))}}},...ht]}(e),this._schemaKey=t),this._schema}render(){if(!this.hass||!this._config)return L``;const e=tt(),t=et(this._config.room??"")?.entities,i=function(e,t={}){return{room:e.room??"",outdoor_sensor:e.outdoor_sensor??t.outdoor_sensor??"",time_range:e.time_range??t.time_range??""}}(this._config,{outdoor_sensor:t?.outdoor,time_range:t?.time_range});return L`
      ${0===e.length?L`<div class="hint">
            No Room Climate rooms found. Add a room in Settings → Devices &
            Services → Room Climate first.
          </div>`:L`<div class="hint">
            Pick a room; the card reads its sensors, devices, and helpers from
            the Room Climate integration automatically.
          </div>`}
      <ha-form
        .hass=${this.hass}
        .data=${i}
        .schema=${this._getSchema(e)}
        .computeLabel=${this._computeLabel}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `}_valueChanged(e){e.stopPropagation();const t=e.detail.value,i={...this._config,...t,type:"custom:room-climate-control"},s=i;for(const e of ct){const t=s[e];(null==t||""===t||"object"==typeof t&&0===Object.keys(t).length)&&delete s[e]}var r,o;this._config=i,r=this,o=this._config,r.dispatchEvent(new CustomEvent("config-changed",{bubbles:!0,composed:!0,detail:{config:o}}))}static get styles(){return n`
      :host {
        display: block;
        padding: 16px;
      }
      .hint {
        margin-bottom: 12px;
        color: var(--secondary-text-color);
        font-size: 0.9em;
      }
    `}};e([pe({attribute:!1})],pt.prototype,"hass",void 0),e([ue()],pt.prototype,"_config",void 0),pt=e([de("room-climate-control-editor")],pt);
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ut=2;let ft=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,i){this._$Ct=e,this._$AM=t,this._$Ci=i}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const{I:mt}=re,gt=e=>e,_t=()=>document.createComment(""),vt=(e,t,i)=>{const s=e._$AA.parentNode,r=void 0===t?e._$AB:t._$AA;if(void 0===i){const t=s.insertBefore(_t(),r),o=s.insertBefore(_t(),r);i=new mt(t,o,e,e.options)}else{const t=i._$AB.nextSibling,o=i._$AM,n=o!==e;if(n){let t;i._$AQ?.(e),i._$AM=e,void 0!==i._$AP&&(t=e._$AU)!==o._$AU&&i._$AP(t)}if(t!==r||n){let e=i._$AA;for(;e!==t;){const t=gt(e).nextSibling;gt(s).insertBefore(e,r),e=t}}}return i},yt=(e,t,i=e)=>(e._$AI(t,i),e),bt={},$t=(e,t=bt)=>e._$AH=t,xt=e=>{e._$AR(),e._$AA.remove()},wt=(e,t,i)=>{const s=new Map;for(let r=t;r<=i;r++)s.set(e[r],r);return s},Et=(e=>(...t)=>({_$litDirective$:e,values:t}))(class extends ft{constructor(e){if(super(e),e.type!==ut)throw Error("repeat() can only be used in text expressions")}dt(e,t,i){let s;void 0===i?i=t:void 0!==t&&(s=t);const r=[],o=[];let n=0;for(const t of e)r[n]=s?s(t,n):n,o[n]=i(t,n),n++;return{values:o,keys:r}}render(e,t,i){return this.dt(e,t,i).values}update(e,[t,i,s]){const r=(e=>e._$AH)(e),{values:o,keys:n}=this.dt(t,i,s);if(!Array.isArray(r))return this.ut=n,o;const a=this.ut??=[],l=[];let d,c,h=0,p=r.length-1,u=0,f=o.length-1;for(;h<=p&&u<=f;)if(null===r[h])h++;else if(null===r[p])p--;else if(a[h]===n[u])l[u]=yt(r[h],o[u]),h++,u++;else if(a[p]===n[f])l[f]=yt(r[p],o[f]),p--,f--;else if(a[h]===n[f])l[f]=yt(r[h],o[f]),vt(e,l[f+1],r[h]),h++,f--;else if(a[p]===n[u])l[u]=yt(r[p],o[u]),vt(e,r[h],r[p]),p--,u++;else if(void 0===d&&(d=wt(n,u,f),c=wt(a,h,p)),d.has(a[h]))if(d.has(a[p])){const t=c.get(n[u]),i=void 0!==t?r[t]:null;if(null===i){const t=vt(e,r[h]);yt(t,o[u]),l[u]=t}else l[u]=yt(i,o[u]),vt(e,r[h],i),r[t]=null;u++}else xt(r[p]),p--;else xt(r[h]),h++;for(;u<=f;){const t=vt(e,l[f+1]);yt(t,o[u]),l[u++]=t}for(;h<=p;){const e=r[h++];null!==e&&xt(e)}return this.ut=n,$t(e,l),G}}),At="daily-routine-climate-temps";
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */let kt=null;function Ct(e,t){if(!_e(t))return;const i=parseFloat(e.states[t]?.state??"");return Number.isNaN(i)?void 0:Math.round(i)}function St(e,t){if(!_e(t))return;const i=e.states[t]?.state;return"on"===i||"off"!==i&&void 0}function Nt(e){if(void 0!==e)return"number"==typeof e?{temp:e}:e}function Ot(e,t){const i={};for(const s of t){const t={},r=Ct(e,s.cooling),o=St(e,s.useCooling),n=St(e,s.managedCooling);if(void 0===r&&void 0===o&&void 0===n||(t.cooling={temp:r,use:o},void 0!==n&&(t.cooling.deviceManaged=n)),!1!==s.has_heating){const i=Ct(e,s.heating),r=St(e,s.useHeating),o=St(e,s.managedHeating);void 0===i&&void 0===r&&void 0===o||(t.heating={temp:i,use:r},void 0!==o&&(t.heating.deviceManaged=o))}if(!1!==s.has_fan&&s.fans.length>0){const i=[];for(const t of s.fans){const s=Ct(e,t.tempEntity),r=St(e,t.useEntity),o=t.reversible?St(e,t.reverseEntity):void 0,n=Ct(e,t.humidityEntity);if(void 0===s&&void 0===r&&void 0===o&&void 0===n)continue;const a={slug:t.slug,label:t.label};void 0!==r&&(a.use=r),void 0!==s&&(a.temp=s),void 0!==o&&(a.reverse=o),void 0!==n&&(a.humidity=n),i.push(a)}i.length&&(t.fans=i)}if(s.vent){const i=Ct(e,s.vent.tempEntity),r=St(e,s.vent.useEntity),o=Ct(e,s.vent.humidityEntity);if(void 0!==i||void 0!==r||void 0!==o){const e={};void 0!==r&&(e.use=r),void 0!==i&&(e.temp=i),void 0!==o&&(e.humidity=o),t.vent=e}}const a=St(e,s.fanOverride);void 0!==a&&(t.fanOverride=a),i[s.name]=t}return{version:3,type:At,rooms:i}}function Pt(e,t,i,s){if(!e.vent||!t.vent)return 0;let r=0;const{vent:o}=e,n=t.vent;return void 0!==n.use&&_e(o.useEntity)&&(s(o.useEntity,n.use),r++),void 0!==n.temp&&_e(o.tempEntity)&&(i(o.tempEntity,n.temp),r++),void 0!==n.humidity&&_e(o.humidityEntity)&&(i(o.humidityEntity,n.humidity),r++),r}function It(e,t,i,s){if(!1===e.has_fan||0===e.fans.length)return 0;let r=0;if(Array.isArray(t.fans)){const o=new Map(t.fans.map(e=>[e.slug,e]));for(const t of e.fans){const e=o.get(t.slug);e&&(void 0!==e.use&&_e(t.useEntity)&&(s(t.useEntity,e.use),r++),void 0!==e.temp&&_e(t.tempEntity)&&(i(t.tempEntity,e.temp),r++),void 0!==e.reverse&&t.reversible&&_e(t.reverseEntity)&&(s(t.reverseEntity,e.reverse),r++),void 0!==e.humidity&&_e(t.humidityEntity)&&(i(t.humidityEntity,e.humidity),r++))}return r}const o=Nt(t.fan);for(const n of e.fans)void 0!==o?.use&&_e(n.useEntity)&&(s(n.useEntity,o.use),r++),void 0!==o?.temp&&_e(n.tempEntity)&&(i(n.tempEntity,o.temp),r++),void 0!==t.fanReverse&&n.reversible&&_e(n.reverseEntity)&&(s(n.reverseEntity,t.fanReverse),r++);return r}async function Tt(e){const t=JSON.stringify(e);if(kt=t,navigator.clipboard?.writeText)try{await navigator.clipboard.writeText(t)}catch{}}class Ft{constructor(e){this._feedback={},this._timers={},this._onChange=e}get(e){return this._feedback[e]}flash(e,t,i=2e3){void 0!==this._timers[e]&&window.clearTimeout(this._timers[e]),this._feedback={...this._feedback,[e]:t},this._onChange(),this._timers[e]=window.setTimeout(()=>{const t={...this._feedback};delete t[e],this._feedback=t,delete this._timers[e],this._onChange()},i)}dispose(){for(const e of Object.values(this._timers))window.clearTimeout(e);this._timers={},this._feedback={}}}function Mt(e,t){return st(t)}function Ht(e,t){return e}function Rt(e){return Boolean(e&&e.trim())}function Dt(e){const t=e.room,i=t.fans.some(e=>Rt(e.tempEntity)||Rt(e.useEntity));return Rt(e.enabled)&&Rt(e.time)&&(Rt(t.cooling)||Rt(t.useCooling)||Rt(t.heating)||i)}async function Ut(e,t,i){const s=function(e,t){const i=et(t);if(i)return{name:i.label,roomKey:t,has_heating:i.has_heating,has_fan:i.has_fan,useCooling:e.use_ac,useHeating:i.has_heating?e.use_heater:void 0,fanOverride:e.ac_fan_only_override,managedCooling:e.ac_device_managed,managedHeating:i.has_heating?e.heater_device_managed:void 0,cooling:e.target_cooling,heating:i.has_heating?e.target_heating:void 0,fans:e.fans.map(e=>({slug:e.slug,label:e.label,use:!1,temp:null,reverse:!1,reversible:e.reversible,useEntity:e.use,tempEntity:e.target,reverseEntity:e.reversible?e.reverse:"",humidity:null,humidityEntity:e.humidity_target})),vent:_e(e.vent_fan_entity)?{use:!1,temp:null,humidity:null,useEntity:e.use_vent_fan,tempEntity:e.target_vent_fan,humidityEntity:e.vent_humidity_target}:void 0}}(t,i);if(!s)return!1;const r=Ot(e,[s]);return await Tt(r),!0}function zt(e){const t=e.split(":");return t.length>=2?`${t[0].padStart(2,"0")}:${t[1].padStart(2,"0")}`:e}function jt(e,t,i,s){const r=zt(s);for(const s of Mt(0,t)){if(s.profileId===i)continue;const t=Ne(e.states[s.time]?.state);if(t&&t===r)return s}}function Bt(e){const t=(e%1440+1440)%1440,i=Math.floor(t/60),s=t%60;return`${String(i).padStart(2,"0")}:${String(s).padStart(2,"0")}`}function Lt(e,t){const i=function(e,t){const i=new Set;for(const s of Mt(0,t)){const t=Ne(e.states[s.time]?.state);t&&i.add(zt(t))}return i}(e,t),s=new Date,r=60*s.getHours()+s.getMinutes();let o=15*Math.floor(r/15)+15;o<=r&&(o+=15);for(let e=0;e<96;e++){const e=Bt(o);if(!i.has(e))return e;o+=15}return Bt(o)}const Gt=n`
  :host {
    display: block;
  }

  .rcc-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 10px 8px;
    border: none;
    border-radius: 8px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    color: var(--primary-text-color);
    cursor: pointer;
    font: inherit;
  }

  .rcc-btn:hover:not(:disabled) {
    filter: brightness(1.04);
  }

  .rcc-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .profiles-section {
    border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
  }

  .profiles-section-summary {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 16px;
    cursor: pointer;
    list-style: none;
    font-weight: 700;
    font-size: 1.4rem;
    line-height: 1.2;
  }

  .profiles-section-summary::-webkit-details-marker {
    display: none;
  }

  .profiles-count {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--secondary-text-color);
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.06));
  }

  .profile-chevron {
    margin-left: auto;
    color: var(--secondary-text-color);
    transition: transform 0.15s ease;
  }

  details[open] > summary .profile-chevron {
    transform: rotate(180deg);
  }

  .profiles-section-body {
    padding: 0 16px 12px;
  }

  .profiles-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }

  .profiles-loading-hint {
    font-size: 0.85rem;
    color: var(--warning-color, #ff9800);
    padding: 4px 0 8px;
  }

  .profile-add-error {
    flex: 1 1 100%;
    font-size: 0.85rem;
    color: var(--error-color, #f44336);
    padding: 4px 0;
  }

  .profile-action-btn.success {
    background: var(--success-color, #4caf50);
    color: var(--text-primary-color, #fff);
  }

  .profile-action-btn.error {
    background: var(--error-color, #f44336);
    color: var(--text-primary-color, #fff);
  }

  .profile-time-input.conflict,
  .profile-name-input.field-error {
    border-color: var(--error-color, #f44336);
  }

  .profile-time.duplicate {
    color: var(--error-color, #f44336);
  }

  .profile-item {
    border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
  }

  .profile-item-summary {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 0;
    cursor: pointer;
    list-style: none;
    font-size: 1.1rem;
    line-height: 1.25;
  }

  .profile-item-summary::-webkit-details-marker {
    display: none;
  }

  .profile-time {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    width: 5rem;
    flex-shrink: 0;
    text-align: right;
  }

  .profile-short-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .profile-item-body {
    padding: 0 32px 12px;
  }

  .profile-name-row {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    margin-bottom: 8px;
  }

  .profile-name-field {
    display: block;
    flex: 1;
    margin-bottom: 0;
  }

  .profile-name-field .profile-name-input {
    width: 100%;
    max-width: 20rem;
    box-sizing: border-box;
  }

  .profile-schedule {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: flex-end;
    margin-bottom: 8px;
  }

  .profile-field-label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.8rem;
    color: var(--secondary-text-color);
  }

  .profile-name-input,
  .profile-time-input {
    font: inherit;
    padding: 6px 8px;
    border-radius: 6px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
    background: var(--card-background-color);
    color: var(--primary-text-color);
  }

  .profile-add-name {
    flex: 1;
    min-width: 140px;
  }

  .profile-add-time {
    flex-shrink: 0;
  }

  .profile-enable {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .profile-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
    justify-content: center;
  }

  .profile-action-btn {
    flex-direction: row;
    padding: 6px 10px;
    font-size: 0.85rem;
    gap: 4px;
    min-width: 6.25rem;
    box-sizing: border-box;
    justify-content: center;
  }

  .profile-action-btn > span {
    min-width: 3.25rem;
    text-align: center;
  }

  .profile-action-btn.primary {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }

  .profile-action-btn.danger {
    color: var(--error-color, #f44336);
  }

  .profile-device-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
  }

  .profile-device-label {
    width: 4.5rem;
    flex-shrink: 0;
    font-size: 0.9rem;
  }

  .profile-device-temp {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .profile-device-toggles {
    flex-shrink: 0;
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 8px;
  }

  /* Fixed width (also used empty, as a spacer) so every row's toggle columns
     line up and the centered temp inputs align vertically (UX-21). */
  .profile-use {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 48px;
    flex-shrink: 0;
  }

  .profile-use-label {
    font-size: 0.7rem;
    color: var(--secondary-text-color);
  }

  .profile-temp {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .profile-temp-input {
    width: 3.5rem;
    text-align: right;
    font: inherit;
    padding: 4px 6px;
    border-radius: 4px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
    background: var(--card-background-color);
    color: var(--primary-text-color);
  }

  .profile-temp-unit {
    font-size: 0.85rem;
    color: var(--secondary-text-color);
  }

  .profile-hint {
    font-size: 0.85rem;
    color: var(--secondary-text-color);
    padding: 8px 0;
  }
`;let Kt=class extends ae{constructor(){super(...arguments),this._profilesOpen=!1,this._busy=!1,this._newProfileName="",this._newProfileTime="06:00",this._showAddForm=!1,this._addError="",this._actionError={},this._renameDrafts={},this._feedbackVersion=0,this._fieldFeedback={},this._openProfileIds=new Set,this._focusAddName=!1,this._pasteRoomSettingsOnCreate=!1,this._buttonFeedback=new Ft(()=>{this._feedbackVersion+=1})}connectedCallback(){super.connectedCallback(),this._unsubStore=Ze(()=>this.requestUpdate()),Ye(this.hass)}disconnectedCallback(){super.disconnectedCallback(),this._unsubStore?.(),this._unsubStore=void 0,this._buttonFeedback.dispose()}_routines(){return st(this.roomKey)}_flashField(e,t){this._fieldFeedback={...this._fieldFeedback,[e]:t},window.setTimeout(()=>{if(this._fieldFeedback[e]!==t)return;const i={...this._fieldFeedback};delete i[e],this._fieldFeedback=i},2e3)}_btnFeedback(e){return this._feedbackVersion,this._buttonFeedback.get(e)}updated(e){if(super.updated(e),this._focusAddName&&this.shadowRoot&&(this._focusAddName=!1,requestAnimationFrame(()=>{const e=this.shadowRoot?.querySelector(".profile-add-name");e?.focus()})),!this._focusTarget||!this.shadowRoot)return;const{profileId:t,selector:i}=this._focusTarget,s=new Set(this._openProfileIds);s.add(t),this._openProfileIds=s,requestAnimationFrame(()=>{const e=this.shadowRoot?.querySelector(i);e?.focus(),this._focusTarget=void 0})}_renderActionButton(e,t,i,s,r={}){const o=this._btnFeedback(e),n="success"===o?"mdi:check":"error"===o?"mdi:alert-circle-outline":i;return L`
      <button
        type="button"
        class="rcc-btn profile-action-btn ${r.primary?"primary":""} ${r.danger?"danger":""} ${o??""}"
        ?disabled=${this._busy}
        @click=${()=>{s()}}
      >
        <ha-icon icon=${n}></ha-icon>
        <span>${t}</span>
      </button>
    `}_renderPresetNumberInput(e,t,i){const s=Number(t.attributes.min??0),r=Number(t.attributes.max??100),o=Number(t.attributes.step??1),n=parseFloat(t.state),a=Number.isNaN(n)?"":String(Math.round(n));return L`
      <div class="profile-temp">
        <input
          type="number"
          class="profile-temp-input"
          min=${s}
          max=${r}
          step=${o}
          .value=${a}
          @change=${t=>{const i=parseFloat(t.target.value);Number.isNaN(i)||Se(this.hass,e,i)}}
        />
        <span class="profile-temp-unit">${i}</span>
      </div>
    `}_renderToggleSlot(e,t,i){if(!i)return K;const s=_e(t)?Te(this.hass,t):void 0;return s?L`
      <div class="profile-use">
        <span class="profile-use-label">${e}</span>
        <ha-entity-toggle .hass=${this.hass} .stateObj=${s}></ha-entity-toggle>
      </div>
    `:L`<div class="profile-use" aria-hidden="true"></div>`}_renderDeviceRow(e,t,i,s,r={},o){const n=e=>_e(e)&&void 0!==Te(this.hass,e),a=_e(i)?Te(this.hass,i):void 0,l=_e(o)?Te(this.hass,o):void 0;return a||l||n(t)||n(r.managed)||n(r.extra?.entityId)?L`
      <div class="profile-device-row">
        <span class="profile-device-label">${e}</span>
        <div class="profile-device-temp">
          ${a?this._renderPresetNumberInput(i,a,"°F"):K}
          ${l?this._renderPresetNumberInput(o,l,"%"):K}
        </div>
        <div class="profile-device-toggles">
          ${this._renderToggleSlot("Dev Mgd",r.managed,s.managed)}
          ${this._renderToggleSlot(r.extra?.label??"",r.extra?.entityId,s.extra)}
          ${this._renderToggleSlot("Use",t,!0)}
        </div>
      </div>
    `:K}_renderRoom(e){if(!e.roomKey)return L`<div class="profile-hint">Preset entities loading… refresh in a moment.</div>`;const t=e=>_e(e)&&void 0!==Te(this.hass,e),i={managed:t(e.managedCooling)||t(e.managedHeating),extra:t(e.fanOverride)||e.fans.some(e=>e.reversible&&t(e.reverseEntity))};return L`
      <div class="profile-room-block">
        ${this._renderDeviceRow("Cooling",e.useCooling,e.cooling,i,{managed:e.managedCooling,extra:{label:"Fan Ovr",entityId:e.fanOverride}})}
        ${!1!==e.has_heating?this._renderDeviceRow("Heating",e.useHeating,e.heating,i,{managed:e.managedHeating}):K}
        ${e.fans.map(e=>this._renderDeviceRow(e.label,e.useEntity,e.tempEntity,i,e.reversible?{extra:{label:"Reverse",entityId:e.reverseEntity}}:{},e.humidityEntity))}
        ${e.vent?this._renderDeviceRow("Vent Fan",e.vent.useEntity,e.vent.tempEntity,i,{},e.vent.humidityEntity):K}
      </div>
    `}async _copyProfile(e){const t=`copy-${e.profileId}`;this._clearActionError(e.profileId);try{const i=Ot(this.hass,[e.room]);await Tt(i),this._buttonFeedback.flash(t,"success",1500)}catch(i){this._surfaceActionError(e.profileId,i,"copy the profile"),this._buttonFeedback.flash(t,"error")}}async _pasteRoutine(e){const t=`paste-${e.profileId}`;this._clearActionError(e.profileId);const i=await async function(){if(navigator.clipboard?.readText)try{const e=await navigator.clipboard.readText();if(e?.trim())return kt=e,e}catch{}return kt}();if(!i)return this._setActionError(e.profileId,"Nothing to paste — copy a profile first."),void this._buttonFeedback.flash(t,"error");const s=function(e){try{const t=JSON.parse(e);if((1===t?.version||2===t?.version||3===t?.version)&&t?.type===At&&t.rooms&&"object"==typeof t.rooms)return t}catch{}return null}(i);if(!s)return this._setActionError(e.profileId,"The clipboard doesn't contain profile settings."),void this._buttonFeedback.flash(t,"error");const r=function(e,t,i,s,r){let o=0;for(const e of t){const t=i.rooms[e.name];if(!t)continue;void 0!==t.fanOverride&&_e(e.fanOverride)&&(r(e.fanOverride,t.fanOverride),o++);const n=[{key:"cooling",useId:e.useCooling,tempId:e.cooling,managedId:e.managedCooling,enabled:!0},{key:"heating",useId:e.useHeating,tempId:e.heating,managedId:e.managedHeating,enabled:!1!==e.has_heating}];for(const e of n){if(!e.enabled)continue;const i=Nt("cooling"===e.key?t.cooling:t.heating);i&&(void 0!==i.use&&_e(e.useId)&&(r(e.useId,i.use),o++),void 0!==i.temp&&_e(e.tempId)&&(s(e.tempId,i.temp),o++),void 0!==i.deviceManaged&&_e(e.managedId)&&(r(e.managedId,i.deviceManaged),o++))}o+=It(e,t,s,r),o+=Pt(e,t,s,r)}return o}(this.hass,[e.room],s,(e,t)=>Se(this.hass,e,t),(e,t)=>function(e,t,i){const s=t.split(".")[0];e.callService(s,i?"turn_on":"turn_off",{entity_id:t})}(this.hass,e,t));if(0===r)return this._setActionError(e.profileId,"Nothing in the clipboard matched this room's devices."),void this._buttonFeedback.flash(t,"error");this._buttonFeedback.flash(t,"success")}async _copyCurrentRoom(){const e="copy-room";try{const t=await Ut(this.hass,this.config,this.roomKey);t&&this._showAddForm&&(this._pasteRoomSettingsOnCreate=!0),this._buttonFeedback.flash(e,t?"success":"error",1500)}catch{this._buttonFeedback.flash(e,"error")}}_setActionError(e,t){this._actionError={...this._actionError,[e]:t}}_clearActionError(e){if(void 0===this._actionError[e])return;const t={...this._actionError};delete t[e],this._actionError=t}_surfaceActionError(e,t,i){this._setActionError(e,Ke(t)||`Could not ${i}. Check Settings → System → Logs.`)}async _applyNow(e){const t=`apply-${e.profileId}`;this._busy=!0,this._clearActionError(e.profileId);try{await(i=this.hass,s=e.profileId,i.callWS({type:"btoddb_room_climate_controller/profiles/apply",profile_id:s})),this._buttonFeedback.flash(t,"success")}catch(i){this._surfaceActionError(e.profileId,i,"apply the profile"),this._buttonFeedback.flash(t,"error")}finally{this._busy=!1}var i,s}_renameValue(e){return void 0!==this._renameDrafts[e.profileId]?this._renameDrafts[e.profileId]:Ht(e.name,e.profileId)}_savedProfileName(e){return Ht(e.name,e.profileId)}async _commitProfileName(e,t){const i=t.trim(),s=this._savedProfileName(e),r=`name-${e.profileId}`;if(i===s){const t={...this._renameDrafts};return delete t[e.profileId],void(this._renameDrafts=t)}if(!i){const t={...this._renameDrafts};return delete t[e.profileId],this._renameDrafts=t,this._setActionError(e.profileId,"Enter a profile name."),void this._flashField(r,"error")}this._busy=!0,this._clearActionError(e.profileId);try{await function(e,t,i){return e.callWS({type:"btoddb_room_climate_controller/profiles/rename",profile_id:t,name:i})}(this.hass,e.profileId,i);const t={...this._renameDrafts};delete t[e.profileId],this._renameDrafts=t,await Ye(this.hass),this._flashField(r,"success")}catch(t){this._surfaceActionError(e.profileId,t,"rename the profile"),this._flashField(r,"error")}finally{this._busy=!1}}async _setProfileTime(e,t){const i=`time-${e.profileId}`;if(this._clearActionError(e.profileId),jt(this.hass,this.roomKey,e.profileId,t))return this._setActionError(e.profileId,this._timeConflictMessage(t,e.profileId)),void this._flashField(i,"error");var s,r,o;if(_e(e.time))try{await(s=this.hass,r=e.time,o=`${t}:00`,"input_datetime"===r.split(".")[0]?s.callService("input_datetime","set_datetime",{entity_id:r,time:o}):s.callService("time","set_value",{entity_id:r,time:o})),await Ye(this.hass),this._flashField(i,"success")}catch(t){this._surfaceActionError(e.profileId,t,"change the profile time"),this._flashField(i,"error")}}_timeConflictMessage(e,t=""){const i=jt(this.hass,this.roomKey,t,e);if(!i)return"Another profile in this room already uses that time.";return`“${Ht(i.name,i.profileId)}” already runs at ${e} in this room.`}async _addProfile(){const e="add-profile",t="add-profile-time",i=this._newProfileName.trim(),s=zt(this._newProfileTime);if(this._addError="",!i)return this._addError="Enter a profile name.",void this._buttonFeedback.flash(e,"error");if(!s)return this._addError="Choose a valid time.",void this._flashField(t,"error");if(jt(this.hass,this.roomKey,"",s))return this._addError=this._timeConflictMessage(s),void this._flashField(t,"error");this._busy=!0;try{const t=await(r=this.hass,o={name:i,room:this.roomKey,time:s,copy_room_settings:this._pasteRoomSettingsOnCreate},r.callWS({type:"btoddb_room_climate_controller/profiles/create",...o}));await Ye(this.hass),this._pasteRoomSettingsOnCreate=!1;const n=t.profile?.id;n&&(this._openProfileIds=new Set([...this._openProfileIds,n])),this._newProfileName="",this._newProfileTime=Lt(this.hass,this.roomKey),this._showAddForm=!1,this._addError="",this._buttonFeedback.flash(e,"success")}catch(t){this._addError=Ke(t)||"Could not create profile. Check Settings → System → Logs.",this._buttonFeedback.flash(e,"error")}finally{this._busy=!1}var r,o}async _deleteProfile(e){const t=`delete-${e.profileId}`,i=Ht(e.name,e.profileId);if(window.confirm(`Delete profile “${i}”?`)){this._busy=!0,this._clearActionError(e.profileId);try{await(s=this.hass,r=e.profileId,s.callWS({type:"btoddb_room_climate_controller/profiles/delete",profile_id:r}));const i=new Set(this._openProfileIds);i.delete(e.profileId),this._openProfileIds=i,await Ye(this.hass),this._buttonFeedback.flash(t,"success",800)}catch(i){this._surfaceActionError(e.profileId,i,"delete the profile"),this._buttonFeedback.flash(t,"error")}finally{this._busy=!1}var s,r}}_renderProfile(e){const t=_e(e.time)?Ne(this.hass.states[e.time]?.state):"",i=Ht(e.name,e.profileId),s=function(e,t){const i=Ne(e.states[t.time]?.state);return!!i&&Boolean(jt(e,t.roomKey,t.profileId,i))}(this.hass,e),r=`time-${e.profileId}`,o=`name-${e.profileId}`;return L`
      <details
        class="profile-item"
        .open=${this._openProfileIds.has(e.profileId)}
        @toggle=${t=>{const i=t.target,s=new Set(this._openProfileIds);i.open?s.add(e.profileId):s.delete(e.profileId),this._openProfileIds=s}}
      >
        <summary class="profile-item-summary">
          <span class="profile-time ${s?"duplicate":""}"
            >${t?Oe(t):"—:—"}</span
          >
          <span class="profile-short-name">${i}</span>
          <span class="profile-chevron">▼</span>
        </summary>
        <div class="profile-item-body">
          <div class="profile-name-row">
            <label class="profile-field-label profile-name-field">
              Name
              <input
                type="text"
                class="profile-name-input ${"error"===this._fieldFeedback[o]?"field-error":""}"
                .value=${this._renameValue(e)}
                ?disabled=${this._busy}
                @input=${t=>{this._renameDrafts={...this._renameDrafts,[e.profileId]:t.target.value}}}
                @change=${t=>{this._commitProfileName(e,t.target.value)}}
                @keydown=${t=>{"Enter"===t.key&&(t.preventDefault(),this._commitProfileName(e,t.target.value))}}
              />
            </label>
            <div class="profile-enable">
              <span class="profile-field-label">Enabled</span>
              ${_e(e.enabled)&&Te(this.hass,e.enabled)?L`
                    <ha-entity-toggle
                      .hass=${this.hass}
                      .stateObj=${Te(this.hass,e.enabled)}
                    ></ha-entity-toggle>
                  `:K}
            </div>
          </div>
          <div class="profile-schedule">
            <label class="profile-field-label">
              Time
              <input
                id="profile-time-${e.profileId}"
                type="time"
                class="profile-time-input ${"error"===this._fieldFeedback[r]?"conflict":""}"
                .value=${t}
                ?disabled=${this._busy}
                @blur=${t=>{const i=t.target.value;i&&this._setProfileTime(e,i)}}
                @keydown=${t=>{if("Enter"===t.key){t.preventDefault();const i=t.target.value;i&&this._setProfileTime(e,i)}}}
              />
            </label>
          </div>
          ${this._renderRoom(e.room)}
          <div class="profile-actions">
            ${this._renderActionButton(`apply-${e.profileId}`,"Apply now","mdi:check-circle-outline",()=>this._applyNow(e),{primary:!0})}
            ${this._renderActionButton(`copy-${e.profileId}`,"Copy","mdi:content-copy",()=>this._copyProfile(e))}
            ${this._renderActionButton(`paste-${e.profileId}`,"Paste","mdi:content-paste",()=>this._pasteRoutine(e))}
            ${this._renderActionButton(`delete-${e.profileId}`,"Delete","mdi:delete-outline",()=>this._deleteProfile(e),{danger:!0})}
          </div>
          ${this._actionError[e.profileId]?L`<div class="profile-add-error" role="alert">
                ${this._actionError[e.profileId]}
              </div>`:K}
        </div>
      </details>
    `}_renderToolbar(){return L`
      <div class="profiles-toolbar">
        ${this._renderActionButton("copy-room",this._showAddForm?"Use room settings":"Copy room","mdi:clipboard-arrow-up-outline",()=>this._copyCurrentRoom())}
        ${this._showAddForm?L`
              <input
                type="text"
                class="profile-name-input profile-add-name"
                placeholder="Profile name"
                .value=${this._newProfileName}
                ?disabled=${this._busy}
                @input=${e=>{this._newProfileName=e.target.value,this._addError=""}}
                @keydown=${e=>{"Enter"===e.key&&this._addProfile()}}
              />
              <label class="profile-field-label profile-add-time">
                Time
                <input
                  type="time"
                  class="profile-time-input ${"error"===this._fieldFeedback["add-profile-time"]?"conflict":""}"
                  .value=${this._newProfileTime}
                  ?disabled=${this._busy}
                  @input=${e=>{this._newProfileTime=e.target.value,this._addError=""}}
                />
              </label>
              ${this._renderActionButton("add-profile","Create","mdi:plus",()=>this._addProfile(),{primary:!0})}
              <button
                type="button"
                class="rcc-btn profile-action-btn"
                ?disabled=${this._busy}
                @click=${()=>{this._showAddForm=!1,this._newProfileName="",this._newProfileTime=Lt(this.hass,this.roomKey),this._addError="",this._pasteRoomSettingsOnCreate=!1}}
              >
                <span>Cancel</span>
              </button>
              ${this._addError?L`<div class="profile-add-error" role="alert">${this._addError}</div>`:K}
            `:L`
              <button
                type="button"
                class="rcc-btn profile-action-btn"
                ?disabled=${this._busy}
                @click=${()=>{this._newProfileName="",this._newProfileTime=Lt(this.hass,this.roomKey),this._addError="",this._pasteRoomSettingsOnCreate=!1,this._showAddForm=!0,this._focusAddName=!0}}
              >
                <ha-icon icon="mdi:plus"></ha-icon>
                <span>Add</span>
              </button>
            `}
      </div>
    `}render(){const e=this._routines(),t=e.filter(Dt);return L`
      <details
        class="profiles-section"
        ?open=${this._profilesOpen}
        @toggle=${e=>{this._profilesOpen=e.target.open}}
      >
        <summary class="profiles-section-summary">
          <span>Profiles</span>
          <span class="profiles-count">${e.length}</span>
          <span class="profile-chevron">▼</span>
        </summary>
        <div class="profiles-section-body">
          ${this._renderToolbar()}
          ${t.length<e.length?L`<div class="profiles-loading-hint">
                Some profiles are still loading after a reload.
              </div>`:K}
          ${0===e.length?L`<div class="profile-hint">No profiles for this room yet.</div>`:Et(e,e=>e.profileId,e=>this._renderProfile(e))}
        </div>
      </details>
    `}static get styles(){return Gt}};e([pe({attribute:!1})],Kt.prototype,"hass",void 0),e([pe({attribute:!1})],Kt.prototype,"config",void 0),e([pe({attribute:!1})],Kt.prototype,"roomKey",void 0),e([ue()],Kt.prototype,"_profilesOpen",void 0),e([ue()],Kt.prototype,"_busy",void 0),e([ue()],Kt.prototype,"_newProfileName",void 0),e([ue()],Kt.prototype,"_newProfileTime",void 0),e([ue()],Kt.prototype,"_showAddForm",void 0),e([ue()],Kt.prototype,"_addError",void 0),e([ue()],Kt.prototype,"_actionError",void 0),e([ue()],Kt.prototype,"_renameDrafts",void 0),e([ue()],Kt.prototype,"_feedbackVersion",void 0),e([ue()],Kt.prototype,"_fieldFeedback",void 0),e([ue()],Kt.prototype,"_openProfileIds",void 0),e([ue()],Kt.prototype,"_focusTarget",void 0),e([ue()],Kt.prototype,"_focusAddName",void 0),e([ue()],Kt.prototype,"_pasteRoomSettingsOnCreate",void 0),Kt=e([de("room-climate-profiles-panel")],Kt),window.customCards=window.customCards||[],window.customCards.push({type:"room-climate-control",name:"BToddB Room Climate Control",description:"Per-room climate dashboard card wired to a room's backend helpers and devices.",preview:!0}),console.info("%c ROOM-CLIMATE-CONTROL %c v1.4.127 ","color: white; background: #0288d1; font-weight: 700;","color: #0288d1; background: white; font-weight: 700;");
//# sourceMappingURL=room-climate-control-card.js.map
