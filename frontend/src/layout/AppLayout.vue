<script setup lang="ts">
import { Building2, FolderOpen, LayoutDashboard, Menu, SquareCheckBig, SquareKanban, Sun, UsersRound, X } from "@lucide/vue";
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useMyDay } from "@/api/myDay";
import Wordmark from "./Wordmark.vue";

const SECTIONS = [
  { path: "/", name: "My day", icon: Sun },
  { path: "/dashboard", name: "Dashboard", icon: LayoutDashboard },
  { path: "/chores", name: "Chores", icon: SquareCheckBig },
  { path: "/projects", name: "Projects", icon: FolderOpen },
  { path: "/pipeline", name: "Pipeline", icon: SquareKanban },
  { path: "/providers", name: "Providers", icon: Building2 },
  { path: "/people", name: "People", icon: UsersRound },
];

const route = useRoute();
const day = useMyDay();
const toDo = computed(() => day.data.value?.counts.to_do ?? 0);
const isActive = (path: string) => (path === "/" ? route.path === "/" : route.path.startsWith(path));

// On a phone the menu opens over the page, and closes once a section is chosen.
const menuOpen = ref(false);
watch(() => route.path, () => (menuOpen.value = false));
</script>

<template>
  <div class="min-h-screen phone:flex">
    <a
      href="#content"
      class="sr-only z-50 rounded-lg bg-panel px-4 py-2 font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >Skip to content</a
    >
    <header
      class="flex-none bg-ink text-sea-mist phone:sticky phone:top-0 phone:h-screen phone:w-[72px] phone:overflow-y-auto phone:px-3 phone:py-6 wide:w-60 wide:px-4"
    >
      <div class="flex items-center justify-between p-4 phone:p-0 phone:pb-6 wide:px-3">
        <Wordmark class="text-[21px] text-white phone:mx-auto wide:mx-0">
          <span class="phone:sr-only wide:not-sr-only">Accountable</span>
        </Wordmark>
        <button
          type="button"
          class="-m-2 rounded-lg p-2 outline-offset-0 focus-visible:outline-primary phone:hidden"
          :aria-expanded="menuOpen"
          aria-controls="sections"
          :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
          @click="menuOpen = !menuOpen"
        >
          <component :is="menuOpen ? X : Menu" :size="24" />
        </button>
      </div>
      <nav id="sections" aria-label="Sections" class="px-4 pb-4 phone:block phone:p-0" :class="{ hidden: !menuOpen }">
        <ul class="flex flex-col gap-1">
          <li v-for="section in SECTIONS" :key="section.path">
            <RouterLink
              :to="section.path"
              class="relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 font-medium outline-offset-0 focus-visible:outline-primary phone:justify-center wide:justify-start"
              :class="isActive(section.path) ? 'bg-primary text-ink' : 'hover:bg-white/10'"
              :aria-current="isActive(section.path) ? 'page' : undefined"
              :title="section.name"
            >
              <component :is="section.icon" :size="20" class="flex-none" aria-hidden="true" />
              <span class="phone:sr-only wide:not-sr-only">{{ section.name }}</span>
              <span
                v-if="section.path === '/' && toDo"
                class="figures ml-auto rounded-full bg-alert-strong px-[7px] text-xs leading-5 font-semibold text-white phone:absolute phone:-top-1 phone:-right-1 wide:static"
                ><span class="sr-only">, </span>{{ toDo }}<span class="sr-only"> to do</span></span
              >
            </RouterLink>
          </li>
        </ul>
      </nav>
    </header>
    <main id="content" tabindex="-1" class="min-w-0 flex-1 outline-none">
      <div class="mx-auto max-w-[1440px] px-4 pt-6 pb-10 phone:px-8">
        <slot />
      </div>
    </main>
  </div>
</template>
