import { handleApiError, ok } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { UserPreferenceModel } from "@/models/UserPreference";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return ok({ user: null, preferences: null });
    }

    await connectDB();
    const preferences = await UserPreferenceModel.findOne({
      userId: user.id,
    }).lean();

    return ok({ user, preferences });
  } catch (error) {
    return handleApiError(error);
  }
}
