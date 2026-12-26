<script setup lang="ts">
import { Pencil, Trash2 } from "@lucide/vue";
import { computed, ref } from "vue";
import { useTimeline, type Subject } from "@/api/activities";
import { today } from "@/api/now";
import { useTick } from "@/api/ticks";
import type { Activity } from "@/api/types";
import { dueLabel, formatDate, momentLabel } from "@/lib/dates";
import ActivityForm from "./ActivityForm.vue";
import AppButton from "./AppButton.vue";
import DeleteDialog from "./DeleteDialog.vue";
import KindIcon from "./KindIcon.vue";
import PanelSection from "./PanelSection.vue";
import QueryState from "./QueryState.vue";
import TickButton from "./TickButton.vue";

/** Everything logged on a person or project, newest first. */
const props = defineProps<{ subject: Subject }>();
const query = useTimeline(() => props.subject);
const tick = useTick();

const dialog = ref<{ kind: "log" } | { kind: "edit" | "delete"; activity: Activity } | null>(null);
const chosen = computed(() => (dialog.value && "activity" in dialog.value ? dialog.value.activity : undefined));
const close = () => (dialog.value = null);

const shortened = (text: string) => (text.length > 60 ? `${text.slice(0, 57)}…` : text);
</script>

<template>
  <PanelSection title="Timeline">
    <template #action><AppButton variant="primary" @click="dialog = { kind: 'log' }">Log activity</AppButton></template>
    <QueryState v-slot="{ data }" :query="query">
      <p v-if="!data.length" class="text-ink-muted">Nothing logged yet.</p>
      <ol v-else class="grid gap-5">
        <li v-for="activity in data" :key="activity.id" class="group flex gap-3">
          <KindIcon :kind="activity.kind" />
          <div class="min-w-0 flex-1">
            <p class="break-words whitespace-pre-line">{{ activity.description }}</p>
            <p class="text-[13px] leading-[18px] text-ink-muted">
              {{ activity.logged_by?.name ?? "Former member" }} · {{ momentLabel(activity.occurred_at, today) }}
            </p>
            <div v-if="activity.follow_up_date" class="mt-1.5 flex items-center gap-1 text-[13px]">
              <TickButton v-if="!activity.follow_up_done" :label="`follow-up: ${activity.description}`" :busy="tick.isPending.value" class="-ml-1.5" @tick="tick.mutate({ activity_id: activity.id })" />
              <p :class="!activity.follow_up_done && activity.follow_up_date < today ? 'font-medium text-alert-strong' : 'text-ink-muted'">
                Follow-up for {{ activity.follow_up_for?.name ?? "former member" }} ·
                {{ activity.follow_up_done ? `${formatDate(activity.follow_up_date)} · Done` : dueLabel(activity.follow_up_date, today) }}
              </p>
            </div>
          </div>
          <div class="flex-none opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
            <button
              v-if="activity.kind !== 'stage'"
              type="button"
              class="rounded-lg p-2 hover:bg-bg"
              :aria-label="`Edit ${shortened(activity.description)}`"
              @click="dialog = { kind: 'edit', activity }"
            >
              <Pencil :size="15" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="rounded-lg p-2 text-alert-strong hover:bg-bg"
              :aria-label="`Delete ${shortened(activity.description)}`"
              @click="dialog = { kind: 'delete', activity }"
            >
              <Trash2 :size="15" aria-hidden="true" />
            </button>
          </div>
        </li>
      </ol>
    </QueryState>
  </PanelSection>

  <DeleteDialog
    v-if="dialog?.kind === 'delete' && chosen"
    resource="activities"
    :record="{ id: chosen.id, name: 'this activity' }"
    @close="close"
  />
  <ActivityForm v-else-if="dialog" :subject="subject" :activity="chosen" @close="close" />
</template>
