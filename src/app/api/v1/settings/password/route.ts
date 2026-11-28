import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import {
  createSession,
  hashPassword,
  requireApiUser,
  verifyPassword,
} from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { checkRateLimit, requestKey } from "@/lib/rate-limit";
import { changePasswordSchema } from "@/lib/validations/settings";
import { UserModel } from "@/models/User";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    checkRateLimit(
      `${requestKey(request, "change-password")}:${session.id}`,
      5,
      15 * 60 * 1000,
    );
    const input = await parseJson(request, changePasswordSchema);
    await connectDB();

    const user = await UserModel.findById(session.id).select("+passwordHash");
    if (!user) {
      throw new AppError("USER_NOT_FOUND", "Account not found.", 404);
    }
    const valid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError(
        "INVALID_PASSWORD",
        "Your current password is not correct.",
        400,
      );
    }

    user.passwordHash = await hashPassword(input.newPassword);
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    await user.save();
    await createSession(user, false);

    return ok({ message: "Password updated." });
  } catch (error) {
    return handleApiError(error);
  }
}
