<script setup lang="ts">
import { z } from "zod";
import { providers } from "@/api/providers";
import { TRADES, type Provider, type ProviderDetail } from "@/api/types";
import SelectField from "@/components/fields/SelectField.vue";
import TextAreaField from "@/components/fields/TextAreaField.vue";
import TextField from "@/components/fields/TextField.vue";
import RecordForm from "@/components/RecordForm.vue";
import { optionalText, optionalWebsite, requiredText } from "@/lib/form";

const { provider } = defineProps<{ provider?: Provider }>();
defineEmits<{ close: []; saved: [provider: ProviderDetail] }>();
const save = providers.useSave();

const schema = z.object({
  name: requiredText("Enter a name"),
  trade: z.enum(TRADES),
  phone: optionalText(),
  website: optionalWebsite,
  notes: optionalText(10_000),
});
const values = {
  name: provider?.name ?? "",
  trade: provider?.trade ?? "Plumbing",
  phone: provider?.phone ?? "",
  website: provider?.website ?? "",
  notes: provider?.notes ?? "",
};
</script>

<template>
  <RecordForm
    :title="provider ? 'Edit provider' : 'Add provider'"
    :values="values"
    :schema="schema"
    :save="(changed) => save.mutateAsync({ id: provider?.id, values: changed })"
    @close="$emit('close')"
    @saved="$emit('saved', $event)"
  >
    <TextField name="name" label="Name" />
    <SelectField name="trade" label="Trade" :options="TRADES.map((trade) => ({ value: trade, name: trade }))" />
    <TextField name="phone" label="Phone" type="tel" optional />
    <TextField name="website" label="Website" optional />
    <TextAreaField name="notes" label="Notes" optional />
  </RecordForm>
</template>
