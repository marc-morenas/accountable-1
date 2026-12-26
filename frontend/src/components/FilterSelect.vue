<script setup lang="ts" generic="V extends string | number">
defineProps<{ label: string; all: string; options: readonly { value: V; name: string }[] }>();
const chosen = defineModel<V | null>({ required: true });
</script>

<template>
  <select v-model="chosen" class="field !w-auto !bg-panel pr-8" :aria-label="label">
    <option :value="null">{{ all }}</option>
    <option v-for="option in options" :key="option.value" :value="option.value">{{ option.name }}</option>
  </select>
</template>
