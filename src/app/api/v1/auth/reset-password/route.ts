import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  parseJson,
} from "@/lib/api";
import { clearSession, hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { checkRateLimit, requestKey } from "@/lib/rate-limit";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { UserModel } from "@/models/User";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    checkRateLimit(requestKey(request, "reset-password"), 8, 60 * 60 * 1000);
    const input = await parseJson(request, resetPasswordSchema);
    const tokenHash = createHash("sha256").update(input.token).digest("hex");

    await connectDB();
    const user = await UserModel.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError(
        "INVALID_RESET_TOKEN",
        "This password reset link is invalid or has expired.",
        400,
      );
    }

    user.passwordHash = await hashPassword(input.password);
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    await user.save();
    await UserModel.updateOne(
      { _id: user._id },
      { $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 } },
    );
    await clearSession();

    return NextResponse.json({
      success: true,
      data: { message: "Your password has been updated. You can now sign in." },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
