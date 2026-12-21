<template>
	<NCard hoverable style="max-width: 300px;" :style="!!props.onLoggedIn ? 'margin: auto;' : ''">
		<NTabs ref="tabsInstRef" v-model:value="tabsValue" size="large" justify-content="center" animated>
			<NTabPane name="signin" :tab="t('signin')">
				<NForm ref="SigninFormRef" :model="SigninForm" @submit="SigninSubmit">
					<FieldS v-model="SigninForm" :schema="SigninColumns" />
					<NButtonGroup style="width: 100%;">
						<NButton attr-type="submit" type="primary" style="flex: 1;" secondary strong :loading="Loading.Signin">
							{{ t("signin") }}
						</NButton>
						<NTooltip v-if="isPasskeySupported" trigger="hover" :disabled="!passkeySigninHint">
							<template #trigger>
								<NButton
									type="primary"
									secondary
									strong
									:loading="Loading.PasskeySignin"
									:disabled="!canStartPasskeySignin"
									@click="SigninWithPasskey"
								>
									<template #icon>
										<NIcon>
											<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
												<circle cx="8" cy="8" r="3"/>
												<path d="M13 8a5 5 0 0 1 5 5v1h2v2h-2v2h-2v-2h-4.17"/>
												<line x1="8" y1="11" x2="8" y2="21"/>
											</svg>
										</NIcon>
									</template>
								</NButton>
							</template>
							{{ passkeySigninHint }}
						</NTooltip>
					</NButtonGroup>
					<NButton text type="primary" block style="margin-top: 12px;" @click="showPasswordResetRequest = true">
						{{ t("forgotPassword") }}
					</NButton>
				</NForm>
			</NTabPane>
			<NTabPane name="signup" :tab="t('signup')" :disabled="!usersTable?.allowedMethods?.includes('c')">
				<Form ref="SignupFormRef" v-model="SignupForm" table="users" @after-create="onAfterSignup" />
				<NButton @click="SignupFormRef?.create" type="primary" block secondary strong :loading="Loading.Signup">
					{{ t("signup") }}
				</NButton>
			</NTabPane>
		</NTabs>
	</NCard>

	<NModal
		v-model:show="showPasskeyEnrollment"
		@esc="onPasskeyEnrollmentClose"
		:closable="!passkeyEnrollmentForced"
		:mask-closable="!passkeyEnrollmentForced"
		preset="card"
		:title="t('passkey.enrollmentTitle')"
		style="width: min(420px, calc(100vw - 32px));"
	>
		<NFlex vertical :size="16">
			<NText>{{ t("passkey.enrollmentPrompt") }}</NText>
			<NFlex justify="end">
				<NButton
					v-if="!passkeyEnrollmentForced"
					:disabled="Loading.PasskeyRegistration"
					@click="skipPasskeyEnrollment"
				>
					{{ t("passkey.notNow") }}
				</NButton>
				<NButton
					type="primary"
					secondary
					strong
					:loading="Loading.PasskeyRegistration"
					@click="registerPasskeyAfterLogin"
				>
					{{ t("passkey.register") }}
				</NButton>
			</NFlex>
		</NFlex>
	</NModal>

	<NModal v-model:show="showPasswordResetRequest" preset="card" :title="t('forgotPassword')"
		style="width: min(420px, calc(100vw - 32px));">
		<NForm ref="ResetRequestFormRef" :model="ResetRequestForm" @submit="requestPasswordReset">
			<FieldS v-model="ResetRequestForm" :schema="ResetRequestColumns" />
			<NButton attr-type="submit" type="primary" block secondary strong :loading="Loading.PasswordResetRequest">
				{{ t("sendResetLink") }}
			</NButton>
		</NForm>
	</NModal>
</template>

<script lang="ts" setup>
import type { FormInst, TabsInst } from "naive-ui";
import { storePasswordCredential, usePasskeyAuth } from "#imports";

const props = defineProps<{ onLoggedIn?: () => void }>();

