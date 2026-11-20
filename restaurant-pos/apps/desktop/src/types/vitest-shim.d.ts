/**
 * Minimal typings used only by `tsc --noEmit` when vitest is not installed.
 * At test runtime the real vitest package satisfies these imports.
 */
export interface Expectation {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toBeTruthy(): void;
  toBeFalsy(): void;
  toBeNull(): void;
  toHaveLength(length: number): void;
  toContain(expected: unknown): void;
  toThrow(message?: string): void;
  not: Omit<Expectation, "not">;
}

export function expect(value: unknown): Expectation;
export function describe(name: string, fn: () => void): void;
export function it(name: string, fn: () => void | Promise<void>): void;
