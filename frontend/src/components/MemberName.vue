<script setup lang="ts">
import type { Member } from "@/api/types";
import Avatar from "./Avatar.vue";

/** Null is someone who has been deleted. */
const { size = 28 } = defineProps<{ member: Member | null; size?: number }>();
</script>

<template>
  <span class="inline-flex items-center gap-2">
    <Avatar v-if="member" :person="member" :size="size" />
    <span>{{ member?.name ?? "Former member" }}</span>
  </span>
</template>
