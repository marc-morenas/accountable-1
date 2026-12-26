<script setup lang="ts">
import { today } from "@/api/now";
import type { FollowUp } from "@/api/types";
import AboutLink from "@/components/AboutLink.vue";
import PanelSection from "@/components/PanelSection.vue";
import { dueLabel } from "@/lib/dates";
import DueRow from "./DueRow.vue";

defineProps<{ followUps: FollowUp[] }>();
</script>

<template>
  <PanelSection title="Follow-ups" note="overdue and next 7 days">
    <p v-if="!followUps.length" class="text-ink-muted">No follow-ups in the next 7 days.</p>
    <ul v-else>
      <DueRow
        v-for="item in followUps"
        :key="item.activity_id"
        :name="item.description"
        :person="item.for"
        :when="dueLabel(item.due_date, today)"
        :late="item.days_overdue > 0"
        :tick="{ activity_id: item.activity_id }"
      >
        <template #detail> · <AboutLink :about="item.about" /></template>
      </DueRow>
    </ul>
  </PanelSection>
</template>
