import { VueQueryPlugin } from "@tanstack/vue-query";
import { createApp } from "vue";
import { createWebHistory } from "vue-router";
import App from "./App.vue";
import { createQueryClient } from "./api/queryClient";
import { createAppRouter } from "./router";
import "./theme.css";

const router = createAppRouter(createWebHistory());
const app = createApp(App).use(router).use(VueQueryPlugin, { queryClient: createQueryClient() });

// Once the first page is known, so that the sidebar never points at the wrong section.
void router.isReady().then(() => app.mount("#app"));
