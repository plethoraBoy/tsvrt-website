import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: "file:./test.db",
    },
    testTimeout: 20000,
    hookTimeout: 20000,
    // All backend test files share one seeded SQLite database, so they must not run concurrently.
    fileParallelism: false,
  },
});
