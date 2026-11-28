import { format } from "date-fns";
import { Types } from "mongoose";
import { UserDailyStatsModel } from "@/models/UserDailyStats";

type Increment = {
  wordsAdded?: number;
  grammarNotesAdded?: number;
  reviewsCompleted?: number;
  correctReviews?: number;
};

export function todayKey(date = new Date()) {
  return format(date, "yyyy-MM-dd");
}

export async function recordDailyActivity(userId: string, increments: Increment) {
  const dateKey = todayKey();
  await UserDailyStatsModel.updateOne(
    { userId: new Types.ObjectId(userId), dateKey },
    {
      $inc: {
        wordsAdded: increments.wordsAdded ?? 0,
        grammarNotesAdded: increments.grammarNotesAdded ?? 0,
        reviewsCompleted: increments.reviewsCompleted ?? 0,
        correctReviews: increments.correctReviews ?? 0,
      },
      $setOnInsert: { userId: new Types.ObjectId(userId), dateKey },
    },
    { upsert: true },
  );
}

export function calculateStreak(dateKeys: string[], today = new Date()) {
  const set = new Set(dateKeys);
  let streak = 0;
  const cursor = new Date(today);

  if (!set.has(format(cursor, "yyyy-MM-dd"))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (set.has(format(cursor, "yyyy-MM-dd"))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
