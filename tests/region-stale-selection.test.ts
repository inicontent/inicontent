import { strict as assert } from "node:assert";
import { test } from "node:test";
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
		resolveSelectionAgainstCatalog(
			parseRegionSelection(cookieValue),
			catalog,
		),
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
