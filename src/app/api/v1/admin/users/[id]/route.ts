import { Types } from "mongoose";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { userRoleSchema } from "@/lib/validations/admin";
import { UserModel } from "@/models/User";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const admin = await requireApiAdmin();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid user id.", 400);
    }
    const input = await parseJson(request, userRoleSchema);
    await connectDB();

    const target = await UserModel.findById(id);
    if (!target) {
      throw new AppError("USER_NOT_FOUND", "User not found.", 404);
    }

    if (String(target._id) === admin.id) {
      if (input.role === "user") {
        throw new AppError(
          "SELF_DEMOTION",
          "You cannot remove your own admin role.",
          400,
        );
      }
      if (input.status === "disabled") {
        throw new AppError(
          "SELF_DISABLE",
          "You cannot disable your own account.",
          400,
        );
      }
    }

    const removingAdmin =
      target.role === "admin" &&
      (input.role === "user" || input.status === "disabled");
    if (removingAdmin) {
      const adminCount = await UserModel.countDocuments({
        role: "admin",
        status: "active",
      });
      if (adminCount <= 1) {
        throw new AppError(
          "LAST_ADMIN",
          "At least one active administrator must remain.",
          400,
        );
      }
    }

    target.role = input.role;
    if (input.status) target.status = input.status;
    await target.save();

    return ok({
      id: String(target._id),
      name: target.name,
      email: target.email,
      role: target.role,
      status: target.status,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
