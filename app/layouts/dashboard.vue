<template>
	<NuxtLayout name="default">
		<NLayout position="absolute">
			<NScrollbar id="iniHeader" style="max-height: 65px" xScrollable trigger="none">
				<NLayoutHeader style="height: 64px; padding: 15px 24px" bordered>
					<LazyHeader />
				</NLayoutHeader>
			</NScrollbar>
			<NLayoutContent id="container" position="absolute"
				content-style="padding: 24px;height: fit-content"
				:native-scrollbar="false">
				<slot></slot>
			</NLayoutContent>
		</NLayout>

		<NModal v-model:show="showAuthModal" :mask-closable="false" :close-on-esc="false">
			<Auth v-if="showAuthModal" :onLoggedIn />
		</NModal>

		<!-- Global conflict resolution modal: auto-opens when an offline edit
		     collides with the server during sync; also reachable from the
		     SyncStatus popover in the header. -->
		<OfflineConflictModal />

		<LazyAssetPreview />
	</NuxtLayout>
</template>

<script setup lang="ts">
import { authScopeKey } from "../composables/authScope";
import { useRegionSelectionState } from "../composables/useRegionSelectionState.ts";

// onBeforeUpdate(() => {
//     clearNuxtState("translations");
// })

const config = useRuntimeConfig();
const route = useRoute();
const database = useState<Database>("database");
const user = useState<User | undefined>("user");
const region = useRegionSelectionState();
const authResolvedKey = useState<string | null>("authResolvedKey", () => null);

const sessionID = useScopedCookie<string>("sid", database.value?.slug);

const showAuthModal = ref(false);
const authCheckFailCount = ref(0);
const AUTH_CHECK_MAX_FAILS = 3;

const currentAuthScope = computed(() =>
	authScopeKey({
		databaseSlug: database.value?.slug,
		regionCode: region.value?.code ?? String(config.public.region ?? ""),
		sessionID: user.value?.sessionID ?? sessionID.value,
	}),
);

async function checkAuth() {
	if (showAuthModal.value || String(route.name).includes("auth")) return;

	// The user middleware already resolved this exact tenant/region/session
	// during the current navigation. Repeating auth/current here adds a
	// request, a preflight and API queueing to every dashboard mount.
	if (user.value?.id && authResolvedKey.value === currentAuthScope.value)
		return;

	if (!sessionID.value && !user.value?.sessionID) {
		showAuthModal.value = true;
		return;
	}

	try {
		const data = await $fetch<{ result: boolean }>(
			`${useApiBase()}${database.value.slug}/auth/current`,
			{
				credentials: "include",
				query: {
					isSignedIn: true,
					...(sessionID.value
						? { [`${database.value.slug}_sid`]: sessionID.value }
						: {}),
				},
			},
		);
		authCheckFailCount.value = 0;
		if (!data.result) {
			showAuthModal.value = true;
		} else {
			authResolvedKey.value = currentAuthScope.value;
		}
	} catch (error) {
		// Do not force logout on a single transient network/server error.
		authCheckFailCount.value += 1;
		if (authCheckFailCount.value >= AUTH_CHECK_MAX_FAILS) {
			showAuthModal.value = true;
		}
	}
}

function onLoggedIn() {
	showAuthModal.value = false;
	authCheckFailCount.value = 0;
	// User and sessionID are already updated in Auth component
}

onMounted(async () => {
	checkAuth();
});
</script>