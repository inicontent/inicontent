import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
	parseRegionSelection,
	resolveSelectionAgainstCatalog,
	shouldClearUnvalidatedRegionSelection,
	toRegionOption,
} from "../app/composables/region.ts";

const catalog = [
	toRegionOption({
		code: "eu",
		name: "Europe",
		apiUrl: "https://eu-api.inicontent.com",
		enabled: true,
	}),
].filter((entry): entry is NonNullable<typeof entry> => entry !== null);

test("a stale region cookie is not a valid request target", () => {
	const stale = parseRegionSelection(
		JSON.stringify({
			code: "retired",
			apiUrl: "https://retired.api.inicontent.com",
		}),
	);
	assert.ok(stale);
	assert.equal(resolveSelectionAgainstCatalog(stale, catalog), null);
});

test("a double-encoded region cookie still parses (reload persistence)", () => {
	// useCookie<string> stores the JSON selection stringified once more, so
	// the cookie value on read is a quoted JSON literal. Hydration must
	// unwrap it or the persisted selection is lost on every reload.
	const selection = { code: "eu", apiUrl: "https://eu-api.inicontent.com" };
	const cookieValue = JSON.stringify(JSON.stringify(selection));
	assert.deepEqual(parseRegionSelection(cookieValue), selection);
	assert.deepEqual(
		resolveSelectionAgainstCatalog(parseRegionSelection(cookieValue), catalog),
		selection,
	);
});

test("malformed persisted region state is discarded", () => {
	assert.equal(parseRegionSelection("%7Bnot-json"), null);
	assert.equal(parseRegionSelection('{"code":"eu"}'), null);
	assert.equal(parseRegionSelection("https://not-a-selection"), null);
});

test("a catalog URL change invalidates the persisted selection", () => {
	const stale = parseRegionSelection(
		JSON.stringify({
			code: "eu",
			apiUrl: "https://old-eu-api.inicontent.com",
		}),
	);
	assert.ok(stale);
	assert.equal(resolveSelectionAgainstCatalog(stale, catalog), null);
});

test("a current selection survives catalog validation", () => {
	const current = parseRegionSelection(
		JSON.stringify({
			code: "eu",
			apiUrl: "https://eu-api.inicontent.com",
		}),
	);
	assert.deepEqual(resolveSelectionAgainstCatalog(current, catalog), {
		code: "eu",
		apiUrl: "https://eu-api.inicontent.com",
	});
});

test("an online app drops an unvalidated plain selection instead of using it", () => {
	assert.equal(
		shouldClearUnvalidatedRegionSelection({
			hasSelection: true,
			explicitRegion: false,
			pinned: false,
			online: true,
		}),
		true,
	);
});

test("no boot caller initializes the shared region state to null", () => {
	// `useState` keeps the first initializer for a key. Callers that grabbed
	// REGION_STATE_KEY with `() => null` (useRegionSession inside useRegion
	// itself, useApiBase, middleware, layouts…) ran before useRegion's
	// cookie-derived init and silently dropped the persisted selection on
	// every reload. All readers must go through useRegionSelectionState,
	// which initializes from the cookie at every call site.
	const here = dirname(fileURLToPath(import.meta.url));
	const appDir = join(here, "..", "app");
	const offenders: string[] = [];
	const walk = (dir: string) => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const full = join(dir, entry.name);
			if (entry.isDirectory()) walk(full);
			else if (
				/\.(ts|vue)$/.test(entry.name) &&
				!entry.name.endsWith(".debug-backup")
			) {
				if (
					full.endsWith("useRegion.ts") ||
					full.endsWith("useRegionSelectionState.ts") ||
					full.endsWith("region.ts")
				)
					continue;
				if (readFileSync(full, "utf8").includes("REGION_STATE_KEY"))
					offenders.push(full);
			}
		}
	};
	for (const dir of ["composables", "middleware", "plugins", "layouts"])
		walk(join(appDir, dir));
	assert.deepEqual(offenders, []);
	const helper = readFileSync(
		join(appDir, "composables", "useRegionSelectionState.ts"),
		"utf8",
	);
	assert.ok(
		helper.includes("export function useRegionSelectionState()"),
		"shared initializer helper must exist",
	);
	assert.ok(
		helper.includes("parseRegionSelection(cookie.value)"),
		"helper must derive the initial selection from the persisted cookie",
	);
});

test("offline, explicit and pinned selections keep fail-closed behavior", () => {
	assert.equal(
		shouldClearUnvalidatedRegionSelection({
			hasSelection: true,
			explicitRegion: false,
			pinned: false,
			online: false,
		}),
		false,
	);
	assert.equal(
		shouldClearUnvalidatedRegionSelection({
			hasSelection: true,
			explicitRegion: true,
			pinned: false,
			online: true,
		}),
		false,
	);
	assert.equal(
		shouldClearUnvalidatedRegionSelection({
			hasSelection: true,
			explicitRegion: false,
			pinned: true,
			online: true,
		}),
		false,
	);
	assert.equal(
		shouldClearUnvalidatedRegionSelection({
			hasSelection: false,
			explicitRegion: false,
			pinned: false,
			online: true,
		}),
		false,
	);
});
