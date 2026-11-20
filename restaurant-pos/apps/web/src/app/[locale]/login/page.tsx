"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginInput } from "@restaurant-pos/validation";
import api from "@/lib/api";
import { useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";

export default function LoginPage() {
  const t = useTranslations();
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [formError, setFormError] = useState("");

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

  return (
    <div
      className="flex min-h-screen items-center justify-center overflow-hidden p-4"
      style={{
        background: `linear-gradient(135deg, var(--primary), var(--accent))`,
      }}
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="card animate-fade-in relative w-full max-w-md space-y-4 p-8"
      >
        <div className="text-center">
          <div className="text-3xl font-extrabold" style={{ color: "var(--primary)" }}>
            {t("app.name")}
          </div>
          <div className="muted mt-1 text-sm">{t("auth.signIn")}</div>
        </div>

        {formError && (
          <div className="text-center text-sm" style={{ color: "var(--danger)" }}>
            {formError}
          </div>
        )}

        <label className="block text-sm">
          {t("auth.email")}
          <input
            {...register("email")}
            type="email"
            autoComplete="email"
            className="control-input mt-1 w-full py-3"
          />
          {errors.email && (
            <span className="block text-xs" style={{ color: "var(--danger)" }}>
              {t(errors.email.message || "validation.email.invalid")}
            </span>
          )}
        </label>

        <label className="block text-sm">
          {t("auth.password")}
          <input
            {...register("password")}
            type="password"
            autoComplete="current-password"
            className="control-input mt-1 w-full py-3"
          />
          {errors.password && (
            <span className="block text-xs" style={{ color: "var(--danger)" }}>
              {t(errors.password.message || "validation.password.min")}
            </span>
          )}
        </label>

        <button disabled={isSubmitting} className="btn-primary w-full py-3">
          {isSubmitting ? t("common.states.loading") : t("auth.signIn")}
        </button>
        <div className="muted text-center text-xs">{t("auth.demoCredentials")}</div>
      </form>
    </div>
  );
}
