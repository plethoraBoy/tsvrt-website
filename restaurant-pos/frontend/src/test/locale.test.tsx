import { LOCALE_STORAGE_KEY, MESSAGES, resolveApiMessage, translate } from "@restaurant-pos/shared";
import { change, render, screen } from "./render";
import { useTranslation } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import i18n from "../i18n";
import { localizeEnum } from "../lib/localizeEnum";
import { useLocaleStore } from "../store/localeStore";

function LocaleHarness() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);

  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="title">{t("pos.title")}</span>
      <select
        aria-label={t("common.labels.language")}
        value={locale}
        onChange={(event) => setLocale(event.target.value as "en" | "ta")}
      >
        <option value="en">{t("languages.en")}</option>
        <option value="ta">{t("languages.ta")}</option>
      </select>
    </div>
  );
}

describe("locale wiring", () => {
  it("renders English and Tamil from the shared catalog only", () => {
    expect(MESSAGES.en.pos.title).toBe("Point of Sale");
    expect(MESSAGES.ta.pos.title).toBe("விற்பனை முனையம்");
    render(<LocaleHarness />);
    expect(screen.getByTestId("title")).toHaveTextContent("Point of Sale");
  });

  it("switches immediately in both directions and persists the choice", () => {
    render(<LocaleHarness />);
    const select = screen.getByRole("combobox", { name: "Language" });

    change(select, "ta");
    expect(screen.getByTestId("locale")).toHaveTextContent("ta");
    expect(screen.getByTestId("title")).toHaveTextContent("விற்பனை முனையம்");
    expect(i18n.language).toBe("ta");
    expect(document.documentElement.lang).toBe("ta");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("ta");

    change(select, "en");
    expect(screen.getByTestId("locale")).toHaveTextContent("en");
    expect(screen.getByTestId("title")).toHaveTextContent("Point of Sale");
    expect(i18n.language).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
  });

  it("localizes backend enums with mixed catalog key casing", () => {
    const enT = i18n.getFixedT("en");
    const taT = i18n.getFixedT("ta");
    expect(localizeEnum(enT, "orders.statuses", "PENDING")).toBe("Pending");
    expect(localizeEnum(enT, "kitchen.status", "PREPARING")).toBe("Preparing");
    expect(localizeEnum(taT, "kitchen.status", "NEW")).toBe("புதியது");
    expect(localizeEnum(taT, "orders.statuses", "SERVED")).toBe("பரிமாறப்பட்டது");
  });

  it("localizes offline/network messages without exposing backend free text", () => {
    const error = { code: "ERR_NETWORK", message: "private backend detail" };
    expect(resolveApiMessage("en", error)).toBe(translate("en", "api.errors.network"));
    expect(resolveApiMessage("ta", error)).toBe(translate("ta", "api.errors.network"));
    expect(resolveApiMessage("ta", error)).not.toContain("private backend detail");
    expect(translate("ta", "pos.messages.offlineQueued")).toBe(
      "இணையமற்றது: ஆர்டர் ஒத்திசைவுக்கு வரிசையில் உள்ளது",
    );
  });

  it("restores the persisted locale when the app is reopened", async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, "ta");
    vi.resetModules();
    const { default: reopenedI18n } = await import("../i18n");
    expect(reopenedI18n.language).toBe("ta");
  });
});
