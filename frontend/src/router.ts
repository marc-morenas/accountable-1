import { createRouter, type RouteLocationNormalized, type RouterHistory } from "vue-router";

const id = (route: RouteLocationNormalized) => ({ id: Number(route.params.id) });

/** The addresses in R3. Every record has its own, so the back button and refresh work. */
export function createAppRouter(history: RouterHistory) {
  const router = createRouter({
    history,
    scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
    routes: [
      { path: "/", meta: { title: "My day" }, component: () => import("./pages/my-day/MyDayPage.vue") },
      { path: "/dashboard", meta: { title: "Dashboard" }, component: () => import("./pages/dashboard/DashboardPage.vue") },
      { path: "/chores", meta: { title: "Chores" }, component: () => import("./pages/chores/ChoresPage.vue") },
      { path: "/chores/:id(\\d+)", meta: { title: "Chore" }, component: () => import("./pages/chores/ChorePage.vue"), props: id },
      { path: "/projects", meta: { title: "Projects" }, component: () => import("./pages/projects/ProjectsPage.vue") },
      { path: "/projects/:id(\\d+)", meta: { title: "Project" }, component: () => import("./pages/projects/ProjectPage.vue"), props: id },
      { path: "/pipeline", meta: { title: "Pipeline" }, component: () => import("./pages/pipeline/PipelinePage.vue") },
      { path: "/providers", meta: { title: "Providers" }, component: () => import("./pages/providers/ProvidersPage.vue") },
      { path: "/providers/:id(\\d+)", meta: { title: "Provider" }, component: () => import("./pages/providers/ProviderPage.vue"), props: id },
      { path: "/people", meta: { title: "People" }, component: () => import("./pages/people/PeoplePage.vue") },
      { path: "/people/:id(\\d+)", meta: { title: "Person" }, component: () => import("./pages/people/PersonPage.vue"), props: id },
      { path: "/:rest(.*)*", meta: { title: "Page not found" }, component: () => import("./pages/NotFoundPage.vue") },
    ],
  });
  router.afterEach((to) => {
    document.title = `${to.meta.title as string} · Accountable`;
  });
  return router;
}
