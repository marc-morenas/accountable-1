<script setup lang="ts">
import { RouterLink } from "vue-router";
import type { Project } from "@/api/types";
import { formatMoney } from "@/lib/money";
import AlertBadge from "./AlertBadge.vue";
import StageChip from "./StageChip.vue";

/** Projects linked to a record, with their stage and money. */
defineProps<{ projects: Project[] }>();
</script>

<template>
  <p v-if="!projects.length" class="text-ink-muted">No projects yet.</p>
  <ul v-else>
    <li v-for="project in projects" :key="project.id" class="py-2">
      <div class="flex flex-wrap items-center gap-2">
        <RouterLink :to="`/projects/${project.id}`" class="font-medium hover:underline">{{ project.name }}</RouterLink>
        <AlertBadge v-if="project.late">Late</AlertBadge>
        <AlertBadge v-if="project.over_budget">Over budget</AlertBadge>
        <StageChip class="ml-auto" :stage="project.stage" />
      </div>
      <p class="figures text-[13px] text-ink-muted">
        {{ formatMoney(project.budget_cents) }} budget · {{ formatMoney(project.actual_cost_cents) }} spent
      </p>
    </li>
  </ul>
</template>
