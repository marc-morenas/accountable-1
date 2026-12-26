<script setup lang="ts">
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from "reka-ui";

/** Open for as long as it's on the page. `sticky` ignores clicks outside, so typed values aren't lost. */
defineProps<{ title: string; sticky?: boolean }>();
const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <DialogRoot open @update:open="emit('close')">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-ink/40" />
      <DialogContent
        class="fixed top-1/2 left-1/2 z-40 max-h-[calc(100dvh-32px)] w-[560px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-panel p-6 shadow-lifted outline-none"
        :aria-describedby="undefined"
        @pointer-down-outside="sticky && $event.preventDefault()"
      >
        <DialogTitle class="mb-5 pr-4 text-xl leading-7 font-semibold break-words">{{ title }}</DialogTitle>
        <slot />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
