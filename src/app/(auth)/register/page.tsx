"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  FieldError,
  Input,
  Label,
  Spinner,
  TextField,
} from "@heroui/react";
import { Eye, EyeOff, MoveRight } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { registerSchema } from "@/lib/validations/auth";
import type { z } from "zod";

type RegisterForm = z.input<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: RegisterForm) {
    setServerError("");
    try {
      await apiFetch("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify(values),
      });
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setServerError(
        error instanceof ApiClientError
          ? error.message
          : "Unable to create your account right now.",
      );
    }
  }

  return (
    <div>
      <div className="mb-7">
        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
          Start your workspace
        </p>
        <h1 className="font-display text-[2.9rem] leading-none text-foreground">
          A quieter way to learn English.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Your dashboard is ready immediately. No OTP, no verification email,
          no setup maze.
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
          name="name"
          isInvalid={!!errors.name}
          validationBehavior="aria"
          className="w-full"
        >
          <Label>Full name</Label>
          <Input
            placeholder="Your name"
            autoComplete="name"
            autoFocus
            {...register("name")}
          />
          {errors.name && <FieldError>{errors.name.message}</FieldError>}
        </TextField>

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
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              autoComplete="new-password"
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

        <TextField
          name="confirmPassword"
          isInvalid={!!errors.confirmPassword}
          validationBehavior="aria"
          className="w-full"
        >
          <Label>Confirm password</Label>
          <Input
            type={showPassword ? "text" : "password"}
            placeholder="Repeat your password"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <FieldError>{errors.confirmPassword.message}</FieldError>
          )}
        </TextField>

        <p className="text-[11px] leading-5 text-muted">
          By creating an account, you agree to keep your learning content
          private and use the workspace responsibly.
        </p>

        <Button
          type="submit"
          fullWidth
          size="lg"
          className="mt-1"
          isDisabled={isSubmitting}
        >
          {isSubmitting ? (
            <Spinner size="sm" color="current" />
          ) : (
            <>
              Create my workspace <MoveRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
