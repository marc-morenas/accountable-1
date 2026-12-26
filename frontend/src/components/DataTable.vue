<script lang="ts">
export interface Column<Row> {
  key: string;
  label: string;
  /** What the column sorts by. Empty values always come last. */
  value: (row: Row) => string | number | null;
  /** Whether the search box looks here. */
  search?: boolean;
  /** Numbers line up on the right. */
  numeric?: boolean;
}
</script>

<script setup lang="ts" generic="Row extends { id: number; name: string }">
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from "@lucide/vue";
import {
  columnFilteringFeature, createFilteredRowModel, createSortedRowModel, globalFilteringFeature,
  rowSortingFeature, tableFeatures, useTable,
} from "@tanstack/vue-table";
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { plural } from "@/lib/words";

const props = defineProps<{
  rows: Row[];
  /** How many there are before any filter. */
  total: number;
  columns: Column<Row>[];
  defaultSort: string;
  noun: string;
  nouns?: string;
  path: string;
}>();
defineEmits<{ edit: [row: Row]; remove: [row: Row] }>();
defineSlots<
  { [cell: `cell-${string}`]: (props: { row: Row }) => unknown } & { filters?: () => unknown; actions?: () => unknown }
>();

const router = useRouter();
const search = ref("");
const nouns = computed(() => props.nouns ?? `${props.noun}s`);

type Sort = { id: string; desc: boolean };
const defaultSorting: Sort = { id: props.defaultSort, desc: false };
const chosen = ref<Sort | null>(null);
const sort = computed(() => chosen.value ?? defaultSorting);

/** Ascending, descending, then back to the default. */
function sortBy(key: string) {
  if (sort.value.id !== key) chosen.value = { id: key, desc: false };
  else chosen.value = sort.value.desc ? null : { id: key, desc: true };
}

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });
const compare = (a: unknown, b: unknown) =>
  typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b));

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
});
const searchable = new Set(props.columns.filter((column) => column.search).map((column) => column.key));

const table = useTable({
  features,
  data: computed(() => props.rows),
  columns: props.columns.map((column) => ({
    id: column.key,
    accessorFn: (row: Row) => column.value(row) ?? undefined,
    sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }, id: string) =>
      compare(a.getValue(id), b.getValue(id)),
    sortUndefined: "last" as const,
  })),
  state: computed(() => ({ sorting: [sort.value], globalFilter: search.value.trim().toLowerCase() })),
  getColumnCanGlobalFilter: (column: { id: string }) => searchable.has(column.id),
  globalFilterFn: (row: { getValue: (id: string) => unknown }, id: string, wanted: string) =>
    String(row.getValue(id) ?? "").toLowerCase().includes(wanted),
});
const shown = computed(() => table.getRowModel().rows.map((row) => row.original as Row));
const count = computed(() =>
  shown.value.length === props.total
    ? plural(props.total, props.noun, nouns.value)
    : `${shown.value.length} of ${plural(props.total, props.noun, nouns.value)}`,
);

function open(event: MouseEvent, row: Row) {
  // Links and buttons in the row do their own thing.
  if (!(event.target as HTMLElement).closest("a, button")) void router.push(`${props.path}/${row.id}`);
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <div class="relative w-full phone:w-72">
        <Search :size="16" class="absolute top-3 left-3 text-ink-muted" aria-hidden="true" />
        <input v-model="search" type="search" class="field !bg-panel !pl-9" :placeholder="`Search ${nouns}`" :aria-label="`Search ${nouns}`" />
      </div>
      <slot name="filters" />
      <p class="text-ink-muted" aria-live="polite">{{ count }}</p>
      <div class="ml-auto"><slot name="actions" /></div>
    </div>

    <p v-if="!shown.length" class="panel p-6">{{ total ? `No ${nouns} match. Try a different search or filter.` : `No ${nouns} yet.` }}</p>
    <div v-else class="panel relative overflow-x-auto px-2 pb-2" tabindex="0" role="region" :aria-label="nouns">
      <table class="w-full border-separate border-spacing-0">
        <thead>
          <tr>
            <th
              v-for="column in columns"
              :key="column.key"
              scope="col"
              class="sticky top-0 bg-panel px-1 py-2 text-[13px] font-medium text-ink-muted"
              :class="column.numeric ? 'text-right' : 'text-left'"
              :aria-sort="sort.id === column.key ? (sort.desc ? 'descending' : 'ascending') : 'none'"
            >
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 whitespace-nowrap hover:bg-bg"
                :class="{ 'font-semibold text-ink': sort.id === column.key }"
                @click="sortBy(column.key)"
              >
                {{ column.label }}
                <component :is="sort.desc ? ArrowDown : ArrowUp" v-if="sort.id === column.key" :size="13" aria-hidden="true" />
              </button>
            </th>
            <th class="sticky top-0 bg-panel"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in shown" :key="row.id" class="group h-12 cursor-pointer" @click="open($event, row)">
            <td
              v-for="(column, index) in columns"
              :key="column.key"
              class="px-3.5 py-1.5 first:rounded-l-[10px] group-hover:bg-bg group-focus-within:bg-bg"
              :class="{ 'figures text-right text-sm whitespace-nowrap': column.numeric, 'min-w-44': index === 0 }"
            >
              <RouterLink v-if="index === 0" :to="`${path}/${row.id}`" class="mr-2 font-medium hover:underline">{{ row.name }}</RouterLink>
              <slot :name="`cell-${column.key}`" :row="row">
                <template v-if="index > 0">{{ column.value(row) ?? "–" }}</template>
              </slot>
            </td>
            <td class="rounded-r-[10px] pr-2 text-right whitespace-nowrap group-hover:bg-bg group-focus-within:bg-bg">
              <span class="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                <button type="button" class="rounded-lg p-2 hover:bg-column" :aria-label="`Edit ${row.name}`" @click="$emit('edit', row)">
                  <Pencil :size="16" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-2 text-alert-strong hover:bg-column"
                  :aria-label="`Delete ${row.name}`"
                  @click="$emit('remove', row)"
                >
                  <Trash2 :size="16" aria-hidden="true" />
                </button>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
