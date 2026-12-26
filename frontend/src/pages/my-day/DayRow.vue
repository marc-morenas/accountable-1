<script setup lang="ts">
import { MessageCircleReply, Repeat, Undo2 } from "@lucide/vue";
import { computed } from "vue";
import { RouterLink } from "vue-router";
import type { Tickable } from "@/api/ticks";
import type { DayItem, DoneItem, UpcomingItem } from "@/api/types";
import AboutLink from "@/components/AboutLink.vue";
import TickButton from "@/components/TickButton.vue";
import { dueLabel } from "@/lib/dates";
import { describeRepeat } from "@/lib/words";

const props = defineProps<{ item: DayItem | UpcomingItem | DoneItem; today: string; done?: boolean; upcoming?: boolean }>();
defineEmits<{ tick: [tick: Tickable]; undo: [] }>();

const text = computed(() => (props.item.kind === "chore" ? props.item.name : props.item.description));
const target = computed<Tickable>(() =>
  props.item.kind === "chore" ? { chore_id: props.item.chore_id } : { activity_id: props.item.activity_id },
);
const missed = computed(() => ("overdue_count" in props.item && props.item.overdue_count > 1 ? props.item.overdue_count : 0));
const isOverdue = computed(() => "due_date" in props.item && props.item.due_date < props.today);
</script>

<template>
  <li class="flex min-h-14 items-center gap-2 rounded-xl py-1 pr-3" :class="{ 'pl-3': upcoming || done }">
    <TickButton v-if="!done && !upcoming" :label="text" large @tick="$emit('tick', target)" />
    <component
      :is="item.kind === 'chore' ? Repeat : MessageCircleReply"
      :size="17"
      class="mr-1 flex-none text-ink-muted"
      :aria-label="item.kind === 'chore' ? 'Chore' : 'Follow-up'"
      role="img"
    />
    <div class="min-w-0 flex-1 break-words">
      <RouterLink
        v-if="item.kind === 'chore'"
        :to="`/chores/${item.chore_id}`"
        class="font-medium hover:underline"
        :class="{ 'text-ink-muted line-through': done }"
        >{{ text }}</RouterLink
      >
      <span v-else class="font-medium" :class="{ 'text-ink-muted line-through': done }">{{ text }}</span>
      <p v-if="!done" class="text-[13px] leading-[18px] text-ink-muted">
        <template v-if="'repeat' in item">{{ describeRepeat(item) }}<template v-if="missed"> · {{ missed }} missed</template></template>
        <AboutLink v-else-if="item.kind === 'follow_up'" :about="item.about" />
      </p>
    </div>
    <span
      v-if="!done && !upcoming && 'due_date' in item"
      class="figures flex-none text-right text-xs font-medium"
      :class="isOverdue ? 'text-alert-strong' : 'text-ink-muted'"
      >{{ dueLabel(item.due_date, today) }}</span
    >
    <button
      v-if="done"
      type="button"
      class="flex flex-none items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-info-strong hover:bg-bg"
      :aria-label="`Undo ${text}`"
      @click="$emit('undo')"
    >
      <Undo2 :size="15" aria-hidden="true" /> Undo
    </button>
  </li>
</template>
