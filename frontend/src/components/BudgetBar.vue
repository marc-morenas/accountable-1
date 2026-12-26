<script setup lang="ts">
import { computed } from "vue";
import { formatMoney } from "@/lib/money";

const props = defineProps<{ budget: number; actual: number; over: boolean; thick?: boolean }>();
const used = computed(() => (props.budget ? Math.min(props.actual / props.budget, 1) * 100 : 0));
</script>

<template>
  <div
    role="img"
    :aria-label="`${formatMoney(actual)} of ${formatMoney(budget)} used`"
    class="overflow-hidden rounded-full bg-column"
    :class="thick ? 'h-2.5' : 'h-1'"
  >
    <div class="h-full rounded-full" :class="over ? 'bg-alert' : 'bg-primary'" :style="{ width: `${used}%` }" />
  </div>
</template>
