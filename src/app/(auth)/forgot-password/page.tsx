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
import { ArrowLeft, CheckCircle2, MoveRight } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import type { z } from "zod";

type ForgotForm = z.input<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const [devToken, setDevToken] = useState("");
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotForm) {
    setServerError("");
    try {
      const data = await apiFetch<{
        message: string;
        devResetToken?: string;
      }>("/api/v1/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setDevToken(data.devResetToken || "");
      setSubmitted(true);
    } catch (error) {
      setServerError(
        error instanceof ApiClientError
          ? error.message
          : "Unable to prepare a reset link right now.",
      );
    }
  }

  if (submitted) {
    return (
      <div>
        <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-success-soft text-success">
          <CheckCircle2 className="size-6" />
        </span>
        <h1 className="font-display text-[2.7rem] leading-none text-foreground">
          Check your inbox.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          If an account exists for that email, a reset link has been prepared.
          The link expires in one hour.
        </p>

        {devToken && (
          <div className="mt-6 rounded-xl border border-accent/20 bg-accent-soft p-4">
            <p className="text-xs font-semibold text-accent">
              Development mode
            </p>
            <p className="mt-1.5 text-xs leading-5 text-muted">
              Email delivery is not configured locally. Use this one-time reset
              link:
            </p>
            <Link
              href={`/reset-password?token=${devToken}`}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
            >
              Open reset page <MoveRight className="size-3.5" />
            </Link>
          </div>
        )}

        <Button
          variant="outline"
          fullWidth
          className="mt-7"
          onPress={() => router.push("/login")}
        >
          <ArrowLeft className="size-4" /> Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-7">
        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
          Password reset
        </p>
        <h1 className="font-display text-[2.7rem] leading-none text-foreground">
          Find your way back in.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Enter your email and we will prepare a secure reset link.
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

        <Button
          type="submit"
          fullWidth
          size="lg"
          isDisabled={isSubmitting}
        >
          {isSubmitting ? (
            <Spinner size="sm" color="current" />
          ) : (
            <>
              Send reset link <MoveRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
