<template>
	<FieldWrapper :field="props.field" :rule v-model="modelValue">
		<NInput type="password" show-password-on="click" v-model:value="localModelValue" :placeholder="t(props.field.key)"
			clearable v-bind="props.field.inputProps
				? typeof props.field.inputProps === 'function'
					? props.field.inputProps(modelValue) ?? {}
					: props.field.inputProps
				: {}">
			<template #suffix>
				<component :is="getField(props.field).icon" />
			</template>
		</NInput>
	</FieldWrapper>
</template>

<script lang="ts" setup>
import type { FormItemRule } from "naive-ui";

// `item` is the record the form is editing (FieldS hands it to every field): it
// is what tells an edit apart from a create when the API sends no password.
const props = defineProps<{ field: Field; item?: Item }>();
const modelValue = defineModel<string>();
const localModelValue = ref<string | undefined>(
	modelValue.value !== undefined && modelValue.value !== null
		? String(modelValue.value)
		: undefined,
);

// Snapshot of the value the record arrived with. It is only proof that a
// password already exists — the stored hash is never shown in the input and
// never resent (cleared on mount below).
const storedValue = modelValue.value;

watch(localModelValue, (v) => {
	// An empty field must leave the payload untouched: `undefined` is dropped
	// from the JSON body, so an edit that leaves the password blank keeps the
	// current one instead of overwriting it with "".
	modelValue.value = isEmptyPasswordValue(v) ? undefined : v;
});

// Required only when creating: editing an existing record (its `id` is on the
// form item, or it arrived with a stored value) leaves the field empty to
// keep the current password — see passwordFieldRequired.
const required = computed(() =>
	passwordFieldRequired(props.field.required, props.item, storedValue),
);

const rule = computed<FormItemRule>(() => ({
	trigger: ["blur", "input"],
	required: required.value,
	validator: async () => {
		await nextTick();
		if (isEmptyPasswordValue(localModelValue.value) && !required.value) return;
		return fieldValidator(props.field, localModelValue.value);
	},
}));

onMounted(() => {
	if (!isEmptyPasswordValue(localModelValue.value))
		localModelValue.value = undefined;
});
</script>
