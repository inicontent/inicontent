import { flattenSchema } from "./schemaCompat.ts";

/**
 * The columns a table list actually renders, without the relation wildcard
 * expansion that makes every list read walk unrelated relation children.
 *
 * The table grid renders top-level fields. A `table` relation is rendered by
 * `renderLabel(referencedTable, value)`, so it needs the referenced table's
 * label fields — not `relation.*`. An array/object field renders its configured
 * child columns, so it keeps the explicit child paths already present in
 * `table.columns`. A wildcard is never sent.
 *
 * This is a pure projection helper so the behaviour is testable without Vue.
 */
export function buildTableListProjection(
	table: Pick<Table, "columns" | "schema"> | null | undefined,
	tables: readonly Table[] | null | undefined,
): string[] {
	const current = Array.isArray(table?.columns)
		? table.columns.map(String)
		: [];
	if (!current.length) return [];

	const schema = Array.isArray(table?.schema) ? table.schema : [];
	const topLevel = current.filter(
		(column) => !column.includes(".") && !column.endsWith("*"),
	);
	const relationRoots = [
		...new Set(
			current
				.map((column) => (column.includes(".") ? column.split(".")[0] : ""))
				.filter((value): value is string => !!value),
		),
	];

	const output = new Set<string>();
	// `formatDatabase` generates `["*", ...relationLabels]` when a table has no
	// stored view columns. Expand the wildcard into explicit top-level fields so
	// scalar columns are not dropped, while still avoiding the engine's own
	// recursive relation expansion.
	if (current.includes("*")) {
		for (const field of schema) {
			if (typeof field.key === "string" && !field.key.includes("."))
				output.add(field.key);
		}
	}
	for (const column of topLevel) output.add(column);
	for (const root of relationRoots) {
		const field = schema.find((candidate) => candidate.key === root);
		const children = current.filter(
			(column) => column.startsWith(`${root}.`) && !column.endsWith("*"),
		);
		const reference = field?.table
			? tables?.find((candidate) => candidate.slug === field.table)
			: undefined;

		if (field?.table) {
			const types = Array.isArray(field.type) ? field.type : [field.type];
			const rendersChildren =
				!!field.children || types.includes("array") || types.includes("object");
			// Always keep the relation root. Older engines (inibase 3.2.x) ignore
			// dotted projections, so without the root the referenced row — and
			// therefore its label — disappears from the response.
			output.add(root);
			if (rendersChildren && children.length) {
				for (const child of children) output.add(child);
				continue;
			}
			for (const key of labelKeys(reference)) output.add(`${root}.${key}`);
			continue;
		}
		if (children.length) {
			output.add(root);
			for (const child of children) output.add(child);
			continue;
		}
		if (topLevel.includes(root)) output.add(root);
	}

	// Keep top-level columns for computed/virtual fields that are not in the
	// stored schema; they have no relation expansion to trim.
	for (const column of topLevel) {
		if (!schema.some((field) => field.key === column)) output.add(column);
	}

	return [...output];
}

function labelKeys(table: Table | undefined): string[] {
	if (!table) return [];
	const flat = flattenSchema(table.schema ?? []) as Field[];
	const ids = [
		...String(table.label ?? "").matchAll(/@([a-zA-Z0-9_]+)\.(\d+)|@(\d+)/g),
	].map((match) => Number(match[2] ?? match[3]));
	const keys = ids
		.map((id) => flat.find((field) => Number(field.id) === id)?.key)
		.filter((key): key is string => typeof key === "string" && !!key);
	if (keys.length) return [...new Set(keys)];

	const fallback = flat.find((field) => {
		const types = Array.isArray(field.type) ? field.type : [field.type];
		return types.some((type) =>
			["string", "text", "number"].includes(String(type)),
		);
	});
	return fallback?.key ? [fallback.key] : [];
}
