import { addDays } from "date-fns";

export type ReviewRating = "again" | "hard" | "good" | "easy";

export type ReviewState = {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  reviewState: "new" | "learning" | "review";
};

export type ScheduledReview = ReviewState & {
  nextReviewAt: Date;
};

const ratingQuality: Record<ReviewRating, number> = {
  again: 0,
  hard: 3,
  good: 4,
  easy: 5,
};

/**
 * A deliberately small SM-2-inspired scheduler.
 *
 * Again resets the sequence. Hard grows slowly and lowers ease. Good follows
 * the classic 1 day → 6 days → interval × ease sequence. Easy adds a small
 * bonus and raises ease for future reviews.
 */
export function scheduleNextReview(
  current: Partial<ReviewState> | null | undefined,
  rating: ReviewRating,
  now = new Date(),
): ScheduledReview {
  const intervalDays = Math.max(0, current?.intervalDays ?? 0);
  const easeFactor = clamp(current?.easeFactor ?? 2.5, 1.3, 5);
  const repetitions = Math.max(0, current?.repetitions ?? 0);
  const quality = ratingQuality[rating];

  let nextInterval = 1;
  let nextEase = easeFactor;
  let nextRepetitions = repetitions;
  let nextState: ReviewState["reviewState"] = "learning";

  if (quality < 3) {
    nextInterval = 1;
    nextEase = clamp(easeFactor - 0.2, 1.3, 5);
    nextRepetitions = 0;
    nextState = "learning";
  } else if (rating === "hard") {
    nextRepetitions = repetitions + 1;
    nextInterval =
      intervalDays <= 0
        ? 1
        : Math.max(1, Math.ceil(intervalDays * 1.2));
    nextEase = clamp(easeFactor - 0.15, 1.3, 5);
    nextState = nextRepetitions >= 2 ? "review" : "learning";
  } else if (rating === "good") {
    nextRepetitions = repetitions + 1;
    if (repetitions === 0) nextInterval = 1;
    else if (repetitions === 1) nextInterval = 6;
    else nextInterval = Math.max(1, Math.round(intervalDays * easeFactor));
    nextState = nextRepetitions >= 2 ? "review" : "learning";
  } else {
    nextRepetitions = repetitions + 1;
    if (repetitions === 0) nextInterval = 3;
    else if (repetitions === 1) nextInterval = 7;
    else
      nextInterval = Math.max(
        1,
        Math.round(intervalDays * easeFactor * 1.3),
      );
    nextEase = clamp(easeFactor + 0.15, 1.3, 5);
    nextState = "review";
  }

  return {
    intervalDays: nextInterval,
    easeFactor: Number(nextEase.toFixed(2)),
    repetitions: nextRepetitions,
    reviewState: nextState,
    nextReviewAt: addDays(now, nextInterval),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
