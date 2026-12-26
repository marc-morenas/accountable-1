<script setup lang="ts">
import Avatar from "@/components/Avatar.vue";
import { chooseMember, useCurrentMember } from "@/member/currentMember";

defineProps<{ title: string; note?: string }>();
const member = useCurrentMember();
</script>

<template>
  <div class="mb-6 flex flex-wrap items-start justify-between gap-4">
    <div class="min-w-0">
      <h1 class="text-[28px] leading-9 font-semibold tracking-tight break-words">{{ title }}</h1>
      <p v-if="note" class="text-ink-muted">{{ note }}</p>
    </div>
    <div v-if="member" class="flex items-center gap-2.5 rounded-full bg-panel p-1 pr-2 font-medium">
      <Avatar :person="member" :size="40" />
      <span>{{ member.name }}</span>
      <button
        type="button"
        class="rounded-full px-2.5 py-1 text-[13px] text-info-strong hover:bg-bg"
        @click="chooseMember(null)"
      >
        Switch
      </button>
    </div>
  </div>
  <slot />
</template>
