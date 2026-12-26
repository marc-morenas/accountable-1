<script setup lang="ts">
import { CollisionPriority } from "@dnd-kit/abstract";
import { useDroppable } from "@dnd-kit/vue";
import { computed, useTemplateRef } from "vue";
import type { Project, Stage } from "@/api/types";
import { STAGE_DOT } from "@/lib/colors";
import { formatMoney } from "@/lib/money";
import { totals } from "@/lib/pipeline";
import PipelineCard from "./PipelineCard.vue";

const props = defineProps<{ stage: Stage; cards: Project[]; moving: { id: number; byKeyboard: boolean } | null }>();
defineEmits<{ add: []; key: [event: KeyboardEvent, card: Project]; blur: [card: Project] }>();

const element = useTemplateRef("element");
// The column takes a card dropped below the last one, or into an empty column.
useDroppable({ id: () => props.stage, element, type: "column", accept: "card", collisionPriority: CollisionPriority.Low });

const sum = computed(() => totals(props.cards));
const isClosed = computed(() => props.stage === "Done" || props.stage === "Dropped");
</script>

<template>
  <section
    ref="element"
    :data-stage="stage"
    :aria-labelledby="`stage-${stage}`"
    class="flex min-h-52 w-[280px] flex-none flex-col gap-2.5 rounded-2xl p-3"
    :class="isClosed ? 'bg-column/60' : 'bg-column'"
  >
    <header class="px-1 pt-1">
      <div class="flex items-center gap-2">
        <span class="size-2.5 rounded-full" :class="STAGE_DOT[stage]" aria-hidden="true" />
        <h2 :id="`stage-${stage}`" class="font-semibold">{{ stage }}</h2>
        <span class="figures ml-auto rounded-full bg-panel px-2 text-xs leading-5 font-medium">{{ sum.count }}</span>
      </div>
      <p class="figures mt-1 text-xs leading-[18px] font-medium">
        {{ formatMoney(sum.budget) }} · {{ formatMoney(sum.actual) }} spent
      </p>
    </header>
    <PipelineCard
      v-for="(card, index) in cards"
      :key="card.id"
      :card="card"
      :index="index"
      :stage="stage"
      :held="moving?.byKeyboard === true && moving.id === card.id"
      @key="(event) => $emit('key', event, card)"
      @blur="$emit('blur', card)"
    />
    <button
      type="button"
      class="rounded-lg px-1 py-1.5 text-left text-[13px] font-medium hover:underline"
      :aria-label="`Add project to ${stage}`"
      @click="$emit('add')"
    >
      + Add project
    </button>
  </section>
</template>
