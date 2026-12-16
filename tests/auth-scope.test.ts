import { strict as assert } from "node:assert";
import { test } from "node:test";
import { authScopeKey } from "../app/composables/authScope.ts";
import { REGIONAL_STATE_KEYS } from "../app/composables/region.ts";

test("auth scope is stable for the same tenant, region and session", () => {
	assert.equal(
		authScopeKey({
			databaseSlug: "alpha",
			regionCode: "eu",
			sessionID: "sid-a",
		}),
		authScopeKey({
			databaseSlug: "alpha",
			regionCode: "eu",
			sessionID: "sid-a",
		}),
	);
});

test("tenant, region and session changes each invalidate the skip", () => {
	const base = authScopeKey({
		databaseSlug: "alpha",
		regionCode: "eu",
		sessionID: "sid-a",
	});
	assert.notEqual(
		base,
		authScopeKey({
			databaseSlug: "beta",
			regionCode: "eu",
			sessionID: "sid-a",
		}),
	);
	assert.notEqual(
		base,
		authScopeKey({
			databaseSlug: "alpha",
			regionCode: "sa-1",
			sessionID: "sid-a",
		}),
	);
	assert.notEqual(
		base,
		authScopeKey({
			databaseSlug: "alpha",
			regionCode: "eu",
			sessionID: "sid-b",
		}),
	);
});

test("region switches clear the resolved auth scope", () => {
	assert.ok(REGIONAL_STATE_KEYS.includes("authResolvedKey"));
});
