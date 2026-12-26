<script setup lang="ts">
import { computed } from "vue";
import type { Dashboard } from "@/api/types";
import BaseChart from "@/components/BaseChart.vue";
import ChartLegend from "@/components/ChartLegend.vue";
import PanelSection from "@/components/PanelSection.vue";
import { CHART_COLOR, stackedSeries, tooltip, type Series } from "@/lib/charts";
import { shortMonth } from "@/lib/dates";

const props = defineProps<{ months: Dashboard["projects_finished"] }>();

const nameOf = (month: string) => `${shortMonth(month)} ${month.slice(0, 4)}`;
const series = computed<Series[]>(() => [
  { name: "On time", color: CHART_COLOR.sea, values: props.months.map((month) => month.on_time) },
  { name: "Late", color: CHART_COLOR.marigold, values: props.months.map((month) => month.late) },
  { name: "No target date", color: CHART_COLOR.mist, values: props.months.map((month) => month.no_target) },
]);
const isEmpty = computed(() => series.value.every(({ values }) => values.every((value) => value === 0)));

const axisText = { color: CHART_COLOR.muted, fontSize: 10 };
const option = computed(() => ({
  grid: { left: 20, right: 0, top: 8, bottom: 22 },
  tooltip,
  xAxis: {
    type: "category",
    data: props.months.map(({ month }) => nameOf(month)),
    axisTick: { show: false },
    axisLine: { lineStyle: { color: CHART_COLOR.line } },
    axisLabel: { ...axisText, interval: 0, formatter: (name: string) => name.slice(0, 3) },
  },
  // At least two high, so that one project a month doesn't fill the chart.
  yAxis: { type: "value", minInterval: 1, max: ({ max }: { max: number }) => Math.max(max, 2), axisLabel: axisText, splitLine: { lineStyle: { color: CHART_COLOR.line } } },
  series: stackedSeries(series.value, "up"),
}));
</script>

<template>
  <PanelSection title="Projects finished" note="last 12 months">
    <p v-if="isEmpty" class="text-ink-muted">No projects finished in the last 12 months.</p>
    <template v-else>
      <BaseChart
        title="Projects finished"
        :option="option"
        :height="260"
        :head="['Month', 'On time', 'Late', 'No target date']"
        :rows="months.map((month) => [nameOf(month.month), month.on_time, month.late, month.no_target])"
      />
      <ChartLegend :items="series" class="mt-3" />
    </template>
  </PanelSection>
</template>
