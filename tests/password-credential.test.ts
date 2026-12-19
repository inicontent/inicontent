/**
 * Password-credential storage contract.
 *
 * Chromium is handed the confirmed credentials explicitly, scoped to the
 * current origin. Browsers without `PasswordCredential` (Safari, Firefox) must
 * get a real document navigation instead; that fallback is pinned in
 * `password-manager-contract.test.ts`.
 */

import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
	canStorePasswordCredential,
	passwordCredentialEnvironment,
	storePasswordCredential,
} from "../app/composables/passwordCredential.ts";

type CredentialInit = { id: string; password: string; name?: string };

function fakeEnvironment(
	options: { supported?: boolean; reject?: boolean } = {},
) {
	const stored: CredentialInit[] = [];
	const supported = options.supported !== false;
	const PasswordCredential = supported
		? class {
				init: CredentialInit;
				constructor(init: CredentialInit) {
					this.init = init;
					stored.push(init);
				}
			}
		: undefined;
	const credentials = supported
		? {
				store: async (credential: unknown) => {
					if (options.reject) throw new Error("rejected");
					return credential;
				},
			}
		: undefined;
	return { environment: { PasswordCredential, credentials }, stored };
}

test("the browser can store a password credential when the API exists", () => {
	const { environment } = fakeEnvironment();
	assert.equal(canStorePasswordCredential(environment), true);
});

test("the API is unavailable in a non-browser or unsupported environment", () => {
	assert.equal(
		canStorePasswordCredential(passwordCredentialEnvironment()),
		false,
	);
	assert.equal(
		canStorePasswordCredential(
			fakeEnvironment({ supported: false }).environment,
		),
		false,
	);
});

test("confirmed credentials are stored under the current origin username", async () => {
	const { environment, stored } = fakeEnvironment();
	const saved = await storePasswordCredential(
		{ username: "  karim@example.com  ", password: "correct horse" },
		environment,
	);

	assert.equal(saved, true);
	assert.deepEqual(stored, [
		{
			id: "karim@example.com",
			password: "correct horse",
			name: "karim@example.com",
		},
	]);
});

test("a display name is kept for the password manager entry", async () => {
	const { environment, stored } = fakeEnvironment();
	await storePasswordCredential(
		{ username: "karim", password: "secret", name: " Karim Amahtil " },
		environment,
	);
	assert.equal(stored[0]?.name, "Karim Amahtil");
});

test("empty credentials are never stored", async () => {
	const { environment, stored } = fakeEnvironment();
	assert.equal(
		await storePasswordCredential(
			{ username: "  ", password: "secret" },
			environment,
		),
		false,
	);
	assert.equal(
		await storePasswordCredential(
			{ username: "karim", password: "" },
			environment,
		),
		false,
	);
	assert.equal(stored.length, 0);
});

test("a rejected store reports false so the caller uses a document navigation", async () => {
	const { environment } = fakeEnvironment({ reject: true });
	assert.equal(
		await storePasswordCredential(
			{ username: "karim", password: "secret" },
			environment,
		),
		false,
	);
});

test("a hanging credential store times out into the fallback", async () => {
	const hanging = {
		PasswordCredential: class {
			init: CredentialInit;
			constructor(init: CredentialInit) {
				this.init = init;
			}
		},
		credentials: {
			store: () => new Promise<unknown>(() => {}),
		},
	};
	const started = Date.now();
	const saved = await storePasswordCredential(
		{ username: "karim@example.com", password: "correct horse" },
		hanging,
		50,
	);
	assert.equal(saved, false);
	assert.ok(Date.now() - started < 500, "store must not stall sign-in");
});
