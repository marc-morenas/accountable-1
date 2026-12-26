<script setup lang="ts">
import type { Tickable } from "@/api/ticks";
import { useTick } from "@/api/ticks";
import type { Member } from "@/api/types";
import Avatar from "@/components/Avatar.vue";
import TickButton from "@/components/TickButton.vue";

/** Something with a date: a tick if it has one, what it is, who it's for, and when. */
defineProps<{ name: string; person: Member | null; when: string; late: boolean; tick?: Tickable }>();
const save = useTick();
</script>

<template>
  <li class="flex items-start gap-3 border-t border-line py-2.5 first:border-t-0">
    <TickButton v-if="tick" :label="name" :busy="save.isPending.value" class="-mt-1 -mr-1 -ml-1.5" @tick="save.mutate(tick)" />
    <div class="min-w-0 flex-1">
      <p class="font-medium break-words"><slot name="name">{{ name }}</slot></p>
      <p class="flex items-center gap-1.5 text-[13px] leading-[18px] text-ink-muted">
        <Avatar v-if="person" :person="person" :size="18" />
        <span class="min-w-0">{{ person?.name ?? "Former member" }}<slot name="detail" /></span>
      </p>
    </div>
    <slot name="chip" />
    <p class="figures flex-none text-right text-xs leading-[22px] font-medium" :class="late ? 'text-alert-strong' : 'text-ink-muted'">
      {{ when }}<slot name="when" />
    </p>
  </li>
</template>
