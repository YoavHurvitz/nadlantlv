import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// Library build check (ESM + CSS) for consumers that don't transpile workspace TS. Output: lib/ (rebuildable).
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "lib",
    emptyOutDir: true,
    lib: { entry: resolve(__dirname, "src/index.ts"), formats: ["es"], fileName: "index" },
    rolldownOptions: { external: ["react", "react-dom", "react/jsx-runtime"] },
    cssCodeSplit: false,
  },
});
