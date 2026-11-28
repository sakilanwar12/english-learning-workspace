import { Types } from "mongoose";
import {
  getPagination,
  handleApiError,
  okWithMeta,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { escapeRegex } from "@/lib/utils";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import { SavedContentModel } from "@/models/SavedContent";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = getPagination(searchParams);
    const userId = new Types.ObjectId(user.id);
    const filter: Record<string, unknown> = { status: "published" };

    const search = searchParams.get("search")?.trim().slice(0, 120);
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { tags: regex },
      ];
    }
    const contentType = searchParams.get("contentType");
    if (contentType === "vocabulary" || contentType === "grammar") {
      filter.contentType = contentType;
    }
    const category = searchParams.get("category")?.trim();
    if (category) filter.category = category;
    const difficulty = searchParams.get("difficulty")?.trim();
    if (difficulty && ["beginner", "intermediate", "advanced"].includes(difficulty)) {
      filter.difficulty = difficulty;
    }

    const [contents, total, categories] = await Promise.all([
      LearningContentModel.find(filter)
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      LearningContentModel.countDocuments(filter),
      LearningContentModel.distinct("category", { status: "published" }),
    ]);

    const contentIds = contents.map((content) => content._id);
    const [saved, itemCounts] = await Promise.all([
      SavedContentModel.find({
        userId,
        contentId: { $in: contentIds },
      })
        .select("contentId")
        .lean(),
      LearningContentItemModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { contentId: { $in: contentIds } } },
        { $group: { _id: "$contentId", count: { $sum: 1 } } },
      ]),
    ]);

    const savedSet = new Set(saved.map((entry) => String(entry.contentId)));
    const countMap = new Map(itemCounts.map((entry) => [String(entry._id), entry.count]));

    return okWithMeta(
      contents.map((content) => ({
        ...content,
        saved: savedSet.has(String(content._id)),
        itemCount: countMap.get(String(content._id)) || 0,
      })),
      {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
        categories,
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
