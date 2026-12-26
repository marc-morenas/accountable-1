<script setup lang="ts">
import { CalendarCheck2 } from "@lucide/vue";
import { useMyDay } from "@/api/myDay";
import { useTick, useUndo } from "@/api/ticks";
import type { DoneItem } from "@/api/types";
import QueryState from "@/components/QueryState.vue";
import PageFrame from "@/layout/PageFrame.vue";
import { dueLabel, longDate } from "@/lib/dates";
import { plural } from "@/lib/words";
import DayRow from "./DayRow.vue";
import DaySection from "./DaySection.vue";

const query = useMyDay();
const tick = useTick();
const undo = useUndo();

const undoItem = (item: DoneItem) =>
  undo(item.kind === "chore" ? { completion_ids: item.completion_ids } : { activity_id: item.activity_id });

const keyOf = (item: { kind: string; chore_id?: number; activity_id?: number }) =>
  `${item.kind}-${item.chore_id ?? item.activity_id}`;
</script>

<template>
  <PageFrame title="My day">
    <div class="mx-auto max-w-[760px]">
      <QueryState v-slot="{ data: day }" :query="query" :panels="[2, 4, 5]">
        <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 class="text-[28px] leading-9 font-semibold tracking-tight">{{ day.member.name }}'s day</h2>
            <p class="font-serif text-[22px] leading-8 text-ink-muted italic">{{ longDate(day.today) }}</p>
          </div>
          <dl class="flex flex-wrap gap-2">
            <div
              v-for="figure in [
                { name: 'Overdue', count: day.counts.overdue, look: day.counts.overdue ? 'bg-alert-strong text-white' : 'bg-panel' },
                { name: 'Due today', count: day.counts.due_today, look: 'bg-panel' },
                { name: 'Done today', count: day.counts.done_today, look: 'bg-primary-tint' },
              ]"
              :key="figure.name"
              class="flex items-baseline gap-2 rounded-full px-3.5 py-1.5"
              :class="figure.look"
            >
              <dt class="text-[13px] font-medium">{{ figure.name }}</dt>
              <dd class="figures font-semibold">{{ figure.count }}</dd>
            </div>
          </dl>
        </div>

        <div class="grid gap-5">
          <DaySection v-if="day.overdue.length" title="Overdue">
            <DayRow v-for="item in day.overdue" :key="keyOf(item)" :item="item" :today="day.today" @tick="tick.mutate($event)" />
          </DaySection>

          <DaySection v-if="day.today_items.length" title="Today">
            <DayRow v-for="item in day.today_items" :key="keyOf(item)" :item="item" :today="day.today" @tick="tick.mutate($event)" />
          </DaySection>

          <div v-if="!day.counts.to_do" class="panel flex items-center gap-4 p-6">
            <CalendarCheck2 :size="28" class="flex-none text-primary-text" aria-hidden="true" />
            <p>
              <span class="block text-lg font-semibold">Nothing due today</span>
              <span class="text-ink-muted">{{ plural(day.counts.coming_up, "item") }} coming up in the next 7 days</span>
            </p>
          </div>

          <DaySection v-if="day.done_today.length" title="Done today">
            <DayRow
              v-for="item in day.done_today"
              :key="`${keyOf(item)}-${item.done_at}`"
              :item="item"
              :today="day.today"
              done
              @undo="undoItem(item)"
            />
          </DaySection>

          <section v-if="day.coming_up.length" class="panel px-3 py-5 phone:px-6">
            <h2 class="px-3 text-lg leading-[26px] font-semibold">Coming up</h2>
            <div v-for="group in day.coming_up" :key="group.date" class="mt-4">
              <h3 class="px-3 text-[13px] leading-[18px] font-semibold text-ink-muted">
                {{ dueLabel(group.date, day.today) }} · {{ longDate(group.date) }}
              </h3>
              <ul>
                <DayRow v-for="item in group.items" :key="keyOf(item)" :item="item" :today="day.today" upcoming />
              </ul>
            </div>
          </section>
        </div>
      </QueryState>
    </div>
  </PageFrame>
</template>
