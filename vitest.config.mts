import { defineConfig } from "vitest/config";

// Unit tests for plain TypeScript modules (no React rendering yet).
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
