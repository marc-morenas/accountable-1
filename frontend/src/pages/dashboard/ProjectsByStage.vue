<script setup lang="ts">
import { computed } from "vue";
import type { Dashboard, Stage } from "@/api/types";
import BaseChart from "@/components/BaseChart.vue";
import PanelSection from "@/components/PanelSection.vue";
import { CHART_COLOR, tooltip } from "@/lib/charts";

const props = defineProps<{ stages: Dashboard["projects_by_stage"] }>();
const ROW = 38;

const COLOR: Record<Stage, string> = {
  Idea: CHART_COLOR.sea,
  Quoted: CHART_COLOR.marigold,
  Planned: CHART_COLOR.coral,
  "In progress": CHART_COLOR.cerulean,
  Done: CHART_COLOR.ink,
  Dropped: CHART_COLOR.mist,
};
const isEmpty = computed(() => props.stages.every((stage) => stage.count === 0));

const option = computed(() => ({
  // Room for the number after the longest bar.
  grid: { left: 0, right: 32, top: 0, bottom: 0 },
  tooltip,
  xAxis: { type: "value", show: false, max: "dataMax" },
  yAxis: { type: "category", show: false, inverse: true, data: props.stages.map(({ stage }) => stage) },
  series: [
    {
      type: "bar",
      name: "Projects",
      barWidth: 24,
      label: { show: true, position: "right", color: CHART_COLOR.ink, fontFamily: '"JetBrains Mono Variable", ui-monospace, monospace', fontWeight: 600, fontSize: 13 },
      data: props.stages.map(({ stage, count }) => ({ value: count, itemStyle: { color: COLOR[stage], borderRadius: [0, 4, 4, 0] } })),
    },
  ],
}));
</script>

<template>
  <PanelSection title="Projects by stage" note="number of projects">
    <p v-if="isEmpty" class="text-ink-muted">No projects yet.</p>
    <div v-else class="flex gap-4">
      <ul class="flex-none" aria-hidden="true">
        <li v-for="{ stage } in stages" :key="stage" class="flex items-center" :style="{ height: `${ROW}px` }">{{ stage }}</li>
      </ul>
      <BaseChart
        class="flex-1"
        title="Projects by stage"
        :option="option"
        :height="ROW * stages.length"
        :head="['Stage', 'Projects']"
        :rows="stages.map(({ stage, count }) => [stage, count])"
      />
    </div>
  </PanelSection>
</template>
