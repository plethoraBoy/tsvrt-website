"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  ChartNoAxesCombined,
  ChefHat,
  ClipboardList,
  CookingPot,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Alert, Button, Field, Input, InputGroup } from "@restaurant-pos/ui";
import { loginSchema, type LoginInput } from "@restaurant-pos/validation";
import api from "@/lib/api";
import { useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";

export default function LoginPage() {
  const t = useTranslations();
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginInput) => {
    setFormError("");
    try {
      const response = await api.post("/auth/login", values);
      setAuth(
        response.data.user,
        response.data.accessToken,
        response.data.refreshToken,
      );
      router.replace("/");
    } catch (error) {
      let apiMessage: string | undefined;
      if (axios.isAxiosError(error)) {
        const message = (error.response?.data as { message?: unknown } | undefined)?.message;
        apiMessage = typeof message === "string" ? message : undefined;
      }
      setFormError(
        apiMessage && apiMessage.startsWith("validation.")
          ? t(apiMessage)
          : t("auth.invalid"),
      );
    }
  };

  const highlights = [
    { icon: CookingPot, label: t("nav.pos") },
    { icon: ClipboardList, label: t("nav.orders") },
    { icon: ChartNoAxesCombined, label: t("nav.reports") },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-background lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <section className="login-hero relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
        <div aria-hidden className="pointer-events-none absolute -left-32 -top-32 size-[28rem] rounded-full bg-primary/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-24 size-[30rem] rounded-full bg-primary/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 size-[34rem] -translate-y-1/2 rounded-full border border-white/10" />
        <div aria-hidden className="pointer-events-none absolute -right-8 top-1/2 size-[24rem] -translate-y-1/2 rounded-full border border-white/10" />

        <div className="relative z-10 flex items-center gap-3 px-10 pt-10 xl:px-16">
          <span className="grid size-11 place-items-center rounded-xl border border-white/15 bg-white/10 backdrop-blur">
            <ChefHat size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight">{t("app.name")}</p>
            <p className="text-xs text-sidebar-muted">{t("app.shell.tagline")}</p>
          </div>
        </div>

        <div className="relative z-10 flex flex-1 flex-col justify-center px-10 py-16 xl:px-16">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/80">
            <Sparkles size={13} aria-hidden />
            {t("app.shell.tagline")}
          </span>
          <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.12] tracking-tight xl:text-[3.25rem]">
            {t("app.tagline")}
          </h1>
          <ul className="mt-10 grid gap-3">
            {highlights.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/10">
                  <Icon size={18} aria-hidden />
                </span>
                <span className="text-sm font-medium">{label}</span>
                <ArrowRight size={15} className="ml-auto text-sidebar-muted" aria-hidden />
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 border-t border-white/10 px-10 py-5 text-xs text-sidebar-muted xl:px-16">
          <ShieldCheck size={15} aria-hidden />
          {t("app.name")}
        </div>
      </section>

      <section
        role="main"
        className="flex flex-1 items-center justify-center bg-background px-5 py-10 sm:px-8 lg:px-12 xl:px-20"
      >
        <div className="w-full max-w-[26.5rem]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-contrast shadow-card">
              <ChefHat size={22} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold tracking-tight text-foreground">{t("app.name")}</p>
              <p className="text-xs text-muted">{t("app.shell.tagline")}</p>
            </div>
          </div>

          <header className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              {t("auth.signIn")}
            </p>
            <h2 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-foreground">
              {t("auth.title")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.subtitle")}</p>
          </header>

          <form onSubmit={handleSubmit(onSubmit)} className="card p-6 sm:p-8">
            <div className="space-y-5">
              {formError ? (
                <Alert role="alert" tone="danger" title={formError} className="rounded-xl" />
              ) : null}

              <Field
                label={t("auth.email")}
                htmlFor="email"
                error={errors.email ? t(errors.email.message || "validation.email.invalid") : undefined}
                className="gap-2"
              >
                <InputGroup
                  start={<Mail size={18} aria-hidden />}
                  invalid={Boolean(errors.email)}
                  className={`h-12 rounded-xl transition-all duration-150 focus-within:ring-4 ${
                    errors.email ? "bg-danger-bg/60" : "bg-surface/50 hover:bg-card"
                  }`}
                >
                  <Input
                    {...register("email")}
                    id="email"
                    type="email"
                    placeholder="name@restaurant.com"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    className="h-12 text-[15px] placeholder:text-muted/70"
                    invalid={Boolean(errors.email)}
                  />
                </InputGroup>
              </Field>

              <Field
                label={t("auth.password")}
                htmlFor="password"
                error={errors.password ? t(errors.password.message || "validation.password.min") : undefined}
                className="gap-2"
              >
                <InputGroup
                  start={<LockKeyhole size={18} aria-hidden />}
                  end={
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="rounded-md p-1.5 text-muted outline-none transition hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
                      aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                    </button>
                  }
                  invalid={Boolean(errors.password)}
                  className={`h-12 rounded-xl transition-all duration-150 focus-within:ring-4 ${
                    errors.password ? "bg-danger-bg/60" : "bg-surface/50 hover:bg-card"
                  }`}
                >
                  <Input
                    {...register("password")}
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    aria-describedby={errors.password ? "password-error" : undefined}
                    className="h-12 text-[15px] placeholder:text-muted/70"
                    invalid={Boolean(errors.password)}
                  />
                </InputGroup>
              </Field>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 h-12 w-full rounded-xl text-sm shadow-card"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" aria-hidden />
                    {t("auth.signingIn")}
                  </>
                ) : (
                  <>
                    <LogIn size={17} aria-hidden />
                    {t("auth.signIn")}
                  </>
                )}
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            © {new Date().getFullYear()} {t("app.name")}
          </p>
        </div>
      </section>
    </div>
  );
}
