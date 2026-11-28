import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import mongoose from "mongoose";

export type ApiErrorBody = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(code: string, message: string, status = 400, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true, data }, init);
}

export function okWithMeta<T, M>(data: T, meta: M, init?: ResponseInit) {
  return NextResponse.json({ success: true, data, meta }, init);
}

export function fail(
  code: string,
  message: string,
  status = 400,
  details?: unknown,
) {
  return NextResponse.json<ApiErrorBody>(
    { success: false, error: { code, message, details } },
    { status },
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return fail(error.code, error.message, error.status, error.details);
  }

  if (error instanceof ZodError) {
    return fail(
      "VALIDATION_ERROR",
      "Please check the highlighted fields and try again.",
      422,
      error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return fail(
      "VALIDATION_ERROR",
      "Some values are invalid.",
      422,
      Object.values(error.errors).map((item) => item.message),
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    return fail("DUPLICATE", "That value already exists.", 409);
  }

  console.error("[api]", error);
  return fail(
    "INTERNAL_ERROR",
    "Something went wrong. Please try again in a moment.",
    500,
  );
}

export async function parseJson<T>(request: Request, schema: ZodType<T>) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AppError("INVALID_JSON", "The request body is not valid JSON.", 400);
  }
  return schema.parse(body);
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return;
  try {
    if (new URL(origin).host !== host) {
      throw new AppError("INVALID_ORIGIN", "Request origin is not allowed.", 403);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("INVALID_ORIGIN", "Request origin is not allowed.", 403);
  }
}

export function getPagination(searchParams: URLSearchParams) {
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const limitRaw = Number(searchParams.get("limit") || 20) || 20;
  const limit = Math.min(2000, Math.max(1, limitRaw));
  return { page, limit, skip: (page - 1) * limit };
}

export function objectIdOrThrow(value: string, label = "id") {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new AppError("INVALID_ID", `Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(value);
}
