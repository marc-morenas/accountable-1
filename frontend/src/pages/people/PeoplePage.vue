<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { RouterLink } from "vue-router";
import { people } from "@/api/people";
import type { Person } from "@/api/types";
import AppButton from "@/components/AppButton.vue";
import DataTable, { type Column } from "@/components/DataTable.vue";
import DeleteDialog from "@/components/DeleteDialog.vue";
import FilterSelect from "@/components/FilterSelect.vue";
import QueryState from "@/components/QueryState.vue";
import PageFrame from "@/layout/PageFrame.vue";
import PersonForm from "./PersonForm.vue";

const query = people.useList();
const form = shallowRef<{ row?: Person } | null>(null);
const removing = shallowRef<Person | null>(null);

const TYPE = { member: "Household", contact: "Provider contact" };
const type = ref<Person["type"] | null>(null);
const rows = computed(() => (query.data.value ?? []).filter((row) => !type.value || row.type === type.value));

const columns: Column<Person>[] = [
  { key: "name", label: "Name", value: (row) => row.name, search: true },
  { key: "type", label: "Type", value: (row) => TYPE[row.type] },
  { key: "provider", label: "Provider", value: (row) => row.provider_name, search: true },
  { key: "job_title", label: "Job title", value: (row) => row.job_title, search: true },
  { key: "email", label: "Email", value: (row) => row.email, search: true },
  { key: "phone", label: "Phone", value: (row) => row.phone, search: true },
];
</script>

<template>
  <PageFrame title="People">
    <QueryState v-slot="{ data }" :query="query" :panels="[10]">
      <DataTable
        :rows="rows"
        :total="data.length"
        :columns="columns"
        default-sort="name"
        noun="person"
        nouns="people"
        path="/people"
        @edit="form = { row: $event }"
        @remove="removing = $event"
      >
        <template #filters>
          <FilterSelect
            v-model="type"
            label="Type"
            all="All"
            :options="[
              { value: 'member', name: 'Household' },
              { value: 'contact', name: 'Provider contacts' },
            ]"
          />
        </template>
        <template #actions><AppButton variant="primary" @click="form = {}">Add person</AppButton></template>
        <template #cell-provider="{ row }">
          <RouterLink v-if="row.provider_id" :to="`/providers/${row.provider_id}`" class="font-medium text-info-strong hover:underline">{{
            row.provider_name
          }}</RouterLink>
          <template v-else>–</template>
        </template>
      </DataTable>
    </QueryState>
  </PageFrame>
  <PersonForm v-if="form" :person="form.row" @close="form = null" />
  <DeleteDialog v-if="removing" resource="people" :record="removing" @close="removing = null" />
</template>
