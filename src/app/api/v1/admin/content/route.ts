import { NextResponse } from "next/server";
import { Types } from "mongoose";
import {
  assertSameOrigin,
  getPagination,
  handleApiError,
  okWithMeta,
  parseJson,
} from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { escapeRegex } from "@/lib/utils";
import { adminContentInputSchema } from "@/lib/validations/collections";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import { createAdminContent } from "@/services/admin-content";

export async function GET(request: Request) {
  try {
    await requireApiAdmin();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = getPagination(searchParams);
    const filter: Record<string, unknown> = {};

    const search = searchParams.get("search")?.trim().slice(0, 120);
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }
    const contentType = searchParams.get("contentType");
    if (contentType === "vocabulary" || contentType === "grammar") {
      filter.contentType = contentType;
    }
    const status = searchParams.get("status");
    if (status === "draft" || status === "published") filter.status = status;

    const [contents, total] = await Promise.all([
      LearningContentModel.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      LearningContentModel.countDocuments(filter),
    ]);

    const counts = await LearningContentItemModel.aggregate<{
      _id: Types.ObjectId;
      count: number;
    }>([
      {
        $match: {
          contentId: { $in: contents.map((content) => content._id) },
        },
      },
      { $group: { _id: "$contentId", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((item) => [String(item._id), item.count]));

    return okWithMeta(
      contents.map((content) => ({
        ...content,
        itemCount: countMap.get(String(content._id)) || 0,
      })),
      { total, page, limit, pages: Math.ceil(total / limit) },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireApiAdmin();
    const input = await parseJson(request, adminContentInputSchema);
    await connectDB();
    const content = await createAdminContent(admin.id, input);
    return NextResponse.json(
      { success: true, data: content },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
