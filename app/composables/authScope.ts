/**
 * Identity of the auth decision a route middleware has already made.
 *
 * The dashboard layout must not repeat `auth/current` on mount when the user
 * middleware just resolved the same tenant, region and session. Keeping the
 * three parts in one key makes a tenant/region switch or a rotated session
 * invalidate the skip automatically.
 */
export function authScopeKey(input: {
	databaseSlug?: string | null;
	regionCode?: string | null;
	sessionID?: string | null;
}): string {
	return [
		input.databaseSlug ?? "",
		input.regionCode ?? "default",
		input.sessionID ?? "",
	].join("|");
}
