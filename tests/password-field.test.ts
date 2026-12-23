import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
	hasExistingRecordId,
	isEmptyPasswordValue,
	passwordFieldRequired,
} from "../app/composables/passwordField.ts";

test("a password column that is not required in the schema stays optional", () => {
	assert.equal(passwordFieldRequired(false, {}, undefined), false);
	assert.equal(passwordFieldRequired(undefined, {}, undefined), false);
});

test("creating a record still demands a password", () => {
	// create drawer / page: the form item carries no id yet
	assert.equal(passwordFieldRequired(true, {}, undefined), true);
	assert.equal(passwordFieldRequired(true, undefined, undefined), true);
	assert.equal(passwordFieldRequired(true, { id: "" }, ""), true);
	assert.equal(passwordFieldRequired(true, { id: null }, null), true);
});

test("editing an existing record leaves the password optional", () => {
	// the reported regression: the API returns no password, so the field is
	// empty and an empty field must mean "keep the current password"
	assert.equal(passwordFieldRequired(true, { id: 42 }, undefined), false);
	assert.equal(passwordFieldRequired(true, { id: "42" }, ""), false);
});

test("a stored value arriving with the record also proves one exists", () => {
	assert.equal(passwordFieldRequired(true, {}, "$2a$10$hash"), false);
});

test("zero and negative ids still count as existing records", () => {
	assert.equal(hasExistingRecordId({ id: 0 }), true);
	assert.equal(hasExistingRecordId({ id: "0" }), true);
	assert.equal(hasExistingRecordId({}), false);
	assert.equal(hasExistingRecordId(undefined), false);
});

test("only truly empty values count as no password", () => {
	assert.equal(isEmptyPasswordValue(undefined), true);
	assert.equal(isEmptyPasswordValue(null), true);
	assert.equal(isEmptyPasswordValue(""), true);
	assert.equal(isEmptyPasswordValue("secret"), false);
	assert.equal(isEmptyPasswordValue(0), false);
});

// Source-level guard (same approach as password-manager-contract.test.ts):
// the component must actually consult the record being edited, otherwise the
// helper above is dead code and the drawer goes back to demanding a password
// on every edit.
test("the password field wires the edited record into its rule", () => {
	const source = readFileSync(
		join(import.meta.dirname, "..", "app/components/Field/Password.vue"),
		"utf8",
	);
	assert.match(source, /item\?: Item/);
	assert.match(
		source,
		/passwordFieldRequired\(props\.field\.required, props\.item, storedValue\)/,
	);
	assert.match(
		source,
		/isEmptyPasswordValue\(localModelValue\.value\) && !required\.value/,
	);
});
