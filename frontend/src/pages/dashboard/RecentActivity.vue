<script setup lang="ts">
import { RouterLink } from "vue-router";
import { today } from "@/api/now";
import type { Dashboard } from "@/api/types";
import AboutLink from "@/components/AboutLink.vue";
import KindIcon from "@/components/KindIcon.vue";
import PanelSection from "@/components/PanelSection.vue";
import { momentLabel } from "@/lib/dates";

defineProps<{ entries: Dashboard["recent"] }>();
</script>

<template>
  <PanelSection title="Recent activity">
    <p v-if="!entries.length" class="text-ink-muted">Nothing logged yet.</p>
    <ol v-else>
      <li v-for="(entry, index) in entries" :key="index" class="flex gap-3 border-t border-line py-2.5 first:border-t-0 first:pt-0">
        <KindIcon :kind="entry.kind" />
        <div class="min-w-0">
          <p class="line-clamp-3 break-words">
            <RouterLink v-if="entry.kind === 'chore'" :to="`/chores/${entry.about.id}`" class="hover:underline">{{ entry.text }}</RouterLink>
            <template v-else>{{ entry.text }}</template>
          </p>
          <p class="text-[13px] leading-[18px] text-ink-muted">
            <template v-if="entry.kind !== 'chore'"><AboutLink :about="entry.about" /> · </template>{{ entry.by?.name ?? "Former member" }} · {{ momentLabel(entry.at, today) }}
          </p>
        </div>
      </li>
    </ol>
  </PanelSection>
</template>
