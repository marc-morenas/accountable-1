<script setup lang="ts">
import { computed } from "vue";
import { useDashboard } from "@/api/dashboard";
import { today } from "@/api/now";
import QueryState from "@/components/QueryState.vue";
import PageFrame from "@/layout/PageFrame.vue";
import { longDate } from "@/lib/dates";
import ChoresDue from "./ChoresDue.vue";
import ChoresThisWeek from "./ChoresThisWeek.vue";
import FollowUps from "./FollowUps.vue";
import KeyFigures from "./KeyFigures.vue";
import ProjectsByStage from "./ProjectsByStage.vue";
import ProjectsDue from "./ProjectsDue.vue";
import ProjectsFinished from "./ProjectsFinished.vue";
import RecentActivity from "./RecentActivity.vue";

const query = useDashboard();
const note = computed(() => (query.data.value ? `${longDate(today.value)} ${today.value.slice(0, 4)}` : undefined));
</script>

<template>
  <PageFrame title="Dashboard" :note="note">
    <QueryState v-slot="{ data }" :query="query" :panels="[1, 6, 5]">
      <!-- The columns follow the width of the page area, which the sidebar changes. -->
      <div class="@container">
        <div class="grid gap-5 @3xl:grid-cols-6">
          <KeyFigures :tiles="data.tiles" class="@3xl:col-span-6" />
          <ChoresDue :chores="data.chores_due" class="@3xl:col-span-3" />
          <ProjectsDue :tiles="data.tiles" :late="data.late_projects" :upcoming="data.upcoming_projects" class="@3xl:col-span-3" />
          <ChoresThisWeek :members="data.chores_this_week" class="@3xl:col-span-3" />
          <ProjectsByStage :stages="data.projects_by_stage" class="@3xl:col-span-3" />
          <FollowUps :follow-ups="data.follow_ups" class="@3xl:col-span-3 @5xl:col-span-2" />
          <ProjectsFinished :months="data.projects_finished" class="self-start @3xl:col-span-3 @5xl:col-span-2" />
          <RecentActivity :entries="data.recent" class="self-start @3xl:col-span-6 @5xl:col-span-2" />
        </div>
      </div>
    </QueryState>
  </PageFrame>
</template>
