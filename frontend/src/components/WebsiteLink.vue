<script setup lang="ts">
defineProps<{ address: string | null }>();
const short = (address: string) => address.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
</script>

<template>
  <a v-if="address" :href="address" target="_blank" rel="noopener noreferrer" class="font-medium text-info-strong hover:underline"
    >{{ short(address) }}<span class="sr-only"> (opens in a new tab)</span></a
  >
  <template v-else>–</template>
</template>
