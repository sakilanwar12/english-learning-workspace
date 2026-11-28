import { NextResponse } from "next/server";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  parseJson,
} from "@/lib/api";
import { createSession, toSessionUser, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import {
  checkRateLimit,
  clearRateLimit,
  requestKey,
} from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";
import { UserModel } from "@/models/User";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const input = await parseJson(request, loginSchema);
    const key = `${requestKey(request, "login")}:${input.email}`;
    checkRateLimit(key, 8, 15 * 60 * 1000);

    await connectDB();
    const user = await UserModel.findOne({ email: input.email }).select(
      "+passwordHash",
    );

    if (!user) {
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    if (user.status !== "active") {
      throw new AppError(
        "ACCOUNT_DISABLED",
        "This account is disabled. Please contact an administrator.",
        403,
      );
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    clearRateLimit(key);
    await createSession(user, input.remember);

    return NextResponse.json({
      success: true,
      data: { user: toSessionUser(user) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
