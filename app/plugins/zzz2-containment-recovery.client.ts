import {
	errorContainsContainmentEnvelope,
	isContainmentReloadResponse,
	recoverContainment,
} from "../composables/containmentReload";

/**
 * Observe fetch responses for the containment worker's stale-client 409.
 *
 * This is a safety net for requests made after boot. The region bootstrap has
 * its own copy of this recovery because it runs before the Nuxt app mounts.
 *
 * A normal reload is the only safe recovery: continuing would let a stale tab
 * keep using responses and offline state from a worker it cannot identify.
 */
export default defineNuxtPlugin((nuxtApp) => {
	if (typeof window === "undefined") return;
	nuxtApp.hook("app:error", (error) => {
		if (errorContainsContainmentEnvelope(error)) recoverContainment();
	});
	if (typeof window.fetch !== "function") return;

	const original = window.fetch.bind(window);
	let recovering = false;

	window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
		const response = await original(input, init);
		if (response.status !== 409 || recovering) return response;

		let data: unknown;
		try {
			data = await response.clone().json();
		} catch {
			return response;
		}
		if (!isContainmentReloadResponse(response.status, data)) return response;

		if (
			(globalThis as { __inicontentContainmentRecovery?: number })
				.__inicontentContainmentRecovery
		)
			return response;
		recovering = true;
		recoverContainment();
		return response;
	};
});
