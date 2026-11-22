"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  ChartNoAxesCombined,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  CookingPot,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Alert, Button, Field, Input, InputGroup } from "@restaurant-pos/ui";
import {
  confirmPasswordResetSchema,
  loginSchema,
  requestPasswordResetSchema,
  type ConfirmPasswordResetInput,
  type LoginInput,
  type RequestPasswordResetInput,
} from "@restaurant-pos/validation";
import ThemeToggle from "@/components/layout/ThemeToggle";
import api from "@/lib/api";
import { useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";

type ResetStep = "request" | "verify" | "done";

const heroGradient = "linear-gradient(135deg, #4f46e5 0%, #7c3aed 52%, #c026d3 100%)";
const pageGlow =
  "radial-gradient(circle at 12% 8%, rgba(79,70,229,0.14), transparent 42%), " +
  "radial-gradient(circle at 88% 92%, rgba(192,38,211,0.10), transparent 44%)";
const gridLines =
  "linear-gradient(to right, rgba(100,116,139,0.14) 1px, transparent 1px), " +
  "linear-gradient(to bottom, rgba(100,116,139,0.14) 1px, transparent 1px)";

export default function LoginPage() {
  const t = useTranslations();
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetStep, setResetStep] = useState<ResetStep | null>(null);
  const [resetError, setResetError] = useState("");
  const [resetNotice, setResetNotice] = useState("");
  const [requestedEmail, setRequestedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const {
    register: registerRequest,
    handleSubmit: handleRequestSubmit,
    formState: { errors: requestErrors, isSubmitting: isRequesting },
  } = useForm<RequestPasswordResetInput>({
    resolver: zodResolver(requestPasswordResetSchema),
    defaultValues: { email: "" },
  });

  const {
    register: registerConfirm,
    handleSubmit: handleConfirmSubmit,
    setValue,
    formState: { errors: confirmErrors, isSubmitting: isConfirming },
  } = useForm<ConfirmPasswordResetInput>({
    resolver: zodResolver(confirmPasswordResetSchema),
    defaultValues: { email: "", otp: "", newPassword: "" },
  });

  const apiError = (error: unknown, fallback: string) => {
    if (!axios.isAxiosError(error)) return fallback;
    const message = (error.response?.data as { message?: unknown } | undefined)?.message;
    if (typeof message !== "string") return fallback;
    if (message.startsWith("validation.")) {
      try {
        return t(message);
      } catch {
        return fallback;
      }
    }
    return fallback;
  };

  const onSubmit = async (values: LoginInput) => {
    setFormError("");
    try {
      const response = await api.post("/auth/login", {
        identifier: values.identifier || values.email,
        password: values.password,
      });
      setAuth(
        response.data.user,
        response.data.accessToken,
        response.data.refreshToken,
      );
      router.replace("/");
    } catch (error) {
      setFormError(apiError(error, t("auth.invalid")));
    }
  };

  const onRequestCode = async (values: RequestPasswordResetInput) => {
    setResetError("");
    try {
      await api.post("/auth/password-reset/request", { email: values.email });
      setValue("email", values.email);
      setRequestedEmail(values.email);
      setResetNotice(t("auth.codeSent"));
      setResetStep("verify");
    } catch (error) {
      setResetError(apiError(error, t("auth.resetFailed")));
    }
  };

  const onConfirmReset = async (values: ConfirmPasswordResetInput) => {
    setResetError("");
    try {
      await api.post("/auth/password-reset/confirm", values);
      setResetNotice(t("auth.resetDone"));
      setResetStep("done");
    } catch (error) {
      setResetError(apiError(error, t("auth.invalidCode")));
    }
  };

  const backToLogin = () => {
    setResetStep(null);
    setResetError("");
    setResetNotice("");
  };

  const highlights = [
    { icon: CookingPot, label: t("nav.pos"), tint: "bg-primary/12 text-primary" },
    { icon: ClipboardList, label: t("nav.orders"), tint: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" },
    { icon: ChartNoAxesCombined, label: t("nav.reports"), tint: "bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-400" },
  ];

  const isReset = resetStep !== null;

  const fieldShell = (invalid: boolean) =>
    `flex h-12 items-center rounded-2xl border bg-background/90 shadow-sm transition-all duration-200 focus-within:ring-4 focus-within:ring-primary/15 ${
      invalid
        ? "border-danger/60 bg-danger-bg/40 focus-within:border-danger focus-within:ring-danger/15"
        : "border-border hover:border-primary/50 focus-within:border-primary"
    }`;

  const fieldInput = "h-12 border-0 bg-transparent text-[15px] font-medium text-foreground placeholder:text-muted focus:outline-none focus-visible:ring-0";

  const iconButton =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted outline-none transition hover:bg-surface hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40";

  const primaryButton =
    "h-12 w-full rounded-2xl text-sm font-semibold text-primary-contrast shadow-lg shadow-primary/25 transition hover:shadow-xl hover:shadow-primary/30 active:scale-[0.99]";

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background text-foreground">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: pageGlow }} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ backgroundImage: gridLines, backgroundSize: "56px 56px" }}
      />
      <div aria-hidden className="pointer-events-none absolute -left-40 top-1/3 size-[28rem] rounded-full bg-primary/10 blur-3xl" />

      <main className="relative z-10 mx-auto grid min-h-dvh w-full max-w-[88rem] items-center gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:px-12 xl:px-16">
        <section className="hidden flex-col lg:flex">
          <div className="flex items-center gap-3">
            <span
              className="grid size-12 place-items-center rounded-2xl text-white shadow-lg shadow-primary/25"
              style={{ backgroundImage: heroGradient }}
            >
              <ChefHat size={24} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-base font-bold tracking-tight text-foreground">{t("app.name")}</p>
              <p className="text-xs font-medium text-muted">{t("app.shell.tagline")}</p>
            </div>
          </div>

          <div className="mt-14 max-w-xl">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              <Sparkles size={13} aria-hidden />
              {t("app.shell.tagline")}
            </span>
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.1] tracking-tight text-foreground xl:text-[3.4rem]">
              {t("app.tagline")}
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-7 text-muted">{t("auth.subtitle")}</p>
          </div>

          <ul className="mt-12 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {highlights.map(({ icon: Icon, label, tint }) => (
              <li
                key={label}
                className="group flex items-center gap-3 rounded-2xl border border-border/80 bg-card/80 p-4 shadow-card backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift"
              >
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint}`}>
                  <Icon size={19} aria-hidden />
                </span>
                <span className="text-sm font-semibold text-foreground">{label}</span>
                <ArrowRight size={15} className="ml-auto text-subtle transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
              </li>
            ))}
          </ul>

          <div className="mt-10 flex items-center gap-2 border-t border-border/70 pt-5 text-xs font-medium text-muted">
            <ShieldCheck size={15} className="text-primary" aria-hidden />
            {t("app.name")}
          </div>
        </section>

        <section role="main" className="w-full">
          <div className="mx-auto w-full max-w-[27rem]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <span
                className="grid size-12 place-items-center rounded-2xl text-white shadow-lg shadow-primary/25"
                style={{ backgroundImage: heroGradient }}
              >
                <ChefHat size={24} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-base font-bold tracking-tight text-foreground">{t("app.name")}</p>
                <p className="text-xs font-medium text-muted">{t("app.shell.tagline")}</p>
              </div>
            </div>

            <header className="mb-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
                {isReset ? t("auth.resetPassword") : t("auth.signIn")}
              </p>
              <h2 className="mt-2 text-[1.75rem] font-bold leading-tight tracking-tight text-foreground">
                {isReset ? t("auth.resetTitle") : t("auth.title")}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                {isReset ? t("auth.resetSubtitle") : t("auth.subtitle")}
              </p>
            </header>

            <div className="overflow-hidden rounded-3xl border border-border/80 bg-card/95 shadow-lift backdrop-blur-xl">
              <div aria-hidden className="h-1 w-full" style={{ backgroundImage: heroGradient }} />

              {resetStep === "done" ? (
                <div className="p-6 sm:p-8">
                  <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-success-bg text-success">
                    <CheckCircle2 size={24} aria-hidden />
                  </div>
                  <Alert
                    role="status"
                    tone="success"
                    title={resetNotice || t("auth.resetDone")}
                    className="rounded-2xl"
                  />
                  <Button type="button" onClick={backToLogin} className={`${primaryButton} mt-6`} style={{ backgroundImage: heroGradient }}>
                    <LogIn size={17} aria-hidden />
                    {t("auth.backToSignIn")}
                  </Button>
                </div>
              ) : resetStep === "request" ? (
                <form onSubmit={handleRequestSubmit(onRequestCode)} className="p-6 sm:p-8">
                  <div className="space-y-5">
                    <button
                      type="button"
                      onClick={backToLogin}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-xs font-bold text-muted transition hover:bg-surface hover:text-foreground"
                    >
                      <ArrowLeft size={14} aria-hidden />
                      {t("auth.backToSignIn")}
                    </button>

                    {resetError ? (
                      <Alert role="alert" tone="danger" title={resetError} className="rounded-2xl" />
                    ) : null}
                    {resetNotice ? (
                      <Alert role="status" tone="success" title={resetNotice} className="rounded-2xl" />
                    ) : null}

                    <Field
                      label={t("auth.email")}
                      htmlFor="reset-email"
                      error={requestErrors.email ? t(requestErrors.email.message || "validation.email.invalid") : undefined}
                      className="gap-2"
                    >
                      <InputGroup start={<Mail size={18} aria-hidden />} invalid={Boolean(requestErrors.email)} className={fieldShell(Boolean(requestErrors.email))}>
                        <Input
                          {...registerRequest("email")}
                          id="reset-email"
                          type="email"
                          placeholder="name@restaurant.com"
                          autoComplete="email"
                          autoCapitalize="none"
                          spellCheck={false}
                          className={fieldInput}
                          invalid={Boolean(requestErrors.email)}
                        />
                      </InputGroup>
                    </Field>

                    <Button type="submit" disabled={isRequesting} className={primaryButton} style={{ backgroundImage: heroGradient }}>
                      {isRequesting ? (
                        <>
                          <LoaderCircle size={17} className="animate-spin" aria-hidden />
                          {t("auth.sendingCode")}
                        </>
                      ) : (
                        <>
                          <Send size={17} aria-hidden />
                          {t("auth.sendCode")}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              ) : resetStep === "verify" ? (
                <form onSubmit={handleConfirmSubmit(onConfirmReset)} className="p-6 sm:p-8">
                  <div className="space-y-5">
                    <button
                      type="button"
                      onClick={backToLogin}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-xs font-bold text-muted transition hover:bg-surface hover:text-foreground"
                    >
                      <ArrowLeft size={14} aria-hidden />
                      {t("auth.backToSignIn")}
                    </button>

                    {resetError ? (
                      <Alert role="alert" tone="danger" title={resetError} className="rounded-2xl" />
                    ) : null}
                    {resetNotice ? (
                      <Alert role="status" tone="success" title={resetNotice} className="rounded-2xl" />
                    ) : null}

                    <p className="rounded-xl border border-border/70 bg-surface/70 px-3 py-2.5 text-xs font-medium leading-5 text-muted">
                      {t("auth.codeHint", { email: requestedEmail })}
                    </p>

                    <Field
                      label={t("auth.code")}
                      htmlFor="reset-otp"
                      error={confirmErrors.otp ? t(confirmErrors.otp.message || "validation.otp.invalid") : undefined}
                      className="gap-2"
                    >
                      <InputGroup start={<KeyRound size={18} aria-hidden />} invalid={Boolean(confirmErrors.otp)} className={fieldShell(Boolean(confirmErrors.otp))}>
                        <Input
                          {...registerConfirm("otp")}
                          id="reset-otp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder="123456"
                          className={`${fieldInput} tracking-[0.3em]`}
                          invalid={Boolean(confirmErrors.otp)}
                        />
                      </InputGroup>
                    </Field>

                    <Field
                      label={t("auth.newPassword")}
                      htmlFor="new-password"
                      error={confirmErrors.newPassword ? t(confirmErrors.newPassword.message || "validation.password.min") : undefined}
                      className="gap-2"
                    >
                      <InputGroup
                        start={<LockKeyhole size={18} aria-hidden />}
                        end={
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((value) => !value)}
                            className={iconButton}
                            aria-label={showNewPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                            aria-pressed={showNewPassword}
                          >
                            {showNewPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                          </button>
                        }
                        invalid={Boolean(confirmErrors.newPassword)}
                        className={fieldShell(Boolean(confirmErrors.newPassword))}
                      >
                        <Input
                          {...registerConfirm("newPassword")}
                          id="new-password"
                          type={showNewPassword ? "text" : "password"}
                          placeholder="••••••••"
                          autoComplete="new-password"
                          className={fieldInput}
                          invalid={Boolean(confirmErrors.newPassword)}
                        />
                      </InputGroup>
                    </Field>

                    <Button type="submit" disabled={isConfirming} className={primaryButton} style={{ backgroundImage: heroGradient }}>
                      {isConfirming ? (
                        <>
                          <LoaderCircle size={17} className="animate-spin" aria-hidden />
                          {t("auth.resetting")}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={17} aria-hidden />
                          {t("auth.resetPassword")}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-6 sm:p-8">
                  <div className="space-y-5">
                    {formError ? (
                      <Alert role="alert" tone="danger" title={formError} className="rounded-2xl" />
                    ) : null}

                    <Field
                      label={t("auth.identifier")}
                      htmlFor="identifier"
                      required
                      description={<span className="block h-4 leading-4" aria-hidden="true" />}
                      error={errors.identifier ? t(errors.identifier.message || "validation.identifier.required") : undefined}
                      className="gap-2"
                    >
                      <InputGroup start={<Mail size={18} aria-hidden />} invalid={Boolean(errors.identifier)} className={fieldShell(Boolean(errors.identifier))}>
                        <Input
                          {...register("identifier")}
                          id="identifier"
                          type="text"
                          required
                          placeholder="admin@pos.com or admin"
                          autoComplete="username"
                          autoCapitalize="none"
                          spellCheck={false}
                          aria-describedby={errors.identifier ? "identifier-error" : undefined}
                          className={fieldInput}
                          invalid={Boolean(errors.identifier)}
                        />
                      </InputGroup>
                    </Field>

                    <Field
                      label={t("auth.password")}
                      htmlFor="password"
                      required
                      description={<span className="block h-4 leading-4" aria-hidden="true" />}
                      error={errors.password ? t(errors.password.message || "validation.password.min") : undefined}
                      className="gap-2"
                    >
                      <InputGroup
                        start={<LockKeyhole size={18} aria-hidden />}
                        end={
                          <button
                            type="button"
                            onClick={() => setShowPassword((value) => !value)}
                            className={iconButton}
                            aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                            aria-pressed={showPassword}
                          >
                            {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                          </button>
                        }
                        invalid={Boolean(errors.password)}
                        className={fieldShell(Boolean(errors.password))}
                      >
                        <Input
                          {...register("password")}
                          id="password"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={8}
                          placeholder="••••••••"
                          autoComplete="current-password"
                          aria-describedby={errors.password ? "password-error" : undefined}
                          className={fieldInput}
                          invalid={Boolean(errors.password)}
                        />
                      </InputGroup>
                    </Field>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setResetStep("request");
                          setResetError("");
                          setResetNotice("");
                        }}
                        className="inline-flex min-h-11 items-center rounded-full border border-border bg-background/60 px-3 text-xs font-bold text-primary transition hover:border-primary/40 hover:bg-primary/10"
                      >
                        {t("auth.forgotPassword")}
                      </button>
                    </div>

                    <Button type="submit" disabled={isSubmitting} className={primaryButton} style={{ backgroundImage: heroGradient }}>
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
              )}
            </div>

            <p className="mt-6 text-center text-xs font-medium text-muted">
              © {new Date().getFullYear()} {t("app.name")}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
