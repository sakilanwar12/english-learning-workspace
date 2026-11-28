import {
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { preferencesSchema } from "@/lib/validations/settings";
import { UserPreferenceModel } from "@/models/UserPreference";

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const preferences = await UserPreferenceModel.findOne({
      userId: user.id,
    }).lean();
    return ok(preferences);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const input = await parseJson(request, preferencesSchema);
    await connectDB();
    const preferences = await UserPreferenceModel.findOneAndUpdate(
      { userId: user.id },
      { $set: input, $setOnInsert: { userId: user.id } },
      { new: true, upsert: true, runValidators: true },
    ).lean();
    return ok(preferences);
  } catch (error) {
    return handleApiError(error);
  }
}
