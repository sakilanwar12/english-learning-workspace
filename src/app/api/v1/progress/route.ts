import { Types } from "mongoose";
import {
  differenceInCalendarDays,
  endOfDay,
  format,
  startOfDay,
  subDays,
} from "date-fns";
import { handleApiError, ok } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { calculateStreak, todayKey } from "@/lib/stats";
import { GrammarNoteModel } from "@/models/GrammarNote";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { ReviewScheduleModel } from "@/models/ReviewSchedule";
import { UserDailyStatsModel } from "@/models/UserDailyStats";
import { UserPreferenceModel } from "@/models/UserPreference";
import { VocabularyWordModel } from "@/models/VocabularyWord";

export async function GET() {
  try {
    const user = await requireApiUser();
    await connectDB();
    const userId = new Types.ObjectId(user.id);
    const now = new Date();
    const last35Start = startOfDay(subDays(now, 34));

    const [
      vocabularyTotal,
      grammarTotal,
      reviewTotal,
      dueTotal,
      correctReviews,
      todayReviews,
      dailyStats,
      preferences,
    ] = await Promise.all([
      VocabularyWordModel.countDocuments({ userId, status: "active" }),
      GrammarNoteModel.countDocuments({ userId, status: "active" }),
      ReviewRecordModel.countDocuments({ userId }),
      ReviewScheduleModel.countDocuments({
        userId,
        nextReviewAt: { $lte: endOfDay(now) },
      }),
      ReviewRecordModel.countDocuments({
        userId,
        rating: { $in: ["good", "easy"] },
      }),
      ReviewRecordModel.countDocuments({
        userId,
        reviewedAt: {
          $gte: startOfDay(now),
          $lte: endOfDay(now),
        },
      }),
      UserDailyStatsModel.find({
        userId,
        dateKey: { $gte: format(last35Start, "yyyy-MM-dd") },
      })
        .sort({ dateKey: 1 })
        .lean(),
      UserPreferenceModel.findOne({ userId }).lean(),
    ]);

    const statsByDate = new Map(dailyStats.map((stat) => [stat.dateKey, stat]));
    const weekly = Array.from({ length: 7 }).map((_, index) => {
      const day = subDays(now, 6 - index);
      const dateKey = format(day, "yyyy-MM-dd");
      const stat = statsByDate.get(dateKey);
      const words = stat?.wordsAdded ?? 0;
      const grammar = stat?.grammarNotesAdded ?? 0;
      const reviews = stat?.reviewsCompleted ?? 0;
      return {
        dateKey,
        label: format(day, "EEE"),
        fullLabel: format(day, "MMM d"),
        words,
        grammar,
        reviews,
        total: words + grammar + reviews,
        isToday: dateKey === todayKey(now),
      };
    });

    const activeDateKeys = dailyStats
      .filter(
        (stat) =>
          stat.wordsAdded + stat.grammarNotesAdded + stat.reviewsCompleted > 0,
      )
      .map((stat) => stat.dateKey);
    const activeSet = new Set(activeDateKeys);
    const sortedDays = Array.from(activeSet).sort();
    let bestStreak = 0;
    let running = 1;
    for (let index = 1; index < sortedDays.length; index += 1) {
      const prev = new Date(`${sortedDays[index - 1]}T12:00:00`);
      const current = new Date(`${sortedDays[index]}T12:00:00`);
      if (differenceInCalendarDays(current, prev) === 1) {
        running += 1;
      } else {
        running = 1;
      }
      bestStreak = Math.max(bestStreak, running);
    }
    bestStreak = Math.max(bestStreak, sortedDays.length ? 1 : 0);

    const last30 = Array.from({ length: 30 }).map((_, index) => {
      const day = subDays(now, 29 - index);
      const dateKey = format(day, "yyyy-MM-dd");
      const stat = statsByDate.get(dateKey);
      return {
        dateKey,
        label: format(day, "MMM d"),
        words: stat?.wordsAdded ?? 0,
        grammar: stat?.grammarNotesAdded ?? 0,
        reviews: stat?.reviewsCompleted ?? 0,
      };
    });

    return ok({
      totals: {
        vocabulary: vocabularyTotal,
        grammar: grammarTotal,
        reviewed: reviewTotal,
        due: dueTotal,
        reviewedToday: todayReviews,
      },
      accuracy:
        reviewTotal > 0 ? Math.round((correctReviews / reviewTotal) * 100) : 0,
      dailyReviewGoal: preferences?.dailyReviewGoal ?? 10,
      streak: calculateStreak(activeDateKeys, now),
      bestStreak,
      weekly,
      last30,
      weeklyActivity: weekly.reduce((sum, day) => sum + day.total, 0),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