const config = useRuntimeConfig();
const Loading = useState<Record<string, boolean>>("Loading", () => ({}));
const {
	beginPasskeySignIn,
	ensurePasskeySupport,
	isPasskeySupported,
	registerCurrentUserPasskey,
} = usePasskeyAuth();

const SigninFormRef = ref<FormInst | null>(null);
const ResetRequestFormRef = ref<FormInst | null>(null);
const route = useRoute();
const tabsInstRef = ref<TabsInst | null>(null);
const tabsValue = ref((route.query.tab as string) ?? "signin"); // Default tab
const database = useState<Database>("database");
const redirectTo = useScopedCookie<string | null>(
	"redirectTo",
	database.value?.slug,
);
// The users table lives in the database metadata, which is loaded on every
// route (including /auth). The shared `table` state is only set by the `table`
// middleware on admin routes, so relying on it here left sign-up permanently
// disabled on the auth page.
const usersTable = computed<Table | undefined>(() =>
	database.value?.tables?.find(({ slug }) => slug === "users"),
);
const user = useState<User>("user");
const SignupForm = useState(() => ({
	role: "b4694ff1f8c483824582c1e2dc75f0f9",
}));
const SignupFormRef = ref<FormRef>();
const SigninForm = ref({
	username: "",
	password: "",
});
const ResetRequestForm = ref({ email: "" });
const showPasswordResetRequest = ref(false);
const showPasskeyEnrollment = ref(false);
let resolvePasskeyEnrollment: (() => void) | undefined;
const canStartPasskeySignin = computed(
	() => isPasskeySupported.value && !!SigninForm.value.username?.trim(),
);
const passkeySigninHint = computed(() => {
	if (!SigninForm.value.username?.trim())
		return t("passkey.signinHintUsername");

	return t("passkey.signinHintDevice");
});
const SigninColumns = computed<Schema>(() => [
	{
		key: "username",
		label: t("signinIdentifier"),
		type: "string",
		required: true,
		// `field.inputProps` are NInput **props**; NInput forwards its own
		// `inputProps` object onto the inner `<input>`, which is where a browser
		// password manager reads the autocomplete contract.
		inputProps: {
			inputProps: {
				id: "signin-username",
				autocomplete: "username",
				name: "username",
				autocapitalize: "none",
				spellcheck: "false",
			},
		},
	},
	{
		key: "password",
		type: "password",
		required: true,
		inputProps: {
			inputProps: {
				id: "signin-password",
				autocomplete: "current-password",
				name: "password",
			},
		},
	},
]);
const ResetRequestColumns: Schema = [
	{
		key: "email",
		type: "email",
		required: true,
	},
];

const Language = useScopedCookie<LanguagesType>(
	"language",
	database.value?.slug,
);
function onAfterSignup(data?: Item) {
	SigninForm.value.username = data?.username || "";
	tabsValue.value = "signin";
	tabsInstRef.value?.syncBarPosition();
}

const sessionID = useScopedCookie<string>("sid", database.value?.slug);

const isSafeRedirect = (value?: string) =>
	!!value &&
	value.startsWith("/") &&
	!value.startsWith("//") &&
	!value.endsWith("/auth") &&
	!value.includes("/auth?");

type LoginPayload = User & {
	sessionID: string;
	hasPasskey?: boolean;
	enrollmentRequired?: boolean;
};
type LoginResponse = apiResponse<LoginPayload>;

const passkeyEnrollmentForced = ref(false);
// True while the current session is server-restricted to enrollment. Cleared
// when enrollment rotates it to an authenticated session.
const sessionRestricted = ref(false);

function promptForPasskeyEnrollment() {
	showPasskeyEnrollment.value = true;
	return new Promise<void>((resolve) => {
		resolvePasskeyEnrollment = resolve;
	});
}

async function finishPasskeyEnrollment() {
	showPasskeyEnrollment.value = false;
	passkeyEnrollmentForced.value = false;
	await nextTick();
	resolvePasskeyEnrollment?.();
	resolvePasskeyEnrollment = undefined;
}

function skipPasskeyEnrollment() {
	finishPasskeyEnrollment();
}

