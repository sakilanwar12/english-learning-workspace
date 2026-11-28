import { Types } from "mongoose";
import { AppError, handleApiError, ok } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import { SavedContentModel } from "@/models/SavedContent";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid content id.", 400);
    }
    await connectDB();
    const content = await LearningContentModel.findOne({
      _id: id,
      status: "published",
    }).lean();
    if (!content) {
      throw new AppError("CONTENT_NOT_FOUND", "Learning content not found.", 404);
    }

    const [items, saved] = await Promise.all([
      content.contentType === "vocabulary"
        ? LearningContentItemModel.find({ contentId: id })
            .sort({ sortOrder: 1, createdAt: 1 })
            .lean()
        : Promise.resolve([]),
      SavedContentModel.exists({ userId: user.id, contentId: id }),
    ]);

    return ok({ ...content, items, saved: !!saved });
  } catch (error) {
    return handleApiError(error);
  }
}
