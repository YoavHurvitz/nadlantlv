import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["**/node_modules/**", "**/.next/**", "**/dist/**", "**/.data/**", "apps/web/**"]),
  {
    files: ["apps/worker/**/*.ts", "packages/**/*.ts", "packages/**/*.tsx"],
    extends: [tseslint.configs.recommended],
  },
]);
