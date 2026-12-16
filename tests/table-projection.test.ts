import { strict as assert } from "node:assert";
import { test } from "node:test";
import { buildTableListProjection } from "../app/composables/tableProjection.ts";

const users = {
	slug: "users",
	label: "@1",
	schema: [
		{ id: 1, key: "username", type: "string" },
		{ id: 2, key: "email", type: "email" },
	],
} as unknown as Table;

const table = {
	columns: [
		"id",
		"title",
		"author",
		"author.*",
		"author.username",
		"tags",
		"tags.name",
		"createdBy",
		"createdBy.*",
		"createdBy.username",
		"meta",
		"meta.*",
		"meta.foo",
	],
	schema: [
		{ id: 1, key: "id", type: "id" },
		{ id: 2, key: "title", type: "string" },
		{ id: 3, key: "author", type: "table", table: "users" },
		{ id: 4, key: "tags", type: "array", children: "string" },
		{ id: 5, key: "createdBy", type: "table", table: "users" },
		{
			id: 6,
			key: "meta",
			type: "object",
			children: [{ id: 7, key: "foo", type: "string" }],
		},
	],
} as unknown as Table;

test("the list projection drops relation wildcards", () => {
	const projection = buildTableListProjection(table, [users]);
	assert.ok(projection.includes("author.username"));
	assert.ok(projection.includes("createdBy.username"));
	assert.ok(projection.includes("tags.name"));
	assert.ok(projection.includes("meta.foo"));
	assert.ok(!projection.includes("author.*"));
	assert.ok(!projection.includes("createdBy.*"));
	assert.ok(!projection.includes("meta.*"));
});

test("the list projection keeps top-level scalar fields", () => {
	const projection = buildTableListProjection(table, [users]);
	for (const key of ["id", "title", "author", "tags", "createdBy", "meta"])
		assert.ok(projection.includes(key), key);
});

test("a missing projection stays empty and does not expand every field", () => {
	assert.deepEqual(
		buildTableListProjection({ columns: [], schema: [] }, []),
		[],
	);
	assert.deepEqual(buildTableListProjection(null, []), []);
});

test("a generated wildcard projection keeps every top-level scalar field", () => {
	const generated = {
		columns: [
			"*",
			"author",
			"author.username",
			"createdBy",
			"createdBy.username",
		],
		schema: table.schema,
	} as unknown as Table;
	const projection = buildTableListProjection(generated, [users]);
	for (const key of [
		"id",
		"title",
		"author",
		"tags",
		"createdBy",
		"author.username",
		"createdBy.username",
	])
		assert.ok(projection.includes(key), key);
	assert.ok(!projection.includes("*"));
});

test("a relation projection always keeps the relation root for older engines", () => {
	const withoutRoot = {
		columns: ["author.username", "meta.foo"],
		schema: table.schema,
	} as unknown as Table;
	const projection = buildTableListProjection(withoutRoot, [users]);
	assert.ok(projection.includes("author"));
	assert.ok(projection.includes("author.username"));
	assert.ok(projection.includes("meta"));
	assert.ok(projection.includes("meta.foo"));
});
