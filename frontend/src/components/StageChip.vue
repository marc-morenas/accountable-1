<script setup lang="ts">
import type { Stage } from "@/api/types";
import { STAGE_CLASS } from "@/lib/colors";

defineProps<{ stage: Stage }>();
</script>

<template>
  <span class="inline-block flex-none rounded-full px-2.5 text-xs leading-[22px] font-semibold whitespace-nowrap" :class="STAGE_CLASS[stage]">{{
    stage
  }}</span>
</template>
