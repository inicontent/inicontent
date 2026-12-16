/**
 * Recovery for the browser-containment worker's "stale client" response.
 *
 * The worker answers a non-shell request from a client it cannot identify with
 * `409 { code: 409, message: "Reload required before continuing" }`. That is a
 * worker handshake failure, not a region or authorization decision. Treating it
 * as a normal API error can strand the SPA on a blank page, so the client
 * recognises the exact envelope and performs a single guarded reload.
 *
 * The region bootstrap runs before the Nuxt app can mount, so it must own the
 * same recovery path. A second stale response inside the cooldown renders a
 * visible manual-reload screen instead of reloading again.
 */
export const CONTAINMENT_RELOAD_MESSAGE = "Reload required before continuing";
export const CONTAINMENT_RELOAD_CODE = 409;
export const CONTAINMENT_RELOAD_MARKER = "inicontent:containment-reload:v1";
export const CONTAINMENT_RELOAD_QUERY = "__containment_reload";
export const CONTAINMENT_GATE_ID = "inicontent-containment-reload-gate";

/** Whether a value is exactly the worker's reload-required envelope. */
export function isContainmentReloadEnvelope(data: unknown): boolean {
	if (!data || typeof data !== "object") return false;
	const envelope = data as { code?: unknown; message?: unknown };
	return (
		envelope.code === CONTAINMENT_RELOAD_CODE &&
		envelope.message === CONTAINMENT_RELOAD_MESSAGE
	);
}

/** Whether a response is the containment worker's stale-client signal. */
export function isContainmentReloadResponse(
	status: number,
	data: unknown,
): boolean {
	return (
		status === CONTAINMENT_RELOAD_CODE && isContainmentReloadEnvelope(data)
	);
}

function record(value: unknown): Record<string, unknown> | null {
	return value && typeof value === "object"
		? (value as Record<string, unknown>)
		: null;
}

/**
 * Walk a Nuxt/ofetch error (including wrappers and JSON strings) for the exact
 * worker envelope. The page error boundary can replace the HTTP status, so
 * this deliberately does not require a 409 status; the envelope itself is
 * unique to the worker's stale-client signal.
 */
export function errorContainsContainmentEnvelope(
	error: unknown,
	depth = 0,
): boolean {
	if (!error || depth > 5) return false;
	if (typeof error === "string") {
		try {
			return errorContainsContainmentEnvelope(JSON.parse(error), depth + 1);
		} catch {
			return false;
		}
	}
	if (isContainmentReloadEnvelope(error)) return true;
	const outer = record(error);
	if (!outer) return false;
	return [
		outer.data,
		outer._data,
		outer.response,
		outer.cause,
		outer.error,
	].some((value) => errorContainsContainmentEnvelope(value, depth + 1));
}

/**
 * Recognise the worker envelope on a `$fetch`/`FetchError` (or a raw error
 * carrying a response). Only the exact 409 code + message qualifies; every
 * other 409 keeps its existing error path.
 */
export function isContainmentReloadError(error: unknown): boolean {
	const outer = record(error);
	if (!outer) return false;
	const response = record(outer.response);
	const cause = record(outer.cause);
	const status = [
		outer.status,
		outer.statusCode,
		response?.status,
		cause?.status,
	].find((value): value is number => typeof value === "number");
	if (status !== CONTAINMENT_RELOAD_CODE) return false;

	let data =
		outer.data ?? response?._data ?? response?.data ?? cause?.data ?? null;
	if (typeof data === "string") {
		try {
			data = JSON.parse(data);
		} catch {
			return false;
		}
	}
	return isContainmentReloadResponse(status, data);
}

/**
 * Guard against a reload loop when the worker still cannot identify the client
 * after a reload. A second stale response inside the cooldown is surfaced to
 * the user instead of reloading again.
 */
export function canReloadForContainment(
	lastReloadAt: number | null | undefined,
	now: number,
	cooldownMs = 15_000,
): boolean {
	return !lastReloadAt || now - lastReloadAt >= cooldownMs;
}

/** Read the last reload timestamp, falling back to the URL marker. */
export function readContainmentReloadAt(): number | null {
	try {
		const stored = Number(
			sessionStorage.getItem(CONTAINMENT_RELOAD_MARKER) ?? "",
		);
		if (Number.isFinite(stored) && stored > 0) return stored;
	} catch {
		// Storage may be blocked; the URL marker is the fallback.
	}
	try {
		const value = new URL(window.location.href).searchParams.get(
			CONTAINMENT_RELOAD_QUERY,
		);
		const stored = Number(value ?? "");
		return Number.isFinite(stored) && stored > 0 ? stored : null;
	} catch {
		return null;
	}
}

function markContainmentReload(now: number) {
	try {
		sessionStorage.setItem(CONTAINMENT_RELOAD_MARKER, String(now));
	} catch {
		// The URL marker below also survives the reload when storage is blocked.
	}
	try {
		const url = new URL(window.location.href);
		url.searchParams.set(CONTAINMENT_RELOAD_QUERY, String(now));
		window.history.replaceState(null, "", url.toString());
	} catch {
		// A blocked history API still leaves the in-memory guard for this page.
	}
}

/** Render a visible, dependency-free recovery screen. */
export function showContainmentReloadGate(message?: string) {
	if (typeof document === "undefined") return;
	if (document.getElementById(CONTAINMENT_GATE_ID)) return;
	const host = document.body ?? document.documentElement;
	if (!host) return;
	const gate = document.createElement("div");
	gate.id = CONTAINMENT_GATE_ID;
	gate.setAttribute("role", "alert");
	gate.style.cssText =
		"position:fixed;inset:0;z-index:2147483647;background:#fff;color:#172033;display:grid;place-content:center;padding:32px;font:18px/1.6 system-ui;text-align:center";
	gate.textContent =
		message ?? "This browser tab is out of date. Reload to continue securely.";
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = "Reload";
	button.style.cssText =
		"margin:16px auto 0;padding:8px 18px;font:inherit;cursor:pointer";
	button.onclick = () => window.location.reload();
	gate.append(document.createElement("br"), button);
	host.append(gate);
}

export type ContainmentRecovery = "reload" | "gate";

/**
 * Recover from the exact worker 409.
 *
 * The first response in the cooldown triggers one reload. A repeat shows the
 * manual recovery screen. Returns which action was taken so a bootstrap caller
 * can stop starting Nuxt instead of letting the 409 abort the mount.
 */
export function recoverContainment(): ContainmentRecovery {
	if (typeof window === "undefined") return "gate";
	const now = Date.now();
	(
		globalThis as { __inicontentContainmentRecovery?: number }
	).__inicontentContainmentRecovery = now;
	if (!canReloadForContainment(readContainmentReloadAt(), now)) {
		showContainmentReloadGate();
		return "gate";
	}
	markContainmentReload(now);
	try {
		window.location.reload();
		return "reload";
	} catch {
		showContainmentReloadGate();
		return "gate";
	}
}
