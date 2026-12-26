<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { projects } from "@/api/projects";
import AlertBadge from "@/components/AlertBadge.vue";
import BudgetBar from "@/components/BudgetBar.vue";
import DeleteDialog from "@/components/DeleteDialog.vue";
import Detail from "@/components/Detail.vue";
import MemberName from "@/components/MemberName.vue";
import PanelSection from "@/components/PanelSection.vue";
import QueryState from "@/components/QueryState.vue";
import RecordHeader from "@/components/RecordHeader.vue";
import StageChip from "@/components/StageChip.vue";
import Timeline from "@/components/Timeline.vue";
import PageFrame from "@/layout/PageFrame.vue";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { finishLabel, overBudgetLabel } from "@/lib/projects";
import ProjectForm from "./ProjectForm.vue";

const props = defineProps<{ id: number }>();
const router = useRouter();
const query = projects.useOne(() => props.id);
const dialog = ref<"edit" | "delete" | null>(null);
const subject = computed(() => ({ project_id: props.id }));
</script>

<template>
  <PageFrame title="Project">
    <QueryState v-slot="{ data: project }" :query="query" :panels="[1, 8]">
      <RecordHeader :name="project.name" back="/projects" back-name="Projects" @edit="dialog = 'edit'" @remove="dialog = 'delete'">
        <StageChip :stage="project.stage" />
        <AlertBadge v-if="project.late">Late</AlertBadge>
        <AlertBadge v-if="project.over_budget">Over budget</AlertBadge>
        <span v-if="finishLabel(project)" class="text-[13px] font-medium text-ink-muted">{{ finishLabel(project) }}</span>
      </RecordHeader>
      <div class="grid grid-cols-1 items-start gap-5 wide:grid-cols-12">
        <div class="grid min-w-0 grid-cols-1 gap-5 wide:col-span-5">
          <PanelSection title="Budget">
            <dl class="mb-3 flex justify-between gap-4">
              <div>
                <dt class="text-[13px] text-ink-muted">Actual cost</dt>
                <dd class="figures text-xl font-semibold" :class="{ 'text-alert-strong': project.over_budget }">
                  {{ formatMoney(project.actual_cost_cents) }}
                </dd>
              </div>
              <div class="text-right">
                <dt class="text-[13px] text-ink-muted">Budget</dt>
                <dd class="figures text-xl font-semibold">{{ formatMoney(project.budget_cents) }}</dd>
              </div>
            </dl>
            <BudgetBar :budget="project.budget_cents" :actual="project.actual_cost_cents" :over="project.over_budget" thick />
            <p v-if="overBudgetLabel(project)" class="mt-2 font-medium text-alert-strong">{{ overBudgetLabel(project) }}</p>
          </PanelSection>
          <PanelSection title="Details">
            <dl>
              <Detail label="Owner"><RouterLink :to="`/people/${project.owner.id}`" class="hover:underline"><MemberName :member="project.owner" /></RouterLink></Detail>
              <Detail label="Provider">
                <RouterLink
                  v-if="project.provider_id"
                  :to="`/providers/${project.provider_id}`"
                  class="font-medium text-info-strong hover:underline"
                  >{{ project.provider_name }}</RouterLink
                >
                <template v-else>–</template>
              </Detail>
              <Detail label="Main contact">
                <RouterLink v-if="project.contact_id" :to="`/people/${project.contact_id}`" class="font-medium text-info-strong hover:underline">{{
                  project.contact_name
                }}</RouterLink>
                <template v-else>–</template>
              </Detail>
              <Detail label="Target date"
                ><span class="figures text-sm">{{ project.target_date ? formatDate(project.target_date) : "–" }}</span></Detail
              >
              <Detail v-if="project.finish_date" label="Finished"
                ><span class="figures text-sm">{{ formatDate(project.finish_date) }}</span></Detail
              >
              <Detail label="Notes" :value="project.notes" />
            </dl>
          </PanelSection>
        </div>
        <div class="min-w-0 wide:col-span-7"><Timeline :subject="subject" /></div>
      </div>
      <ProjectForm v-if="dialog === 'edit'" :project="project" @close="dialog = null" />
      <DeleteDialog
        v-if="dialog === 'delete'"
        resource="projects"
        :record="project"
        @close="dialog = null"
        @deleted="router.push('/projects')"
      />
    </QueryState>
  </PageFrame>
</template>
