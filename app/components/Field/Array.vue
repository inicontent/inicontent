<template>
	<LazyField v-if="field.subType" :field="{
		...field,
		isArray: true,
	}" v-model="modelValue" />
	<LazyField v-else-if="!isArrayOfObjects(field.children)" :field="{
		...field,
		subType: field.children === 'table' ? 'array-table' : (field.options?.length ? 'select' : 'tags'),
		isArray: true,
	}" v-model="modelValue" />
	<NCollapse v-else-if="field.isTable === false || field.children.filter(
		(f: any) => (f.type === 'array' && isArrayOfObjects(f.children)) || (f.width && f.width > 1),
	).length" display-directive="if" arrow-placement="right" :trigger-areas="['main', 'arrow']"
		:default-expanded-names="field.expand ? String(field.id) : undefined" v-model:expanded-names="parentExpanded"
		accordion>
		<template #arrow>
			<NIcon>
				<Icon name="tabler:chevron-left" v-if="!!modelValue?.length" />
			</NIcon>
		</template>
		<NCollapseItem style="margin: 0 0 20px;" :display-directive="collapseDisplay" :name="String(field.id)"
			:disabled="!modelValue?.length">
			<template #header>
				<NDropdown size="small" :placement="Language === 'ar' ? 'left' : 'right'" show-arrow trigger="hover"
					:delay="1500" :options="dropdownOptions" @select="handleSelect">
					{{ resolvedLabel }}
				</NDropdown>
			</template>
			<template #header-extra>
				<NFlex>
					<component v-if="field.extraActions" :is="field.extraActions"></component>
					<NButtonGroup>
						<NButton v-if="!field.disableActions" size="small" round @click="handleAddNewItem">
							<template #icon>
								<NIcon>
									<Icon name="tabler:plus" />
								</NIcon>
							</template>
						</NButton>
						<component v-if="field.extraButtons" :is="field.extraButtons"></component>
					</NButtonGroup>
				</NFlex>
			</template>
			<NCollapse display-directive="if" accordion v-model:expanded-names="expandedNames"
				:trigger-areas="['main', 'arrow']">
				<NCollapseItem v-if="modelValue" v-for="(_item, index) of modelValue" :key="collapseDisplay === 'show' ? getRowKey(_item) : undefined" :display-directive="collapseDisplay"
					:name="`${field.id}.${index}`">
					<template #header>
						{{ getCollapseItemTitle(field, (_item as Item), index) }}
					</template>
					<template #header-extra>
						<NFlex>
							<component v-if="field.itemExtraActions" :is="field.itemExtraActions(index)"></component>
							<NButtonGroup>
								<NButton size="small" round type="error" quaternary
									:disabled="typeof field.inputProps === 'function' ? field.inputProps(index)?.disabled : field.inputProps?.disabled"
									@click="handleDeleteItem(index)">
									<template #icon>
										<NIcon>
											<Icon name="tabler:trash" />
										</NIcon>
									</template>
								</NButton>
								<component v-if="field.itemExtraButtons && !Array.isArray(field.itemExtraButtons)"
									:is="field.itemExtraButtons(index)">
								</component>
								<component v-else-if="field.itemExtraButtons && Array.isArray(field.itemExtraButtons)"
									v-for="component in field.itemExtraButtons(index)" :is="component">
								</component>
							</NButtonGroup>
						</NFlex>
					</template>
					<div class="collapseContentPadding">
						<LazyFieldS v-model="(modelValue[index] as Item)" :schema="(field.children as Schema).map((child) => ({
							...child,
							...(typeof child.inputProps === 'function' ? { inputProps: child.inputProps(index) } : {}),
							...(typeof child.labelProps === 'function' ? { labelProps: child.labelProps(index) } : {}),
							...(typeof child.render === 'function' ? { render: child.render(index) } : {})
						}))"
						:table="tableSlug"
						:element-index="index"
						:array-key="field.key" />
					</div>
				</NCollapseItem>
			</NCollapse>
		</NCollapseItem>
	</NCollapse>
	<NCard v-else :bordered="false" content-style="padding-left: 0; padding-right: 0;"
		header-style="padding-top: 0; padding-left: 0; padding-right: 0;">
		<template #header>
			<NDropdown size="small" :placement="Language === 'ar' ? 'left' : 'right'" show-arrow trigger="hover"
				:delay="1500" :options="dropdownOptions" @select="handleSelect">
				{{ resolvedLabel }}
			</NDropdown>
		</template>
		<template #header-extra>
			<NFlex>
				<component v-if="field.extraActions" :is="field.extraActions"></component>
				<NButtonGroup>
					<NButton v-if="!field.disableActions" size="small" round @click="handleAddNewItem">
						<template #icon>
							<NIcon>
								<Icon name="tabler:plus" />
							</NIcon>
						</template>
					</NButton>
					<template v-if="field.extraButtons">
						<component v-if="Array.isArray(field.extraButtons)"
							v-for="(component, index) in field.extraButtons" :is="component" :key="index"></component>
						<component v-else :is="field.extraButtons"></component>
					</template>
				</NButtonGroup>
			</NFlex>
		</template>
		<NDataTable v-if="field.children" :columns :data="(modelValue as Item[])" :scroll-x="tableWidth" />
	</NCard>
