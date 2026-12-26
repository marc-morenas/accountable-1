<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { providers } from "@/api/providers";
import { TRADES, type ProviderRow, type Trade } from "@/api/types";
import AppButton from "@/components/AppButton.vue";
import DataTable, { type Column } from "@/components/DataTable.vue";
import DeleteDialog from "@/components/DeleteDialog.vue";
import FilterSelect from "@/components/FilterSelect.vue";
import QueryState from "@/components/QueryState.vue";
import WebsiteLink from "@/components/WebsiteLink.vue";
import PageFrame from "@/layout/PageFrame.vue";
import ProviderForm from "./ProviderForm.vue";

const query = providers.useList();
const form = shallowRef<{ row?: ProviderRow } | null>(null);
const removing = shallowRef<ProviderRow | null>(null);

const trade = ref<Trade | null>(null);
const rows = computed(() => (query.data.value ?? []).filter((row) => !trade.value || row.trade === trade.value));

const columns: Column<ProviderRow>[] = [
  { key: "name", label: "Name", value: (row) => row.name, search: true },
  { key: "trade", label: "Trade", value: (row) => row.trade, search: true },
  { key: "phone", label: "Phone", value: (row) => row.phone, search: true },
  { key: "website", label: "Website", value: (row) => row.website, search: true },
  { key: "contacts", label: "Contacts", value: (row) => row.contact_count, numeric: true },
  { key: "projects", label: "Projects", value: (row) => row.project_count, numeric: true },
];
</script>

<template>
  <PageFrame title="Providers">
    <QueryState v-slot="{ data }" :query="query" :panels="[10]">
      <DataTable
        :rows="rows"
        :total="data.length"
        :columns="columns"
        default-sort="name"
        noun="provider"
        path="/providers"
        @edit="form = { row: $event }"
        @remove="removing = $event"
      >
        <template #filters>
          <FilterSelect v-model="trade" label="Trade" all="All trades" :options="TRADES.map((name) => ({ value: name, name }))" />
        </template>
        <template #actions><AppButton variant="primary" @click="form = {}">Add provider</AppButton></template>
        <template #cell-website="{ row }"><WebsiteLink :address="row.website" /></template>
      </DataTable>
    </QueryState>
  </PageFrame>
  <ProviderForm v-if="form" :provider="form.row" @close="form = null" />
  <DeleteDialog v-if="removing" resource="providers" :record="removing" @close="removing = null" />
</template>
