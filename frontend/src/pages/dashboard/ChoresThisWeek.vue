<script setup lang="ts">
import { computed } from "vue";
import type { Dashboard } from "@/api/types";
import BaseChart from "@/components/BaseChart.vue";
import ChartLegend from "@/components/ChartLegend.vue";
import MemberName from "@/components/MemberName.vue";
import PanelSection from "@/components/PanelSection.vue";
import { CHART_COLOR, stackedSeries, tooltip, type Series } from "@/lib/charts";

const props = defineProps<{ members: Dashboard["chores_this_week"] }>();
const ROW = 40;

const series = computed<Series[]>(() => [
  { name: "On time", color: CHART_COLOR.sea, values: props.members.map((row) => row.on_time) },
  { name: "Late", color: CHART_COLOR.marigold, values: props.members.map((row) => row.late) },
  { name: "Still overdue", color: CHART_COLOR.raspberry, onColor: "#ffffff", values: props.members.map((row) => row.overdue) },
]);
const onTime = computed(() => props.members.reduce((sum, row) => sum + row.on_time, 0));
const total = computed(() => props.members.reduce((sum, row) => sum + row.on_time + row.late + row.overdue, 0));

const option = computed(() => ({
  grid: { left: 0, right: 0, top: 0, bottom: 0 },
  tooltip,
  xAxis: { type: "value", show: false, max: "dataMax" },
  yAxis: { type: "category", show: false, inverse: true, data: props.members.map((row) => row.member.name) },
  series: stackedSeries(series.value, "across"),
}));
</script>

<template>
  <PanelSection title="Chores this week" :note="total ? `${onTime} of ${total} done on time` : undefined">
    <p v-if="!total" class="text-ink-muted">No chores due yet this week.</p>
    <template v-else>
      <div class="flex gap-4">
        <ul class="max-w-[40%] flex-none" aria-hidden="true">
          <li v-for="row in members" :key="row.member.id" class="flex items-center overflow-hidden whitespace-nowrap" :style="{ height: `${ROW}px` }">
            <MemberName :member="row.member" :size="26" />
          </li>
        </ul>
        <BaseChart
          class="flex-1"
          title="Chores this week"
          :option="option"
          :height="ROW * members.length"
          :head="['Member', 'On time', 'Late', 'Still overdue']"
          :rows="members.map((row) => [row.member.name, row.on_time, row.late, row.overdue])"
        />
      </div>
      <ChartLegend :items="series" class="mt-3" />
    </template>
  </PanelSection>
</template>
