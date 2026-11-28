import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import {
  clearSession,
  requireApiUser,
  verifyPassword,
} from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { checkRateLimit, requestKey } from "@/lib/rate-limit";
import { deleteAccountSchema } from "@/lib/validations/settings";
import { UserModel } from "@/models/User";
import { deleteUserAccountData } from "@/services/user-data";

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    checkRateLimit(
      `${requestKey(request, "delete-account")}:${session.id}`,
      3,
      60 * 60 * 1000,
    );
    const input = await parseJson(request, deleteAccountSchema);
    await connectDB();

    if (session.role === "admin") {
      throw new AppError(
        "ADMIN_DELETION_BLOCKED",
        "Admin accounts cannot self-delete. Transfer ownership or ask another administrator to remove the account.",
        400,
      );
    }

    const user = await UserModel.findById(session.id).select("+passwordHash");
    if (!user) {
      throw new AppError("USER_NOT_FOUND", "Account not found.", 404);
    }
    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError("INVALID_PASSWORD", "Your password is not correct.", 400);
    }

    await deleteUserAccountData(session.id);
    await clearSession();
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
