import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: [
        "**/*.test.ts",
        "**/*.test.tsx",
        "**/*.stories.tsx",
        "src/api/index.ts",
        "src/machines/index.ts",
        "src/components/**/index.ts",
        "src/main.tsx",
        "src/vite-env.d.ts",
        "src/router.tsx",
        "src/app.tsx",
        "src/routes/**",
        "src/test/**",
      ],
      thresholds: {
        "src/schemas/**": {
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
        "src/machines/**": {
          statements: 80,
          branches: 70,
          functions: 70,
          lines: 80,
        },
        "src/lib/**": {
          statements: 80,
          branches: 80,
          functions: 80,
          lines: 80,
        },
        "src/components/**": {
          statements: 70,
          branches: 60,
          functions: 70,
          lines: 70,
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
