<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { activities } from "@/api/activities";
import { chores } from "@/api/chores";
import { useMembers } from "@/api/members";
import { people } from "@/api/people";
import { projects } from "@/api/projects";
import { providers } from "@/api/providers";
import { describeImpact, handover, type Resource } from "@/lib/deleting";
import AppButton from "./AppButton.vue";
import AppDialog from "./AppDialog.vue";
import ErrorState from "./ErrorState.vue";

/** Says what a delete does to linked records, and asks who takes over from a member. */
const props = defineProps<{ resource: Resource; record: { id: number; name: string } }>();
const emit = defineEmits<{ close: []; deleted: [] }>();

const api = { activities, chores, people, projects, providers }[props.resource];
const query = api.useDeleteImpact(() => props.record.id);
const impact = query.data;
const remove = api.useRemove();
const members = useMembers();

const others = computed(() => (members.data.value ?? []).filter((member) => member.id !== props.record.id));
const work = computed(() => (impact.value ? handover(impact.value) : ""));
const takesOver = ref("");
const asked = ref(false);
const id = useId();

async function confirm() {
  asked.value = true;
  if (work.value && !takesOver.value) return;
  try {
    await remove.mutateAsync({
      id: props.record.id,
      body: work.value ? { reassign_to: Number(takesOver.value) } : undefined,
    });
  } catch {
    return; // The toast already says why.
  }
  emit("deleted");
  emit("close");
}
</script>

<template>
  <AppDialog :title="`Delete ${record.name}?`" @close="emit('close')">
    <ErrorState v-if="query.isError.value" :error="query.error.value" @retry="query.refetch()" />
    <p v-else-if="!impact" role="status" class="h-11 animate-pulse rounded-lg bg-bg"><span class="sr-only">Loading</span></p>
    <template v-else>
      <div v-if="work" class="mb-4">
        <label :for="id" class="mb-1.5 block text-[13px] font-medium">Who takes over their {{ work }}?</label>
        <select
          :id="id"
          v-model="takesOver"
          class="field"
          :aria-invalid="(asked && !takesOver) || undefined"
          :aria-describedby="asked && !takesOver ? `${id}-note` : undefined"
        >
          <option value="" disabled>Choose a household member</option>
          <option v-for="member in others" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
        </select>
        <p v-if="asked && !takesOver" :id="`${id}-note`" class="mt-1.5 text-[13px] font-medium text-alert-strong">
          Choose who takes over
        </p>
      </div>
      <p>{{ describeImpact(resource, impact) }}</p>
    </template>
    <div class="mt-6 flex justify-end gap-3">
      <AppButton @click="emit('close')">{{ impact?.last_member ? "Close" : "Cancel" }}</AppButton>
      <AppButton v-if="!impact?.last_member" variant="danger" :disabled="!impact || remove.isPending.value" @click="confirm">Delete</AppButton>
    </div>
  </AppDialog>
</template>
