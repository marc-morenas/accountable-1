<script setup lang="ts">
import { useId } from "vue";
import { useFormField } from "@/lib/form";
import FieldShell from "./FieldShell.vue";

const { name, type = "text" } = defineProps<{
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "datetime-local" | "money";
  optional?: boolean;
  hint?: string;
  max?: string;
}>();
const id = useId();
const { value, set, error } = useFormField<string>(name);
</script>

<template>
  <FieldShell v-slot="{ describedBy, invalid }" :id="id" :label="label" :optional="optional" :error="error" :hint="hint">
    <span class="relative block">
      <span v-if="type === 'money'" class="figures absolute top-[9px] left-3 text-ink-muted" aria-hidden="true">€</span>
      <input
        :id="id"
        class="field"
        :class="{ 'figures pl-8': type === 'money' }"
        :type="type === 'money' ? 'text' : type"
        :inputmode="type === 'money' ? 'decimal' : undefined"
        :max="max"
        :value="value"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        autocomplete="off"
        @input="set(($event.target as HTMLInputElement).value)"
      />
    </span>
  </FieldShell>
</template>
