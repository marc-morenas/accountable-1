<script setup lang="ts">
defineProps<{ title: string }>();
</script>

<template>
  <section class="panel px-3 py-5 phone:px-6">
    <h2 class="px-3 pb-2 text-lg leading-[26px] font-semibold">{{ title }}</h2>
    <TransitionGroup tag="ul" name="row"><slot /></TransitionGroup>
  </section>
</template>
