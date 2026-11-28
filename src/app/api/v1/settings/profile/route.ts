import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiUser, toSessionUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { profileSchema } from "@/lib/validations/settings";
import { UserModel } from "@/models/User";

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    const input = await parseJson(request, profileSchema);
    await connectDB();

    const duplicate = await UserModel.findOne({
      email: input.email,
      _id: { $ne: session.id },
    });
    if (duplicate) {
      throw new AppError("EMAIL_IN_USE", "That email is already in use.", 409);
    }

    const user = await UserModel.findByIdAndUpdate(
      session.id,
      {
        $set: {
          name: input.name,
          email: input.email,
          avatar: input.avatar || "",
        },
      },
      { new: true, runValidators: true },
    );
    if (!user) {
      throw new AppError("USER_NOT_FOUND", "Account not found.", 404);
    }

    return ok({ user: toSessionUser(user) });
  } catch (error) {
    return handleApiError(error);
  }
}
