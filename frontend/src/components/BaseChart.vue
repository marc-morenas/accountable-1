<script setup lang="ts">
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { use, type EChartsCoreOption } from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import { computed } from "vue";
import VChart from "vue-echarts";

/** A chart, and the same figures as a table for screen readers. */
const props = defineProps<{ title: string; option: EChartsCoreOption; height: number; head: string[]; rows: (string | number)[][] }>();

use([BarChart, GridComponent, TooltipComponent, SVGRenderer]);

const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const option = computed(() => ({
  animation: !still,
  animationDuration: 400,
  textStyle: { fontFamily: '"Instrument Sans Variable", system-ui, sans-serif' },
  ...props.option,
}));
</script>

<template>
  <div class="relative min-w-0">
    <VChart :option="option" :init-options="{ renderer: 'svg' }" autoresize :style="{ height: `${height}px` }" aria-hidden="true" />
    <table class="sr-only">
      <caption>{{ title }}</caption>
      <thead>
        <tr><th v-for="name in head" :key="name" scope="col">{{ name }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row[0]">
          <component :is="index ? 'td' : 'th'" v-for="(cell, index) in row" :key="index" :scope="index ? undefined : 'row'">{{ cell }}</component>
        </tr>
      </tbody>
    </table>
  </div>
</template>
