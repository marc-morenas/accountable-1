<script setup lang="ts">
import { computed } from "vue";
import { z } from "zod";
import { chores } from "@/api/chores";
import { useMembers } from "@/api/members";
import { today } from "@/api/now";
import type { Chore, ChoreDetail } from "@/api/types";
import SearchField from "@/components/fields/SearchField.vue";
import SelectField from "@/components/fields/SelectField.vue";
import TextAreaField from "@/components/fields/TextAreaField.vue";
import TextField from "@/components/fields/TextField.vue";
import WeekdaysField from "@/components/fields/WeekdaysField.vue";
import RecordForm from "@/components/RecordForm.vue";
import { optionalText, requiredChoice, requiredDate, requiredText } from "@/lib/form";
import { memberId } from "@/member/currentMember";

const { chore } = defineProps<{ chore?: Chore }>();
defineEmits<{ close: []; saved: [chore: ChoreDetail] }>();
const save = chores.useSave();
const memberList = useMembers();
const members = computed(() => memberList.data.value ?? []);

const REPEATS = [
  { value: "daily", name: "Every day" },
  { value: "weekly", name: "Every week" },
  { value: "monthly", name: "Every month" },
] as const;
const DAYS = Array.from({ length: 31 }, (_, index) => ({ value: index + 1, name: String(index + 1) }));

const schema = z
  .object({
    name: requiredText("Enter a name"),
    assignee_id: requiredChoice("Choose who does it"),
    repeat: z.enum(["daily", "weekly", "monthly"]),
    weekdays: z.array(z.number()),
    month_day: z.number(),
    start_date: requiredDate,
    notes: optionalText(10_000),
  })
  .refine((values) => values.repeat !== "weekly" || values.weekdays.length > 0, {
    path: ["weekdays"],
    message: "Choose at least one day",
  })
  .transform((values) => ({
    ...values,
    weekdays: values.repeat === "weekly" ? values.weekdays : null,
    month_day: values.repeat === "monthly" ? values.month_day : null,
  }));
const values = {
  name: chore?.name ?? "",
  assignee_id: chore?.assignee_id ?? memberId.value,
  repeat: chore?.repeat ?? "daily",
  weekdays: chore?.weekdays ?? [],
  month_day: chore?.month_day ?? 1,
  start_date: chore?.start_date ?? today.value,
  notes: chore?.notes ?? "",
};
</script>

<template>
  <RecordForm
    v-slot="{ values: current }"
    :title="chore ? 'Edit chore' : 'Add chore'"
    :values="values"
    :schema="schema"
    :save="(changed) => save.mutateAsync({ id: chore?.id, values: changed })"
    @close="$emit('close')"
    @saved="$emit('saved', $event)"
  >
    <TextField name="name" label="Name" />
    <SearchField name="assignee_id" label="Assignee" :options="members" />
    <SelectField name="repeat" label="Repeats" :options="REPEATS" />
    <WeekdaysField v-if="current.repeat === 'weekly'" name="weekdays" label="On these days" />
    <SelectField
      v-if="current.repeat === 'monthly'"
      name="month_day"
      label="Day of the month"
      :options="DAYS"
      :hint="current.month_day > 28 ? 'In a shorter month, it falls on the last day' : undefined"
    />
    <TextField
      name="start_date"
      label="Start date"
      type="date"
      :hint="chore ? 'A new repeat or start date applies from today and clears overdue days' : undefined"
    />
    <TextAreaField name="notes" label="Notes" optional />
  </RecordForm>
</template>