function onPasskeyEnrollmentClose() {
	// A server-mandated enrollment (passkeyRequired role) cannot be dismissed:
	// the user must register a passkey before the session is usable. Returning
	// false tells Naive's Modal not to close on Escape.
	if (passkeyEnrollmentForced.value) return false;
	skipPasskeyEnrollment();
}

// Backdrop/X clicks only toggle v-model:show (@esc covers the Escape key
// alone). Without this, closing the modal that way hid it while the
// enrollment promise stayed pending — handleSuccessfulLogin never resumed
// and login hung on an infinite spinner instead of redirecting.
watch(showPasskeyEnrollment, (visible) => {
	if (!visible) void finishPasskeyEnrollment();
});

async function registerPasskeyAfterLogin() {
	if (Loading.value.PasskeyRegistration === true) return;

	Loading.value.PasskeyRegistration = true;
	try {
		const response = await registerCurrentUserPasskey();
		// Enrolling rotates a restricted session into a fresh authenticated one.
		// The tenant SID travels as a Bearer, so persist the new one before the
		// caller re-reads the database; otherwise later requests would present
		// the (now deleted) enrollment SID.
		const rotatedSID = response.result?.sessionID;
		if (typeof rotatedSID === "string") sessionID.value = rotatedSID;
		// A successful enrollment always yields an authenticated session.
		sessionRestricted.value = false;
		window.$message.success(
			response.message || t("passkey.registeredSuccessfully"),
		);
		finishPasskeyEnrollment();
	} catch (error: unknown) {
		window.$message.error(
			error instanceof Error ? error.message : t("passkey.registrationFailed"),
		);
	} finally {
		Loading.value.PasskeyRegistration = false;
	}
}

async function handleSuccessfulLogin(
	data: LoginResponse,
	offerPasskeyEnrollment = false,
	forcedEnrollment = false,
	documentNavigation = false,
) {
	sessionID.value = data.result.sessionID;
	window.$message.success(data.message);
	user.value = data.result;
	sessionRestricted.value = data.result.enrollmentRequired === true;

	// A restricted (`enrollment_required`) session is refused by the server on
	// every route except enrollment/status/signout, including this database
	// record. Read it once the session is authenticated — which, after a
	// password login for a mandatory-passkey role, is only after enrollment.
	const loadDatabase = async () => {
		try {
			database.value = (
				await $fetch<apiResponse<Database>>(
					`${useApiBase()}inicontent/databases/${database.value.slug}`,
					{
						credentials: "include",
						timeout: 8000,
						params: {
							[`${database.value.slug}_sid`]: sessionID.value,
						},
					},
				)
			).result;
		} catch {
			// Best-effort: the destination page re-reads the database record
			// through its own middleware. A failed prefetch must never stall
			// or strand an otherwise successful sign-in.
		}
	};

	if (!sessionRestricted.value) await loadDatabase();

	if (props?.onLoggedIn) {
		props.onLoggedIn();
		return;
	}

	// Resolve capability before deciding to show enrollment. A login can happen
	// before the mount-time probe finishes, and the modal must not appear on a
	// device where registration cannot complete.
	const passkeySupported = await ensurePasskeySupport();

	if (offerPasskeyEnrollment && passkeySupported && !data.result.hasPasskey) {
		passkeyEnrollmentForced.value = forcedEnrollment;
		await promptForPasskeyEnrollment();
	} else if (forcedEnrollment && !passkeySupported) {
		// The role requires a passkey, but this browser/device cannot create one.
		// Keep the session restricted and say why instead of opening a modal that
		// can only fail.
		window.$message.error(t("passkey.notSupported"));
	}

	// Enrollment (if it ran) rotated `sessionID` to an authenticated session, so
	// the database record is readable now. If the policy is mandatory but this
	// browser cannot do passkeys, the session stays restricted and the record
	// stays unavailable — the admin UI is expected to surface that.
	if (!sessionRestricted.value) await loadDatabase();

	const queryRedirectTo =
		typeof route.query.redirectTo === "string"
			? route.query.redirectTo
			: undefined;
	const target = isSafeRedirect(queryRedirectTo)
		? queryRedirectTo
		: isSafeRedirect(redirectTo.value ?? undefined)
			? redirectTo.value
			: undefined;
	const destination = target ? target : `${databaseRoutePrefix(route)}/admin`;

	// Chromium has already been handed the credential explicitly. Every other
	// password manager needs a real page change to see the sign-in complete;
	// without it Safari and Firefox leave the "save password" prompt unsaved.
	if (documentNavigation && typeof window !== "undefined") {
		window.location.assign(destination);
		return;
	}

	await navigateTo(destination);
}

