import { computed, ref } from "vue";

/** The server's date and time, from its latest response. The browser's own clock isn't used. */
export const serverNow = ref("");
export const today = computed(() => serverNow.value.slice(0, 10));
