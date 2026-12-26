<script setup lang="ts">
/** One labelled fact in a <dl>. */
defineProps<{ label: string; value?: string | null }>();
</script>

<template>
  <div class="grid grid-cols-[120px_1fr] gap-3 py-1.5">
    <dt class="text-ink-muted">{{ label }}</dt>
    <dd class="min-w-0 break-words whitespace-pre-line"><slot>{{ value || "–" }}</slot></dd>
  </div>
</template>
