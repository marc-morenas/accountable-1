<script setup lang="ts">
import { RouterLink } from "vue-router";
import type { About } from "@/api/types";

defineProps<{ about: About }>();
const PATH = { person: "/people", project: "/projects", chore: "/chores" };
</script>

<template>
  <RouterLink :to="`${PATH[about.type]}/${about.id}`" class="font-medium text-info-strong hover:underline">{{ about.name }}</RouterLink>
</template>
