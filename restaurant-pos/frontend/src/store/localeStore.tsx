import { create } from "zustand";
import i18n from "../i18n";

interface State { locale: "en" | "ta"; setLocale: (l: "en" | "ta") => void; }

export const useLocaleStore = create<State>((set) => ({
  locale: (localStorage.getItem("locale") as "en" | "ta") || "en",
  setLocale: (l) => { localStorage.setItem("locale", l); i18n.changeLanguage(l); set({ locale: l }); },
}));