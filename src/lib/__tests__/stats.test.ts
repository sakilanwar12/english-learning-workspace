import { describe, expect, it } from "vitest";
import { calculateStreak } from "@/lib/stats";

describe("calculateStreak", () => {
  const today = new Date("2026-02-10T10:00:00.000Z");

  it("counts today and consecutive previous days", () => {
    expect(
      calculateStreak(["2026-02-10", "2026-02-09", "2026-02-08"], today),
    ).toBe(3);
  });

  it("still counts a streak when today has no activity yet", () => {
    expect(
      calculateStreak(["2026-02-09", "2026-02-08", "2026-02-07"], today),
    ).toBe(3);
  });

  it("stops at the first missing day", () => {
    expect(
      calculateStreak(["2026-02-09", "2026-02-07", "2026-02-06"], today),
    ).toBe(1);
  });

  it("returns zero when the last activity is older than yesterday", () => {
    expect(calculateStreak(["2026-02-07"], today)).toBe(0);
  });

  it("ignores duplicate date keys", () => {
    expect(
      calculateStreak(
        ["2026-02-10", "2026-02-10", "2026-02-09", "2026-02-09"],
        today,
      ),
    ).toBe(2);
  });

  it("returns zero for no activity", () => {
    expect(calculateStreak([], today)).toBe(0);
  });
});