async function SigninSubmit(e: Event) {
	e.preventDefault();
	SigninFormRef.value?.validate(async (errors) => {
		if (!errors) {
			const identifier = SigninForm.value.username.trim();
			if (!identifier) {
				window.$message.error(t("inputsAreInvalid"));
				return;
			}
			const bodyContent = {
				...(identifier.includes("@")
					? { email: identifier }
					: { username: identifier }),
				password: SigninForm.value.password,
			};
			if (Loading.value.Signin !== true) {
				Loading.value.Signin = true;
				try {
					const data = await $fetch<LoginResponse>(
						`${useApiBase()}${database.value.slug}/auth/signin`,
						{
							method: "PUT",
							body: bodyContent,
							params: {
								locale: Language.value,
							},
							credentials: "include",
						},
					);
					if (data.result?.id) {
						// Store against this tenant origin (domain or subdomain) so the
						// browser keeps a separate entry for each way the database is
						// reached. A rejected/unsupported store falls back to a document
						// navigation below.
						const stored = await storePasswordCredential({
							username: identifier,
							password: SigninForm.value.password,
						});
						await handleSuccessfulLogin(
							data,
							true,
							data.result?.enrollmentRequired === true,
							!stored,
						);
					} else window.$message.error(data.message);
				} catch (error) {
					window.$message.error(
						error instanceof Error ? error.message : t("signinFailed"),
					);
				} finally {
					Loading.value.Signin = false;
				}
			}
		} else window.$message.error(t("inputsAreInvalid"));
	});
}

async function SigninWithPasskey() {
	if (!canStartPasskeySignin.value) {
		window.$message.error(passkeySigninHint.value);
		return;
	}

	const identifier = SigninForm.value.username.trim();

	if (Loading.value.PasskeySignin === true) return;

	Loading.value.PasskeySignin = true;
	try {
		const data = await beginPasskeySignIn(identifier);
		if (data.result?.id) {
			await handleSuccessfulLogin(data);
		} else {
			window.$message.error(data.message);
		}
	} catch (error: unknown) {
		window.$message.error(
			error instanceof Error ? error.message : t("passkey.signinFailed"),
		);
	} finally {
		Loading.value.PasskeySignin = false;
	}
}

async function requestPasswordReset(event: Event) {
	event.preventDefault();
	try {
		await ResetRequestFormRef.value?.validate();
	} catch {
		window.$message.error(t("inputsAreInvalid"));
		return;
	}

	if (Loading.value.PasswordResetRequest) return;
	Loading.value.PasswordResetRequest = true;
	try {
		const data = await $fetch<apiResponse<boolean>>(
			`${useApiBase()}${database.value.slug}/auth/reset`,
			{
				method: "POST",
				body: toRaw(ResetRequestForm.value),
				credentials: "include",
				query: { locale: Language.value },
			},
		);
		if (data.result) {
			window.$message.success(data.message);
			showPasswordResetRequest.value = false;
			ResetRequestForm.value.email = "";
		} else window.$message.error(data.message);
	} catch (error: unknown) {
		const message = (error as { data?: { message?: string } })?.data?.message;
		window.$message.error(message ?? t("emailSendFailed"));
	} finally {
		Loading.value.PasswordResetRequest = false;
	}
}

useHead(() => ({
	title: `${t(database.value.slug)} | ${t("authentication")}`,
	link: [
		{ rel: "icon", href: database.value?.icon?.publicURL ?? "/favicon.ico" },
	],
}));
</script>
