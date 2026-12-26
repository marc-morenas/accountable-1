<script setup lang="ts">
import { RouterLink } from "vue-router";
import PageFrame from "@/layout/PageFrame.vue";
</script>

<template>
  <PageFrame title="Page not found">
    <p class="panel p-6">
      There's nothing at this address.
      <RouterLink to="/" class="font-medium text-info-strong underline">Go to My day</RouterLink>
    </p>
  </PageFrame>
</template>
