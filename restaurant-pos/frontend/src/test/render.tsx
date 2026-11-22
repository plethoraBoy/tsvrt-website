import { configure } from "@testing-library/dom";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";

configure({
  asyncWrapper: async (callback) => {
    let result: unknown;
    await act(async () => {
      result = await callback();
    });
    return result;
  },
});

const mounted: Root[] = [];

/** Minimal renderer that always uses the frontend's React/React DOM copy. */
export function render(element: ReactElement) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mounted.push(root);
  act(() => root.render(element));
  return { container };
}

export function cleanup() {
  while (mounted.length) {
    const root = mounted.pop()!;
    act(() => root.unmount());
  }
  document.body.innerHTML = "";
}

export function click(element: Element) {
  act(() => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

export function change(element: Element, value: string) {
  act(() => {
    const input = element as HTMLInputElement | HTMLSelectElement;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

export { screen } from "@testing-library/dom";
export { act } from "react";
