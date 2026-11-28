import { Types } from "mongoose";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { LearningContentModel } from "@/models/LearningContent";
import { SavedContentModel } from "@/models/SavedContent";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid content id.", 400);
    }
    await connectDB();
    const content = await LearningContentModel.exists({
      _id: id,
      status: "published",
    });
    if (!content) {
      throw new AppError("CONTENT_NOT_FOUND", "Learning content not found.", 404);
    }

    const existing = await SavedContentModel.findOne({
      userId: user.id,
      contentId: id,
    });
    if (existing) {
      await SavedContentModel.deleteOne({ _id: existing._id });
      return ok({ saved: false });
    }

    await SavedContentModel.create({ userId: user.id, contentId: id });
    return ok({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
