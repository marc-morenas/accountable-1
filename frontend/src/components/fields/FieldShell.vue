<script setup lang="ts">
/** The label above a field and the message below it. */
defineProps<{ id: string; label: string; optional?: boolean; error?: string; hint?: string }>();
</script>

<template>
  <div class="min-w-0">
    <label :for="id" class="mb-1.5 block text-[13px] leading-[18px] font-medium"
      >{{ label }}<span v-if="optional" class="font-normal text-ink-muted"> (optional)</span></label
    >
    <slot :described-by="error || hint ? `${id}-note` : undefined" :invalid="error ? true : undefined" />
    <p
      v-if="error || hint"
      :id="`${id}-note`"
      class="mt-1.5 text-[13px] leading-[18px]"
      :class="error ? 'font-medium text-alert-strong' : 'text-ink-muted'"
    >
      {{ error || hint }}
    </p>
  </div>
</template>
