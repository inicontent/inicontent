/**
 * Characters `cookie-es` accepts in a cookie name (its `cookieNameRegExp`).
 * A database slug may contain non-ASCII letters — `ArchivageTraumatoOrthopédieA`
 * is a real tenant — and using it verbatim makes `useCookie` throw
 * `TypeError: argument name is invalid` during setup. That throw aborts the
 * navigation and blanks the app with `NUXT_E1005`, so the slug has to be
 * reduced to a valid cookie name before it is concatenated.
 */
import { useRegionSelectionState } from "./useRegionSelectionState.ts";

const COOKIE_NAME_SAFE = /^[\u0021-\u003A\u003C\u003E-\u007E]+$/;

/**
 * The slug as a cookie-name token. ASCII slugs that are already valid keep
 * their name (existing cookies stay valid); anything else is percent-encoded,
 * which maps distinct slugs to distinct ASCII tokens without throwing.
 */
export function cookieScope(slug: string) {
	return COOKIE_NAME_SAFE.test(slug) ? slug : encodeURIComponent(slug);
}

function resolveDatabaseSlug(databaseSlug?: string) {
	if (databaseSlug) return databaseSlug;

	const config = useRuntimeConfig();
	if (config.public.database && config.public.database !== "inicontent") {
		return String(config.public.database);
	}

	const database = useState<Database | null>("database", () => null);
	if (database.value?.slug) return database.value.slug;

	const route = useRoute();
	const routeDatabase = route.params.database;
	if (Array.isArray(routeDatabase)) return routeDatabase[0] || "inicontent";
	if (routeDatabase) return String(routeDatabase);

	return "inicontent";
}

export function useScopedCookie<T>(key: string, databaseSlug?: string) {
	const slug = cookieScope(resolveDatabaseSlug(databaseSlug));
	const { public: config } = useRuntimeConfig();
	const { hostname } = useRequestURL();
	const region = useRegionSelectionState();
	// The apex is shared by tenants with the same slug in different regions.
	// Keep their session cookies separate while retaining existing EU sessions.
	const code = region.value?.code;
	const regional =
		config.regionalDatabasePaths &&
		(isPlatformApex(hostname) ||
			(import.meta.dev && hostname === "localhost")) &&
		slug !== "inicontent" &&
		code &&
		code !== "main";
	const cookieName = regional ? `${code}_${slug}_${key}` : `${slug}_${key}`;
	if (key !== "sid")
		return useCookie<T>(cookieName, {
			sameSite: true,
		});

	// The admin app keeps its bearer token in memory, not in a script-readable
	// cookie. `null` means "explicitly cleared"; a reload starts empty. Persist
	// it in first-party localStorage as well: Safari drops the cross-site
	// session cookie (ITP), and the database bootstrap needs the SID before the
	// in-memory state is repopulated.
	const tokens = useState<Record<string, string | null>>(
		"sessionTokens",
		() => ({}),
	);
	const apiOrigin = (() => {
		try {
			return new URL(String(config?.apiBase ?? "")).origin;
		} catch {
			return "";
		}
	})();
	const storageKey = apiOrigin
		? `pteam:inicontent-session:${apiOrigin}:${slug}`
		: "";
	const readStored = () => {
		if (!storageKey || typeof window === "undefined") return undefined;
		try {
			return window.localStorage.getItem(storageKey) ?? undefined;
		} catch {
			return undefined;
		}
	};
	const writeStored = (value: string | null) => {
		if (!storageKey || typeof window === "undefined") return;
		try {
			if (value) window.localStorage.setItem(storageKey, value);
			else window.localStorage.removeItem(storageKey);
		} catch {
			// Storage may be unavailable (private mode/quota); the API cookie
			// remains the fallback in cookie-capable browsers.
		}
	};
	return computed<T | null | undefined>({
		get: () => {
			if (cookieName in tokens.value)
				return tokens.value[cookieName] as T | null;
			const stored = readStored();
			if (stored !== undefined) {
				tokens.value[cookieName] = stored;
				return stored as unknown as T;
			}
			return undefined;
		},
		set: (value) => {
			const next =
				value === undefined || value === null || value === ""
					? null
					: (value as unknown as string);
			tokens.value[cookieName] = next;
			writeStored(next);
		},
	});
}
