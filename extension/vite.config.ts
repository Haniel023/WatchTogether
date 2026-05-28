import { defineConfig } from "vite";
import { resolve } from "path";

// This is the main config — builds the service worker as an ES module
// Content script and popup are built separately (see scripts/build.ts)
export default defineConfig(({ mode }) => ({
  build: {
    outDir: "dist",
    emptyOutDir: mode === "production",
    lib: {
      entry: resolve(__dirname, "src/background/service-worker.ts"),
      formats: ["es"],
      fileName: () => "background/service-worker.js",
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
    minify: false,
    sourcemap: true,
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "production"),
  },
}));
