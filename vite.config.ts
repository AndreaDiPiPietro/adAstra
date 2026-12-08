import { resolve } from "node:path";
import { defineConfig } from "vite";

// Due pagine: l'esperienza (/) e la dashboard admin (/dashboard)
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        dashboard: resolve(import.meta.dirname, "dashboard.html"),
      },
    },
  },
});
