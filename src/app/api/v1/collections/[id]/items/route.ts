import { NextResponse } from "next/server";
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
import {
  collectionItemInputSchema,
  collectionReorderSchema,
} from "@/lib/validations/collections";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import { GrammarNoteModel } from "@/models/GrammarNote";
import { VocabularyWordModel } from "@/models/VocabularyWord";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid collection id.", 400);
    }
    const input = await parseJson(request, collectionItemInputSchema);
    await connectDB();

    const collection = await CollectionModel.findOne({
      _id: id,
      userId: user.id,
    });
    if (!collection) {
      throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
    }
    if (
      collection.collectionType !== "mixed" &&
      collection.collectionType !== input.itemType
    ) {
      throw new AppError(
        "INVALID_ITEM_TYPE",
        `This ${collection.collectionType} collection cannot hold that item type.`,
        400,
      );
    }

    const exists =
      input.itemType === "vocabulary"
        ? await VocabularyWordModel.exists({
            _id: input.itemId,
            userId: user.id,
            status: "active",
          })
        : await GrammarNoteModel.exists({
            _id: input.itemId,
            userId: user.id,
            status: "active",
          });
    if (!exists) {
      throw new AppError("ITEM_NOT_FOUND", "That item could not be found.", 404);
    }

    const duplicate = await CollectionItemModel.findOne({
      collectionId: id,
      itemType: input.itemType,
      itemId: input.itemId,
    });
    if (duplicate) {
      throw new AppError(
        "ALREADY_IN_COLLECTION",
        "That item is already in this collection.",
        409,
      );
    }

    const last = await CollectionItemModel.findOne({ collectionId: id })
      .sort({ sortOrder: -1 })
      .select("sortOrder")
      .lean();

    const item = await CollectionItemModel.create({
      collectionId: id,
      userId: user.id,
      itemType: input.itemType,
      itemId: input.itemId,
      sortOrder: (last?.sortOrder ?? -1) + 1,
    });

    return NextResponse.json(
      { success: true, data: item },
      { status: 201 },
    );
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
    const { itemIds } = await parseJson(request, collectionReorderSchema);
    await connectDB();
    const collection = await CollectionModel.exists({
      _id: id,
      userId: user.id,
    });
    if (!collection) {
      throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
    }
    await CollectionItemModel.bulkWrite(
      itemIds.map((itemId, index) => ({
        updateOne: {
          filter: { _id: itemId, collectionId: id, userId: user.id },
          update: { $set: { sortOrder: index } },
        },
      })),
      { ordered: false },
    );
    return ok({ reordered: itemIds.length });
  } catch (error) {
    return handleApiError(error);
  }
}
