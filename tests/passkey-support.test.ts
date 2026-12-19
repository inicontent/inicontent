/**
 * Passkey capability gating.
 *
 * A device/browser that exposes `PublicKeyCredential` may still have no
 * authenticator to complete a passkey prompt, so the login button and the
 * enrollment modal must wait for the stronger capability probe.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { detectPasskeySupport } from "../app/composables/passkeySupport.ts";

const root = join(import.meta.dirname, "..");

function source(relative: string): string {
	return readFileSync(join(root, relative), "utf8");
}

test("no WebAuthn API means no passkey support", async () => {
	let probed = false;
	const supported = await detectPasskeySupport({
		webAuthn: () => false,
		passkeys: async () => {
			probed = true;
			return true;
		},
	});
	assert.equal(supported, false);
	assert.equal(probed, false, "the authenticator probe is never reached");
});

test("WebAuthn with a usable authenticator is supported", async () => {
	assert.equal(
		await detectPasskeySupport({
			webAuthn: () => true,
			passkeys: async () => true,
		}),
		true,
	);
});

test("WebAuthn without a usable authenticator is unsupported", async () => {
	assert.equal(
		await detectPasskeySupport({
			webAuthn: () => true,
			passkeys: async () => false,
		}),
		false,
	);
});

test("a failing capability probe fails closed", async () => {
	assert.equal(
		await detectPasskeySupport({
			webAuthn: () => true,
			passkeys: async () => {
				throw new Error("unsupported");
			},
		}),
		false,
	);
});

test("the login UI gates the passkey button and enrollment on the capability probe", () => {
	const auth = source("app/components/Auth/index.vue");
	const passkey = source("app/composables/usePasskeyAuth.ts");

	// The API-existence check alone is not enough: the shared helper must use
	// the browser's authenticator-aware probe.
	assert.match(passkey, /browserSupportsPasskeys/);
	assert.match(passkey, /detectPasskeySupport\(/);
	assert.match(passkey, /ensurePasskeySupport/);

	// The sign-in button is only rendered when support is confirmed.
	assert.match(auth, /v-if="isPasskeySupported"/);

	// Enrollment is only offered after awaiting that same probe, so a login
	// that races the mount-time detection cannot open the modal on a device
	// without a usable authenticator.
	assert.match(auth, /const passkeySupported = await ensurePasskeySupport\(\)/);
	assert.match(
		auth,
		/if \(\s*offerPasskeyEnrollment &&\s*passkeySupported &&\s*!data\.result\.hasPasskey\s*\) \{[\s\S]*?promptForPasskeyEnrollment\(\)/,
	);
});

test("a hanging authenticator probe times out instead of stalling", async () => {
	const started = Date.now();
	const supported = await detectPasskeySupport(
		{
			webAuthn: () => true,
			passkeys: () => new Promise<boolean>(() => {}),
		},
		50,
	);
	assert.equal(supported, false);
	assert.ok(Date.now() - started < 500, "probe must resolve quickly");
});
