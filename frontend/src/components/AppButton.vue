<script setup lang="ts">
const { variant = "secondary" } = defineProps<{ variant?: "primary" | "secondary" | "danger"; type?: "button" | "submit" }>();
const LOOK = {
  primary: "bg-primary text-ink hover:brightness-95",
  secondary: "bg-column text-ink hover:brightness-95",
  danger: "bg-alert-strong text-white hover:brightness-90",
};
</script>

<template>
  <button
    :type="type ?? 'button'"
    class="inline-flex h-10 flex-none items-center justify-center gap-2 rounded-[10px] px-4 font-semibold whitespace-nowrap disabled:opacity-60"
    :class="LOOK[variant]"
  >
    <slot />
  </button>
</template>
