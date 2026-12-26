<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { chores } from "@/api/chores";
import { useMembers } from "@/api/members";
import { today } from "@/api/now";
import type { Chore } from "@/api/types";
import AlertBadge from "@/components/AlertBadge.vue";
import AppButton from "@/components/AppButton.vue";
import DataTable, { type Column } from "@/components/DataTable.vue";
import DeleteDialog from "@/components/DeleteDialog.vue";
import FilterSelect from "@/components/FilterSelect.vue";
import MemberName from "@/components/MemberName.vue";
import QueryState from "@/components/QueryState.vue";
import PageFrame from "@/layout/PageFrame.vue";
import { formatDate, momentLabel } from "@/lib/dates";
import { describeRepeat } from "@/lib/words";
import ChoreForm from "./ChoreForm.vue";

const query = chores.useList();
const members = useMembers();
const form = shallowRef<{ row?: Chore } | null>(null);
const removing = shallowRef<Chore | null>(null);

const assignee = ref<number | null>(null);
const rows = computed(() => (query.data.value ?? []).filter((row) => !assignee.value || row.assignee_id === assignee.value));

const columns: Column<Chore>[] = [
  { key: "name", label: "Name", value: (row) => row.name, search: true },
  { key: "assignee", label: "Assignee", value: (row) => row.assignee.name, search: true },
  { key: "repeats", label: "Repeats", value: describeRepeat, search: true },
  { key: "next", label: "Next due", value: (row) => row.next_due, numeric: true },
  { key: "last", label: "Last done", value: (row) => row.last_done, numeric: true },
];
</script>

<template>
  <PageFrame title="Chores">
    <QueryState v-slot="{ data }" :query="query" :panels="[10]">
      <DataTable
        :rows="rows"
        :total="data.length"
        :columns="columns"
        default-sort="next"
        noun="chore"
        path="/chores"
        @edit="form = { row: $event }"
        @remove="removing = $event"
      >
        <template #filters>
          <FilterSelect
            v-model="assignee"
            label="Assignee"
            all="Everyone"
            :options="(members.data.value ?? []).map((member) => ({ value: member.id, name: member.name }))"
          />
        </template>
        <template #actions><AppButton variant="primary" @click="form = {}">Add chore</AppButton></template>
        <template #cell-name="{ row }">
          <AlertBadge v-if="row.overdue_count">{{ row.overdue_count }} overdue</AlertBadge>
        </template>
        <template #cell-assignee="{ row }"><MemberName :member="row.assignee" /></template>
        <template #cell-next="{ row }">{{ row.next_due === today ? "Today" : formatDate(row.next_due) }}</template>
        <template #cell-last="{ row }">{{ row.last_done ? momentLabel(row.last_done, today) : "–" }}</template>
      </DataTable>
    </QueryState>
  </PageFrame>
  <ChoreForm v-if="form" :chore="form.row" @close="form = null" />
  <DeleteDialog v-if="removing" resource="chores" :record="removing" @close="removing = null" />
</template>
