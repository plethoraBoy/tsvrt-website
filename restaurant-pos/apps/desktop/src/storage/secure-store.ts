import fs from "node:fs";
import path from "node:path";
import type { TokenPair } from "@restaurant-pos/api-client";
import { authTokensSchema, type AuthTokensInput } from "../shared/contract";
import type { SafeStorageLike } from "../types/electron";

/** Encrypts tokens with Electron safeStorage. Never exposes token values to the renderer. */
export class SecureStore {
  constructor(
    readonly filePath: string,
    private readonly safeStorage: SafeStorageLike,
    private readonly fileSystem: typeof fs = fs
  ) {}

  isAvailable(): boolean {
    try {
      return this.safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }

  setTokens(tokens: AuthTokensInput): boolean {
    if (!this.isAvailable()) return false;
    const parsed = authTokensSchema.safeParse(tokens);
    if (!parsed.success) return false;
    try {
      const encrypted = this.safeStorage.encryptString(JSON.stringify(parsed.data));
      this.fileSystem.mkdirSync(path.dirname(this.filePath), { recursive: true });
      this.fileSystem.writeFileSync(this.filePath, new Uint8Array(encrypted), { mode: 0o600 });
      return true;
    } catch {
      return false;
    }
  }

  getTokens(): TokenPair | null {
    if (!this.isAvailable()) return null;
    try {
      if (!this.fileSystem.existsSync(this.filePath)) return null;
      const encrypted = this.fileSystem.readFileSync(this.filePath);
      const decrypted = this.safeStorage.decryptString(encrypted);
      const parsed = authTokensSchema.safeParse(JSON.parse(decrypted));
      if (!parsed.success) return null;
      return {
        accessToken: parsed.data.accessToken,
        refreshToken: parsed.data.refreshToken,
        ...(parsed.data.expiresAt ? { expiresAt: parsed.data.expiresAt } : {})
      };
    } catch {
      return null;
    }
  }

  hasTokens(): boolean {
    return this.getTokens() !== null;
  }

  clear(): void {
    try {
      if (this.fileSystem.existsSync(this.filePath)) this.fileSystem.unlinkSync(this.filePath);
    } catch {
      // Ignore cleanup failures.
    }
  }
}
