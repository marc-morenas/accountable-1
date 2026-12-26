<script setup lang="ts">
/** The outline of a page while it loads: one panel of rows for each number given. */
const { panels = [6] } = defineProps<{ panels?: number[] }>();
</script>

<template>
  <div role="status" class="grid gap-5">
    <span class="sr-only">Loading</span>
    <div v-for="(rows, index) in panels" :key="index" class="panel grid animate-pulse gap-4 p-6" aria-hidden="true">
      <div v-for="row in rows" :key="row" class="h-5 rounded-lg bg-bg" :style="{ width: `${100 - ((row * 17) % 40)}%` }" />
    </div>
  </div>
</template>
