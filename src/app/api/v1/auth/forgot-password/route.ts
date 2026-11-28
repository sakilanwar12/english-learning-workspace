import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import {
  assertSameOrigin,
  handleApiError,
  parseJson,
} from "@/lib/api";
import { connectDB } from "@/lib/mongodb";
import { checkRateLimit, requestKey } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { UserModel } from "@/models/User";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    checkRateLimit(requestKey(request, "forgot-password"), 5, 60 * 60 * 1000);
    const { email } = await parseJson(request, forgotPasswordSchema);

    await connectDB();
    const user = await UserModel.findOne({ email, status: "active" });
    let devResetToken: string | undefined;

    if (user) {
      const token = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      user.resetTokenHash = tokenHash;
      user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      // Email delivery is intentionally provider-agnostic in this MVP. When an
      // email provider is configured, send the reset link here instead. The
      // development flag is never honored in production.
      if (
        process.env.NODE_ENV !== "production" &&
        process.env.AUTH_DEV_RESET_TOKEN === "true"
      ) {
        devResetToken = token;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        message:
          "If an account exists for that email, a password reset link has been prepared.",
        ...(devResetToken ? { devResetToken } : {}),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
