<script setup lang="ts">
import { computed } from "vue";
import { z } from "zod";
import { activities, type Subject } from "@/api/activities";
import { useMembers } from "@/api/members";
import { serverNow } from "@/api/now";
import type { Activity } from "@/api/types";
import { optionalDate, requiredChoice, requiredText } from "@/lib/form";
import { memberId } from "@/member/currentMember";
import SearchField from "./fields/SearchField.vue";
import SelectField from "./fields/SelectField.vue";
import TextAreaField from "./fields/TextAreaField.vue";
import TextField from "./fields/TextField.vue";
import RecordForm from "./RecordForm.vue";

/** Logs an activity on a person or project, or edits one. */
const { subject, activity } = defineProps<{ subject: Subject; activity?: Activity }>();
defineEmits<{ close: [] }>();
const save = activities.useSave();
const memberList = useMembers();
const members = computed(() => memberList.data.value ?? []);

const KINDS = [
  { value: "note", name: "Note" },
  { value: "call", name: "Call" },
  { value: "email", name: "Email" },
] as const;

const schema = z
  .object({
    kind: z.enum(["note", "call", "email"]),
    description: requiredText("Enter a description", 10_000),
    occurred_at: z.string().regex(/^(20\d\d|2100)-/, "Choose a date and time"),
    follow_up_date: optionalDate,
    follow_up_for_id: requiredChoice("Choose who it's for").nullable(),
  })
  .transform((values) => (values.follow_up_date ? values : { ...values, follow_up_for_id: null }));
const values = {
  kind: activity?.kind ?? "note",
  description: activity?.description ?? "",
  occurred_at: (activity?.occurred_at ?? serverNow.value).slice(0, 16),
  follow_up_date: activity?.follow_up_date ?? "",
  // A former member's finished follow-up stays without anyone unless it's changed here.
  follow_up_for_id: activity?.follow_up_date ? activity.follow_up_for_id : memberId.value,
};
</script>

<template>
  <RecordForm
    v-slot="{ values: current }"
    :title="activity ? 'Edit activity' : 'Log activity'"
    :values="values"
    :schema="schema"
    :save="(changed) => save.mutateAsync({ id: activity?.id, values: { ...changed, ...(!activity && subject) } })"
    @close="$emit('close')"
  >
    <SelectField name="kind" label="Kind" :options="KINDS" />
    <TextAreaField name="description" label="Description" />
    <TextField name="occurred_at" label="When" type="datetime-local" />
    <TextField name="follow_up_date" label="Follow-up date" type="date" optional />
    <SearchField v-if="current.follow_up_date" name="follow_up_for_id" label="Follow-up for" :options="members" />
  </RecordForm>
</template>
