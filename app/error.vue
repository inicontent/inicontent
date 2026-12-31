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
	<div
		v-if="rendersStandalone"
		class="standalone-error"
		:class="{ 'is-dark': isDark }"
	>
		<NConfigProvider
			:theme="isDark ? darkTheme : undefined"
			:theme-overrides="brandThemeOverrides"
		>
			<main class="error-card">
				<header class="error-brand">
					<img
						v-if="brandIcon && !iconFailed"
						:src="brandIcon"
						alt=""
						width="34"
						height="34"
						class="error-brand-icon"
						@error="iconFailed = true"
					/>
					<span v-else class="error-brand-mark">
						<Icon name="tabler:database" />
					</span>
					<span class="error-brand-text">
						<span class="error-brand-name">{{ brandName }}</span>
						<span v-if="brandSlug" class="error-brand-slug">{{
							brandSlug
						}}</span>
					</span>
				</header>

				<NResult
					:status="code"
					:title="message"
					:description="hint"
					class="error-result"
				>
					<template #footer>
						<NFlex justify="center" :size="12">
							<NButton href="/" tag="a" type="primary" size="large">{{
								t("home")
							}}</NButton>
							<NButton
								v-if="database?.slug"
								:href="adminPath"
								tag="a"
								size="large"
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
			<NResult :status="code" :title="message" :description="hint" />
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
const hint = ref();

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
const brandSlug = computed(() => {
	const slug = database.value?.slug;
	return slug && slug !== brandName.value ? slug : "";
});
const brandIcon = computed(
	() => database.value?.icon?.publicURL || "/favicon.ico",
);
const iconFailed = ref(false);
const adminPath = computed(() => `${databaseRoutePrefix(route)}/admin`);

// The standalone panel renders outside the layout's NConfigProvider, so it
// would otherwise always paint in the light theme with Naive's default
// green primary. Mirror the app theme (persisted cookie, then OS
// preference) and the brand primary explicitly.
const themeCookie = useCookie<"light" | "dark">("theme", { sameSite: true });
const osTheme = useOsTheme();
const isDark = computed(() => (themeCookie.value ?? osTheme.value) === "dark");
const brandThemeOverrides = {
	common: {
		primaryColor: "#f97316",
		primaryColorHover: "#fb923c",
		primaryColorPressed: "#ea580c",
		primaryColorSuppl: "#c2410c",
		borderRadius: "12px",
	},
};

