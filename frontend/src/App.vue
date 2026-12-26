<script setup lang="ts">
import { computed } from "vue";
import { RouterView } from "vue-router";
import { Toaster } from "vue-sonner";
import { useMembers } from "./api/members";
import ErrorState from "./components/ErrorState.vue";
import AppLayout from "./layout/AppLayout.vue";
import { memberId } from "./member/currentMember";
import WhoPicker from "./member/WhoPicker.vue";

const members = useMembers();
const chosen = computed(() => members.data.value?.some((member) => member.id === memberId.value));
</script>

<template>
  <main v-if="members.isError.value && !members.data.value" class="grid min-h-screen place-items-center p-8">
    <ErrorState :error="members.error.value" @retry="members.refetch()" />
  </main>
  <!-- A saved member is shown the app at once, unless they turn out to have been deleted. -->
  <AppLayout v-else-if="chosen || (!members.data.value && memberId !== null)">
    <RouterView />
  </AppLayout>
  <WhoPicker v-else-if="members.data.value" :members="members.data.value" />

  <Toaster
    position="bottom-right"
    :duration="6000"
    :toast-options="{
      unstyled: true,
      classes: {
        toast: 'flex w-[356px] max-w-full items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sea-mist shadow-lifted',
        title: 'font-medium',
        icon: 'text-primary',
        error: '[&_[data-icon]]:text-tertiary',
        actionButton: 'ml-auto rounded-lg bg-primary px-3 py-1 font-semibold text-ink',
      },
    }"
  />
</template>
