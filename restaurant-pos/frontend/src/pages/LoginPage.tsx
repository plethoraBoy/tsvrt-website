import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { UtensilsCrossed } from "lucide-react";

export default function LoginPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("admin@pos.com");
  const [password, setPassword] = useState("password123");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setErr("");
    try {
      const res = await api.post("/auth/login", { email, password });
      setAuth(res.data.user, res.data.accessToken, res.data.refreshToken);
      navigate("/");
    } catch (e: any) {
      setErr(e.response?.data?.message || "Login failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-forest-deep via-primary to-terracotta p-4">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-ivory/10 via-transparent to-gold/20" aria-hidden="true" />
      <form
        onSubmit={submit}
        className="animate-fade-in relative w-full max-w-md space-y-5 rounded-card border border-line bg-card/95 p-8 shadow-lift backdrop-blur-xl"
      >
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-contrast shadow-card">
            <UtensilsCrossed size={22} aria-hidden="true" />
          </span>
          <div className="text-2xl font-semibold tracking-tight text-primary">{t("app.name")}</div>
          <div className="mt-1 text-sm text-muted">{t("auth.signIn")}</div>
        </div>

        {err && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-center text-sm font-medium text-danger">
            {err}
          </p>
        )}

        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wide text-muted">
            {t("auth.email")}
            <input
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
              placeholder={t("auth.email")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wide text-muted">
            {t("auth.password")}
            <input
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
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
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift disabled:pointer-events-none disabled:opacity-50"
        >
          {loading ? t("common.states.loading", { defaultValue: "Signing in…" }) : t("auth.signIn")}
        </button>
        <p className="text-center text-xs text-muted">admin@pos.com / password123</p>
      </form>
    </div>
  );
}
