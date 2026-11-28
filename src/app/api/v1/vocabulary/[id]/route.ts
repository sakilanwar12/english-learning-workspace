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
import { vocabularyPatchSchema } from "@/lib/validations/vocabulary";
import { CollectionItemModel } from "@/models/CollectionItem";
import { VocabularyWordModel } from "@/models/VocabularyWord";
import {
  deleteVocabulary,
  updateVocabulary,
} from "@/services/vocabulary";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid vocabulary id.", 400);
    }
    await connectDB();
    const word = await VocabularyWordModel.findOne({
      _id: id,
      userId: user.id,
    }).lean();
    if (!word) {
      throw new AppError("VOCABULARY_NOT_FOUND", "That word could not be found.", 404);
    }
    const collectionItems = await CollectionItemModel.find({
      userId: user.id,
      itemType: "vocabulary",
      itemId: id,
    })
      .select("collectionId")
      .lean();
    return ok({
      ...word,
      collectionIds: collectionItems.map((item) => String(item.collectionId)),
    });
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
      throw new AppError("INVALID_ID", "Invalid vocabulary id.", 400);
    }
    const patch = await parseJson(request, vocabularyPatchSchema);
    await connectDB();
    const word = await updateVocabulary(user.id, id, patch);
    return ok(word);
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
      throw new AppError("INVALID_ID", "Invalid vocabulary id.", 400);
    }
    await connectDB();
    await deleteVocabulary(user.id, id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
