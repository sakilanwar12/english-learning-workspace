"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Chip,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock3,
  Eye,
  GraduationCap,
  History,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { formatDate } from "@/lib/utils";
import type {
  ReviewHistory,
  ReviewHistoryRecord,
  RevisionCard,
  RevisionData,
} from "@/types/domain";

type Rating = "again" | "hard" | "good" | "easy";

const ratingMeta: Array<{
  value: Rating;
  label: string;
  hint: string;
  className: string;
  key: string;
}> = [
  {
    value: "again",
    label: "Again",
    hint: "No recall",
    className:
      "border-danger/25 bg-danger-soft text-danger hover:bg-danger/15",
    key: "1",
  },
  {
    value: "hard",
    label: "Hard",
    hint: "With effort",
    className:
      "border-warning/25 bg-warning-soft text-warning-soft-foreground hover:bg-warning/15",
    key: "2",
  },
  {
    value: "good",
    label: "Good",
    hint: "Remembered",
    className:
      "border-accent/25 bg-accent-soft text-accent hover:bg-accent/15",
    key: "3",
  },
  {
    value: "easy",
    label: "Easy",
    hint: "Instant",
    className:
      "border-success/25 bg-success-soft text-success-soft-foreground hover:bg-success/15",
    key: "4",
  },
];

