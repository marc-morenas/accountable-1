<script setup lang="ts">
import { computed } from "vue";
import type { Dashboard } from "@/api/types";
import { plural } from "@/lib/words";

const props = defineProps<{ tiles: Dashboard["tiles"] }>();

const figures = computed(() => {
  const { tiles } = props;
  return [
    { name: "Chores due today", value: tiles.chores_due_today, note: "Still to do, whole household" },
    {
      name: "Overdue chores",
      value: tiles.overdue_chores,
      note: tiles.overdue_chores ? `Oldest is ${plural(tiles.oldest_overdue_days, "day")} overdue` : "Nothing overdue",
      alert: true,
    },
    {
      name: "Projects on time",
      value: tiles.projects_on_time,
      note: `of ${tiles.open_projects} open, ${tiles.projects_without_date} with no date`,
    },
    { name: "Late projects", value: tiles.late_projects, note: "Past their target date", alert: true },
  ];
});
</script>

<template>
  <dl class="grid grid-cols-2 gap-3 phone:gap-5 @3xl:grid-cols-4">
    <div v-for="figure in figures" :key="figure.name" class="panel p-4 phone:px-6 phone:py-5">
      <dt class="text-[13px] leading-[18px] font-medium text-ink-muted">{{ figure.name }}</dt>
      <dd>
        <span
          class="figures mt-1.5 mb-1 block text-[32px] leading-10 font-semibold"
          :class="{ 'text-alert-strong': figure.alert && figure.value > 0 }"
          >{{ figure.value }}</span
        >
        <span class="block text-[13px] leading-[18px] text-ink-muted">{{ figure.note }}</span>
      </dd>
    </div>
  </dl>
</template>