// This component can render before loadTranslations() has merged the
// active locale (initial-navigation failures), in which case t() returns
// the key itself (humanized). Fall back to the English copy for hints so
// the page never shows raw keys; once translations load, t() wins.
function tr(key: string, fallback: string): string {
	const value = t(key);
	const normalized = value?.toLowerCase().replace(/[^a-z0-9]/g, "");
	return !value || normalized === key.toLowerCase() ? fallback : value;
}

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
	hint.value = tr(
		"errorDomainHint",
		"This address is not allowed to open Inicontent here. Open the app from its own domain instead.",
	);
} else if (offlineCase) {
	// offline branch
	code.value = "warning";
	message.value = t("offline");
	hint.value = tr(
		"errorOfflineHint",
		"Check your internet connection, then try again. Anything you already saved on this device is still here.",
	);
} else if (error) {
	code.value = String(error.statusCode) as errorCodes;
	switch (error.statusCode) {
		case 404: {
			code.value = "warning";
			const statusKey = error.statusMessage ?? "";
			if (REGION_ERROR_KEYS.includes(statusKey)) {
				message.value = t(statusKey);
				hint.value = tr(
					"errorRegionHint",
					"This link may be outdated, or the region may be temporarily unavailable. Try again in a moment, or return home.",
				);
			} else if (["database", "table", "item"].includes(statusKey)) {
				message.value = `${t(statusKey)} ${t("notFound")}`;
				hint.value = tr(
					"errorNotFoundHint",
					"This page does not exist. Check the address for typos, or use the buttons below to get back.",
				);
			} else if (statusKey && statusKey !== "Not Found") {
				// Already-localized text (e.g. region.global.ts throws the
				// translated region message as the statusMessage).
				message.value = statusKey;
				hint.value = tr(
					"errorRegionHint",
					"This link may be outdated, or the region may be temporarily unavailable. Try again in a moment, or return home.",
				);
			} else {
				message.value = t("notFound");
				hint.value = tr(
					"errorNotFoundHint",
					"This page does not exist. Check the address for typos, or use the buttons below to get back.",
				);
			}
			break;
		}
		case 403:
			code.value = "warning";
			message.value = t("accessDenied");
			hint.value = tr(
				"errorAccessHint",
				"You do not have permission to view this page. Sign in with an account that has access, or return home.",
			);
			break;
		default:
			code.value = "error";
			message.value = t("internalServerError");
			hint.value = tr(
				"errorGenericHint",
				"Something went wrong on our side. Please try again in a moment — if it keeps happening, contact support.",
			);
			console.clear();
			console.error(error);
			break;
	}
} else {
	code.value = "error";
	message.value = t("internalServerError");
	hint.value = tr(
		"errorGenericHint",
		"Something went wrong on our side. Please try again in a moment — if it keeps happening, contact support.",
	);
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
	/* System stack only: the layouts load Cairo via main.css normally, but
	   importing it here made the standalone panel (which can render before
	   any layout) capture/render with unresolved variable-font glyphs. */
	font-family:
		system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial,
		sans-serif;
	/* No global reset has loaded on this standalone path, so the defaults
	   are content-box: width:min(560px,100%) plus the card's padding then
	   overflowed a phone viewport by exactly that padding. */
	box-sizing: border-box;
	min-height: 100vh;
	min-height: 100dvh;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 24px;
	background:
		radial-gradient(720px 420px at 50% -8%, rgba(249, 115, 22, 0.16), transparent 65%),
		linear-gradient(180deg, #fff7ed 0%, #ffffff 55%);
}

.standalone-error.is-dark {
	background:
		radial-gradient(720px 420px at 50% -8%, rgba(249, 115, 22, 0.2), transparent 65%),
		linear-gradient(180deg, #1a0f06 0%, #0c0c0e 60%);
}

.error-card {
	box-sizing: border-box;
	width: min(560px, 100%);
	background: #ffffff;
	border: 1px solid rgba(234, 88, 12, 0.16);
	border-radius: 20px;
	box-shadow:
		0 24px 60px -24px rgba(124, 45, 18, 0.28),
		0 4px 16px rgba(15, 23, 42, 0.06);
	padding: 36px 36px 28px;
	text-align: center;
}

.standalone-error.is-dark .error-card {
	background: #17171c;
	border-color: rgba(249, 115, 22, 0.22);
	box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.7);
}

.error-brand {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 12px;
	margin-bottom: 10px;
}

.error-brand-icon {
	width: 38px;
	height: 38px;
	border-radius: 10px;
	object-fit: contain;
}

.error-brand-mark {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 38px;
	height: 38px;
	border-radius: 10px;
	background: #f97316;
	color: #ffffff;
	font-size: 20px;
}

.error-brand-text {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	/* Long database names must shrink/wrap inside the header instead of
	   pushing it past the card edge on narrow screens. */
	min-width: 0;
	line-height: 1.15;
}

.error-brand-name {
	font-weight: 750;
	font-size: 1.2rem;
	overflow-wrap: anywhere;
	/* Explicit colors: inheriting the (possibly dark-mode) body color on
	   the white card failed contrast audits. #5f6b76 is 5.4:1 on white. */
	color: #111827;
}

.standalone-error.is-dark .error-brand-name {
	color: #f8fafc;
}

.error-brand-slug {
	font-size: 0.82rem;
	color: #5f6b76;
	overflow-wrap: anywhere;
}

.standalone-error.is-dark .error-brand-slug {
	color: #b8bec9;
}

.error-result :deep(.n-result-icon svg) {
	width: 76px;
	height: 76px;
}

.error-result :deep(.n-result-header .n-result-title) {
	font-size: 1.7rem;
	font-weight: 750;
}

.error-status {
	/* Was opacity:.5 over inherited text color (~2.5:1). Solid AA gray. */
	color: #5f6b76;
	font-size: 0.82rem;
	margin: 14px 0 0;
	letter-spacing: 0.08em;
}

.standalone-error.is-dark .error-status {
	color: #b8bec9;
}

@media (max-width: 560px) {
	.standalone-error {
		padding: 16px;
	}

	.error-card {
		padding: 26px 20px 22px;
		border-radius: 16px;
	}

	.error-brand-icon,
	.error-brand-mark {
		width: 32px;
		height: 32px;
	}

	.error-brand-name {
		font-size: 1.05rem;
	}

	.error-result :deep(.n-result-icon svg) {
		width: 56px;
		height: 56px;
	}

	.error-result :deep(.n-result-header .n-result-title) {
		font-size: 1.35rem;
		line-height: 1.2;
	}

	/* Home + Back to admin side by side overflow a phone card; stack them
	   full-width (NFlex sets direction inline, hence !important). */
	.error-result :deep(.n-flex) {
		flex-direction: column !important;
		align-items: stretch !important;
	}

	.error-result :deep(.n-button) {
		/* Buttons are content-box on this reset-less path too: width:100%
		   plus their horizontal padding overflowed the card by ~15px. */
		box-sizing: border-box;
		width: 100%;
	}
}
</style>
