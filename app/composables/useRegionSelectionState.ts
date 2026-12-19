import {
	parseRegionSelection,
	REGION_COOKIE,
	REGION_STATE_KEY,
	type RegionSelection,
} from "./region.ts";

/**
 * The shared region selection state, initialized from the persisted cookie.
 *
 * Every reader must go through here: `useState` keeps the FIRST initializer
 * that runs for a key, so callers that grabbed the state with a `() => null`
 * initializer poisoned the persisted selection for the whole boot (the
 * selection was lost on every reload, whatever the parser returned).
 * Initializing from the cookie at every call site makes first-caller-wins
 * harmless — whoever runs first derives the same persisted selection.
 */
export function useRegionSelectionState() {
	const cookie = useCookie<string | null>(REGION_COOKIE, { sameSite: true });
	const initialSelection = parseRegionSelection(cookie.value);
	return useState<RegionSelection | null>(
		REGION_STATE_KEY,
		() => initialSelection,
	);
}
