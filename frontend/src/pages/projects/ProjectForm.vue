<script setup lang="ts">
import { computed } from "vue";
import { z } from "zod";
import { today } from "@/api/now";
import { people } from "@/api/people";
import { projects } from "@/api/projects";
import { providers } from "@/api/providers";
import { STAGES, type Project, type Stage } from "@/api/types";
import SearchField from "@/components/fields/SearchField.vue";
import SelectField from "@/components/fields/SelectField.vue";
import TextAreaField from "@/components/fields/TextAreaField.vue";
import TextField from "@/components/fields/TextField.vue";
import RecordForm from "@/components/RecordForm.vue";
import { money, optionalChoice, optionalDate, optionalText, requiredChoice, requiredText } from "@/lib/form";
import { centsToInput } from "@/lib/money";
import { memberId } from "@/member/currentMember";
import ProjectLinks from "./ProjectLinks.vue";

const { project, stage = "Idea" } = defineProps<{ project?: Project; stage?: Stage }>();
defineEmits<{ close: []; saved: [project: Project] }>();
const save = projects.useSave();
const everyone = people.useList();
const providerList = providers.useList();
const members = computed(() => (everyone.data.value ?? []).filter((person) => person.type === "member"));

const schema = z
  .object({
    name: requiredText("Enter a name"),
    owner_id: requiredChoice("Choose an owner"),
    provider_id: optionalChoice,
    contact_id: optionalChoice,
    stage: z.enum(STAGES),
    budget_cents: money,
    actual_cost_cents: money,
    target_date: optionalDate,
    finish_date: optionalDate,
    notes: optionalText(10_000),
  })
  .superRefine((values, context) => {
    if (values.stage !== "Done") return;
    const problem = !values.finish_date
      ? "Choose the day it was finished"
      : values.finish_date > today.value && "This can't be in the future";
    if (problem) context.addIssue({ code: "custom", path: ["finish_date"], message: problem });
  })
  .transform((values) => (values.stage === "Done" ? values : { ...values, finish_date: null }));

const values = {
  name: project?.name ?? "",
  owner_id: project?.owner_id ?? memberId.value,
  provider_id: project?.provider_id ?? null,
  contact_id: project?.contact_id ?? null,
  stage: project?.stage ?? stage,
  budget_cents: project ? centsToInput(project.budget_cents) : "",
  actual_cost_cents: centsToInput(project?.actual_cost_cents ?? 0),
  target_date: project?.target_date ?? "",
  // Shown only once the stage is Done, and then it starts as today.
  finish_date: project?.finish_date ?? today.value,
  notes: project?.notes ?? "",
};
</script>

<template>
  <RecordForm
    v-slot="{ values: current }"
    :title="project ? 'Edit project' : 'Add project'"
    :values="values"
    :schema="schema"
    :save="(changed) => save.mutateAsync({ id: project?.id, values: changed })"
    @close="$emit('close')"
    @saved="$emit('saved', $event)"
  >
    <TextField name="name" label="Name" />
    <div class="grid gap-4 phone:grid-cols-2">
      <SelectField name="stage" label="Stage" :options="STAGES.map((name) => ({ value: name, name }))" />
      <SearchField name="owner_id" label="Owner" :options="members" />
      <ProjectLinks :providers="providerList.data.value ?? []" :people="everyone.data.value ?? []" />
      <TextField name="budget_cents" label="Budget" type="money" />
      <TextField name="actual_cost_cents" label="Actual cost" type="money" />
      <TextField name="target_date" label="Target date" type="date" optional />
      <TextField v-if="current.stage === 'Done'" name="finish_date" label="Finish date" type="date" :max="today" />
    </div>
    <TextAreaField name="notes" label="Notes" optional />
  </RecordForm>
</template>
