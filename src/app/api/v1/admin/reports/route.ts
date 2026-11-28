import { subDays } from "date-fns";
import { handleApiError, ok } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { LearningContentItemModel } from "@/models/LearningContentItem";
import { LearningContentModel } from "@/models/LearningContent";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { SavedContentModel } from "@/models/SavedContent";
import { UserDailyStatsModel } from "@/models/UserDailyStats";
import { UserModel } from "@/models/User";
import { VocabularyWordModel } from "@/models/VocabularyWord";

export async function GET() {
  try {
    await requireApiAdmin();
    await connectDB();
    const start = subDays(new Date(), 13);

    const [
      users,
      personalWords,
      grammarNotes,
      reviews,
      saved,
      contentByCategory,
      contentByDifficulty,
      topSaved,
      daily,
      userGrowth,
    ] = await Promise.all([
      UserModel.countDocuments({}),
      VocabularyWordModel.countDocuments({}),
      (await import("@/models/GrammarNote")).GrammarNoteModel.countDocuments({}),
      ReviewRecordModel.countDocuments({}),
      SavedContentModel.countDocuments({}),
      LearningContentModel.aggregate<{
        _id: string;
        total: number;
        published: number;
      }>([
        {
          $group: {
            _id: "$category",
            total: { $sum: 1 },
            published: {
              $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1 } },
      ]),
      LearningContentModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$difficulty", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      SavedContentModel.aggregate<{
        _id: string;
        saves: number;
        content: Array<{ title: string; category: string }>;
      }>([
        { $group: { _id: "$contentId", saves: { $sum: 1 } } },
        { $sort: { saves: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: "learningcontents",
            localField: "_id",
            foreignField: "_id",
            as: "content",
          },
        },
      ]),
      UserDailyStatsModel.aggregate<{
        _id: string;
        reviews: number;
        words: number;
        grammar: number;
      }>([
        { $match: { dateKey: { $gte: start.toISOString().slice(0, 10) } } },
        {
          $group: {
            _id: "$dateKey",
            reviews: { $sum: "$reviewsCompleted" },
            words: { $sum: "$wordsAdded" },
            grammar: { $sum: "$grammarNotesAdded" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      UserModel.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: start } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const vocabularyItems = await LearningContentItemModel.countDocuments({});
    const contentTotal = await LearningContentModel.countDocuments({});

    return ok({
      totals: {
        users,
        personalWords,
        grammarNotes,
        reviews,
        saved,
        vocabularyItems,
        contentTotal,
      },
      contentByCategory,
      contentByDifficulty,
      topSaved,
      daily,
      userGrowth,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
