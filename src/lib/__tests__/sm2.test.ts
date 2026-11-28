import { describe, expect, it } from "vitest";
import { addDays } from "date-fns";
import { scheduleNextReview } from "@/lib/sm2";

const now = new Date("2026-01-15T12:00:00.000Z");

describe("scheduleNextReview", () => {
  it("starts a new word with Good at one day", () => {
    const result = scheduleNextReview(null, "good", now);
    expect(result.intervalDays).toBe(1);
    expect(result.repetitions).toBe(1);
    expect(result.reviewState).toBe("learning");
    expect(result.nextReviewAt).toEqual(addDays(now, 1));
    expect(result.easeFactor).toBe(2.5);
  });

  it("follows the 1 → 6 day sequence for consecutive Good ratings", () => {
    const first = scheduleNextReview(null, "good", now);
    const second = scheduleNextReview(first, "good", now);
    const third = scheduleNextReview(second, "good", now);

    expect(first.intervalDays).toBe(1);
    expect(second.intervalDays).toBe(6);
    expect(third.intervalDays).toBe(15); // 6 × 2.5
    expect(third.reviewState).toBe("review");
  });

  it("resets repetitions and interval on Again", () => {
    const mature = {
      intervalDays: 30,
      easeFactor: 2.8,
      repetitions: 6,
      reviewState: "review" as const,
    };
    const result = scheduleNextReview(mature, "again", now);

    expect(result.intervalDays).toBe(1);
    expect(result.repetitions).toBe(0);
    expect(result.reviewState).toBe("learning");
    expect(result.easeFactor).toBe(2.6);
  });

  it("grows Hard slowly and lowers ease", () => {
    const mature = {
      intervalDays: 10,
      easeFactor: 2.5,
      repetitions: 3,
      reviewState: "review" as const,
    };
    const result = scheduleNextReview(mature, "hard", now);

    expect(result.intervalDays).toBe(12);
    expect(result.easeFactor).toBe(2.35);
    expect(result.repetitions).toBe(4);
  });

  it("gives Easy a bonus and raises ease", () => {
    const mature = {
      intervalDays: 10,
      easeFactor: 2.5,
      repetitions: 3,
      reviewState: "review" as const,
    };
    const result = scheduleNextReview(mature, "easy", now);

    expect(result.intervalDays).toBe(33); // round(10 × 2.5 × 1.3)
    expect(result.easeFactor).toBe(2.65);
  });

  it("uses a 3 then 7 day ramp for new Easy cards", () => {
    const first = scheduleNextReview(null, "easy", now);
    const second = scheduleNextReview(first, "easy", now);

    expect(first.intervalDays).toBe(3);
    expect(second.intervalDays).toBe(7);
  });

  it("never lets ease fall below 1.3 or above 5", () => {
    const low = scheduleNextReview(
      { intervalDays: 1, easeFactor: 1.3, repetitions: 1, reviewState: "learning" },
      "again",
      now,
    );
    expect(low.easeFactor).toBe(1.3);

    const high = scheduleNextReview(
      { intervalDays: 10, easeFactor: 5, repetitions: 5, reviewState: "review" },
      "easy",
      now,
    );
    expect(high.easeFactor).toBe(5);
  });

  it("keeps the interval at least one day", () => {
    const result = scheduleNextReview(
      { intervalDays: 0, easeFactor: 1.3, repetitions: 2, reviewState: "review" },
      "good",
      now,
    );
    expect(result.intervalDays).toBeGreaterThanOrEqual(1);
  });
});
