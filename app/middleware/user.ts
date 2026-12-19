import { authScopeKey } from "../composables/authScope";
import { useRegionSelectionState } from "../composables/useRegionSelectionState.ts";

export default defineNuxtRouteMiddleware(async () => {
	const user = useState<User | undefined>("user");
	const database = useState<Database>("database");
	const region = useRegionSelectionState();
	const config = useRuntimeConfig();
	const authResolvedKey = useState<string | null>(
		"authResolvedKey",
		() => null,
	);

	const sessionID = useScopedCookie<string | undefined>(
		"sid",
		database.value?.slug,
	);

	if (!user.value) {
		const platformSessionID = useScopedCookie<string | undefined>(
			"sid",
			"inicontent",
		);

		let refreshed = true;
		try {
			user.value = (
				await $fetch<apiResponse<User>>(
					`${useApiBase()}${database.value.slug}/auth/current`,
					{
						credentials: "include",
						method: "POST",
						body: {},
						...(sessionID.value
							? { query: { [`${database.value.slug}_sid`]: sessionID.value } }
							: platformSessionID.value
								? { query: { inicontent_sid: platformSessionID.value } }
								: {}),
					},
				)
			).result;
		} catch {
			// A failed refresh must not throw out of the middleware: that aborts
			// the whole navigation (including the one logout just started) and
			// strands the user on the page they are leaving. Leave `user` empty
			// so the auth route takes over, and KEEP the session cookie — the
			// server was unreachable, not proof the session ended.
			refreshed = false;
			user.value = undefined;
		}
		if (user.value?.sessionID && sessionID.value !== user.value.sessionID)
			sessionID.value = user.value.sessionID;
		if (refreshed && !user.value) sessionID.value = undefined;
		authResolvedKey.value = user.value
			? authScopeKey({
					databaseSlug: database.value?.slug,
					regionCode: region.value?.code ?? String(config.public.region ?? ""),
					sessionID: user.value.sessionID ?? sessionID.value,
				})
			: null;
	}
});
