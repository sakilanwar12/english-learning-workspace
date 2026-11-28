import { Types } from "mongoose";
import { endOfDay, startOfDay } from "date-fns";
import { handleApiError, ok } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { ReviewScheduleModel } from "@/models/ReviewSchedule";
import { UserPreferenceModel } from "@/models/UserPreference";
import { VocabularyWordModel } from "@/models/VocabularyWord";

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const userId = new Types.ObjectId(user.id);
    const now = new Date();

    const [schedules, dueTotal, reviewedToday, preferences] = await Promise.all([
      ReviewScheduleModel.find({
        userId,
        nextReviewAt: { $lte: endOfDay(now) },
      })
        .sort({ nextReviewAt: 1 })
        .limit(30)
        .lean(),
      ReviewScheduleModel.countDocuments({
        userId,
        nextReviewAt: { $lte: endOfDay(now) },
      }),
      ReviewRecordModel.countDocuments({
        userId,
        reviewedAt: { $gte: startOfDay(now), $lte: endOfDay(now) },
      }),
      UserPreferenceModel.findOne({ userId }).lean(),
    ]);

    const wordIds = schedules.map((schedule) => schedule.vocabularyWordId);
    const words = wordIds.length
      ? await VocabularyWordModel.find({
          _id: { $in: wordIds },
          userId,
          status: "active",
        }).lean()
      : [];
    const wordMap = new Map(words.map((word) => [String(word._id), word]));
    const orphanIds = schedules
      .filter((schedule) => !wordMap.has(String(schedule.vocabularyWordId)))
      .map((schedule) => schedule._id);

    if (orphanIds.length) {
      await ReviewScheduleModel.deleteMany({ _id: { $in: orphanIds }, userId });
    }

    const cards = schedules
      .filter((schedule) => wordMap.has(String(schedule.vocabularyWordId)))
      .map((schedule) => {
        const word = wordMap.get(String(schedule.vocabularyWordId))!;
        return {
          scheduleId: String(schedule._id),
          nextReviewAt: schedule.nextReviewAt,
          intervalDays: schedule.intervalDays,
          easeFactor: schedule.easeFactor,
          repetitions: schedule.repetitions,
          reviewState: schedule.reviewState,
          word: {
            id: String(word._id),
            word: word.word,
            meaning: word.meaning,
            pronunciation: word.pronunciation,
            partOfSpeech: word.partOfSpeech,
            examples: word.examples,
            synonyms: word.synonyms,
            antonyms: word.antonyms,
            personalNote: word.personalNote,
            tags: word.tags,
          },
        };
      });

    return ok({
      cards,
      meta: {
        dueTotal,
        reviewedToday,
        dailyReviewGoal: preferences?.dailyReviewGoal ?? 10,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
