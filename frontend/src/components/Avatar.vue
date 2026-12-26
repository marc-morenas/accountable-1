<script setup lang="ts">
import type { Member } from "@/api/types";
import { MEMBER_CLASS } from "@/lib/colors";
import { initials } from "@/lib/words";

/** Decoration beside a name, so screen readers skip it unless it stands alone. */
const { size = 28 } = defineProps<{ person: Member; size?: number; labelled?: boolean }>();
</script>

<template>
  <span
    class="inline-flex flex-none items-center justify-center rounded-full font-semibold select-none"
    :class="MEMBER_CLASS[person.color]"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.max(size * 0.38, 10)}px` }"
    :role="labelled ? 'img' : undefined"
    :aria-label="labelled ? person.name : undefined"
    :aria-hidden="labelled ? undefined : true"
    :title="labelled ? person.name : undefined"
    >{{ initials(person.name) }}</span
  >
</template>
