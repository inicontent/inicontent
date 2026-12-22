import {
	getMutationsByScope,
	isJunkResponse,
	isNetworkError,
	isPhiDatabase,
	loadDatabaseConfigLocally,
	saveDatabaseConfigLocally,
} from "#imports";
import { useRegionSelectionState } from "../composables/useRegionSelectionState.ts";

async function isDatabaseOriginDenied(databaseUrl: string): Promise<boolean> {
	if (!navigator.onLine) return false;
	try {
		const response = await fetch(`${databaseUrl}/origin-status`, {
			method: "HEAD",
			credentials: "omit",
			cache: "no-store",
			redirect: "error",
			signal: AbortSignal.timeout(3_000),
		});
		return (
			response.status === 403 &&
			response.headers.get("X-Inicontent-Origin-Status") === "denied"
		);
	} catch {
		return false;
	}
}

export default defineNuxtRouteMiddleware(async (to) => {
	const database = useState<Database>("database");
	const metaSid = useState<string>("database-meta-sid", () => "");
	const config = useRuntimeConfig();
	const currentDatabaseSlug = String(
		config.public.database === "inicontent"
			? to.params.database || config.public.database
			: config.public.database || to.params.database,
	);

	const sessionID = useScopedCookie<string>("sid", currentDatabaseSlug);
	const query: Record<string, string> = {};

	if (sessionID.value) query[`${currentDatabaseSlug}_sid`] = sessionID.value;

	const { hostname } = useRequestURL();
	const region = useRegionSelectionState();
	// Legacy local configuration keys contain the slug only. Never let a
	// secondary tenant read a same-slug database's cached EU configuration.
	const isSaasPath =
		config.public.regionalDatabasePaths &&
		(isPlatformApex(hostname) || (import.meta.dev && hostname === "localhost"));
	const useLegacyCache =
		!isSaasPath || !region.value || region.value.code === DEFAULT_REGION_CODE;
	if (
		isSaasPath &&
		database.value &&
		database.value.slug !== currentDatabaseSlug
	) {
		clearNuxtState([...REGIONAL_STATE_KEYS]);
	}

	// The meta payload embeds per-session allowedMethods, so it must be
	// refetched whenever the signed-in identity changes (e.g. login right
	// after an unauthenticated first load) — otherwise the UI keeps the
	// read-only methods of the anonymous fetch until a hard reload.
	if (!database.value || metaSid.value !== (sessionID.value || "")) {
		const databaseUrl = `${useApiBase(currentDatabaseSlug)}inicontent/databases/${encodeURIComponent(currentDatabaseSlug)}`;
		try {
			database.value = (
				await $fetch<apiResponse<Database>>(databaseUrl, {
					credentials: "include",
					cache: "no-store",
					query,
				})
			).result;
			metaSid.value = sessionID.value || "";
			// Persist a local copy of the database config so the app can still
			// boot offline from local storage even when the service worker's
			// config cache is missing or evicted. PHI databases are excluded
			// inside the helper. Never persist the unauthenticated payload:
			// its read-only allowedMethods would resurrect as a phantom
			// logged-out state on the next offline boot.
			if (useLegacyCache && sessionID.value)
				saveDatabaseConfigLocally(currentDatabaseSlug, database.value);
		} catch (error) {
			const unavailable = isNetworkError(error) || isJunkResponse(error);
			if (
				import.meta.client &&
				unavailable &&
				(await isDatabaseOriginDenied(databaseUrl))
			) {
				showError(
					createError({ statusCode: 403, statusMessage: "originDenied" }),
				);
				return true;
			}
			// Offline (or a hung network). Prefer the locally-persisted copy of
			// the database config — with it the app boots normally with the real
			// metadata. In production the service worker also serves this request
			// from its config cache, so this local copy is a second, independent
			// fallback that survives cache eviction.
			//
			// Never THROW from here: an error thrown during the *initial*
			// navigation rejects nuxt's `app:created` hook, which skips
			// `vueApp.mount()` entirely in entry.js — the app never renders
			// and the user just sees a blank page (NUXT_E1005). Instead,
			// register the error via `showError()` so `payload.error` is set
			// *before* mount (NuxtRoot then swaps in error.vue), and return
			// `true` so the navigation itself completes and mounting proceeds.
			const localConfig = useLegacyCache
				? loadDatabaseConfigLocally(currentDatabaseSlug)
				: undefined;
			if (localConfig) {
				database.value = localConfig;
			} else {
				showError(
					unavailable
						? createError({ statusCode: 503, statusMessage: "offline" })
						: (error as Error),
				);
				return true;
			}
		}
	}

	if (!database.value) {
		showError(createError({ statusCode: 404, statusMessage: "database" }));
		return true;
	}

	// Replay local schema drafts over cached/server metadata on every navigation.
	if (import.meta.client && !isPhiDatabase()) {
		for (const mutation of await getMutationsByScope(currentDatabaseSlug)) {
			if (
				mutation.kind !== "schema" ||
				!mutation.body ||
				typeof mutation.body !== "object"
			)
				continue;
			const index = database.value.tables?.findIndex(
				(table) =>
					table.slug === mutation.table ||
					table.slug === (mutation.body as any)?.slug,
			);
			if (index !== undefined && index >= 0 && database.value.tables) {
				database.value.tables[index] = {
					...database.value.tables[index],
					...mutation.body,
				} as Table;
			}
		}
	}

	formatDatabase();

	useState<ThemeConfig>("ThemeConfig", () => ({
		primaryColor: "#FF9800",
		primaryColorHover: "#F7A42A",
		primaryColorPressed: "#E19421",
		primaryColorSuppl: "#CB7900",
	}));

	setThemeConfig();
});
