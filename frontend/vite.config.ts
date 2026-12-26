import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";
import manifest from "./package.json" with { type: "json" };

// The end-to-end tests run a second copy of the app beside the real one,
// so the ports and the cache folder can be changed from outside.
const port = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000);

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE,
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // Prepared at the start. Pages load on demand, and a library that Vite first meets there
  // makes it reload the page in the middle of a click.
  optimizeDeps: {
    include: Object.keys(manifest.dependencies)
      .filter((name) => !name.startsWith("@fontsource"))
      .concat("@dnd-kit/vue/sortable", "echarts/core", "echarts/charts", "echarts/components", "echarts/renderers"),
  },
  server: {
    // Every network interface, so other computers at home can open it.
    host: true,
    port,
    strictPort: true,
    // Names that home routers and Macs give to computers. IP addresses always work.
    allowedHosts: [".local", ".home", ".lan"],
    proxy: { "/api": `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["src/test/setup.ts"],
    restoreMocks: true,
  },
});
