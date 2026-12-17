import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["**/dist/**", "**/coverage/**", "**/.turbo/**"]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["apps/api/**/*.ts", "**/*.config.{js,ts}"],
    languageOptions: { globals: globals.node },
  },
  {
    files: [
      "apps/participant/**/*.{ts,tsx}",
      "apps/researcher/**/*.{ts,tsx}",
      "packages/ui/**/*.{ts,tsx}",
    ],
    languageOptions: { globals: globals.browser },
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: ["apps/participant/src/**/*.tsx", "apps/researcher/src/**/*.tsx"],
    extends: [reactRefresh.configs.vite],
  },
  prettier,
]);
