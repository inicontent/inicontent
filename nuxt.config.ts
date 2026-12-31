import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	BROWSER_CONTAINMENT_VERSION,
	containmentHandshakeScript,
} from "./app/composables/containmentVersion";

const currentDir = dirname(fileURLToPath(import.meta.url));

// The SPA app shell is served by the node server at "/" (there is no static
// index.html in .output/public), so workbox's navigateFallback has nothing to
// serve from its precache when the device is offline. Precache it explicitly
// with a build-unique revision so the shell is re-fetched on every SW update.
const appShellRevision =
	process.env.INICONTENT_FRONTEND_BUILD_ID || Date.now().toString(36);

// Icons that the static `clientBundle.scan` can't see (computed/ternary names
// used by the offline status UI) and that therefore must be listed explicitly
// to ever end up in the offline client bundle.
const explicitOfflineIcons = [
	// Network-state indicators (SyncStatus / connection UI)
	"tabler:refresh",
	"tabler:cloud-check",
	"tabler:cloud-off",
	"tabler:refresh-alert",
	"tabler:download",
	"tabler:wifi",
	"tabler:wifi-off",
	// Status / alerts
	"tabler:check",
	"tabler:alert-triangle",
	"tabler:circle-check",
	"tabler:alert-circle",
	"tabler:info-circle",
	"tabler:help-circle",
	// Layout / navigation handles referenced dynamically
	"tabler:chevron-left",
	"tabler:chevron-right",
	"tabler:chevron-down",
	"tabler:chevron-up",
	"tabler:square-minus",
	"tabler:square-check",
	"tabler:eye",
	"tabler:external-link",
	"tabler:question-mark",
	"tabler:chart-bar",
	"tabler:arrow-left",
	"tabler:arrow-right",
];

// Is this config evaluated for its own app, or for an app that extends this
// repo as a Nuxt layer (saas, clinicOS, starter, ...)? The explicit icons
// above are resolved from the `@iconify-json/tabler` package installed in
// THIS repo only; layer consumers don't install it, so every explicit icon
// would fail to resolve in their builds (dev warning, and a hard `nuxt
// prepare` / `nuxt build` failure). Restrict the explicit list to the source
// app — consumers rely on `scan` alone, which covers their static usages.
//
// NOTE: this gate is only about the *client* bundle. The server bundle
// (`/_nuxt_icon/*`) is a separate code path and is NOT gated here, because
// `provider: "server"` means there is no Iconify API fallback for it — it
// must serve the collection from disk. modules/icon-collections.ts keeps that
// path working for consumers in dev. Do not "fix" a broken server bundle by
// touching this gate.
const isSourceApp = realpathSync(process.cwd()) === realpathSync(currentDir);

