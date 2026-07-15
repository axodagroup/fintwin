import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["{apps,packages,provider-adapters,tests}/**/*.test.ts"],
    environment: "node",
    coverage: { reporter: ["text", "json", "html"] },
  },
});