</template>

<script setup lang="ts">
import { isArrayOfObjects, isStringified } from "inibase/utils";
import Inison from "inison";
import type { DataTableColumns, DropdownOption } from "naive-ui";
import {
	Icon,
	LazyField,
	NButton,
	NButtonGroup,
	NFlex,
	NIcon,
	NPerformantEllipsis,
	NText,
} from "#components";

const database = useState<Database>("database");
const route = useRoute();

const Language = useScopedCookie<LanguagesType>(
	"language",
	database.value?.slug,
);

const { field } = defineProps<{ field: Field }>();

// Mirror FieldWrapper's label resolution so array headers honour the same
// `label` / `labelKey` schema props as scalar fields (custom blocks rely on
// literal Arabic labels; raw keys like "items" mean nothing to editors).
const resolvedLabel = computed(() =>
	field.labelKey ? t(field.labelKey) : (field.label ?? t(field.key)),
);

// Table the array column belongs to — needed to resolve computed children that
// link into another table.
const tableSlug = computed(() => String(route.params.table ?? ""));

const modelValue = defineModel<(string | number | Item)[]>();
const parentExpanded = ref<string[]>();

function containsAssetField(field: Field): boolean {
	return (
		field.table === "assets" ||
		(isArrayOfObjects(field.children) &&
			(field.children as Schema).some(containsAssetField))
	);
}

// Keep opened uploaders mounted so completed uploads can update their rows.
const collapseDisplay = computed(() =>
	containsAssetField(field) ? "show" : "if",
);
const rowKeys = new WeakMap<Item, symbol>();
function getRowKey(row: Item | string | number) {
	if (typeof row !== "object" || row === null) return row;
	const item = toRaw(row);
	let key = rowKeys.get(item);
	if (!key) {
		key = Symbol();
		rowKeys.set(item, key);
	}
	return key;
}

const expandedNames = ref<string[]>();
watch(expandedNames, (v) => {
	if (v) parentExpanded.value = [String(field.id)];
});
function handleAddNewItem() {
	let newElementIndex: number;
	if (!modelValue.value) {
		newElementIndex = 0;
		modelValue.value = [
			field.onCreate
				? field.onCreate instanceof Function
					? field.onCreate(newElementIndex) || {}
					: field.onCreate
				: {},
		];
	} else {
		newElementIndex = toRaw(modelValue.value).length;
		modelValue.value.push(
			field.onCreate
				? field.onCreate instanceof Function
					? field.onCreate(newElementIndex) || {}
					: field.onCreate
				: {},
		);
	}
	expandedNames.value = [`${field.id}.${newElementIndex}`];
}

function handleDeleteItem(index: number) {
	if (field.onDelete) field.onDelete(index);
	modelValue.value?.splice(index, 1);
}

