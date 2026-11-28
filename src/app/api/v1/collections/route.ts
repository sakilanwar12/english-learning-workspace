import { NextResponse } from "next/server";
import { Types } from "mongoose";
import {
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

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const userId = new Types.ObjectId(user.id);
    const [collections, counts] = await Promise.all([
      CollectionModel.find({ userId }).sort({ updatedAt: -1 }).lean(),
      CollectionItemModel.aggregate<{
        _id: { collectionId: Types.ObjectId; itemType: string };
        count: number;
      }>([
        { $match: { userId } },
        {
          $group: {
            _id: { collectionId: "$collectionId", itemType: "$itemType" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const map = new Map<
      string,
      { total: number; vocabulary: number; grammar: number }
    >();
    for (const item of counts) {
      const key = String(item._id.collectionId);
      const current = map.get(key) || { total: 0, vocabulary: 0, grammar: 0 };
      current.total += item.count;
      if (item._id.itemType === "vocabulary") current.vocabulary += item.count;
      if (item._id.itemType === "grammar") current.grammar += item.count;
      map.set(key, current);
    }

    return ok(
      collections.map((collection) => ({
        ...collection,
        itemCount: map.get(String(collection._id))?.total || 0,
        vocabularyCount: map.get(String(collection._id))?.vocabulary || 0,
        grammarCount: map.get(String(collection._id))?.grammar || 0,
      })),
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const input = await parseJson(request, collectionInputSchema);
    await connectDB();
    const collection = await CollectionModel.create({
      ...input,
      userId: user.id,
      visibility: "private",
    });
    return NextResponse.json(
      { success: true, data: { ...collection.toObject(), itemCount: 0 } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
