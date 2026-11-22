import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { resolveApiMessage } from "@restaurant-pos/shared";
import { useAuthStore } from "../store/authStore";
import { useLocaleStore } from "../store/localeStore";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { UtensilsCrossed } from "lucide-react";

export default function LoginPage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await api.post("/auth/login", { email, password });
      setAuth(res.data.user, res.data.accessToken, res.data.refreshToken);
      navigate("/");
    } catch (error) {
      setErr(resolveApiMessage(locale, error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-sidebar p-4">
      <form
        onSubmit={submit}
        className="animate-fade-in relative w-full max-w-md space-y-5 rounded-card border border-line bg-card p-8 shadow-lift"
      >
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-primary text-primary-contrast shadow-card">
            <UtensilsCrossed size={22} aria-hidden="true" />
          </span>
          <div className="text-2xl font-semibold tracking-tight text-primary">{t("app.name")}</div>
          <div className="mt-1 text-sm text-muted">{t("auth.title")}</div>
        </div>

        {err && (
          <p role="alert" className="alert alert-danger justify-center font-medium">
            {err}
          </p>
        )}

        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wide text-muted">
            {t("auth.email")}
            <input
              className="control-input mt-1.5 h-11 px-4"
              placeholder={t("auth.email")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wide text-muted">
            {t("auth.password")}
            <input
              className="control-input mt-1.5 h-11 px-4"
              type="password"
              placeholder={t("auth.password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift disabled:pointer-events-none disabled:opacity-50"
        >
          {loading ? t("auth.signingIn") : t("auth.signIn")}
        </button>
      </form>
    </div>
  );
}
