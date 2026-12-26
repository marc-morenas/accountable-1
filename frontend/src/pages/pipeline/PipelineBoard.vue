<script setup lang="ts">
import { Accessibility, defaultPreset } from "@dnd-kit/dom";
import { DragDropProvider, PointerSensor } from "@dnd-kit/vue";
import { computed, toRef } from "vue";
import { STAGES, type Project, type Stage } from "@/api/types";
import AppButton from "@/components/AppButton.vue";
import { formatMoney } from "@/lib/money";
import { totals } from "@/lib/pipeline";
import PipelineColumn from "./PipelineColumn.vue";
import { useBoard } from "./useBoard";

const props = defineProps<{ projects: Project[] }>();
defineEmits<{ add: [stage: Stage] }>();

const board = useBoard(toRef(props, "projects"));
const { columns, moving, announcement } = board;

const open = computed(() => totals(STAGES.slice(0, 4).flatMap((stage) => columns.value[stage])));

// The mouse and touch come from dnd-kit. The keyboard is ours (useBoard): dnd-kit's own arrow
// keys sometimes reorder a column when asked to leave it, and it makes a button of the whole
// card, which already holds a link.
const sensors = [PointerSensor];
const plugins = defaultPreset.plugins.filter((plugin) => plugin !== Accessibility);
</script>

<template>
  <div class="panel mb-5 flex flex-wrap items-center gap-x-8 gap-y-3 px-6 py-3.5">
    <dl class="flex flex-wrap gap-x-8 gap-y-3" aria-label="Open projects">
      <div
        v-for="figure in [
          { name: 'Open projects', value: String(open.count) },
          { name: 'Budget', value: formatMoney(open.budget) },
          { name: 'Actual cost', value: formatMoney(open.actual) },
        ]"
        :key="figure.name"
      >
        <dt class="text-[13px] text-ink-muted">{{ figure.name }}</dt>
        <dd class="figures text-xl font-semibold">{{ figure.value }}</dd>
      </div>
    </dl>
    <div class="ml-auto"><AppButton variant="primary" @click="$emit('add', 'Idea')">Add project</AppButton></div>
  </div>

  <p class="sr-only" aria-live="assertive">{{ announcement }}</p>
  <div class="relative -mx-4 overflow-x-auto px-4 pb-4 phone:-mx-8 phone:px-8" tabindex="0" role="region" aria-label="Pipeline board">
    <DragDropProvider
      :sensors="sensors"
      :plugins="plugins"
      @drag-start="board.drag.start($event.operation.source?.id)"
      @drag-move="board.drag.move($event)"
      @drag-over="board.drag.over($event)"
      @drag-end="board.drag.end($event)"
    >
      <div class="flex w-max items-start gap-3.5">
        <PipelineColumn
          v-for="stage in STAGES"
          :key="stage"
          :stage="stage"
          :cards="columns[stage]"
          :moving="moving"
          @add="$emit('add', stage)"
          @key="board.key"
          @blur="board.blur"
        />
      </div>
    </DragDropProvider>
  </div>
</template>
