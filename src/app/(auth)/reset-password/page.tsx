"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
import { CheckCircle2, MoveRight } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { resetPasswordSchema } from "@/lib/validations/auth";
import type { z } from "zod";

type ResetForm = z.input<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);
  const [urlToken, setUrlToken] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (token) {
      setUrlToken(token);
      setValue("token", token);
    }
  }, [setValue]);

  async function onSubmit(values: ResetForm) {
    setServerError("");
    try {
      await apiFetch("/api/v1/auth/reset-password", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setSuccess(true);
    } catch (error) {
      setServerError(
        error instanceof ApiClientError
          ? error.message
          : "Unable to reset your password right now.",
      );
    }
  }

  if (success) {
    return (
      <div>
        <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-success-soft text-success">
          <CheckCircle2 className="size-6" />
        </span>
        <h1 className="font-display text-[2.7rem] leading-none text-foreground">
          You are all set.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Your password has been updated. Every previous session has been
          signed out.
        </p>
        <Button
          fullWidth
          size="lg"
          className="mt-7"
          onPress={() => router.push("/login")}
        >
          Sign in with your new password <MoveRight className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-7">
        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
          Choose a new password
        </p>
        <h1 className="font-display text-[2.7rem] leading-none text-foreground">
          A fresh start.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          {urlToken
            ? "Your secure reset link is loaded. Choose a new password below."
            : "Paste the reset token from your email and choose a new password."}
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
        {!urlToken && (
          <TextField
            name="token"
            isInvalid={!!errors.token}
            validationBehavior="aria"
            className="w-full"
          >
            <Label>Reset token</Label>
            <Input
              placeholder="Paste your reset token"
              autoComplete="off"
              {...register("token")}
            />
            {errors.token && <FieldError>{errors.token.message}</FieldError>}
          </TextField>
        )}
        {urlToken && <input type="hidden" {...register("token")} />}

        <TextField
          name="password"
          isInvalid={!!errors.password}
          validationBehavior="aria"
          className="w-full"
        >
          <Label>New password</Label>
          <Input
            type="password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            autoFocus
            {...register("password")}
          />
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
          <Label>Confirm new password</Label>
          <Input
            type="password"
            placeholder="Repeat your new password"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <FieldError>{errors.confirmPassword.message}</FieldError>
          )}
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
              Update password <MoveRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
