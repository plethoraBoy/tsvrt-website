import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const fromFrontend = (name: string) => path.resolve(import.meta.dirname, "node_modules", name);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(import.meta.dirname, "./src") },
      // The root workspace has a different React patch version; keep a single copy.
      { find: /^react$/, replacement: fromFrontend("react") },
      { find: /^react\/(.*)$/, replacement: `${fromFrontend("react")}/$1` },
      { find: /^react-dom$/, replacement: fromFrontend("react-dom") },
      { find: /^react-dom\/(.*)$/, replacement: `${fromFrontend("react-dom")}/$1` },
    ],
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    restoreMocks: true,
  },
});
