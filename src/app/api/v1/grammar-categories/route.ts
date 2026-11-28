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
import { slugify } from "@/lib/utils";
import { grammarCategorySchema } from "@/lib/validations/grammar";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const userId = new Types.ObjectId(user.id);
    const [categories, counts] = await Promise.all([
      GrammarCategoryModel.find({ userId }).sort({ isDefault: -1, name: 1 }).lean(),
      GrammarNoteModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { userId, status: "active" } },
        { $group: { _id: "$categoryId", count: { $sum: 1 } } },
      ]),
    ]);
    const countMap = new Map(counts.map((item) => [String(item._id), item.count]));
    return ok(
      categories.map((category) => ({
        ...category,
        noteCount: countMap.get(String(category._id)) || 0,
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
    const { name } = await parseJson(request, grammarCategorySchema);
    await connectDB();

    const slug = slugify(name);
    const existing = await GrammarCategoryModel.findOne({
      userId: user.id,
      slug,
    });
    if (existing) {
      throw new AppError(
        "CATEGORY_EXISTS",
        "A category with that name already exists.",
        409,
      );
    }

    const category = await GrammarCategoryModel.create({
      userId: user.id,
      name,
      slug,
      isDefault: false,
    });
    return NextResponse.json(
      { success: true, data: { ...category.toObject(), noteCount: 0 } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
