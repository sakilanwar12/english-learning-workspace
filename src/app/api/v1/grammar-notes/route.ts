import { NextResponse } from "next/server";
import { Types } from "mongoose";
import {
  AppError,
  assertSameOrigin,
  getPagination,
  handleApiError,
  okWithMeta,
  parseJson,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { recordDailyActivity } from "@/lib/stats";
import { sanitizeTiptapContent } from "@/lib/tiptap";
import { escapeRegex } from "@/lib/utils";
import {
  grammarNoteInputSchema,
  type GrammarNoteInput,
} from "@/lib/validations/grammar";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = getPagination(searchParams);
    const userId = new Types.ObjectId(user.id);
    const filter: Record<string, unknown> = { userId, status: "active" };

    const search = searchParams.get("search")?.trim().slice(0, 120);
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: regex }, { personalSummary: regex }, { tags: regex }];
    }

    const categoryId = searchParams.get("categoryId");
    if (categoryId && Types.ObjectId.isValid(categoryId)) {
      filter.categoryId = new Types.ObjectId(categoryId);
    }
    const tag = searchParams.get("tag")?.trim();
    if (tag) filter.tags = tag;

    const [notes, total] = await Promise.all([
      GrammarNoteModel.find(filter)
        .populate("categoryId", "name slug")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      GrammarNoteModel.countDocuments(filter),
    ]);

    return okWithMeta(notes, {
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
    const input = await parseJson(request, grammarNoteInputSchema);
    await connectDB();

    const category = await GrammarCategoryModel.findOne({
      _id: input.categoryId,
      userId: user.id,
    });
    if (!category) {
      throw new AppError("CATEGORY_NOT_FOUND", "Choose a valid category.", 404);
    }

    const note = await GrammarNoteModel.create({
      ...(input as GrammarNoteInput),
      content: sanitizeTiptapContent(input.content),
      userId: user.id,
      sourceType: "manual",
    });
    await recordDailyActivity(user.id, { grammarNotesAdded: 1 });
    const populated = await GrammarNoteModel.findById(note._id)
      .populate("categoryId", "name slug")
      .lean();

    return NextResponse.json(
      { success: true, data: populated },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
