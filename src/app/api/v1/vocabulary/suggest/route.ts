import { Types } from "mongoose";
import { handleApiError, ok } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { escapeRegex, normalizeWord } from "@/lib/utils";
import { VocabularyWordModel } from "@/models/VocabularyWord";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const word = new URL(request.url).searchParams.get("word")?.trim() || "";
    if (!word) return ok([]);
    await connectDB();

    const normalized = normalizeWord(word);
    const regex = new RegExp(`^${escapeRegex(normalized)}`, "i");
    const suggestions = await VocabularyWordModel.find({
      userId: new Types.ObjectId(user.id),
      status: "active",
      $or: [{ normalizedWord: regex }, { normalizedWord: word.toLowerCase() }],
    })
      .select("word meaning partOfSpeech updatedAt")
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean();

    return ok(suggestions);
  } catch (error) {
    return handleApiError(error);
  }
}
