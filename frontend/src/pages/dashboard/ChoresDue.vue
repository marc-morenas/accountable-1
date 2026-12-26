<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { today } from "@/api/now";
import type { ChoreDue } from "@/api/types";
import PanelSection from "@/components/PanelSection.vue";
import { dueLabel } from "@/lib/dates";
import { describeRepeat } from "@/lib/words";
import DueRow from "./DueRow.vue";

const props = defineProps<{ chores: ChoreDue[] }>();
const groups = computed(() =>
  [
    { name: "Overdue", chores: props.chores.filter((chore) => chore.overdue_count > 0) },
    { name: "Today", chores: props.chores.filter((chore) => !chore.overdue_count) },
  ].filter((group) => group.chores.length),
);
</script>

<template>
  <PanelSection title="Chores due" note="overdue and today">
    <p v-if="!groups.length" class="text-ink-muted">No chores due.</p>
    <div v-for="group in groups" :key="group.name" class="mb-3 last:mb-0">
      <h3 class="text-[13px] leading-[18px] font-semibold text-ink-muted">{{ group.name }}</h3>
      <ul>
        <DueRow
          v-for="chore in group.chores"
          :key="chore.chore_id"
          :name="chore.name"
          :person="chore.assignee"
          :when="dueLabel(chore.due_date, today)"
          :late="chore.overdue_count > 0"
          :tick="{ chore_id: chore.chore_id }"
        >
          <template #name><RouterLink :to="`/chores/${chore.chore_id}`" class="hover:underline">{{ chore.name }}</RouterLink></template>
          <template #detail>
            · {{ describeRepeat(chore) }}<template v-if="chore.overdue_count > 1"> · {{ chore.overdue_count }} missed</template>
          </template>
        </DueRow>
      </ul>
    </div>
  </PanelSection>
</template>
