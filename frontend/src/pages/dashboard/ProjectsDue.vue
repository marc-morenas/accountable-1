<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import type { Dashboard, ProjectDue } from "@/api/types";
import ChartLegend from "@/components/ChartLegend.vue";
import PanelSection from "@/components/PanelSection.vue";
import StageChip from "@/components/StageChip.vue";
import { CHART_COLOR } from "@/lib/charts";
import { formatDate } from "@/lib/dates";
import { plural } from "@/lib/words";
import DueRow from "./DueRow.vue";

const props = defineProps<{ tiles: Dashboard["tiles"]; late: ProjectDue[]; upcoming: ProjectDue[] }>();

const parts = computed(() => [
  { name: "On time", count: props.tiles.projects_on_time, color: CHART_COLOR.sea, text: CHART_COLOR.ink },
  { name: "Late", count: props.tiles.late_projects, color: CHART_COLOR.raspberry, text: "#ffffff" },
  { name: "No date", count: props.tiles.projects_without_date, color: CHART_COLOR.mist, text: CHART_COLOR.ink },
]);
const summary = computed(() => {
  const { projects_on_time, late_projects, projects_without_date } = props.tiles;
  return `${projects_on_time} on time, ${late_projects} late, ${projects_without_date} with no date`;
});
const groups = computed(() =>
  [
    { name: "Late", projects: props.late },
    { name: "Next 30 days", projects: props.upcoming },
  ].filter((group) => group.projects.length),
);

function when(days: number) {
  if (days < 0) return `${plural(-days, "day")} late`;
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}
</script>

<template>
  <PanelSection title="Projects due" note="late and next 30 days">
    <p v-if="!tiles.open_projects" class="text-ink-muted">No open projects.</p>
    <template v-else>
      <div class="mb-2 flex h-[26px] gap-0.5" role="img" :aria-label="summary">
        <span
          v-for="part in parts.filter(({ count }) => count)"
          :key="part.name"
          class="figures grid min-w-6 place-items-center rounded text-xs font-semibold"
          :style="{ flex: part.count, background: part.color, color: part.text }"
          :title="`${part.name}: ${part.count}`"
          >{{ part.count }}</span
        >
      </div>
      <ChartLegend :items="parts" class="mb-4" />
      <p v-if="!groups.length" class="text-ink-muted">Nothing late or due in the next 30 days.</p>
      <div v-for="group in groups" :key="group.name" class="mb-3 last:mb-0">
        <h3 class="text-[13px] leading-[18px] font-semibold text-ink-muted">{{ group.name }}</h3>
        <ul>
          <DueRow
            v-for="project in group.projects"
            :key="project.id"
            :name="project.name"
            :person="project.owner"
            :when="when(project.days_left)"
            :late="project.days_left < 0"
          >
            <template #name><RouterLink :to="`/projects/${project.id}`" class="hover:underline">{{ project.name }}</RouterLink></template>
            <template v-if="project.provider_name" #detail> · {{ project.provider_name }}</template>
            <template #chip><StageChip :stage="project.stage" /></template>
            <template #when><span class="block min-w-[86px] leading-[18px]">{{ formatDate(project.target_date) }}</span></template>
          </DueRow>
        </ul>
      </div>
    </template>
  </PanelSection>
</template>