async function handleSelect(value: string) {
	switch (value) {
		case "copy": {
			if (!modelValue.value) return;
			await copyToClipboard(Inison.stringify(modelValue.value));
			window.$message.success(t("copiedSuccessfully"));
			break;
		}
		case "paste": {
			try {
				const itemFromClipboard = await navigator.clipboard.readText();

				if (!itemFromClipboard) {
					window.$message.error(t("clipboardEmpty"));
					return;
				}
				if (!isStringified(itemFromClipboard)) {
					window.$message.error(t("clipboardItemIsNotCorrect"));
					return;
				}

				const unstringifiedItem = Inison.unstringify<Item[]>(itemFromClipboard);
				if (!unstringifiedItem && !Array.isArray(unstringifiedItem)) {
					window.$message.error(t("clipboardItemIsNotCorrect"));
					return;
				}

				modelValue.value = unstringifiedItem;
			} catch {
				window.$message.error(t("clipboardItemIsNotCorrect"));
			}
		}
	}
}
const dropdownOptions = computed<DropdownOption[]>(() => [
	{
		label: t("copyItem"),
		key: "copy",
		show:
			!!modelValue.value &&
			Array.isArray(modelValue.value) &&
			modelValue.value.length > 0,
		icon: () => h(NIcon, () => h(Icon, { name: "tabler:copy" })),
	},
	{
		label: t("pasteItem"),
		key: "paste",
		icon: () => h(NIcon, () => h(Icon, { name: "tabler:clipboard" })),
	},
]);

const columns = ref<DataTableColumns<any>>();
const tableWidth = ref<number>(0);

function setColumns() {
	columns.value = [
		...(field.children as Schema).map((child) => ({
			width: (() => {
				const label = child.labelKey
					? t(child.labelKey)
					: (child.label ?? t(child.key));
				const length = String(label).length;
				return length > 10 ? length * 14 : 150;
			})(),
			title: () =>
				h(NFlex, { wrap: false, align: "center", justify: "start" }, () => [
					getField(child).icon(),
					h(NPerformantEllipsis, () =>
						child.labelKey
							? t(child.labelKey)
							: (child.label ?? t(child.key)),
					),
					child.required
						? h(
								NText,
								{
									type: "error",
								},
								() => " *",
							)
						: undefined,
				]),
			key: child.id,
			render: (_item: any, index: number) =>
				h(LazyField, {
					field: {
						...child,
						labelProps: {
							style: {
								marginTop: "24px",
							},
							showLabel: false,
						},
						isTable: true,
						...(typeof child.inputProps === "function"
							? { inputProps: child.inputProps(index) }
							: {}),
						...(typeof child.labelProps === "function"
							? { labelProps: child.labelProps(index) }
							: {}),
						...(typeof child.render === "function"
							? { render: child.render(index) }
							: {}),
					},
					"onUpdate:modelValue": (newValue) => {
						// @ts-ignore
						(modelValue.value as Item[])[index][child.key] = newValue;
					},
					// @ts-ignore
					modelValue: (modelValue.value as Item[])[index][child.key],
				}),
		})),
		field.disableItemActions === true
			? {}
			: {
					title: t("actions"),
					fixed: "right",
					align: "center",
					width: 100,
					key: "actions",
					render: (_row: any, index: number) =>
						h(NButtonGroup, () =>
							[
								field.itemExtraButtons ? field.itemExtraButtons(index) : null,
								h(
									NButton,
									{
										disabled:
											typeof field.inputProps === "function"
												? field.inputProps(index)?.disabled
												: field.inputProps?.disabled,

										secondary: true,
										circle: true,
										size: "small",
										type: "error",
										onClick: () => handleDeleteItem(index),
									},
									{
										icon: () =>
											h(NIcon, () => h(Icon, { name: "tabler:trash" })),
									},
								),
							]
								.filter((i) => i !== null)
								.flat(Infinity),
						),
				},
	] as DataTableColumns<any>;

	tableWidth.value = columns.value.reduce(
		(accumulator: number, { width }) =>
			accumulator + ((width as number | undefined) ?? 0),
		40,
	);
}

watch(Language, setColumns);
onMounted(() => {
	if (isArrayOfObjects(field.children)) setColumns();
});
</script>