import "@testing-library/jest-dom/vitest";
import { LOCALE_STORAGE_KEY } from "@restaurant-pos/shared";
import { afterEach, beforeEach } from "vitest";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import i18n from "../i18n";
import { useLocaleStore } from "../store/localeStore";
import { cleanup } from "./render";

beforeEach(() => {
  localStorage.clear();
  useLocaleStore.getState().setLocale("en");
  void i18n.changeLanguage("en");
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(LOCALE_STORAGE_KEY);
});
