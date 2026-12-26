<script setup lang="ts" generic="V extends string | number">
import { useId } from "vue";
import { useFormField } from "@/lib/form";
import FieldShell from "./FieldShell.vue";

/** A short list. For people and providers, use SearchField. */
const { name, options } = defineProps<{ name: string; label: string; options: readonly { value: V; name: string }[]; hint?: string }>();
const id = useId();
const { value, set, error } = useFormField<V>(name);

function choose(event: Event) {
  const chosen = options.find((option) => String(option.value) === (event.target as HTMLSelectElement).value);
  if (chosen) set(chosen.value);
}
</script>

<template>
  <FieldShell v-slot="{ describedBy, invalid }" :id="id" :label="label" :error="error" :hint="hint">
    <select :id="id" class="field" :value="value" :aria-describedby="describedBy" :aria-invalid="invalid" @change="choose">
      <option v-for="option in options" :key="option.value" :value="option.value">{{ option.name }}</option>
    </select>
  </FieldShell>
</template>
