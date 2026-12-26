<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { today } from "@/api/now";
import { people } from "@/api/people";
import { useTick } from "@/api/ticks";
import AboutLink from "@/components/AboutLink.vue";
import AlertBadge from "@/components/AlertBadge.vue";
import DeleteDialog from "@/components/DeleteDialog.vue";
import Detail from "@/components/Detail.vue";
import PanelSection from "@/components/PanelSection.vue";
import ProjectList from "@/components/ProjectList.vue";
import QueryState from "@/components/QueryState.vue";
import RecordHeader from "@/components/RecordHeader.vue";
import TickButton from "@/components/TickButton.vue";
import Timeline from "@/components/Timeline.vue";
import PageFrame from "@/layout/PageFrame.vue";
import { dueLabel } from "@/lib/dates";
import { describeRepeat } from "@/lib/words";
import PersonForm from "./PersonForm.vue";

const props = defineProps<{ id: number }>();
const router = useRouter();
const query = people.useOne(() => props.id);
const tick = useTick();
const dialog = ref<"edit" | "delete" | null>(null);
const subject = computed(() => ({ person_id: props.id }));
</script>

<template>
  <PageFrame title="Person">
    <QueryState v-slot="{ data: person }" :query="query" :panels="[1, 6]">
      <RecordHeader :name="person.name" back="/people" back-name="People" @edit="dialog = 'edit'" @remove="dialog = 'delete'">
        <span class="rounded-full bg-column px-2.5 text-xs leading-[22px] font-semibold">{{
          person.type === "member" ? "Household member" : "Provider contact"
        }}</span>
      </RecordHeader>
      <div class="grid grid-cols-1 items-start gap-5 wide:grid-cols-12">
        <div class="grid min-w-0 grid-cols-1 gap-5 wide:col-span-5">
          <PanelSection title="Details">
            <dl>
              <Detail v-if="person.type === 'contact'" label="Provider">
                <RouterLink
                  v-if="person.provider_id"
                  :to="`/providers/${person.provider_id}`"
                  class="font-medium text-info-strong hover:underline"
                  >{{ person.provider_name }}</RouterLink
                >
                <template v-else>–</template>
              </Detail>
              <Detail v-if="person.type === 'contact'" label="Job title" :value="person.job_title" />
              <Detail label="Email">
                <a v-if="person.email" :href="`mailto:${person.email}`" class="font-medium text-info-strong hover:underline">{{ person.email }}</a>
                <template v-else>–</template>
              </Detail>
              <Detail label="Phone" :value="person.phone" />
            </dl>
          </PanelSection>
          <PanelSection v-if="person.follow_ups" title="Open follow-ups">
            <p v-if="!person.follow_ups.length" class="text-ink-muted">No open follow-ups.</p>
            <ul v-else>
              <li v-for="item in person.follow_ups" :key="item.activity_id" class="flex items-center gap-2 py-1.5">
                <TickButton :label="item.description" :busy="tick.isPending.value" class="-ml-1.5" @tick="tick.mutate({ activity_id: item.activity_id })" />
                <div class="min-w-0 flex-1 break-words">
                  <p class="font-medium">{{ item.description }}</p>
                  <p class="text-[13px]"><AboutLink :about="item.about" /></p>
                </div>
                <span class="figures flex-none text-xs font-medium" :class="item.days_overdue > 0 ? 'text-alert-strong' : 'text-ink-muted'">{{
                  dueLabel(item.due_date, today)
                }}</span>
              </li>
            </ul>
          </PanelSection>
          <PanelSection v-if="person.chores" title="Chores">
            <p v-if="!person.chores.length" class="text-ink-muted">No chores yet.</p>
            <ul v-else>
              <li v-for="chore in person.chores" :key="chore.id" class="flex flex-wrap items-center gap-x-2 py-2">
                <RouterLink :to="`/chores/${chore.id}`" class="font-medium hover:underline">{{ chore.name }}</RouterLink>
                <AlertBadge v-if="chore.overdue_count">{{ chore.overdue_count }} overdue</AlertBadge>
                <span class="w-full text-[13px] text-ink-muted">{{ describeRepeat(chore) }}</span>
              </li>
            </ul>
          </PanelSection>
          <PanelSection :title="person.type === 'member' ? 'Projects they own' : 'Projects'"><ProjectList :projects="person.projects" /></PanelSection>
        </div>
        <div class="min-w-0 wide:col-span-7"><Timeline :subject="subject" /></div>
      </div>
      <PersonForm v-if="dialog === 'edit'" :person="person" @close="dialog = null" />
      <DeleteDialog
        v-if="dialog === 'delete'"
        resource="people"
        :record="person"
        @close="dialog = null"
        @deleted="router.push('/people')"
      />
    </QueryState>
  </PageFrame>
</template>
