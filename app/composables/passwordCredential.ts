/**
 * Explicit password-manager integration for the sign-in flow.
 *
 * The admin is a Nuxt SPA: it signs in with `fetch` and then changes route with
 * the client router. That is enough for Chrome, which watches an XHR-filled
 * password form, but it is not a reliable "this sign-in succeeded" signal for
 * every password manager. Chromium exposes `PasswordCredential`, so we hand it
 * the confirmed credentials directly. Safari and Firefox do not implement
 * `PasswordCredential`; for them the caller falls back to a real document
 * navigation, which password managers universally treat as a completed login.
 *
 * A stored credential belongs to the **current origin**. Saving through this
 * API therefore keeps one entry per tenant host — `panel.pteam.sa`,
 * `pteam.eu.inicontent.com`, `inicontent.com`, `eu.inicontent.com` — instead of
 * letting the browser collapse them onto the shared registrable domain. The
 * path-based forms on one host still share that host's entry, because browsers
 * do not support a per-path password scope.
 */

export interface PasswordCredentialData {
	username: string;
	password: string;
	/** Human-readable account name. Defaults to the username. */
	name?: string;
}

type StorableCredential = unknown;

/** The subset of the Credential Management API used here. */
export interface PasswordCredentialEnvironment {
	PasswordCredential?: new (init: {
		id: string;
		password: string;
		name?: string;
	}) => StorableCredential;
	credentials?: {
		store(credential: StorableCredential): Promise<unknown>;
	};
}

/** The browser's credential container, or an empty object when unavailable. */
export function passwordCredentialEnvironment(): PasswordCredentialEnvironment {
	if (typeof window === "undefined") return {};
	const scope = window as unknown as PasswordCredentialEnvironment;
	return {
		PasswordCredential: scope.PasswordCredential,
		credentials: scope.credentials,
	};
}

export function canStorePasswordCredential(
	environment: PasswordCredentialEnvironment = passwordCredentialEnvironment(),
): boolean {
	return (
		typeof environment.PasswordCredential === "function" &&
		typeof environment.credentials?.store === "function"
	);
}

/**
 * Store the confirmed credentials against the current origin.
 *
 * Returns `true` only when the browser accepted the credential. A `false`
 * result means the caller must not rely on the API and should finish with a
 * document navigation so the browser's own login heuristics can run.
 */
export async function storePasswordCredential(
	data: PasswordCredentialData,
	environment: PasswordCredentialEnvironment = passwordCredentialEnvironment(),
	timeoutMs = 2000,
): Promise<boolean> {
	const username = data.username?.trim();
	if (!username || !data.password) return false;
	const PasswordCredential = environment.PasswordCredential;
	const container = environment.credentials;
	if (!PasswordCredential || typeof container?.store !== "function")
		return false;

	try {
		const credential = new PasswordCredential({
			id: username,
			password: data.password,
			name: data.name?.trim() || username,
		});
		// A password-manager prompt that never settles must not stall the
		// sign-in flow: time out into the caller's document-navigation
		// fallback.
		await Promise.race([
			container.store(credential),
			new Promise((_, reject) =>
				setTimeout(() => reject(new Error("store-timeout")), timeoutMs),
			),
		]);
		return true;
	} catch {
		// A browser policy, an existing credential or a non-secure context can
		// reject the store. Fall back to the native save path.
		return false;
	}
}
