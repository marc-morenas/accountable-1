<script setup lang="ts" generic="T">
import type { UseQueryReturnType } from "@tanstack/vue-query";
import ErrorState from "./ErrorState.vue";
import Skeleton from "./Skeleton.vue";

/** Loading, then the data, or an error with Retry. Data already on screen stays there. */
defineProps<{ query: UseQueryReturnType<T, Error>; panels?: number[] }>();
defineSlots<{ default(props: { data: T }): unknown }>();
</script>

<template>
  <slot v-if="query.data.value !== undefined" :data="query.data.value as T" />
  <ErrorState v-else-if="query.isError.value" :error="query.error.value" @retry="query.refetch()" />
  <Skeleton v-else :panels="panels" />
</template>
