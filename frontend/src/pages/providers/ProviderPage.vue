<script setup lang="ts">
import { ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { providers } from "@/api/providers";
import DeleteDialog from "@/components/DeleteDialog.vue";
import Detail from "@/components/Detail.vue";
import PanelSection from "@/components/PanelSection.vue";
import ProjectList from "@/components/ProjectList.vue";
import QueryState from "@/components/QueryState.vue";
import RecordHeader from "@/components/RecordHeader.vue";
import WebsiteLink from "@/components/WebsiteLink.vue";
import PageFrame from "@/layout/PageFrame.vue";
import ProviderForm from "./ProviderForm.vue";

const props = defineProps<{ id: number }>();
const router = useRouter();
const query = providers.useOne(() => props.id);
const dialog = ref<"edit" | "delete" | null>(null);
</script>

<template>
  <PageFrame title="Provider">
    <QueryState v-slot="{ data: provider }" :query="query" :panels="[1, 6]">
      <RecordHeader :name="provider.name" back="/providers" back-name="Providers" @edit="dialog = 'edit'" @remove="dialog = 'delete'">
        <span class="rounded-full bg-column px-2.5 text-xs leading-[22px] font-semibold">{{ provider.trade }}</span>
      </RecordHeader>
      <div class="grid grid-cols-1 items-start gap-5 wide:grid-cols-12">
        <div class="grid min-w-0 grid-cols-1 gap-5 wide:col-span-5">
          <PanelSection title="Details">
            <dl>
              <Detail label="Phone" :value="provider.phone" />
              <Detail label="Website"><WebsiteLink :address="provider.website" /></Detail>
              <Detail label="Notes" :value="provider.notes" />
            </dl>
          </PanelSection>
          <PanelSection title="Contacts">
            <p v-if="!provider.contacts.length" class="text-ink-muted">No contacts yet.</p>
            <ul v-else>
              <li v-for="contact in provider.contacts" :key="contact.id" class="py-2">
                <RouterLink :to="`/people/${contact.id}`" class="font-medium hover:underline">{{ contact.name }}</RouterLink>
                <p class="text-[13px] text-ink-muted">{{ [contact.job_title, contact.phone].filter(Boolean).join(" · ") }}</p>
              </li>
            </ul>
          </PanelSection>
        </div>
        <PanelSection title="Projects" class="wide:col-span-7"><ProjectList :projects="provider.projects" /></PanelSection>
      </div>
      <ProviderForm v-if="dialog === 'edit'" :provider="provider" @close="dialog = null" />
      <DeleteDialog
        v-if="dialog === 'delete'"
        resource="providers"
        :record="provider"
        @close="dialog = null"
        @deleted="router.push('/providers')"
      />
    </QueryState>
  </PageFrame>
</template>
