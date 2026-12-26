<script setup lang="ts">
import { useRouter } from "vue-router";
import type { Member } from "@/api/types";
import Avatar from "@/components/Avatar.vue";
import Wordmark from "@/layout/Wordmark.vue";
import { chooseMember } from "./currentMember";

defineProps<{ members: Member[] }>();
const router = useRouter();

function choose(member: Member) {
  chooseMember(member.id);
  void router.push("/");
}
</script>

<template>
  <main class="flex min-h-screen flex-col items-center justify-center gap-8 p-4 py-10">
    <Wordmark class="text-2xl text-ink" />
    <div class="panel w-full max-w-3xl px-6 py-10 text-center">
      <h1 class="text-[28px] leading-9 font-semibold tracking-tight">Who's using Accountable?</h1>
      <ul class="mt-8 flex flex-wrap justify-center gap-3">
        <li v-for="member in members" :key="member.id">
          <button
            type="button"
            class="flex w-36 flex-col items-center gap-3 rounded-2xl px-3 py-5 text-lg font-medium hover:bg-bg"
            @click="choose(member)"
          >
            <Avatar :person="member" :size="96" />
            <span class="max-w-full break-words">{{ member.name }}</span>
          </button>
        </li>
      </ul>
    </div>
  </main>
</template>
