<script setup lang="ts">
import { ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { chores } from "@/api/chores";
import { today } from "@/api/now";
import { useTick, useUndo } from "@/api/ticks";
import AlertBadge from "@/components/AlertBadge.vue";
import DeleteDialog from "@/components/DeleteDialog.vue";
import Detail from "@/components/Detail.vue";
import MemberName from "@/components/MemberName.vue";
import PanelSection from "@/components/PanelSection.vue";
import QueryState from "@/components/QueryState.vue";
import RecordHeader from "@/components/RecordHeader.vue";
import TickButton from "@/components/TickButton.vue";
import PageFrame from "@/layout/PageFrame.vue";
import { dueLabel, formatDate, longDate, momentLabel } from "@/lib/dates";
import { describeRepeat } from "@/lib/words";
import ChoreForm from "./ChoreForm.vue";

const props = defineProps<{ id: number }>();
const router = useRouter();
const query = chores.useOne(() => props.id);
const tick = useTick();
const undo = useUndo();
const dialog = ref<"edit" | "delete" | null>(null);
</script>

<template>
  <PageFrame title="Chore">
    <QueryState v-slot="{ data: chore }" :query="query" :panels="[1, 6]">
      <RecordHeader :name="chore.name" back="/chores" back-name="Chores" @edit="dialog = 'edit'" @remove="dialog = 'delete'">
        <span class="text-ink-muted">{{ describeRepeat(chore) }}</span>
        <AlertBadge v-if="chore.overdue_count">{{ chore.overdue_count }} overdue</AlertBadge>
      </RecordHeader>
      <div class="grid grid-cols-1 items-start gap-5 wide:grid-cols-12">
        <div class="grid min-w-0 grid-cols-1 gap-5 wide:col-span-5">
          <PanelSection title="To do">
            <p v-if="!chore.outstanding.length" class="text-ink-muted">Nothing to tick. Next due {{ longDate(chore.next_due) }}.</p>
            <ul v-else>
              <li v-for="date in chore.outstanding" :key="date" class="flex items-center gap-2 py-1">
                <TickButton
                  :label="`${chore.name} for ${longDate(date)}`"
                  :busy="tick.isPending.value"
                  class="-ml-1.5"
                  @tick="tick.mutate({ chore_id: chore.id, due_date: date })"
                />
                <span class="flex-1">{{ longDate(date) }}</span>
                <span class="figures text-xs font-medium" :class="date < today ? 'text-alert-strong' : 'text-ink-muted'">{{ dueLabel(date, today) }}</span>
              </li>
            </ul>
          </PanelSection>
          <PanelSection title="Next due dates">
            <ul>
              <li v-for="date in chore.next_dates" :key="date" class="flex justify-between gap-3 py-1">
                <span>{{ longDate(date) }}</span>
                <span class="figures text-xs leading-[22px] font-medium text-ink-muted">{{ dueLabel(date, today) }}</span>
              </li>
            </ul>
          </PanelSection>
          <PanelSection title="Details">
            <dl>
              <Detail label="Assignee"><RouterLink :to="`/people/${chore.assignee.id}`" class="hover:underline"><MemberName :member="chore.assignee" /></RouterLink></Detail>
              <Detail label="Started"><span class="figures text-sm">{{ formatDate(chore.start_date) }}</span></Detail>
              <Detail label="Notes" :value="chore.notes" />
            </dl>
          </PanelSection>
        </div>
        <PanelSection title="History" class="wide:col-span-7">
          <p v-if="!chore.history.length" class="text-ink-muted">Not done yet.</p>
          <div v-else class="relative -mx-2 overflow-x-auto" tabindex="0" role="region" aria-label="History">
            <table class="w-full text-left">
              <thead class="text-[13px] text-ink-muted">
                <tr>
                  <th v-for="heading in ['Due', 'Done', 'By', '']" :key="heading" scope="col" class="px-2 py-1.5 font-medium">
                    {{ heading }}<span v-if="!heading" class="sr-only">Undo</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="done in chore.history" :key="done.id" class="h-11">
                  <td class="figures px-2 text-sm whitespace-nowrap">{{ formatDate(done.due_date) }}</td>
                  <td class="px-2 whitespace-nowrap">
                    {{ momentLabel(done.done_at, today) }}
                    <span
                      class="ml-1 rounded-full px-2 text-xs leading-5 font-semibold"
                      :class="done.on_time ? 'bg-primary-tint text-primary-text' : 'bg-secondary-tint text-secondary-text'"
                      >{{ done.on_time ? "On time" : "Late" }}</span
                    >
                  </td>
                  <td class="px-2"><MemberName :member="done.done_by" :size="22" /></td>
                  <td class="px-2 text-right">
                    <button
                      type="button"
                      class="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-info-strong hover:bg-bg"
                      :aria-label="`Undo ${formatDate(done.due_date)}`"
                      @click="undo({ completion_ids: [done.id] })"
                    >
                      Undo
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </PanelSection>
      </div>
      <ChoreForm v-if="dialog === 'edit'" :chore="chore" @close="dialog = null" />
      <DeleteDialog
        v-if="dialog === 'delete'"
        resource="chores"
        :record="chore"
        @close="dialog = null"
        @deleted="router.push('/chores')"
      />
    </QueryState>
  </PageFrame>
</template>
