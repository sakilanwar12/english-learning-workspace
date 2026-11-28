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
import { collectionInputSchema } from "@/lib/validations/collections";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import { GrammarNoteModel } from "@/models/GrammarNote";
import { VocabularyWordModel } from "@/models/VocabularyWord";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid collection id.", 400);
    }
    await connectDB();
    const collection = await CollectionModel.findOne({
      _id: id,
      userId: user.id,
    }).lean();
    if (!collection) {
      throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
    }

    const items = await CollectionItemModel.find({
      collectionId: id,
      userId: user.id,
    })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    const vocabIds = items
      .filter((item) => item.itemType === "vocabulary")
      .map((item) => item.itemId);
    const grammarIds = items
      .filter((item) => item.itemType === "grammar")
      .map((item) => item.itemId);

    const [words, notes] = await Promise.all([
      vocabIds.length
        ? VocabularyWordModel.find({ _id: { $in: vocabIds }, userId: user.id })
            .select(
              "word meaning pronunciation partOfSpeech tags personalNote updatedAt",
            )
            .lean()
        : Promise.resolve([]),
      grammarIds.length
        ? GrammarNoteModel.find({ _id: { $in: grammarIds }, userId: user.id })
            .select("title personalSummary tags updatedAt")
            .lean()
        : Promise.resolve([]),
    ]);

    const wordMap = new Map(words.map((word) => [String(word._id), word]));
    const noteMap = new Map(notes.map((note) => [String(note._id), note]));
    const hydrated = items.map((item) => ({
      id: String(item._id),
      itemType: item.itemType,
      itemId: String(item.itemId),
      sortOrder: item.sortOrder,
      data:
        item.itemType === "vocabulary"
          ? wordMap.get(String(item.itemId)) || null
          : noteMap.get(String(item.itemId)) || null,
    }));

    return ok({ collection, items: hydrated });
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
      throw new AppError("INVALID_ID", "Invalid collection id.", 400);
    }
    const input = await parseJson(request, collectionInputSchema);
    await connectDB();
    const collection = await CollectionModel.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: { ...input, visibility: "private" } },
      { new: true, runValidators: true },
    ).lean();
    if (!collection) {
      throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
    }
    return ok(collection);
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
      throw new AppError("INVALID_ID", "Invalid collection id.", 400);
    }
    await connectDB();
    const result = await CollectionModel.deleteOne({
      _id: id,
      userId: user.id,
    });
    if (!result.deletedCount) {
      throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
    }
    await CollectionItemModel.deleteMany({
      collectionId: id,
      userId: user.id,
    });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
