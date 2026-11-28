import { Types } from "mongoose";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";

type RouteContext = {
  params: Promise<{ id: string; itemId: string }>;
};

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id, itemId } = await context.params;
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(itemId)) {
      throw new AppError("INVALID_ID", "Invalid collection item.", 400);
    }
    await connectDB();
    const collection = await CollectionModel.exists({
      _id: id,
      userId: user.id,
    });
    if (!collection) {
      throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
    }
    const result = await CollectionItemModel.deleteOne({
      _id: itemId,
      collectionId: id,
      userId: user.id,
    });
    if (!result.deletedCount) {
      throw new AppError("ITEM_NOT_FOUND", "Collection item not found.", 404);
    }
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
