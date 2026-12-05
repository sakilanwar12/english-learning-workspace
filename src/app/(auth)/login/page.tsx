"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Checkbox,
  FieldError,
  Input,
  Label,
  Spinner,
  TextField,
} from "@heroui/react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  });

  const remember = useWatch({ control, name: "remember" }) ?? false;

  async function onSubmit(values: LoginInput) {
    setServerError("");
    try {
      await apiFetch("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify(values),
      });
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next?.startsWith("/") ? next : "/dashboard");
      router.refresh();
    } catch (error) {
      setServerError(
        error instanceof ApiClientError
          ? error.message
          : "Unable to sign in right now.",
      );
    }
  }

  return (
    <div>
      <h1 className="font-display text-[2.7rem] leading-[1.02] tracking-[-0.03em] text-foreground">
        Welcome back.
      </h1>
      <p className="mt-2 text-sm text-muted">Sign in to continue your practice.</p>

      {serverError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
        <TextField
          name="email"
          type="email"
          isInvalid={!!errors.email}
          validationBehavior="aria"
          className="w-full"
        >
          <Label>Email</Label>
          <Input
            placeholder="you@example.com"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            {...register("email")}
          />
          {errors.email && <FieldError>{errors.email.message}</FieldError>}
        </TextField>

        <TextField
          name="password"
          isInvalid={!!errors.password}
          validationBehavior="aria"
          className="w-full"
        >
          <Label>Password</Label>
          <div className="relative w-full">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="w-full pr-12"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted transition-colors hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <FieldError>{errors.password.message}</FieldError>
          )}
        </TextField>

        <div className="flex items-center justify-between gap-4 pt-1">
          <Checkbox
            isSelected={remember}
            onChange={(selected) => setValue("remember", selected)}
          >
            <Checkbox.Content className="text-xs font-medium text-muted">
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <span>Remember me</span>
            </Checkbox.Content>
          </Checkbox>
          <Link
            href="/forgot-password"
            className="text-[11px] font-semibold text-accent hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth size="lg" isDisabled={isSubmitting}>
          {isSubmitting ? <Spinner size="sm" color="current" /> : "Sign in"}
        </Button>
      </form>

      <p className="mt-7 text-sm text-muted">
        New to QVocab?{" "}
        <Link href="/register" className="font-semibold text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
