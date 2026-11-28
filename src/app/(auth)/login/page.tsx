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
import { Eye, EyeOff, MoveRight } from "lucide-react";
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
      <div className="mb-8">
        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
          Welcome back
        </p>
        <h1 className="font-display text-[2.9rem] leading-none text-foreground">
          Pick up where you left off.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Sign in to your vocabulary, grammar notes and review queue.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <TextField
          name="email"
          type="email"
          isInvalid={!!errors.email}
          validationBehavior="aria"
          className="w-full"
        >
          <Label>Email address</Label>
          <Input
            placeholder="you@example.com"
            autoComplete="email"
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
          <div className="flex items-center justify-between">
            <Label>Password</Label>
            <Link
              href="/forgot-password"
              className="mb-1.5 text-[11px] font-semibold text-accent hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="pr-12"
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

        <Checkbox
          isSelected={remember}
          onChange={(selected) => setValue("remember", selected)}
          className="pt-1"
        >
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Content className="text-sm text-muted">
            Keep me signed in for 30 days
          </Checkbox.Content>
        </Checkbox>

        <Button
          type="submit"
          fullWidth
          size="lg"
          className="mt-2"
          isDisabled={isSubmitting}
        >
          {isSubmitting ? (
            <Spinner size="sm" color="current" />
          ) : (
            <>
              Sign in <MoveRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-muted">
        New to Lingua?{" "}
        <Link href="/register" className="font-semibold text-accent hover:underline">
          Create your workspace
        </Link>
      </p>
    </div>
  );
}
