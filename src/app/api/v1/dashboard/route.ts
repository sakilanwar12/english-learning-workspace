import { Types } from "mongoose";
import { endOfDay } from "date-fns";
import { handleApiError, ok } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import "@/models/GrammarCategory";
import { GrammarNoteModel } from "@/models/GrammarNote";
import { LearningContentModel } from "@/models/LearningContent";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { ReviewScheduleModel } from "@/models/ReviewSchedule";
import { SavedContentModel } from "@/models/SavedContent";
import { UserPreferenceModel } from "@/models/UserPreference";
import { VocabularyWordModel } from "@/models/VocabularyWord";

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const userId = new Types.ObjectId(user.id);
    const now = new Date();

    const [
      vocabularyCount,
      grammarCount,
      dueCount,
      reviewedCount,
      recentWords,
      recentNotes,
      savedDocs,
      dueSchedules,
      recentCollections,
      preferences,
    ] = await Promise.all([
      VocabularyWordModel.countDocuments({ userId, status: "active" }),
      GrammarNoteModel.countDocuments({ userId, status: "active" }),
      ReviewScheduleModel.countDocuments({
        userId,
        nextReviewAt: { $lte: endOfDay(now) },
      }),
      ReviewRecordModel.countDocuments({ userId }),
      VocabularyWordModel.find({ userId, status: "active" })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("word meaning partOfSpeech createdAt")
        .lean(),
      GrammarNoteModel.find({ userId, status: "active" })
        .sort({ updatedAt: -1 })
        .limit(5)
        .select("title personalSummary updatedAt categoryId")
        .populate("categoryId", "name")
        .lean(),
      SavedContentModel.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("contentId", "title slug contentType category description")
        .lean(),
      ReviewScheduleModel.find({
        userId,
        nextReviewAt: { $lte: endOfDay(now) },
      })
        .sort({ nextReviewAt: 1 })
        .limit(5)
        .lean(),
      CollectionModel.find({ userId }).sort({ updatedAt: -1 }).limit(4).lean(),
      UserPreferenceModel.findOne({ userId }).lean(),
    ]);

    const dueWordIds = dueSchedules.map((schedule) => schedule.vocabularyWordId);
    const dueWords = dueWordIds.length
      ? await VocabularyWordModel.find({
          _id: { $in: dueWordIds },
          userId,
          status: "active",
        })
          .select("word meaning pronunciation partOfSpeech")
          .lean()
      : [];

    const savedContentItems = savedDocs
      .map((saved) => saved.contentId)
      .filter((content) => content && typeof content === "object");

    const savedIds = await SavedContentModel.find({ userId })
      .select("contentId")
      .lean();
    const suggested = await LearningContentModel.find({
      status: "published",
      _id: { $nin: savedIds.map((saved) => saved.contentId) },
    })
      .sort({ publishedAt: -1 })
      .limit(3)
      .select("title slug contentType category difficulty description publishedAt")
      .lean();

    const collectionCounts = await Promise.all(
      recentCollections.map((collection) =>
        CollectionItemModel.countDocuments({ collectionId: collection._id }),
      ),
    );

    return ok({
      stats: {
        vocabulary: vocabularyCount,
        grammar: grammarCount,
        due: dueCount,
        reviewed: reviewedCount,
      },
      recentWords,
      recentNotes,
      recentSaved: savedContentItems,
      dueWords,
      collections: recentCollections.map((collection, index) => ({
        ...collection,
        itemCount: collectionCounts[index],
      })),
      suggested,
      preferences: {
        dailyReviewGoal: preferences?.dailyReviewGoal ?? 10,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
