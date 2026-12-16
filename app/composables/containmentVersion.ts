/**
 * Shared identity for the browser-containment service-worker handshake.
 *
 * The worker (`public/inicontent-containment-v1.js`) refuses non-shell requests
 * from a client that cannot prove it runs the current containment version. The
 * page must answer that handshake even before the Nuxt app boots, so the same
 * version is used by:
 *
 *  - the inline handshake script in `nuxt.config.ts`,
 *  - the runtime plugin (`plugins/browser-containment.client.ts`),
 *  - the worker script itself.
 *
 * Keep the worker literal and this constant in sync; the regression test in
 * `tests/containment-reload.test.ts` checks both.
 */
export const BROWSER_CONTAINMENT_VERSION = "browser-storage-v1";

/**
 * Inline, dependency-free script that answers the worker handshake early and
 * wraps `fetch` before Nuxt/ofetch captures the native implementation.
 *
 * The region bootstrap owns its own one-reload recovery. Every other fetch —
 * including `$fetch`/ofetch — must recognise the worker’s exact 409 here,
 * because wrapping `window.fetch` after Nuxt boots is too late for fetches
 * whose native reference was already captured.
 */
export function containmentHandshakeScript(
	version: string = BROWSER_CONTAINMENT_VERSION,
) {
	const literal = JSON.stringify(version);
	return `(function(){try{if(!("serviceWorker" in navigator))return;navigator.serviceWorker.addEventListener("message",function(event){var data=event.data;if(!data||data.type!=="CONTAINMENT_IDENTIFY")return;var port=event.ports&&event.ports[0];if(!port)return;try{port.postMessage(${literal})}catch(_){}})}catch(_){}})();(function(){try{var KEY="inicontent:containment-reload:v1";var QUERY="__containment_reload";var MESSAGE="Reload required before continuing";var CODE=409;var COOLDOWN=15000;var GATE="inicontent-containment-reload-gate";function read(){var n=0;try{var s=Number(sessionStorage.getItem(KEY)||"");if(isFinite(s)&&s>0)n=s}catch(_){}if(!n){try{var q=Number(new URL(location.href).searchParams.get(QUERY)||"");if(isFinite(q)&&q>0)n=q}catch(_){}}return n}function gate(){if(document.getElementById(GATE))return;var h=document.body||document.documentElement;if(!h)return;var g=document.createElement("div");g.id=GATE;g.setAttribute("role","alert");g.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#fff;color:#172033;display:grid;place-content:center;padding:32px;font:18px/1.6 system-ui;text-align:center";g.textContent="This browser tab is out of date. Reload to continue securely.";var b=document.createElement("button");b.type="button";b.textContent="Reload";b.style.cssText="margin:16px auto 0;padding:8px 18px;font:inherit;cursor:pointer";b.onclick=function(){location.reload()};g.appendChild(document.createElement("br"));g.appendChild(b);h.appendChild(g)}function recover(){var n=Date.now();window.__inicontentContainmentRecovery=n;var last=read();if(last&&n-last<COOLDOWN){gate();return}try{sessionStorage.setItem(KEY,String(n))}catch(_){}try{var u=new URL(location.href);u.searchParams.set(QUERY,String(n));history.replaceState(null,"",u.toString())}catch(_){}location.reload()}var f=window.fetch;if(typeof f!=="function")return;window.fetch=function(i,o){return f.call(this,i,o).then(function(r){if(r.status!==CODE)return r;var u=String(i&&i.url?i.url:i);if(u.indexOf("/inicontent/regions")!==-1)return r;return r.clone().json().then(function(d){if(d&&d.code===CODE&&d.message===MESSAGE)recover();return r},function(){return r})})};window.addEventListener("unhandledrejection",function(e){var v=e.reason;function has(x,n){if(!x||n>5)return false;if(typeof x==="string"){try{x=JSON.parse(x)}catch{return false}}if(typeof x!=="object")return false;if(x.code===CODE&&x.message===MESSAGE)return true;return has(x.data,n+1)||has(x._data,n+1)||has(x.response,n+1)||has(x.cause,n+1)||has(x.error,n+1)}if(has(v,0))recover()});}catch(_){}})();`;
}
