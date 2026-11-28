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
import { scheduleNextReview } from "@/lib/sm2";
import { recordDailyActivity } from "@/lib/stats";
import { reviewSubmitSchema } from "@/lib/validations/revision";
import { ReviewRecordModel } from "@/models/ReviewRecord";
import { ReviewScheduleModel } from "@/models/ReviewSchedule";
import { VocabularyWordModel } from "@/models/VocabularyWord";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const input = await parseJson(request, reviewSubmitSchema);
    await connectDB();
    const userId = new Types.ObjectId(user.id);

    const word = await VocabularyWordModel.findOne({
      _id: input.vocabularyWordId,
      userId,
      status: "active",
    });
    if (!word) {
      throw new AppError(
        "VOCABULARY_NOT_FOUND",
        "This word is no longer available for review.",
        404,
      );
    }

    const existing = await ReviewScheduleModel.findOne({
      userId,
      vocabularyWordId: word._id,
    }).lean();
    const next = scheduleNextReview(
      existing
        ? {
            intervalDays: existing.intervalDays,
            easeFactor: existing.easeFactor,
            repetitions: existing.repetitions,
            reviewState: existing.reviewState,
          }
        : null,
      input.rating,
    );

    const schedule = await ReviewScheduleModel.findOneAndUpdate(
      { userId, vocabularyWordId: word._id },
      {
        $set: {
          nextReviewAt: next.nextReviewAt,
          intervalDays: next.intervalDays,
          easeFactor: next.easeFactor,
          repetitions: next.repetitions,
          reviewState: next.reviewState,
          lastReviewedAt: new Date(),
        },
        $setOnInsert: {
          userId,
          vocabularyWordId: word._id,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    await Promise.all([
      ReviewRecordModel.create({
        userId,
        vocabularyWordId: word._id,
        rating: input.rating,
        reviewedAt: new Date(),
        previousInterval: existing?.intervalDays ?? 0,
        nextInterval: next.intervalDays,
      }),
      recordDailyActivity(user.id, {
        reviewsCompleted: 1,
        correctReviews: input.rating === "good" || input.rating === "easy" ? 1 : 0,
      }),
    ]);

    return ok({
      nextReviewAt: schedule.nextReviewAt,
      intervalDays: schedule.intervalDays,
      easeFactor: schedule.easeFactor,
      repetitions: schedule.repetitions,
      rating: input.rating,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
