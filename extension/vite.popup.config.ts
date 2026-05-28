import { defineConfig } from "vite";
import { resolve } from "path";

// Builds the popup script as a self-contained IIFE
export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, "src/popup/popup.ts"),
      formats: ["iife"],
      name: "WatchTogetherPopup",
      fileName: () => "popup/popup.js",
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
    global: "globalThis",
  },
});
