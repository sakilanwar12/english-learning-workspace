import { Types } from "mongoose";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { slugify } from "@/lib/utils";
import { grammarCategorySchema } from "@/lib/validations/grammar";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    const { name } = await parseJson(request, grammarCategorySchema);
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid category id.", 400);
    }
    await connectDB();
    const slug = slugify(name);
    const duplicate = await GrammarCategoryModel.findOne({
      userId: user.id,
      slug,
      _id: { $ne: id },
    });
    if (duplicate) {
      throw new AppError("CATEGORY_EXISTS", "That category name is already used.", 409);
    }
    const category = await GrammarCategoryModel.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: { name, slug } },
      { new: true },
    );
    if (!category) {
      throw new AppError("CATEGORY_NOT_FOUND", "Category not found.", 404);
    }
    return ok(category);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid category id.", 400);
    }
    await connectDB();
    const notes = await GrammarNoteModel.countDocuments({
      userId: user.id,
      categoryId: id,
    });
    if (notes > 0) {
      throw new AppError(
        "CATEGORY_IN_USE",
        "Move or delete the notes in this category first.",
        409,
      );
    }
    const result = await GrammarCategoryModel.deleteOne({
      _id: id,
      userId: user.id,
    });
    if (!result.deletedCount) {
      throw new AppError("CATEGORY_NOT_FOUND", "Category not found.", 404);
    }
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
