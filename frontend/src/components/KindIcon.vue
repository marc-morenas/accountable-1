<script setup lang="ts">
import { ArrowRight, Check, Mail, NotebookPen, Phone } from "@lucide/vue";
import type { ActivityKind } from "@/api/types";
import { KIND_CLASS } from "@/lib/colors";

defineProps<{ kind: ActivityKind | "chore" }>();
const ICON = { note: NotebookPen, call: Phone, email: Mail, stage: ArrowRight, chore: Check };
const NAME = { note: "Note", call: "Call", email: "Email", stage: "Stage change", chore: "Chore" };
</script>

<template>
  <span class="grid size-8 flex-none place-items-center rounded-full" :class="KIND_CLASS[kind]" role="img" :aria-label="NAME[kind]">
    <component :is="ICON[kind]" :size="15" aria-hidden="true" />
  </span>
</template>
