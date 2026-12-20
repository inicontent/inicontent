import Inison from "inison";

export function convertArrayToObject(
	array: unknown,
	// Defaults to empty: the block registry is keyed by any string now that
	// custom blocks can be declared (see `customBlockRegistry.ts`), so a lookup
	// for an unknown type yields undefined rather than a compile error. An empty
	// schema returns `{}` instead of throwing.
	schema: Schema = [],
): Record<string, any> {
	// Configs written through the raw API (rather than the builder's
	// positional-array save) can come back as inison strings. Parse those
	// back to arrays/objects so they convert like builder-saved configs
	// instead of reaching templates as opaque strings.
	if (typeof array === "string") {
		try {
			const parsed = Inison.unstringify(array);
			if (parsed && typeof parsed === "object")
				return convertArrayToObject(parsed, schema);
		} catch {}
		return (array || undefined) as unknown as Record<string, any>;
	}
	// Base case for recursion
	if (!Array.isArray(array)) return (array || undefined) as Record<string, any>;

	const obj: Record<string, any> = {};
	for (let index = 0; index < schema.length; index++) {
		const field = schema[index];
		const raw = array[index];
		// `noUncheckedIndexedAccess`: a slot past the schema's end has no field
		// descriptor, so there is nothing to key the value under.
		if (!field) continue;
		// `convertObjectToArray` stores unset fields as `null`, so skip those
		// slots here — leaving keys out lets block components fill in defaults
		// for anything the stored config doesn't actually set.
		if (raw === undefined || raw === null) continue;
		if (field.table === "assets") {
			// Idempotent: configs written through the raw API may already store
			// `{ publicURL }` objects in asset slots — re-wrapping them would
			// nest the object and break every `| asset` interpolation.
			const toAsset = (value: unknown) =>
				typeof value === "string" ? { publicURL: value } : value;
			obj[field.key] = Array.isArray(raw) ? raw.map(toAsset) : toAsset(raw);
		}
		else if (field.type === "array" && Array.isArray(raw))
			obj[field.key] = raw.map((item: any) =>
				field.children
					? convertArrayToObject(item, field.children as Schema)
					: item,
			);
		else if (field.type === "object" && field.children)
			obj[field.key] = convertArrayToObject(raw, field.children as Schema);
		else obj[field.key] = raw;
	}
	return obj;
}
