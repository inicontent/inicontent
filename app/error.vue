<template>
	<!--
		Bootstrap failures render OUTSIDE the layout chain.
		When this error is registered during the very first navigation (e.g.
		the database middleware fails before anything is cached), Nuxt's root
		<Suspense> never settles while error.vue's lazy layout chain
		(dashboard → default → LazyHeader…) resolves, so the app stays blank.
		A synchronous panel here renders instantly instead — branded with the
		resolved database identity (or Inicontent) so it never looks like a
		foreign or broken page, e.g. on a PayPal cancel return.
	-->
	<div v-if="rendersStandalone" class="standalone-error">
		<NConfigProvider :theme="isDark ? darkTheme : undefined">
			<main class="error-panel">
				<header class="error-brand">
					<img
						v-if="brandIcon && !iconFailed"
						:src="brandIcon"
						alt=""
						width="30"
						height="30"
						class="error-brand-icon"
						@error="iconFailed = true"
					/>
					<span>{{ brandName }}</span>
				</header>
				<NResult :status="code" :title="message">
					<template #footer>
						<NFlex justify="center">
							<NButton href="/" tag="a" type="primary">{{
								t("home")
							}}</NButton>
							<NButton
								v-if="database?.slug"
								:href="adminPath"
								tag="a"
								secondary
								>{{ t("backToAdmin") }}</NButton
							>
						</NFlex>
					</template>
				</NResult>
				<p v-if="error?.statusCode" class="error-status">
					{{ error.statusCode }}
				</p>
			</main>
		</NConfigProvider>
	</div>

	<NuxtLayout v-else :name="layoutName">
		<NFlex vertical justify="center" align="center" style="min-height: 60vh">
			<NResult :status="code" :title="message" />
		</NFlex>
	</NuxtLayout>
</template>

<script setup lang="ts">
import { darkTheme, useOsTheme } from "naive-ui";
import type { NuxtError } from "#app";

type errorCodes =
	| "info"
	| "success"
	| "warning"
	| "error"
	| "404"
	| "403"
	| "500"
	| "418";
const { error } = defineProps({
	error: Object as () => NuxtError & { message: "database" | "table" | "item" },
});
const code = ref<errorCodes>();
const message = ref();

const route = useRoute();

const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

// Network failures while offline (mapped to 503/"offline" by the database
// middleware) get a friendly offline page — not a raw fetch stack trace.
const originDenied = error?.statusMessage === "originDenied";
// First-navigation failures before any tenant resolved (unknown database
// slug, unmatched route) hit the same trap as the offline case: the layout
// chain needs the very state the failed navigation never loaded, the root
// Suspense never settles, and the app stays blank (NUXT_E1005). Render those
// standalone too — once a database is resolved, errors keep their layout.
const database = useState<Database | undefined>("database", () => undefined);
const offlineCase = isOffline || error?.statusMessage === "offline";
const rendersStandalone =
	!!error && (originDenied || offlineCase || !database.value);

// Identity shown on the standalone panel: the resolved database when there
// is one, otherwise the platform itself.
const brandName = computed(
	() => database.value?.name || database.value?.slug || t("inicontent"),
);
const brandIcon = computed(
	() => database.value?.icon?.publicURL || "/favicon.ico",
);
const iconFailed = ref(false);
const adminPath = computed(() => `${databaseRoutePrefix(route)}/admin`);

// The standalone panel renders outside the layout's NConfigProvider, so it
// would otherwise always paint in the light theme. Mirror the app theme
// (persisted cookie, then OS preference) explicitly.
const themeCookie = useCookie<"light" | "dark">("theme", { sameSite: true });
const osTheme = useOsTheme();
const isDark = computed(() => (themeCookie.value ?? osTheme.value) === "dark");

// Region failures already carry a complete message (raw i18n key from the
// SaaS domain middleware, or pre-translated text from region.global.ts) —
// appending "Not Found" to them produced "Region not found Not Found".
const REGION_ERROR_KEYS = [
	"regionNotFound",
	"regionMismatch",
	"regionDisabled",
	"regionUnavailable",
	"regionCatalogUnavailable",
];

if (originDenied) {
	code.value = "warning";
	message.value = t("This {url} is not allowed", { url: "URL" });
} else if (offlineCase) {
	// offline branch
	code.value = "warning";
	message.value = t("offline");
} else if (error) {
	code.value = String(error.statusCode) as errorCodes;
	switch (error.statusCode) {
		case 404: {
			code.value = "warning";
			const statusKey = error.statusMessage ?? "";
			if (REGION_ERROR_KEYS.includes(statusKey)) {
				message.value = t(statusKey);
			} else if (["database", "table", "item"].includes(statusKey)) {
				message.value = `${t(statusKey)} ${t("notFound")}`;
			} else if (statusKey && statusKey !== "Not Found") {
				// Already-localized text (e.g. region.global.ts throws the
				// translated region message as the statusMessage).
				message.value = statusKey;
			} else {
				message.value = t("notFound");
			}
			break;
		}
		case 403:
			code.value = "warning";
			message.value = t("accessDenied");
			break;
		default:
			code.value = "error";
			message.value = t("internalServerError");
			console.clear();
			console.error(error);
			break;
	}
} else {
	code.value = "error";
	message.value = t("internalServerError");
}

// Every error page carries the brand identity in the tab title, matching
// the app's other pages (function form — evaluated reactively and applied
// after the suspense-resolved mount).
useHead(() => ({
	title: `${brandName.value} | ${message.value ?? ""}`,
}));

// Pages that run inside the "table" layout (with the sidebar menu) are
// /admin/tables/:slug/... (incl. backups/assets), /admin/dashboards and
// /admin/settings. Errors thrown there — like a 404 for a non-existing
// table — should render inside that layout so the user keeps the sidebar
// navigation instead of being dropped to the bare dashboard shell.
const tableErrorMessages = ["table", "item"];
const layoutName = computed(() => {
	if (error && tableErrorMessages.includes(error.statusMessage ?? ""))
		return "table";
	const segments = route.path.split("/").filter(Boolean);
	const tablesIndex = segments.indexOf("tables");
	if (tablesIndex !== -1 && segments[tablesIndex + 1]) return "table";
	if (
		route.path.includes("/admin/dashboards") ||
		route.path.includes("/admin/settings")
	)
		return "table";
	return "dashboard";
});
</script>

<style scoped>
.standalone-error {
	min-height: 100vh;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 24px;
	background:
		linear-gradient(160deg, rgba(249, 115, 22, 0.1), transparent 55%),
		#ffffff;
}

body.dark .standalone-error {
	background:
		linear-gradient(160deg, rgba(249, 115, 22, 0.16), transparent 55%),
		#101014;
}

.error-panel {
	width: 100%;
	max-width: 560px;
	text-align: center;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.error-brand {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	font-weight: 750;
	font-size: 1.25rem;
}

.error-brand-icon {
	width: 30px;
	height: 30px;
	border-radius: 8px;
	object-fit: contain;
}

.error-status {
	opacity: 0.55;
	font-size: 0.85rem;
	margin: 0;
}
</style>
