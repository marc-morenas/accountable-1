<script setup lang="ts">
import { useId } from "vue";
import { useFormField } from "@/lib/form";
import FieldShell from "./FieldShell.vue";

const { name } = defineProps<{ name: string; label: string; optional?: boolean }>();
const id = useId();
const { value, set, error } = useFormField<string>(name);
</script>

<template>
  <FieldShell v-slot="{ describedBy, invalid }" :id="id" :label="label" :optional="optional" :error="error">
    <textarea
      :id="id"
      class="field block"
      rows="3"
      :value="value"
      :aria-describedby="describedBy"
      :aria-invalid="invalid"
      @input="set(($event.target as HTMLTextAreaElement).value)"
    />
  </FieldShell>
</template>
