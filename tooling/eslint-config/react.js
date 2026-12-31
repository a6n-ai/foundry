import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// Shared flat config for every React app in the Realm monorepo.
// Consume via: import react from "@foundry/eslint-config/react"; export default react;
export default defineConfig([
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  // Both apps already mark deliberately-unused bindings with a leading underscore
  // (stub params kept for a signature, destructured-and-dropped fields). Honour it
  // instead of warning on the convention.
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
        },
      ],
    },
  },
  // Playwright specs are not React. Its fixture callbacks take a parameter named
  // `use`, which the hooks plugin mistakes for the `use` hook.
  {
    files: ["e2e/**"],
    rules: {
      "react-hooks/rules-of-hooks": "off",
    },
  },
  globalIgnores(["dist/**", "out/**", "build/**", ".wrangler/**", "src/routeTree.gen.ts"]),
]);
