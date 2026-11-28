import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { bulkActionSchema, bulkVocabularySchema } from "@/lib/validations/vocabulary";
import { VocabularyWordModel } from "@/models/VocabularyWord";
import {
  assignWordsToCollection,
  createVocabularyMany,
  deleteVocabularyMany,
} from "@/services/vocabulary";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const url = new URL(request.url);
    const mode = url.searchParams.get("mode");

    if (mode === "create") {
      const input = await parseJson(request, bulkVocabularySchema);
      await connectDB();
      const words = await createVocabularyMany(user.id, input.words);
      return ok({ created: words.length, words });
    }

    const input = await parseJson(request, bulkActionSchema);
    await connectDB();

    if (input.action === "delete") {
      const count = await deleteVocabularyMany(user.id, input.ids);
      return ok({ affected: count });
    }

    if (input.action === "archive") {
      const result = await VocabularyWordModel.updateMany(
        { _id: { $in: input.ids }, userId: user.id },
        { $set: { status: "archived" } },
      );
      return ok({ affected: result.modifiedCount });
    }

    if (!input.collectionId) {
      throw new AppError(
        "COLLECTION_REQUIRED",
        "Choose a collection to assign these words to.",
        400,
      );
    }

    const affected = await assignWordsToCollection(
      user.id,
      input.collectionId,
      input.ids,
    );
    return ok({ affected });
  } catch (error) {
    return handleApiError(error);
  }
}
