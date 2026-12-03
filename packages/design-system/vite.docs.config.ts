import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Docs + playground (static site). Output: docs-site/ (rebuildable; not a kept folder).
export default defineConfig({
  root: "docs",
  base: "./",
  plugins: [react()],
  build: { outDir: "../docs-site", emptyOutDir: true },
});
