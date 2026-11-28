import { NextResponse } from "next/server";
import { Types } from "mongoose";
import {
  assertSameOrigin,
  getPagination,
  handleApiError,
  okWithMeta,
  parseJson,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { escapeRegex } from "@/lib/utils";
import {
  vocabularyInputSchema,
  type VocabularyInput,
} from "@/lib/validations/vocabulary";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import { VocabularyWordModel } from "@/models/VocabularyWord";
import { createVocabulary } from "@/services/vocabulary";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = getPagination(searchParams);
    const userId = new Types.ObjectId(user.id);

    const filter: Record<string, unknown> = { userId };
    const status = searchParams.get("status");
    if (status && ["active", "archived"].includes(status)) filter.status = status;
    else filter.status = "active";

    const search = searchParams.get("search")?.trim().slice(0, 120);
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { word: regex },
        { meaning: regex },
        { personalNote: regex },
        { tags: regex },
      ];
    }

    const partOfSpeech = searchParams.get("partOfSpeech")?.trim();
    if (partOfSpeech) filter.partOfSpeech = partOfSpeech;

    const tag = searchParams.get("tag")?.trim();
    if (tag) filter.tags = tag;

    const collectionId = searchParams.get("collectionId");
    if (collectionId) {
      if (!Types.ObjectId.isValid(collectionId)) {
        return okWithMeta([], { total: 0, page, limit, pages: 0 });
      }
      const collection = await CollectionModel.findOne({
        _id: collectionId,
        userId,
      })
        .select("_id")
        .lean();
      if (!collection) {
        return okWithMeta([], { total: 0, page, limit, pages: 0 });
      }
      const items = await CollectionItemModel.find({
        collectionId,
        userId,
        itemType: "vocabulary",
      })
        .select("itemId")
        .lean();
      filter._id = { $in: items.map((item) => item.itemId) };
    }

    const idsParam = searchParams.get("ids");
    if (idsParam) {
      filter._id = {
        $in: idsParam
          .split(",")
          .filter((id) => Types.ObjectId.isValid(id))
          .slice(0, 2000),
      };
    }

    const sortByRaw = searchParams.get("sortBy");
    const sortKey =
      sortByRaw && ["word", "createdAt", "updatedAt"].includes(sortByRaw)
        ? sortByRaw
        : "updatedAt";
    const order = searchParams.get("order") === "asc" ? 1 : -1;

    const [words, total] = await Promise.all([
      VocabularyWordModel.find(filter)
        .sort({ [sortKey]: order })
        .skip(skip)
        .limit(limit)
        .lean(),
      VocabularyWordModel.countDocuments(filter),
    ]);

    return okWithMeta(words, {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const input = await parseJson(request, vocabularyInputSchema);
    await connectDB();
    const word = await createVocabulary(user.id, input as VocabularyInput, {
      sourceType: "manual",
    });
    return NextResponse.json(
      { success: true, data: word },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
