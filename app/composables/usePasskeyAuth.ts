import {
	browserSupportsPasskeys,
	browserSupportsWebAuthn,
	startAuthentication,
	startRegistration,
} from "@simplewebauthn/browser";
import { detectPasskeySupport } from "./passkeySupport.ts";

interface PasskeyBeginOptions {
	challenge: string;
	challengeRef?: string;
	[key: string]: unknown;
}

type PasskeyBeginResponse = apiResponse<PasskeyBeginOptions>;
/**
 * Registration begin returns the standard WebAuthn creation options plus our
 * `challengeRef` back-reference. Derived from `startRegistration`'s own
 * parameter type so the two cannot drift.
 */
type PasskeyRegisterBeginOptions = Parameters<
	typeof startRegistration
>[0]["optionsJSON"] & { challengeRef?: string };
type LoginPayload = User & { sessionID: string };
type LoginResponse = apiResponse<LoginPayload>;
type PasskeyRegisterResponse = apiResponse<Record<string, unknown>>;

export function usePasskeyAuth() {
	const database = useState<Database>("database");
	const language = useScopedCookie<LanguagesType>(
		"language",
		database.value?.slug,
	);
	const sessionID = useScopedCookie<string>("sid", database.value?.slug);

	const isPasskeySupported = ref(false);

	// Capability detection is async (it may ask the browser about a platform
	// authenticator). Share one probe so the button and the post-login modal
	// cannot disagree, and so a login that happens before mount can await it.
	let passkeySupport: Promise<boolean> | undefined;
	function ensurePasskeySupport(): Promise<boolean> {
		if (!passkeySupport) {
			passkeySupport = detectPasskeySupport({
				webAuthn: browserSupportsWebAuthn,
				passkeys: browserSupportsPasskeys,
			}).then((supported) => {
				isPasskeySupported.value = supported;
				return supported;
			});
		}
		return passkeySupport;
	}

	onMounted(() => {
		void ensurePasskeySupport();
	});

	function mapPasskeyError(error: unknown, fallback: string) {
		if (!(error instanceof Error)) return fallback;

		if (error.name === "AbortError") {
			return "Passkey prompt was closed before completion.";
		}

		if (error.name === "NotAllowedError") {
			return "Passkey verification was cancelled or not allowed.";
		}

		if (error.name === "InvalidStateError") {
			return "This device is already registered with a passkey for this account.";
		}

		return error.message || fallback;
	}

	async function beginPasskeySignIn(identifier: string) {
		const beginResponse = await $fetch<PasskeyBeginResponse>(
			`${useApiBase()}${database.value.slug}/auth/passkey/authenticate/begin`,
			{
				method: "PUT",
				credentials: "include",
				body: {
					identifier,
				},
				params: {
					locale: language.value,
					[`${database.value.slug}_sid`]: sessionID.value,
				},
			},
		);

		if (!beginResponse.result?.challenge) {
			throw new Error(
				beginResponse.message || "Passkey sign-in could not start",
			);
		}

		let credential: unknown;
		try {
			credential = await startAuthentication({
				optionsJSON: beginResponse.result,
			});
		} catch (error) {
			throw new Error(
				mapPasskeyError(error, "Passkey sign-in could not be completed"),
			);
		}

		return $fetch<LoginResponse>(
			`${useApiBase()}${database.value.slug}/auth/passkey/authenticate/complete`,
			{
				method: "PUT",
				credentials: "include",
				body: {
					identifier,
					challenge: beginResponse.result.challenge,
					challengeRef: beginResponse.result.challengeRef,
					credential,
				},
				params: {
					locale: language.value,
					[`${database.value.slug}_sid`]: sessionID.value,
				},
			},
		);
	}

	async function registerCurrentUserPasskey() {
		const beginResponse = await $fetch<
			apiResponse<PasskeyRegisterBeginOptions>
		>(`${useApiBase()}${database.value.slug}/auth/passkey/register/begin`, {
			method: "PUT",
			credentials: "include",
			body: {
				source: "auth",
			},
			params: {
				locale: language.value,
				[`${database.value.slug}_sid`]: sessionID.value,
			},
		});

		if (!beginResponse.result?.challenge) {
			throw new Error(
				beginResponse.message || "Passkey registration could not start",
			);
		}

		let credential: unknown;
		try {
			credential = await startRegistration({
				optionsJSON: beginResponse.result,
			});
		} catch (error) {
			throw new Error(
				mapPasskeyError(error, "Passkey registration could not be completed"),
			);
		}

		return $fetch<PasskeyRegisterResponse>(
			`${useApiBase()}${database.value.slug}/auth/passkey/register/complete`,
			{
				method: "PUT",
				credentials: "include",
				body: {
					challenge: beginResponse.result.challenge,
					challengeRef: beginResponse.result.challengeRef,
					credential,
				},
				params: {
					locale: language.value,
					[`${database.value.slug}_sid`]: sessionID.value,
				},
			},
		);
	}

	return {
		isPasskeySupported,
		ensurePasskeySupport,
		beginPasskeySignIn,
		registerCurrentUserPasskey,
	};
}
