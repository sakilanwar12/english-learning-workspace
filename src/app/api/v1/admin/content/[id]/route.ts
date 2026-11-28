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
import { adminContentInputSchema } from "@/lib/validations/collections";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import {
  deleteAdminContent,
  updateAdminContent,
} from "@/services/admin-content";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  try {
    await requireApiAdmin();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid content id.", 400);
    }
    await connectDB();
    const content = await LearningContentModel.findById(id).lean();
    if (!content) {
      throw new AppError("CONTENT_NOT_FOUND", "Learning content not found.", 404);
    }
    const items =
      content.contentType === "vocabulary"
        ? await LearningContentItemModel.find({ contentId: id })
            .sort({ sortOrder: 1 })
            .lean()
        : [];
    return ok({ ...content, items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    await requireApiAdmin();
    const { id } = await context.params;
    const input = await parseJson(request, adminContentInputSchema);
    await connectDB();
    const content = await updateAdminContent(id, input);
    return ok(content);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    await requireApiAdmin();
    const { id } = await context.params;
    await connectDB();
    await deleteAdminContent(id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
