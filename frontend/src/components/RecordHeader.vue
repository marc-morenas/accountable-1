<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue";
import { RouterLink } from "vue-router";
import AppButton from "./AppButton.vue";

/** The top panel of a record's page. */
defineProps<{ name: string; back: string; backName: string }>();
defineEmits<{ edit: []; remove: [] }>();
</script>

<template>
  <RouterLink :to="back" class="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-info-strong hover:underline">
    <ArrowLeft :size="14" aria-hidden="true" /> {{ backName }}
  </RouterLink>
  <div class="panel mb-5 flex flex-wrap items-center gap-x-4 gap-y-3 p-5 phone:px-6">
    <h2 class="min-w-0 text-[22px] leading-8 font-semibold break-words">{{ name }}</h2>
    <div class="flex flex-wrap items-center gap-2"><slot /></div>
    <div class="ml-auto flex gap-2">
      <AppButton @click="$emit('edit')">Edit</AppButton>
      <AppButton variant="danger" @click="$emit('remove')">Delete</AppButton>
    </div>
  </div>
</template>
