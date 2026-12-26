<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { RouterLink } from "vue-router";
import { projects } from "@/api/projects";
import { STAGES, type Project, type Stage } from "@/api/types";
import AlertBadge from "@/components/AlertBadge.vue";
import AppButton from "@/components/AppButton.vue";
import DataTable, { type Column } from "@/components/DataTable.vue";
import DeleteDialog from "@/components/DeleteDialog.vue";
import FilterSelect from "@/components/FilterSelect.vue";
import MemberName from "@/components/MemberName.vue";
import QueryState from "@/components/QueryState.vue";
import StageChip from "@/components/StageChip.vue";
import PageFrame from "@/layout/PageFrame.vue";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import ProjectForm from "./ProjectForm.vue";

const query = projects.useList();
const form = shallowRef<{ row?: Project } | null>(null);
const removing = shallowRef<Project | null>(null);

const stage = ref<Stage | null>(null);
const rows = computed(() => (query.data.value ?? []).filter((row) => !stage.value || row.stage === stage.value));

const columns: Column<Project>[] = [
  { key: "name", label: "Name", value: (row) => row.name, search: true },
  { key: "stage", label: "Stage", value: (row) => STAGES.indexOf(row.stage) },
  { key: "owner", label: "Owner", value: (row) => row.owner.name, search: true },
  { key: "provider", label: "Provider", value: (row) => row.provider_name, search: true },
  { key: "budget", label: "Budget", value: (row) => row.budget_cents, numeric: true },
  { key: "actual", label: "Actual cost", value: (row) => row.actual_cost_cents, numeric: true },
  { key: "target", label: "Target date", value: (row) => row.target_date, numeric: true },
  { key: "finished", label: "Finished", value: (row) => row.finish_date, numeric: true },
];
</script>

<template>
  <PageFrame title="Projects">
    <QueryState v-slot="{ data }" :query="query" :panels="[10]">
      <DataTable
        :rows="rows"
        :total="data.length"
        :columns="columns"
        default-sort="target"
        noun="project"
        path="/projects"
        @edit="form = { row: $event }"
        @remove="removing = $event"
      >
        <template #filters>
          <FilterSelect v-model="stage" label="Stage" all="All stages" :options="STAGES.map((name) => ({ value: name, name }))" />
        </template>
        <template #actions><AppButton variant="primary" @click="form = {}">Add project</AppButton></template>
        <template #cell-name="{ row }">
          <span v-if="row.late || row.over_budget" class="inline-flex flex-wrap gap-1">
            <AlertBadge v-if="row.late">Late</AlertBadge>
            <AlertBadge v-if="row.over_budget">Over budget</AlertBadge>
          </span>
        </template>
        <template #cell-stage="{ row }"><StageChip :stage="row.stage" /></template>
        <template #cell-owner="{ row }"><MemberName :member="row.owner" /></template>
        <template #cell-provider="{ row }">
          <RouterLink v-if="row.provider_id" :to="`/providers/${row.provider_id}`" class="font-medium text-info-strong hover:underline">{{
            row.provider_name
          }}</RouterLink>
          <template v-else>–</template>
        </template>
        <template #cell-budget="{ row }">{{ formatMoney(row.budget_cents) }}</template>
        <template #cell-actual="{ row }">
          <span :class="{ 'text-alert-strong': row.over_budget }">{{ formatMoney(row.actual_cost_cents) }}</span>
        </template>
        <template #cell-target="{ row }">
          <span :class="{ 'text-alert-strong': row.late }">{{ row.target_date ? formatDate(row.target_date) : "–" }}</span>
        </template>
        <template #cell-finished="{ row }">{{ row.finish_date ? formatDate(row.finish_date) : "–" }}</template>
      </DataTable>
    </QueryState>
  </PageFrame>
  <ProjectForm v-if="form" :project="form.row" @close="form = null" />
  <DeleteDialog v-if="removing" resource="projects" :record="removing" @close="removing = null" />
</template>
