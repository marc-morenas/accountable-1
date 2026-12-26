<script setup lang="ts">
defineProps<{ title: string; note?: string }>();
</script>

<template>
  <section class="panel min-w-0 p-5 phone:px-6">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 class="text-lg leading-[26px] font-semibold">{{ title }}</h2>
      <p v-if="note" class="text-[13px] text-ink-muted">{{ note }}</p>
      <slot name="action" />
    </div>
    <slot />
  </section>
</template>
