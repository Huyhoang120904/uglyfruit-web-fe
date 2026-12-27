import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/maplibre-gl-worker.js",
  ]),
  // Upstream vendored Animate UI primitives use patterns flagged by React Compiler lint rules
  {
    files: [
      "src/components/animate-ui/**/*.{ts,tsx}",
      "src/hooks/use-auto-height.tsx",
      "src/hooks/use-controlled-state.tsx",
    ],
    rules: {
      "react-hooks/static-components": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
