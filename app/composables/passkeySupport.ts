/**
 * Passkey capability detection.
 *
 * `PublicKeyCredential` existing in the browser is **not** enough: Chromium
 * exposes the WebAuthn API on desktops that have no platform authenticator and
 * no cross-device transport, where a passkey prompt can never complete. The
 * browser's own capability probe (`browserSupportsPasskeys`) also requires a
 * usable authenticator, so the sign-in button and the enrollment modal are
 * only offered when a passkey can actually be used.
 *
 * The probe is injected so this stays testable outside a browser.
 */

export interface PasskeySupportProbe {
	/** The WebAuthn API is present (and the page is a secure context). */
	webAuthn: () => boolean;
	/** A platform authenticator or hybrid/cross-device transport is usable. */
	passkeys: () => Promise<boolean>;
}

export async function detectPasskeySupport(
	probe: PasskeySupportProbe,
): Promise<boolean> {
	if (!probe.webAuthn()) return false;
	try {
		return await probe.passkeys();
	} catch {
		// A thrown capability probe is not proof of support.
		return false;
	}
}
