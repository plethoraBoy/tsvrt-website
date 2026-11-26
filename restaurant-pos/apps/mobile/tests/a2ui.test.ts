import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseA2uiSse } from "@/features/a2ui/client";

const mobileRoot = fileURLToPath(new URL("../", import.meta.url));
const read = (relative: string) => fs.readFileSync(path.join(mobileRoot, relative), "utf8");

describe("A2UI Android connection", () => {
  it("ships both Next.js proxy and A2UI server defaults", () => {
    const config = JSON.parse(read("app.json")) as {
      expo: { extra?: { desktopProxyUrl?: string; a2uiApiUrl?: string } };
    };
    expect(config.expo.extra?.desktopProxyUrl).toContain(":3000/api");
    expect(config.expo.extra?.a2uiApiUrl).toContain(":8080");
  });

  it("offers the desktop proxy preset on the connect screen", () => {
    const connect = read("src/app/(onboarding)/connect.tsx");
    expect(connect).toContain("desktopProxyUrl");
    expect(connect).toContain("Use desktop Next.js proxy");
  });

  it("uses the real A2UI chat and health endpoints", () => {
    const client = read("src/features/a2ui/client.ts");
    expect(client).toContain("/api/healthz");
    expect(client).toContain("/api/meta");
    expect(client).toContain("/api/chat");
    expect(client).toContain("x-goog-api-key");
  });

  it("keeps the API key in memory only", () => {
    const screen = read("src/features/a2ui/A2uiScreen.tsx");
    expect(screen).toContain("useState(\"\")");
    expect(screen).not.toContain("SecureStore");
    expect(screen).not.toContain("AsyncStorage");
  });

  it("parses A2UI server-sent events", () => {
    const sse = [
      'data: {"type":"session","sessionId":"s-1"}',
      "",
      'data: {"type":"ui","messages":[]}',
      "",
    ].join("\n");
    expect(parseA2uiSse(sse).map((event) => event.type)).toEqual(["session", "ui"]);
  });

  it("exposes the A2UI screen through the profile and shell", () => {
    const profile = read("src/features/profile/ProfileScreen.tsx");
    const shell = read("src/app/(app)/_layout.tsx");
    expect(profile).toContain('label="A2UI connection"');
    expect(shell).toContain('"/a2ui": <A2uiScreen />');
  });
});
