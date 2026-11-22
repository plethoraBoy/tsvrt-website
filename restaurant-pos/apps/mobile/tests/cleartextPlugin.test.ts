import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const withCleartextTraffic = require("../plugins/withCleartextTraffic.js") as (config: {
  mods: Record<string, unknown>;
}) => {
  mods: {
    android: {
      manifest: (input: {
        modResults: { manifest: { application: Array<{ $?: Record<string, string> }> } };
      }) => Promise<{
        modResults: { manifest: { application: Array<{ $?: Record<string, string> }> } };
      }>;
    };
  };
};

describe("android cleartext config plugin", () => {
  it("sets usesCleartextTraffic on the release manifest during prebuild", async () => {
    const config = withCleartextTraffic({ mods: {} });
    const result = await config.mods.android.manifest({
      modResults: { manifest: { application: [{ $: {} }] } },
    });

    expect(result.modResults.manifest.application[0].$?.["android:usesCleartextTraffic"]).toBe(
      "true",
    );
  });
});
