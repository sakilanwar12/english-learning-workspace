import { Types } from "mongoose";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { recordDailyActivity } from "@/lib/stats";
import { sanitizeTiptapContent } from "@/lib/tiptap";
import { slugify } from "@/lib/utils";
import { tiptapContentSchema } from "@/lib/validations/common";
import type { VocabularyInput } from "@/lib/validations/vocabulary";
import { GrammarCategoryModel } from "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import { VocabularyWordModel } from "@/models/VocabularyWord";
import { createVocabularyMany } from "@/services/vocabulary";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError("INVALID_ID", "Invalid content id.", 400);
    }
    await connectDB();

    const content = await LearningContentModel.findOne({
      _id: id,
      status: "published",
    }).lean();
    if (!content) {
      throw new AppError("CONTENT_NOT_FOUND", "Learning content not found.", 404);
    }

    if (content.contentType === "vocabulary") {
      const already = await VocabularyWordModel.exists({
        userId: user.id,
        sourceContentId: content._id,
      });
      if (already) {
        throw new AppError(
          "ALREADY_IMPORTED",
          "This vocabulary set is already in your personal library.",
          409,
        );
      }

      const items = await LearningContentItemModel.find({
        contentId: content._id,
      })
        .sort({ sortOrder: 1 })
        .lean();
      if (!items.length) {
        throw new AppError(
          "EMPTY_CONTENT",
          "This set does not contain any words yet.",
          400,
        );
      }

      const inputs: VocabularyInput[] = items.map((item) => ({
        word: item.word,
        meaning: item.meaning,
        pronunciation: item.pronunciation,
        partOfSpeech: item.partOfSpeech,
        synonyms: item.synonyms,
        antonyms: item.antonyms,
        examples: item.examples,
        personalNote: "",
        tags: Array.from(new Set([...item.tags, ...content.tags])),
        status: "active",
        collectionIds: [],
      }));

      const created = await createVocabularyMany(user.id, inputs, {
        sourceType: "admin_import",
        sourceContentId: content._id,
      });

      return ok({
        type: "vocabulary",
        created: created.length,
        message: `${created.length} words copied to My Vocabulary.`,
      });
    }

    const already = await GrammarNoteModel.exists({
      userId: user.id,
      sourceContentId: content._id,
    });
    if (already) {
      throw new AppError(
        "ALREADY_IMPORTED",
        "This grammar note is already in your notebook.",
        409,
      );
    }

    let category = await GrammarCategoryModel.findOne({
      userId: user.id,
      slug: "others",
    });
    if (!category) {
      category = await GrammarCategoryModel.create({
        userId: user.id,
        name: "Others",
        slug: slugify("Others"),
        isDefault: true,
      });
    }

    const parsedContent = tiptapContentSchema.safeParse(content.content);
    const noteContent = sanitizeTiptapContent(
      parsedContent.success
        ? parsedContent.data
        : { type: "doc", content: [{ type: "paragraph" }] },
    );

    const note = await GrammarNoteModel.create({
      userId: user.id,
      categoryId: category._id,
      title: content.title,
      content: noteContent,
      personalSummary: content.description || "",
      tags: Array.from(new Set([...content.tags, "from-explore"])),
      status: "active",
      sourceType: "admin_import",
      sourceContentId: content._id,
    });
    await recordDailyActivity(user.id, { grammarNotesAdded: 1 });

    return ok({
      type: "grammar",
      created: 1,
      noteId: String(note._id),
      message: "Grammar note copied to your notebook.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
