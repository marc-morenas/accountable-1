<script setup lang="ts">
import { z } from "zod";
import { people } from "@/api/people";
import { providers } from "@/api/providers";
import type { Person, PersonDetail } from "@/api/types";
import SearchField from "@/components/fields/SearchField.vue";
import SelectField from "@/components/fields/SelectField.vue";
import TextField from "@/components/fields/TextField.vue";
import RecordForm from "@/components/RecordForm.vue";
import { optionalChoice, optionalEmail, optionalText, requiredText } from "@/lib/form";

const { person } = defineProps<{ person?: Person }>();
defineEmits<{ close: []; saved: [person: PersonDetail] }>();
const save = people.useSave();
const providerList = providers.useList();

const TYPES = [
  { value: "contact", name: "Provider contact" },
  { value: "member", name: "Household member" },
] as const;

const schema = z
  .object({
    name: requiredText("Enter a name"),
    type: z.enum(["member", "contact"]),
    email: optionalEmail,
    phone: optionalText(),
    job_title: optionalText(),
    provider_id: optionalChoice,
  })
  .transform((values) => (values.type === "member" ? { ...values, job_title: null, provider_id: null } : values));
const values = {
  name: person?.name ?? "",
  type: person?.type ?? "contact",
  email: person?.email ?? "",
  phone: person?.phone ?? "",
  job_title: person?.job_title ?? "",
  provider_id: person?.provider_id ?? null,
};
</script>

<template>
  <RecordForm
    v-slot="{ values: current }"
    :title="person ? 'Edit person' : 'Add person'"
    :values="values"
    :schema="schema"
    :save="(changed) => save.mutateAsync({ id: person?.id, values: changed })"
    @close="$emit('close')"
    @saved="$emit('saved', $event)"
  >
    <TextField name="name" label="Name" />
    <SelectField v-if="!person" name="type" label="Type" :options="TYPES" hint="This can't be changed later" />
    <TextField name="email" label="Email" type="email" optional />
    <TextField name="phone" label="Phone" type="tel" optional />
    <template v-if="current.type === 'contact'">
      <TextField name="job_title" label="Job title" optional />
      <SearchField name="provider_id" label="Provider" :options="providerList.data.value ?? []" optional />
    </template>
  </RecordForm>
</template>
