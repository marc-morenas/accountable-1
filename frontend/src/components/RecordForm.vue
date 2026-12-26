<script setup lang="ts" generic="T extends { id: number }">
import { provide } from "vue";
import type { z } from "zod";
import type { Values } from "@/api/resource";
import { createRecordForm, FORM, type FormValues } from "@/lib/form";
import AppButton from "./AppButton.vue";
import AppDialog from "./AppDialog.vue";

/** A dialog with a form in it. It stays open, with everything typed, if the save fails. */
const props = defineProps<{
  title: string;
  values: FormValues;
  schema: z.ZodType;
  save: (values: Values) => Promise<T>;
}>();
const emit = defineEmits<{ close: []; saved: [record: T] }>();
defineSlots<{ default(props: { values: FormValues; set: (name: string, value: unknown) => void }): unknown }>();

const form = createRecordForm(props.values, props.schema, async (values) => {
  let record: T;
  try {
    record = await props.save(values);
  } catch {
    return; // The toast already says why.
  }
  emit("saved", record);
  emit("close");
});
provide(FORM, form);

const values = form.useSelector((state) => state.values);
const saving = form.useSelector((state) => state.isSubmitting);
const set = (name: string, value: unknown) => form.setFieldValue(name, value);

async function submit() {
  await form.handleSubmit();
  // Take the person to the first thing to fix.
  requestAnimationFrame(() => document.querySelector<HTMLElement>("[role=dialog] [aria-invalid=true]")?.focus());
}
</script>

<template>
  <AppDialog :title="title" sticky @close="emit('close')">
    <form novalidate class="grid gap-4" @submit.prevent="submit">
      <slot :values="values" :set="set" />
      <div class="mt-2 flex justify-end gap-3">
        <AppButton @click="emit('close')">Cancel</AppButton>
        <AppButton type="submit" variant="primary" :disabled="saving">Save</AppButton>
      </div>
    </form>
  </AppDialog>
</template>
