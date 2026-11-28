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
import { sanitizeTiptapContent } from "@/lib/tiptap";
import { grammarNotePatchSchema } from "@/lib/validations/grammar";
import { CollectionItemModel } from "@/models/CollectionItem";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid note id.", 400);
    }
    await connectDB();
    const note = await GrammarNoteModel.findOne({
      _id: id,
      userId: user.id,
    })
      .populate("categoryId", "name slug")
      .lean();
    if (!note) {
      throw new AppError("NOTE_NOT_FOUND", "That grammar note could not be found.", 404);
    }
    return ok(note);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid note id.", 400);
    }
    const patch = await parseJson(request, grammarNotePatchSchema);
    await connectDB();

    if (patch.categoryId) {
      const category = await GrammarCategoryModel.findOne({
        _id: patch.categoryId,
        userId: user.id,
      });
      if (!category) {
        throw new AppError("CATEGORY_NOT_FOUND", "Choose a valid category.", 404);
      }
    }

    const safePatch = {
      ...patch,
      ...(patch.content
        ? { content: sanitizeTiptapContent(patch.content) }
        : {}),
    };

    const note = await GrammarNoteModel.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: safePatch },
      { new: true, runValidators: true },
    )
      .populate("categoryId", "name slug")
      .lean();

    if (!note) {
      throw new AppError("NOTE_NOT_FOUND", "That grammar note could not be found.", 404);
    }
    return ok(note);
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
      throw new AppError("INVALID_ID", "Invalid note id.", 400);
    }
    await connectDB();
    const result = await GrammarNoteModel.deleteOne({
      _id: id,
      userId: user.id,
    });
    if (!result.deletedCount) {
      throw new AppError("NOTE_NOT_FOUND", "That grammar note could not be found.", 404);
    }
    await CollectionItemModel.deleteMany({
      userId: user.id,
      itemType: "grammar",
      itemId: id,
    });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
