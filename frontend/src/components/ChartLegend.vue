<script setup lang="ts">
defineProps<{ items: { name: string; color: string }[] }>();
</script>

<template>
  <ul class="flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-[18px] text-ink-muted">
    <li v-for="item in items" :key="item.name" class="flex items-center gap-1.5">
      <span class="size-2.5 rounded-[3px]" :style="{ background: item.color }" aria-hidden="true" />{{ item.name }}
    </li>
  </ul>
</template>