export default defineNuxtConfig({
	ssr: false,
	sourcemap: false,
	telemetry: false,
	modules: [
		"@vite-pwa/nuxt",
		"@nuxtjs/device",
		"@nuxt/fonts",
		"@nuxt/icon",
		"nuxt-tiptap-editor",
	],
	experimental: {
		payloadExtraction: true,
	},
	icon: {
		// Serve icons from your Nuxt app endpoint, not Iconify API
		provider: "server",
		// Bundle icons into the app JS so they render with no network fetch at
		// all — the bundle is part of the precached chunks and works offline.
		// `scan` covers static `name="tabler:..."` usages; the explicit list
		// (see explicitOfflineIcons above) covers the network-state icons
		// (computed/ternary names) that scanning can't see, i.e. exactly what
		// the offline status UI needs. That explicit list only applies when
		// building the source app itself — layer consumers don't have the
		// `@iconify-json/tabler` package the icons are resolved from, and
		// scan alone is enough for their statically-named usages (the rest
		// fall through to the server bundle, see isSourceApp above).
		clientBundle: {
			scan: true,
			sizeLimitKb: 512,
			icons: isSourceApp ? explicitOfflineIcons : [],
		},
	},
	fonts: {
		experimental: {
			disableLocalFallbacks: true,
		},
		defaults: {
			subsets: ["latin", "arabic"],
		},
	},
	tiptap: {
		prefix: "Tiptap",
	},
	imports: {
		dirs: ["types/*.d.ts"],
	},
	// Do NOT re-add pnpm-only `alias` shims (e.g. mapping bare imports onto
	// `node_modules/.pnpm/node_modules/*`). jszip, @tiptap/core and
	// @tiptap/extension-text-style are direct dependencies now, so Vite and
	// vue-tsc resolve them normally. Hardcoding pnpm's hoisted store only
	// works while this repo is the root project; installed consumers (npm or
	// pnpm) have no such directory and every bare import then fails to load.
	// `app/components/Block/customBlocks.ts` is the custom block registry, not a
	// component. Without this the components scan registers its default export
	// as `BlockCustomBlocks` / `LazyBlockCustomBlocks`, which is dead weight and
	// implies a lazy chunk that never exists.
	components: {
		dirs: [
			{
				// Resolve `~` explicitly through this config file's real location.
				// When the layer is consumed as an npm package (pnpm/Vercel), the
				// symlinked `node_modules/inicontent` directory defeats the
				// components scan for `~/components` and the layer's components
				// silently fail to register ("failed to find LazyX imported from
				// '#components'").
				path: join(currentDir, "app/components"),
				pathPrefix: true,
				ignore: ["**/customBlocks.ts"],
			},
		],
	},
	app: {
		head: {
			// No maximum-scale / user-scalable=no: blocking pinch zoom fails
			// Lighthouse's meta-viewport audit and WCAG 1.4.4 (Resize text).
			viewport: "width=device-width, initial-scale=1",
			// The containment worker can intercept API requests before the Nuxt
			// bundle (and its message listener) has booted. Answer its handshake
			// inline so a reload with stale region state cannot be mistaken for a
			// failed region/catalog request and blank the app.
			script: [
				{
					innerHTML: containmentHandshakeScript(BROWSER_CONTAINMENT_VERSION),
					tagPosition: "head",
					tagPriority: -10,
				},
			],
		},
	},
	// Two rules that keep the offline-first PWA out of the dev server's way.
	// Both have been broken before and the failure is silent — the dev origin
	// serves stale code and only an incognito window looks right:
	//
	// 1. `devOptions.enabled` must stay OFF (it is the default). Turning it on
	//    registers a real worker on `localhost:3434` that survives the option
	//    being removed — nothing unregisters it — and its navigateFallback +
	//    CacheFirst rules then freeze the dev origin until it is removed by
	//    hand (see app/plugins/dev-pwa-reset.client.ts, which cleans up
	//    whatever it can find but cannot run inside a shell it doesn't ship in).
	// 2. Never serve a build (`.output`, `nuxt preview`) on the dev origin.
	//    That shell contains NO dev code at all, so no in-app cleanup is
	//    possible — `pnpm preview` is pinned to port 4343 for exactly this.
	pwa: {
		manifest: {
			name: "Inicontent",
			short_name: "inic",
			theme_color: "#ff9800",
			display: "standalone",
			icons: [
				{
					src: "/pwa-192x192.png",
					sizes: "192x192",
					type: "image/png",
					purpose: "any",
				},
				{
					src: "/pwa-512x512.png",
					sizes: "512x512",
					type: "image/png",
					purpose: "any",
				},
				{
					src: "/pwa-maskable-192x192.png",
					sizes: "192x192",
					type: "image/png",
					purpose: "maskable",
				},
				{
					src: "/pwa-maskable-512x512.png",
					sizes: "512x512",
					type: "image/png",
					purpose: "maskable",
				},
			],
		},
		registerType: "prompt",
		workbox: {
			navigateFallback: "/",
			navigateFallbackDenylist: [/^\/(?:[^/?]+\/){0,2}admin(?:[/?]|$)/],
			// @vite-pwa/nuxt overrides workbox's default globPatterns with just
			// the build-manifest JSON, so by default NO app chunk is precached
			// and the app can't boot offline without a prior warm visit (the
			// shell HTML would load, then every _nuxt import would fail).
			// Precache every production asset instead: hashed chunks are
			// immutable (dontCacheBustURLsMatching below skips revisions), so
			// the whole app boots from the precache even on a cold offline
			// start — including the error page used to show the friendly
			// "offline" state. vendor/ (e.g. opencv.js) stays runtime-cached.
			globPatterns: [
				"_nuxt/**/*.{js,css,woff,woff2}",
				"_fonts/**/*.{woff,woff2}",
				"manifest.webmanifest",
				"pwa-192x192.png",
				"pwa-512x512.png",
			],
			// Let the newly-installed SW control the current page immediately so a
			// single online visit populates the runtime caches (without this, the
			// first visit isn't intercepted and offline wouldn't work until a second).
			clientsClaim: true,
			// The SPA shell isn't a static file, so add it to the precache
			// manifest manually (see appShellRevision above) — otherwise offline
			// navigation has nothing to serve and the app can never load.
			additionalManifestEntries: [{ url: "/", revision: appShellRevision }],
			// The precached shell is always available offline. These runtime
			// caches additionally cover API reads and assets — but only for
			// clients whose active database is not flagged PHI: the imported
			// containment script skips these routes entirely for PHI (or
			// not-yet-identified) clients and serves them network-only.
			cacheId: "inicontent-shell-v1",
			importScripts: ["/inicontent-containment-v1.js"],
			runtimeCaching: [
				{
					// Admin navigations excluded from the shell route fetch the current
					// build online and use the precached shell if the network fails.
					urlPattern: ({ request, sameOrigin, url }) =>
						sameOrigin &&
						request.mode === "navigate" &&
						/^\/(?:[^/]+\/){0,2}admin(?:\/|$)/.test(url.pathname),
					handler: "NetworkOnly",
					options: {
						precacheFallback: { fallbackURL: "/" },
					},
				},
				{
					// Icons are served by the Nuxt app's own /_nuxt_icon endpoint
					// (same origin). The clientBundle above covers the statically
					// used + network-state icons; this route saves any other icon
					// (icon-picker choices, per-item/table icons) the first time
					// it's fetched while online, then serves it from cache
					// offline. Revalidate in the background so collections stay
					// fresh while online.
					urlPattern: ({ url }) => url.pathname.includes("_nuxt_icon/"),
					handler: "StaleWhileRevalidate",
					options: {
						cacheName: "inicontent-icon-cache-v2",
						expiration: {
							maxEntries: 400,
							maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
						},
						cacheableResponse: { statuses: [0, 200] },
					},
				},
				{
					// Database metadata, dashboard definitions and other
					// rarely-changing configuration. Serve from cache instantly,
					// revalidate in the background.
					urlPattern: ({ url, request }) =>
						url.hostname.endsWith("inicontent.com") &&
						request.method === "GET" &&
						/\/databases\/|\/translations$|\/schema$/i.test(url.pathname),
					handler: "StaleWhileRevalidate",
					options: {
						cacheName: "inicontent-config-cache-v2",
						expiration: {
							maxEntries: 200,
							maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
						},
						cacheableResponse: { statuses: [0, 200] },
					},
				},
				{
					// All other API reads (table data, items, searches). Try the
					// network first, fall back to cache when offline.
					urlPattern: ({ url, request }) =>
						url.hostname.endsWith("inicontent.com") && request.method === "GET",
					handler: "NetworkFirst",
					options: {
						cacheName: "inicontent-api-cache-v2",
						networkTimeoutSeconds: 3,
						expiration: {
							maxEntries: 500,
							maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
						},
						cacheableResponse: { statuses: [0, 200] },
					},
				},
				{
					// Runtime-cache static assets (in case a build asset isn't
					// precached). Cache-first, so they load fast offline.
					urlPattern: ({ request }) =>
						request.destination === "style" ||
						request.destination === "script" ||
						request.destination === "font" ||
						request.destination === "image",
					handler: "CacheFirst",
					options: {
						cacheName: "inicontent-static-cache-v2",
						expiration: {
							maxEntries: 500,
							maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
						},
						cacheableResponse: { statuses: [0, 200] },
					},
				},
			],
		},
	},
	// "INIc" in binary. Gated on isSourceApp: every app that extends this repo
	// as a layer inherits this value, so without the gate all of them fight for
	// 3434 — get-port gives it to whichever dev server started first and the
	// loser silently moves to another port, so opening 3434 then shows a
	// DIFFERENT app and your edits appear to do nothing. The source app keeps
	// 3434; layer apps fall back to Nuxt's normal port selection, which their
	// terminal prints.
	...(isSourceApp ? { devServer: { port: 3434 } } : {}),
	devtools: {
		enabled: false,
	},
	vite: {
		resolve: {
			alias: [
				{
					// mjml-core eagerly requires htmlnano (for its optional `minify`
					// feature, which the email editor never enables). htmlnano drags
					// cosmiconfig -> env-paths into the client bundle and env-paths
					// calls `os.homedir()` at module-eval time, which crashes the
					// lazily-loaded MJML chunk in the browser (all previews empty).
					// See stubs/htmlnano-browser.mjs — a faithful no-op for minify.
					find: /^htmlnano$/,
					replacement: join(currentDir, "stubs/htmlnano-browser.mjs"),
				},
			],
		},
		optimizeDeps: {
			exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"],
		},
	},
	compatibilityDate: "latest",
	runtimeConfig: {
		public: {
			// Default API origin. A multi-region app boots at the main control
			// plane and retargets region-scoped requests to the origin of the
			// selected region (resolved from the catalog). A fixed-region app may
			// point this straight at its own regional API instead.
			apiBase: process.env.apiBase || "https://api.inicontent.com/",
			// Paddle client-side token (public by design — it only enables
			// Paddle.js overlay checkout in the browser; all charges are
			// verified server-side). Empty = the card/Paddle option stays
			// hidden in pricing. Set at build time via
			// NUXT_PUBLIC_PADDLE_CLIENT_TOKEN.
			paddleClientToken: process.env.NUXT_PUBLIC_PADDLE_CLIENT_TOKEN || "",
			// The global control plane: identities (auth/users), billing, the
			// region catalog, compliance, monitoring and payments. It is
			// deliberately NOT derived from `apiBase`: when `apiBase` is a
			// *regional* origin, the app must still reach the one central main
			// region, or it would look for a user, a subscription or the catalog
			// that only exists there. One inicontent user can own databases in
			// several regions, so this origin never follows the region picker.
			// Override it for a local/self-hosted control plane.
			mainApiBase:
				process.env.INICONTENT_MAIN_API_URL || "https://api.inicontent.com/",
			idOne: process.env.idOne || "d7b3d61a582e53ee29b5a1d02a436d55",
			database:
				process.env.INICONTENT_DATABASE || process.env.database || "inicontent",
			// The region this deployment is pinned to (`""` = multi-region).
			region: process.env.INICONTENT_REGION || "",
			regionalDatabasePaths: false,
		},
	},
});
