<script setup lang="ts">
import { useId } from "vue";
import { useFormField } from "@/lib/form";
import { WEEKDAYS } from "@/lib/words";

const { name } = defineProps<{ name: string; label: string }>();
const id = useId();
const { value, set, error } = useFormField<number[]>(name);

const FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const toggle = (day: number) =>
  set(value.value.includes(day) ? value.value.filter((other) => other !== day) : [...value.value, day].sort());
</script>

<template>
  <div role="group" :aria-labelledby="`${id}-label`" :aria-describedby="error ? `${id}-note` : undefined">
    <p :id="`${id}-label`" class="mb-1.5 text-[13px] leading-[18px] font-medium">{{ label }}</p>
    <div class="flex flex-wrap gap-1.5">
      <button
        v-for="(short, day) in WEEKDAYS"
        :key="day"
        type="button"
        class="h-10 min-w-12 flex-1 rounded-[10px] text-[13px] font-medium"
        :class="value.includes(day) ? 'bg-primary text-ink' : 'bg-bg text-ink'"
        :aria-pressed="value.includes(day)"
        :aria-label="FULL[day]"
        @click="toggle(day)"
      >
        {{ short }}
      </button>
    </div>
    <p v-if="error" :id="`${id}-note`" class="mt-1.5 text-[13px] leading-[18px] font-medium text-alert-strong">{{ error }}</p>
  </div>
</template>