export default function RevisionPage() {
  const [data, setData] = useState<RevisionData | null>(null);
  const [history, setHistory] = useState<ReviewHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"study" | "history">("study");
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionRatings, setSessionRatings] = useState<Record<Rating, number>>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });
  const [lastSchedule, setLastSchedule] = useState<{
    intervalDays: number;
    rating: Rating;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [due, historyData] = await Promise.all([
        apiFetch<RevisionData>("/api/v1/revision/due"),
        apiFetch<ReviewHistory>("/api/v1/revision/history"),
      ]);
      setData(due);
      setHistory(historyData);
      setIndex(0);
      setRevealed(false);
      setLastSchedule(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your review session could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const card: RevisionCard | undefined = data?.cards[index];
  const done = !!data && index >= data.cards.length;
  const sessionTotal =
    Object.values(sessionRatings).reduce((sum, value) => sum + value, 0);

  const submitRating = useCallback(
    async (rating: Rating) => {
      if (!card || submitting) return;
      setSubmitting(true);
      try {
        const result = await apiFetch<{
          nextReviewAt: string;
          intervalDays: number;
        }>("/api/v1/revision/submit", {
          method: "POST",
          body: JSON.stringify({
            vocabularyWordId: card.word.id,
            rating,
          }),
        });
        setSessionRatings((current) => ({
          ...current,
          [rating]: current[rating] + 1,
        }));
        setLastSchedule({ intervalDays: result.intervalDays, rating });
        setRevealed(false);
        setIndex((value) => value + 1);
        setData((current) =>
          current
            ? {
                ...current,
                meta: {
                  ...current.meta,
                  dueTotal: Math.max(0, current.meta.dueTotal - 1),
                  reviewedToday: current.meta.reviewedToday + 1,
                },
              }
            : current,
        );
      } catch (err) {
        toast.danger("Could not save this review", {
          description:
            err instanceof ApiClientError ? err.message : "Please try again.",
        });
      } finally {
        setSubmitting(false);
      }
    },
    [card, submitting],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (tab !== "study" || !card) return;
      if (event.code === "Space") {
        event.preventDefault();
        setRevealed(true);
        return;
      }
      if (!revealed) return;
      const found = ratingMeta.find((item) => item.key === event.key);
      if (found) {
        event.preventDefault();
        void submitRating(found.value);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tab, card, revealed, submitRating]);

  if (loading) return <PageSkeleton />;
  if (error || !data) {
    return (
      <EmptyState
        title="Revision unavailable"
        description={error || "Please try again."}
        action={<Button onPress={load}>Try again</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Remember it"
        title="Revision"
        description="Short, focused recall sessions. Rate honestly — the schedule adapts to what you actually know."
        actions={
          <Link
            href="/vocabulary"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent"
          >
            <Brain className="size-3.5" /> My vocabulary
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Due now"
          value={data.meta.dueTotal}
          hint="Words waiting for recall"
          icon={<Clock3 className="size-4" />}
        />
        <StatCard
          label="Reviewed today"
          value={data.meta.reviewedToday}
          hint={`Daily goal ${data.meta.dailyReviewGoal}`}
          icon={<CheckCircle2 className="size-4" />}
        />
        <StatCard
          label="Session"
          value={sessionTotal}
          hint="Reviews in this sitting"
          icon={<Sparkles className="size-4" />}
        />
        <StatCard
          label="All-time accuracy"
          value={`${history?.summary.accuracy ?? 0}%`}
          hint={`${history?.summary.correct ?? 0} of ${history?.summary.total ?? 0} responses`}
          icon={<Target className="size-4" />}
        />
      </div>

      <div className="mt-5 flex w-fit rounded-lg border border-border bg-surface p-0.5">
        <button
          type="button"
          onClick={() => setTab("study")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
            tab === "study" ? "bg-surface-secondary text-foreground shadow-sm" : "text-muted"
          }`}
        >
          <GraduationCap className="size-3.5" /> Review session
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
            tab === "history" ? "bg-surface-secondary text-foreground shadow-sm" : "text-muted"
          }`}
        >
          <History className="size-3.5" /> History
        </button>
      </div>

      {tab === "study" ? (
        <div className="mt-4">
          {data.cards.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="size-5" />}
              title="Nothing is due right now"
              description="You are caught up. New words will appear here when their review date arrives."
              action={
                <Link href="/vocabulary">
                  <Button variant="outline">
                    Browse my vocabulary <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
              }
            />
          ) : done ? (
            <SessionComplete
              ratings={sessionRatings}
              total={sessionTotal}
              dueRemaining={data.meta.dueTotal}
              onReviewMore={async () => {
                await load();
              }}
            />
          ) : card ? (
            <div className="mx-auto max-w-3xl">
              <div className="mb-3 flex items-center justify-between text-[10px] text-muted">
                <span>
                  Card {index + 1} of {data.cards.length} in this batch
                </span>
                <span>{data.meta.dueTotal} currently due</span>
              </div>
              <div className="mb-2 h-1 overflow-hidden rounded-full bg-surface-secondary">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{
                    width: `${(index / data.cards.length) * 100}%`,
                  }}
                />
              </div>

              <div className="surface-card relative overflow-hidden rounded-3xl">
                <div className="hero-grid-lines pointer-events-none absolute inset-0 opacity-[0.13]" />
                <div className="relative px-6 pb-6 pt-8 text-center sm:px-12 sm:pb-8 sm:pt-10">
                  <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-muted">
                    Do you remember this word?
                  </p>
                  <h1 className="mt-4 font-display text-[3.4rem] leading-none tracking-[-0.03em] text-foreground sm:text-[4.6rem]">
                    {card.word.word}
                  </h1>
                  {card.word.pronunciation && (
                    <p className="mt-2 text-xs text-muted">
                      {card.word.pronunciation}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-center gap-2">
                    {card.word.partOfSpeech && (
                      <Chip size="sm" variant="soft" color="accent">
                        {card.word.partOfSpeech}
                      </Chip>
                    )}
                    <Chip size="sm" variant="soft">
                      {card.repetitions === 0
                        ? "New"
                        : `${card.repetitions} review${card.repetitions === 1 ? "" : "s"}`}
                    </Chip>
                  </div>
                </div>

                <div className="relative border-t border-border bg-surface-secondary/30 px-6 py-5 sm:px-12 sm:py-6">
                  {!revealed ? (
                    <div className="text-center">
                      <p className="mx-auto max-w-md text-xs leading-5 text-muted">
                        Say the meaning out loud, picture an example, then reveal
                        the answer. Honest recall is what makes this work.
                      </p>
                      <Button
                        className="mt-4"
                        size="lg"
                        onPress={() => setRevealed(true)}
                      >
                        <Eye className="size-4" /> Reveal meaning
                        <span className="ml-1 rounded border border-accent-foreground/25 px-1.5 py-0.5 text-[9px] opacity-70">
                          Space
                        </span>
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-accent">
                        Meaning
                      </p>
                      <p className="mt-1.5 text-[15px] leading-7 text-foreground">
                        {card.word.meaning || "No meaning was saved for this word."}
                      </p>

                      {card.word.examples.length > 0 && (
                        <div className="mt-4 space-y-1 border-l-2 border-accent/20 pl-3">
                          {card.word.examples.slice(0, 2).map((example, exampleIndex) => (
                            <p
                              key={exampleIndex}
                              className="text-[11px] italic leading-5 text-muted"
                            >
                              {example}
                            </p>
                          ))}
                        </div>
                      )}

                      {card.word.personalNote && (
                        <div className="mt-4 rounded-lg bg-surface px-3 py-2.5">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-muted">
                            Your note
                          </p>
                          <p className="mt-1 text-[11px] leading-5 text-muted">
                            {card.word.personalNote}
                          </p>
                        </div>
                      )}

                      {(card.word.synonyms.length > 0 ||
                        card.word.tags.length > 0) && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {card.word.synonyms.map((synonym) => (
                            <span
                              key={synonym}
                              className="rounded-full bg-surface px-2 py-0.5 text-[9px] text-muted"
                            >
                              ≈ {synonym}
                            </span>
                          ))}
                          {card.word.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-border px-2 py-0.5 text-[9px] text-muted"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-5">
                        <p className="mb-2 text-center text-[10px] text-muted">
                          How well did you remember it?
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {ratingMeta.map((rating) => (
                            <button
                              key={rating.value}
                              type="button"
                              disabled={submitting}
                              onClick={() => submitRating(rating.value)}
                              className={`rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-50 ${rating.className}`}
                            >
                              <span className="flex items-center justify-between text-[11px] font-bold">
                                {rating.label}
                                <span className="text-[9px] opacity-50">
                                  {rating.key}
                                </span>
                              </span>
                              <span className="mt-0.5 block text-[9px] opacity-70">
                                {rating.hint}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {submitting && (
                        <p className="mt-2 flex items-center justify-center gap-1.5 text-[10px] text-muted">
                          <Spinner size="sm" /> Saving review...
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {lastSchedule && (
                <p className="mt-2 text-center text-[10px] text-muted">
                  Last word scheduled again in {lastSchedule.intervalDays} day
                  {lastSchedule.intervalDays === 1 ? "" : "s"}.
                </p>
              )}
            </div>
          ) : null}
        </div>
      ) : (
        <HistoryPanel history={history} />
      )}
    </>
  );
}

function SessionComplete({
  ratings,
  total,
  dueRemaining,
  onReviewMore,
}: {
  ratings: Record<Rating, number>;
  total: number;
  dueRemaining: number;
  onReviewMore: () => Promise<void>;
}) {
  return (
    <div className="surface-card mx-auto max-w-2xl rounded-3xl p-8 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success-soft text-success">
        <CheckCircle2 className="size-7" />
      </span>
      <h2 className="mt-4 font-display text-[2.4rem] leading-none text-foreground">
        Session complete.
      </h2>
      <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-muted">
        You reviewed {total} word{total === 1 ? "" : "s"}. The next dates have
        been calculated from your recall ratings.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ratingMeta.map((rating) => (
          <div
            key={rating.value}
            className="rounded-xl border border-border bg-surface-secondary/30 p-3"
          >
            <p className="text-lg font-semibold text-foreground">
              {ratings[rating.value]}
            </p>
            <p className="mt-0.5 text-[9px] uppercase tracking-wider text-muted">
              {rating.label}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {dueRemaining > 0 ? (
          <Button onPress={onReviewMore}>
            <RotateCcw className="size-4" /> Review more ({dueRemaining})
          </Button>
        ) : (
          <Link href="/vocabulary">
            <Button variant="outline">Back to vocabulary</Button>
          </Link>
        )}
        <Link href="/progress">
          <Button variant="outline">See my progress</Button>
        </Link>
      </div>
    </div>
  );
}

function HistoryPanel({ history }: { history: ReviewHistory | null }) {
  if (!history) {
    return (
      <div className="mt-4 flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  return (
    <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_280px]">
      <div className="surface-card overflow-hidden rounded-2xl">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">Review history</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Your last {history.records.length} recall responses
          </p>
        </div>
        {history.records.length === 0 ? (
          <EmptyState
            title="No reviews yet"
            description="Complete a review session and it will be logged here."
            className="border-0 bg-transparent py-12"
          />
        ) : (
          <div className="divide-y divide-separator">
            {history.records.map((record) => {
              const word =
                typeof record.vocabularyWordId === "string"
                  ? null
                  : record.vocabularyWordId;
              return (
                <HistoryRow key={record._id} record={record} word={word} />
              );
            })}
          </div>
        )}
      </div>
      <aside className="space-y-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Recall accuracy
          </p>
          <p className="mt-2 font-display text-[2.6rem] leading-none text-foreground">
            {history.summary.accuracy}%
          </p>
          <p className="mt-1 text-[10px] text-muted">
            Good + Easy responses across all reviews
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-secondary">
            <div
              className="h-full rounded-full bg-success"
              style={{ width: `${history.summary.accuracy}%` }}
            />
          </div>
          <p className="mt-2 text-[10px] text-muted">
            {history.summary.correct} of {history.summary.total} reviews
          </p>
        </div>
        <div className="rounded-xl border border-accent/15 bg-accent-soft/40 p-4">
          <p className="text-[11px] font-semibold text-foreground">
            How scheduling works
          </p>
          <p className="mt-1 text-[10px] leading-5 text-muted">
            Again resets the interval. Hard grows slowly. Good follows the
            classic 1 → 6 → interval × ease pattern. Easy gives you a little
            more time.
          </p>
        </div>
      </aside>
    </div>
  );
}

function HistoryRow({
  record,
  word,
}: {
  record: ReviewHistoryRecord;
  word: { _id: string; word: string; meaning: string } | null;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-[9px] font-bold uppercase ${
          record.rating === "again"
            ? "bg-danger-soft text-danger"
            : record.rating === "hard"
              ? "bg-warning-soft text-warning-soft-foreground"
              : record.rating === "good"
                ? "bg-accent-soft text-accent"
                : "bg-success-soft text-success"
        }`}
      >
        {record.rating.slice(0, 2)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-foreground">
          {word?.word || "Deleted word"}
        </p>
        <p className="truncate text-[10px] text-muted">
          {word?.meaning || "No longer in your library"}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[10px] text-muted">
          {formatDate(record.reviewedAt, "MMM d, h:mm a")}
        </p>
        <p className="text-[9px] text-muted/70">
          {record.nextInterval} day interval
        </p>
      </div>
    </div>
  );
}
