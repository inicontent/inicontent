import type { RegionOption } from "#imports";
import { useRegionSelectionState } from "../composables/useRegionSelectionState.ts";
/**
 * Move tenant session IDs from URL query strings into the Authorization
 * header, at the network boundary — and keep that header current.
 *
 * Why `window.fetch` and not a `$fetch` wrapper: Nuxt resolves its
 * auto-imported `$fetch` at build time to its own module export, so
 * reassigning `globalThis.$fetch` from a plugin never reaches the call sites
 * that matter (and Nuxt overwrites `globalThis.$fetch` after plugins run).
 * ofetch dereferences the global `fetch` at call time, so wrapping it here
 * intercepts every caller: ofetch, raw `fetch`, and any library built on them.
 *
 * Rules live in `sidRequest.ts`: a single `*_sid` is moved to
 * `Authorization: Bearer` and stripped from the URL; multi-sid requests are
 * left alone. Requests to a **secondary region** origin additionally lose
 * `inicontent_sid` entirely — the main-region platform session must never be
 * forwarded to another region, which authenticates with its own host-only
 * regional session cookie instead.
 *
 * Currency: a write can slide the session, rotating the SID (the API answers
 * with `x-inicontent-session` and sets the cookie). Snapshots taken before
 * that — a `useFetch` query built from `sessionID.value` at setup, a header
 * captured by a composable — keep presenting the old SID, which no longer
 * resolves, so the read right after a create comes back empty until a hard
 * reload. This wrapper therefore also captures the rotation header into the
 * scoped session state and replaces a stale presented bearer with the
 * current SID on the database's own routes (`refreshAuthorizationSid`).
 *
 * The region state is captured once here (same `useState` instances the region
 * composables use); the current SID is resolved per request through the app
 * context, whose scoped-cookie ref re-reads the cookie jar on every access.
 */
export default defineNuxtPlugin((nuxtApp) => {
	if (typeof window === "undefined" || typeof window.fetch !== "function")
		return;

	const mainApiUrl = useMainApiBase();
	const selection = useRegionSelectionState();
	const catalog = useState<RegionOption[]>(REGION_CATALOG_KEY, () => []);

	const original = window.fetch.bind(window);
	const base = window.location.href;

	const routeSlugOf = (value: unknown): string | undefined => {
		try {
			const url = new URL(
				value instanceof Request
					? value.url
					: value instanceof URL
						? value.href
						: String(value),
				base,
			);
			return url.pathname.split("/").filter(Boolean)[0];
		} catch {
			return undefined;
		}
	};

	const currentSidForSlug = (slug: string): string | undefined => {
		// runWithContext is typed T | Promise<T>; the cookie read is sync.
		const value = nuxtApp.runWithContext(
			() => useScopedCookie<string>("sid", slug).value,
		);
		return value instanceof Promise ? undefined : (value ?? undefined);
	};

	window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
		let effective: { input: RequestInfo | URL | Request; init?: RequestInit } =
			{ input, init };
		try {
			const regionOrigins = collectRegionOrigins({
				selection: selection.value,
				catalog: catalog.value,
				mainApiUrl,
			});
			const rewritten = rewriteSidRequest(
				input as string | URL | Request,
				init,
				base,
				regionOrigins,
			);
			if (rewritten) effective = rewritten;
			const refreshed = refreshAuthorizationSid(
				effective.input as string | URL | Request,
				effective.init,
				base,
				currentSidForSlug,
			);
			if (refreshed) effective = refreshed;
		} catch {
			// A malformed request must still be sent as-is.
		}

		const response = await original(effective.input, effective.init);

		try {
			const rotated = response.headers.get("x-inicontent-session");
			const slug = routeSlugOf(effective.input);
			if (rotated && slug && slug !== "inicontent" && !response.redirected) {
				nuxtApp.runWithContext(() => {
					useScopedCookie<string>("sid", slug).value = rotated;
				});
			}
		} catch {
			// Rotation capture is best-effort; the cookie itself also rotates.
		}

		return response;
	};
});
