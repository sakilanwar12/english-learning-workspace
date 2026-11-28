import { Types } from "mongoose";
import { AppError } from "@/lib/api";
import { slugify } from "@/lib/utils";
import { sanitizeTiptapContent } from "@/lib/tiptap";
import { tiptapContentSchema } from "@/lib/validations/common";
import type { adminContentInputSchema } from "@/lib/validations/collections";
import type { z } from "zod";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";

type AdminContentInput = z.infer<typeof adminContentInputSchema>;

async function uniqueSlug(title: string) {
  const base = slugify(title) || "learning-content";
  let candidate = base;
  let suffix = 2;
  while (await LearningContentModel.exists({ slug: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function normalizeGrammarContent(content: unknown) {
  if (!content) return { type: "doc", content: [{ type: "paragraph" }] };
  const parsed = tiptapContentSchema.safeParse(content);
  if (!parsed.success) {
    throw new AppError(
      "INVALID_CONTENT",
      "The grammar editor content is not valid.",
      422,
    );
  }
  return sanitizeTiptapContent(parsed.data);
}

export async function createAdminContent(
  adminId: string,
  input: AdminContentInput,
) {
  const content = await LearningContentModel.create({
    adminId,
    title: input.title,
    slug: await uniqueSlug(input.title),
    description: input.description,
    contentType: input.contentType,
    difficulty: input.difficulty,
    category: input.category,
    tags: input.tags,
    status: input.status,
    content:
      input.contentType === "grammar"
        ? normalizeGrammarContent(input.content)
        : undefined,
    publishedAt: input.status === "published" ? new Date() : undefined,
  });

  if (input.contentType === "vocabulary" && input.items.length) {
    await LearningContentItemModel.insertMany(
      input.items.map((item, index) => ({
        contentId: content._id,
        ...item,
        sortOrder: index,
      })),
      { ordered: true },
    );
  }

  return content;
}

export async function updateAdminContent(
  id: string,
  input: AdminContentInput,
) {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError("INVALID_ID", "Invalid content id.", 400);
  }
  const existing = await LearningContentModel.findById(id);
  if (!existing) {
    throw new AppError("CONTENT_NOT_FOUND", "Learning content not found.", 404);
  }

  existing.title = input.title;
  existing.description = input.description;
  existing.contentType = input.contentType;
  existing.difficulty = input.difficulty;
  existing.category = input.category;
  existing.tags = input.tags;
  existing.status = input.status;
  existing.publishedAt =
    input.status === "published"
      ? existing.publishedAt || new Date()
      : undefined;
  if (input.contentType === "grammar") {
    existing.content = normalizeGrammarContent(input.content);
  } else {
    existing.content = undefined;
  }
  await existing.save();

  if (input.contentType === "vocabulary") {
    await LearningContentItemModel.deleteMany({ contentId: existing._id });
    if (input.items.length) {
      await LearningContentItemModel.insertMany(
        input.items.map((item, index) => ({
          contentId: existing._id,
          ...item,
          sortOrder: index,
        })),
        { ordered: true },
      );
    }
  }

  return existing;
}

export async function deleteAdminContent(id: string) {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError("INVALID_ID", "Invalid content id.", 400);
  }
  const result = await LearningContentModel.deleteOne({ _id: id });
  if (!result.deletedCount) {
    throw new AppError("CONTENT_NOT_FOUND", "Learning content not found.", 404);
  }
  await LearningContentItemModel.deleteMany({ contentId: id });
}
