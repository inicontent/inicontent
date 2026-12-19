import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
	canReloadForContainment,
	isContainmentReloadResponse,
} from "../app/composables/containmentReload.ts";
import {
	BROWSER_CONTAINMENT_VERSION,
	containmentHandshakeScript,
} from "../app/composables/containmentVersion.ts";

const here = dirname(fileURLToPath(import.meta.url));
const workerSource = readFileSync(
	join(here, "..", "public", "inicontent-containment-v1.js"),
	"utf8",
);

test("the early handshake answers the worker with the shared version", () => {
	const script = containmentHandshakeScript();
	assert.ok(script.includes(JSON.stringify(BROWSER_CONTAINMENT_VERSION)));
	assert.ok(script.includes("CONTAINMENT_IDENTIFY"));
	assert.ok(script.includes("serviceWorker"));
});

test("the worker handshake window is generous enough for a busy boot", () => {
	assert.ok(
		workerSource.includes("finish(false), 8000"),
		"worker handshake timeout should stay at 8000ms",
	);
});

test("the worker and the client share one containment version literal", () => {
	assert.ok(
		workerSource.includes(
			`const version = ${JSON.stringify(BROWSER_CONTAINMENT_VERSION)};`,
		),
		"worker version drifted from BROWSER_CONTAINMENT_VERSION",
	);
});

test("only the worker's stale-client envelope triggers reload recovery", () => {
	assert.equal(
		isContainmentReloadResponse(409, {
			code: 409,
			message: "Reload required before continuing",
		}),
		true,
	);
	assert.equal(
		isContainmentReloadResponse(409, {
			code: 409,
			message: "Some other conflict",
		}),
		false,
	);
	assert.equal(
		isContainmentReloadResponse(409, {
			code: 202,
			message: "Reload required before continuing",
		}),
		false,
	);
	assert.equal(isContainmentReloadResponse(200, null), false);
});

test("the reload guard prevents a stale-client reload loop", () => {
	const now = 1_000_000;
	assert.equal(canReloadForContainment(null, now), true);
	assert.equal(canReloadForContainment(now - 1_000, now), false);
	assert.equal(canReloadForContainment(now - 15_000, now), true);
});
