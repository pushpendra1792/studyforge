import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const coverageThresholds = {
  statements: 70,
  branches: 70,
  functions: 70,
  lines: 70,
};

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "coverage/**"],
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      // Matching files are measured even when no test imports them yet, so an
      // untested component cannot hide from the thresholds.
      include: [
        "components/**/*.{ts,tsx}",
        "hooks/**/*.{ts,tsx}",
        "lib/**/*.{ts,tsx}",
      ],
      exclude: [
        "**/*.{test,spec}.{ts,tsx}",
        // Test fixture and type-only re-export, not runtime UI code.
        "lib/mock-study-pack.ts",
        "lib/types.ts",
      ],
      thresholds: {
        ...coverageThresholds,
        "components/**/*.{ts,tsx}": coverageThresholds,
        "hooks/**/*.{ts,tsx}": coverageThresholds,
        "lib/**/*.{ts,tsx}": coverageThresholds,
      },
    },
  },
});
