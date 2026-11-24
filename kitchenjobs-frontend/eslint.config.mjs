import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  {
    files: ["src/**/*.{js,jsx}"],
    rules: {
      // Next.js production builds no longer run ESLint automatically. Keep this
      // explicit so missing component imports cannot become runtime error pages.
      "no-undef": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-dev/**",
    ".next-e2e/**",
    ".next-*/**",
    ".next.backup*/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Deprecated route helper retained only because the project workspace has it locked.
    // Active cart/checkout routes use src/lib/RecruiterCartPanelAdmin.jsx.
    "src/components/billing/RecruiterCartPanel.jsx",
  ]),
]);

export default eslintConfig;
