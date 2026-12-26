<script setup lang="ts">
import { Check } from "@lucide/vue";
import { ref, watch } from "vue";

/** `busy` clears the tick again if the save fails. */
const props = defineProps<{ label: string; large?: boolean; busy?: boolean }>();
const emit = defineEmits<{ tick: [] }>();
const ticked = ref(false);
watch(() => props.busy, (busy) => { if (!busy) ticked.value = false; });

function tick() {
  if (ticked.value) return;
  ticked.value = true;
  emit("tick");
}
</script>

<template>
  <button
    type="button"
    :aria-label="`Tick ${label}`"
    class="group grid flex-none place-items-center rounded-full"
    :class="large ? 'size-12' : 'size-8'"
    @click="tick"
  >
    <span
      class="grid place-items-center rounded-full border-2 transition"
      :class="[
        large ? 'size-7' : 'size-[22px]',
        ticked
          ? 'scale-110 border-primary bg-primary text-ink'
          : 'border-ink/50 text-transparent group-hover:border-primary-text group-hover:text-primary-text',
      ]"
    >
      <Check :size="large ? 16 : 13" :stroke-width="3" aria-hidden="true" />
    </span>
  </button>
</template>
