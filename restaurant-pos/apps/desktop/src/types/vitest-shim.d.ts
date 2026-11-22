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
  toBeUndefined(): void;
  toHaveLength(length: number): void;
  toContain(expected: unknown): void;
  toThrow(message?: string): void;
  toHaveBeenCalled(): void;
  toHaveBeenCalledTimes(count: number): void;
  toHaveBeenCalledWith(...args: unknown[]): void;
  toHaveBeenLastCalledWith(...args: unknown[]): void;
  not: Omit<Expectation, "not">;
}

export interface MockFunction<T extends (...args: never[]) => unknown = (...args: never[]) => unknown> {
  (...args: Parameters<T>): ReturnType<T>;
  mockClear(): this;
  mockResolvedValue(value: Awaited<ReturnType<T>>): this;
  mockRejectedValueOnce(error: unknown): this;
}

export const vi: {
  fn<T extends (...args: never[]) => unknown = (...args: never[]) => unknown>(
    implementation?: T,
  ): MockFunction<T>;
};

export function expect(value: unknown): Expectation;
export function beforeEach(fn: () => void | Promise<void>): void;
export function describe(name: string, fn: () => void): void;
export function it(name: string, fn: () => void | Promise<void>): void;
