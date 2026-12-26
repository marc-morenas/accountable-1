<script setup lang="ts">
import { computed, ref } from "vue";
import { projects } from "@/api/projects";
import type { Project, Stage } from "@/api/types";
import QueryState from "@/components/QueryState.vue";
import PageFrame from "@/layout/PageFrame.vue";
import ProjectForm from "../projects/ProjectForm.vue";
import PipelineBoard from "./PipelineBoard.vue";

const query = projects.useList();
const all = computed<Project[]>(() => query.data.value ?? []);
const adding = ref<Stage | null>(null);
</script>

<template>
  <PageFrame title="Pipeline" note="Drag a card to change its stage">
    <QueryState :query="query" :panels="[1, 8]">
      <PipelineBoard :projects="all" @add="adding = $event" />
    </QueryState>
  </PageFrame>
  <ProjectForm v-if="adding" :stage="adding" @close="adding = null" />
</template>
