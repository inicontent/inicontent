/**
 * Required-ness of a `password` column in the admin form.
 *
 * The users table marks `password` as required in its schema, but that
 * requirement only makes sense when a record is created: the API never
 * returns the stored password (only its hash, and not even that on list
 * reads), so on EDIT the field always starts empty — and an empty field
 * there means "keep the current password", not "missing value". Without
 * this exception the drawer can never save an existing employee unless
 * the password is reset on every edit.
 *
 * A password stays required when there is no existing record: no `id` on
 * the form item (create drawer/page, database creation, password reset —
 * none of those carry an `id`) and no value stored with the record.
 */

type ItemWithId = { id?: unknown } | null | undefined;

/** Whether a password value carries nothing the server should see. */
export function isEmptyPasswordValue(value: unknown): boolean {
	return (
		value === undefined ||
		value === null ||
		(typeof value === "string" && value.length === 0)
	);
}

/** Whether the form is editing a record that already exists. */
export function hasExistingRecordId(item: ItemWithId): boolean {
	const id = item?.id;
	return id !== undefined && id !== null && id !== "";
}

/**
 * Whether the password input must demand a value.
 *
 * `storedValue` is the value the record arrived with (a hash when the API
 * sends one); it is only ever used as proof that a password already
 * exists, and is cleared by the field component before it can be shown
 * or resent.
 */
export function passwordFieldRequired(
	fieldRequired: boolean | undefined,
	item: ItemWithId,
	storedValue?: unknown,
): boolean {
	if (!fieldRequired) return false;
	if (hasExistingRecordId(item)) return false;
	if (!isEmptyPasswordValue(storedValue)) return false;
	return true;
}
