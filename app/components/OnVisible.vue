<template>
	<div ref="el" :style="elementStyle">
		<slot v-if="visible" />
	</div>
</template>

<script setup lang="ts">
const props = defineProps<{
	// Optional anchor id: registers with useLazySections so nav handlers can
	// force-mount this section (scrollToSectionById) before scrolling to it —
	// the section element does not exist in the DOM until it mounts.
	id?: string;
	rootMargin?: string;
	minHeight?: string;
}>();

const elementStyle = computed(() =>
	props.minHeight ? { minHeight: props.minHeight } : undefined,
);

const el = ref<HTMLElement>();
const visible = ref(false);
let observer: IntersectionObserver | undefined;
let unregister: (() => void) | undefined;

onMounted(() => {
	if (props.id) {
		unregister = registerLazySection(props.id, {
			isLoaded: () => visible.value,
			forceLoad: () => {
				visible.value = true;
				observer?.disconnect();
			},
		});
	}
	if (typeof IntersectionObserver === "undefined") {
		// Very old browsers — render everything upfront.
		visible.value = true;
		return;
	}
	observer = new IntersectionObserver(
		([entry]) => {
			if (entry?.isIntersecting) {
				visible.value = true;
				observer?.disconnect();
			}
		},
		{ rootMargin: props.rootMargin ?? "600px 0px" },
	);
	if (el.value) observer.observe(el.value);
});

onBeforeUnmount(() => {
	observer?.disconnect();
	unregister?.();
});
</script>