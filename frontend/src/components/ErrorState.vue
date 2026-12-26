<script setup lang="ts">
import AppButton from "./AppButton.vue";

defineProps<{ error: Error | null }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div role="alert" class="panel flex flex-col items-start gap-4 p-6">
    <p>{{ error?.message ?? "This couldn't be loaded." }}</p>
    <AppButton @click="$emit('retry')">Retry</AppButton>
  </div>
</template>
