import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    coverage: {
      reporter: ["text", "lcov"],
      exclude: ["dist", "data", "node_modules", "tests"]
    }
  }
});
