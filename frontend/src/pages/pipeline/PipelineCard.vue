<script setup lang="ts">
import { useSortable } from "@dnd-kit/vue/sortable";
import { GripVertical } from "@lucide/vue";
import { computed, useTemplateRef } from "vue";
import { RouterLink, useRouter } from "vue-router";
import type { Project, Stage } from "@/api/types";
import AlertBadge from "@/components/AlertBadge.vue";
import Avatar from "@/components/Avatar.vue";
import BudgetBar from "@/components/BudgetBar.vue";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

const props = defineProps<{ card: Project; index: number; stage: Stage; held: boolean }>();
defineEmits<{ key: [event: KeyboardEvent]; blur: [] }>();

const router = useRouter();
const element = useTemplateRef("element");
const { isDragging } = useSortable({
  id: () => props.card.id,
  index: () => props.index,
  group: () => props.stage,
  element,
  type: "card",
  accept: "card",
});

const isDone = computed(() => props.card.stage === "Done");
const date = computed(() => (isDone.value ? props.card.finish_date : props.card.target_date));

function open(event: MouseEvent) {
  if (!(event.target as HTMLElement).closest("a, button")) void router.push(`/projects/${props.card.id}`);
}
</script>

<template>
  <article
    ref="element"
    :data-card="card.id"
    class="group cursor-grab rounded-xl bg-panel p-3 shadow-card select-none"
    :class="{ 'rotate-1 cursor-grabbing shadow-lifted': isDragging, 'shadow-lifted outline-2 outline-info-strong': held }"
    @click="open"
  >
    <div class="flex items-start gap-1">
      <RouterLink :to="`/projects/${card.id}`" draggable="false" class="min-w-0 flex-1 leading-5 font-semibold break-words hover:underline">{{
        card.name
      }}</RouterLink>
      <button
        type="button"
        :data-handle="card.id"
        class="-mt-1 -mr-1.5 cursor-grab rounded-md p-1 text-ink-muted"
        :aria-label="`Move ${card.name}`"
        :aria-pressed="held"
        title="Drag, or press Space and use the arrow keys"
        @keydown="$emit('key', $event)"
        @blur="$emit('blur')"
      >
        <GripVertical :size="16" aria-hidden="true" />
      </button>
    </div>
    <p class="text-[13px] leading-[18px] text-ink-muted">{{ card.provider_name ?? "No provider" }}</p>
    <div v-if="card.late || card.over_budget" class="mt-2 flex flex-wrap gap-1">
      <AlertBadge v-if="card.late">Late</AlertBadge>
      <AlertBadge v-if="card.over_budget">Over budget</AlertBadge>
    </div>
    <p class="figures mt-2 flex flex-wrap justify-between gap-x-2 text-xs font-medium">
      <span>{{ formatMoney(card.budget_cents) }}</span>
      <span :class="{ 'text-alert-strong': card.over_budget }">{{ formatMoney(card.actual_cost_cents) }} spent</span>
    </p>
    <BudgetBar class="mt-1.5" :budget="card.budget_cents" :actual="card.actual_cost_cents" :over="card.over_budget" />
    <div class="mt-2.5 flex items-center justify-between">
      <span class="figures text-xs font-medium" :class="card.late ? 'text-alert-strong' : 'text-ink-muted'">
        <span v-if="isDone" class="sr-only">Finished </span>{{ date ? formatDate(date) : "No date" }}
      </span>
      <Avatar :person="card.owner" :size="28" labelled />
    </div>
  </article>
</template>
