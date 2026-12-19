/**
 * Password-manager integration contract (M3).
 *
 * The browser offers to save a database's administrator credentials only if the
 * sign-in inputs carry the standard autocomplete contract. These assertions are
 * deliberately source-level: the values have to be reachable by a real password
 * manager, and `field.inputProps` in this codebase are **NInput props**, so the
 * hints must be nested under NInput's own `inputProps` (the object it forwards
 * onto the inner `<input>`). A flat `autocomplete` would land on the wrapper
 * div and be invisible to the browser.
 *
 * No browser is driven here; this guards the wiring that a device test would
 * otherwise be the only way to catch.
 */

import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = join(import.meta.dirname, "..");

function source(relative: string): string {
	return readFileSync(join(root, relative), "utf8");
}

test("the sign-in form declares the username + current-password contract", () => {
	const auth = source("app/components/Auth/index.vue");
	assert.match(auth, /autocomplete:\s*"username"/);
	assert.match(auth, /autocomplete:\s*"current-password"/);
	// Named and identified inputs are the fields password managers match on.
	assert.match(auth, /name:\s*"username"/);
	assert.match(auth, /name:\s*"password"/);
	assert.match(auth, /id:\s*"signin-username"/);
	assert.match(auth, /id:\s*"signin-password"/);
	// Nested, not flat: NInput copies this onto the inner <input>.
	assert.match(auth, /inputProps:\s*\{\s*inputProps:\s*\{/);
});

test("a confirmed password is stored explicitly for the current origin", () => {
	const auth = source("app/components/Auth/index.vue");
	// The SPA's fetch + router navigation is not a reliable save signal in every
	// browser, so the confirmed credentials are handed to the credential API.
	assert.match(auth, /storePasswordCredential\(\{/);
	assert.match(auth, /username:\s*identifier/);
	assert.match(auth, /password:\s*SigninForm\.value\.password/);
});

test("browsers without the credential API finish with a document navigation", () => {
	const auth = source("app/components/Auth/index.vue");
	// Safari and Firefox do not implement PasswordCredential. When the explicit
	// store fails or is unavailable, the login must unload the page so their
	// password managers observe a completed sign-in.
	assert.match(
		auth,
		/if\s*\(documentNavigation[\s\S]*?window\.location\.assign\(destination\)/,
	);
	assert.match(auth, /!stored/);
});

test("the create form offers the new-password contract", () => {
	const dashboard = source("app/components/Dashboard.vue");
	assert.match(dashboard, /autocomplete:\s*"new-password"/);
	assert.match(dashboard, /autocomplete:\s*"off"/);
	// Both passwords use it; a single occurrence would silently drop one field.
	assert.equal(
		dashboard.match(/autocomplete:\s*"new-password"/g)?.length,
		2,
		"both administrator password fields declare new-password",
	);
});

test("post-create login links go straight to /auth (no alias, no region param)", () => {
	// The /login alias page was removed: links point directly at the real
	// sign-in page on the tenant host, which already encodes the region.
	assert.equal(
		existsSync(join(root, "app/pages/login.vue")),
		false,
		"the /login alias page must not exist",
	);
	assert.match(
		source("app/composables/region.ts"),
		/`https:\/\/\$\{host\}\/auth`/,
	);
});

test("the post-create sign-in link is on the database host, not the admin host", () => {
	// A browser associates saved credentials with the origin the form was
	// submitted from, so the link must point at `slug.region.inicontent.com`,
	// never at this administration host. The URL builder is pure and covered by
	// `database-hostname.test.ts`; this pins that the form uses it.
	const dashboard = source("app/components/Dashboard.vue");
	assert.match(dashboard, /resolveDatabaseLoginUrl\(/);
	const region = source("app/composables/region.ts");
	assert.match(region, /export function resolveDatabaseLoginUrl\(/);
});
