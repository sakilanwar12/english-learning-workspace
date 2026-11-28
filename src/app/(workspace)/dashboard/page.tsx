"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Chip, Spinner } from "@heroui/react";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Brain,
  CalendarDays,
  ChevronRight,
  CirclePlus,
  Compass,
  FileText,
  Flame,
  GraduationCap,
  Import,
  NotebookPen,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import { format } from "date-fns";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/ui/states";
import { VocabularyForm } from "@/components/vocabulary/vocabulary-form";
import { CollectionIcon } from "@/components/collections/collection-icon";
import { useCurrentUser } from "@/components/layout/user-context";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { timeAgo, truncate } from "@/lib/utils";
import type { DashboardData } from "@/types/domain";

export default function DashboardPage() {
  const user = useCurrentUser();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [tab, setTab] = useState<"words" | "grammar" | "saved">("words");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const dashboard = await apiFetch<DashboardData>("/api/v1/dashboard");
      setData(dashboard);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your dashboard could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName = user.name.split(" ")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  if (loading && !data) return <PageSkeleton />;
  if (error && !data) {
    return (
      <ErrorState
        title="Dashboard unavailable"
        description={error}
        action={<Button onPress={load}>Try again</Button>}
      />
    );
  }
  if (!data) return null;

  const totalWords = data.stats.vocabulary;
  const due = data.stats.due;

  return (
    <>
      <PageHeader
        eyebrow={format(new Date(), "EEEE, MMMM d")}
        title={
          <>
            {greeting},{" "}
            <span className="italic text-accent">{firstName}.</span>
          </>
        }
        description="A quiet place for the words and rules you want to keep."
        actions={
          <>
            <Button variant="outline" onPress={() => router.push("/grammar/new")}>
              <NotebookPen className="size-4" /> Grammar note
            </Button>
            <Button onPress={() => setQuickAddOpen(true)}>
              <Plus className="size-4" /> Quick add word
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="My vocabulary"
          value={totalWords}
          hint={
            totalWords === 0
              ? "Start with one word today"
              : "Words in your personal library"
          }
          icon={<BookOpen className="size-4" />}
        />
        <StatCard
          label="Grammar notes"
          value={data.stats.grammar}
          hint="Rules and explanations you saved"
          icon={<NotebookPen className="size-4" />}
        />
        <StatCard
          label="Words to review"
          value={due}
          hint={due ? "Ready in your review queue" : "You are caught up"}
          icon={<Brain className="size-4" />}
          className={due > 0 ? "border-accent/20" : ""}
        />
        <StatCard
          label="Words reviewed"
          value={data.stats.reviewed}
          hint="All-time review responses"
          icon={<GraduationCap className="size-4" />}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <section className="surface-card rounded-2xl">
          <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Recent activity</h2>
              <p className="mt-0.5 text-[11px] text-muted">
                The latest additions to your workspace
              </p>
            </div>
            <div className="inline-flex w-fit rounded-lg border border-border bg-surface-secondary/50 p-0.5">
              {[
                ["words", "Words"],
                ["grammar", "Grammar"],
                ["saved", "Saved"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTab(value as typeof tab)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    tab === value
                      ? "bg-surface text-foreground shadow-sm"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-2 sm:p-3">
            {tab === "words" &&
              (data.recentWords.length ? (
                <div className="divide-y divide-separator">
                  {data.recentWords.map((word) => (
                    <div
                      key={word._id}
                      className="flex items-center gap-3 rounded-lg px-2.5 py-3 transition-colors hover:bg-surface-secondary/50"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-display text-sm text-accent">
                        {word.word.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {word.word}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted">
                          {word.meaning || "No meaning added"}
                        </p>
                      </div>
                      <div className="hidden text-right sm:block">
                        {word.partOfSpeech && (
                          <Chip size="sm" variant="soft" className="mb-1">
                            {word.partOfSpeech}
                          </Chip>
                        )}
                        <p className="text-[10px] text-muted">
                          {timeAgo(word.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<BookOpen className="size-5" />}
                  title="No words yet"
                  description="Save your first word and it will appear here."
                  action={
                    <Button size="sm" onPress={() => setQuickAddOpen(true)}>
                      <Plus className="size-3.5" /> Add a word
                    </Button>
                  }
                  className="border-0 bg-transparent py-8"
                />
              ))}

            {tab === "grammar" &&
              (data.recentNotes.length ? (
                <div className="divide-y divide-separator">
                  {data.recentNotes.map((note) => (
                    <Link
                      key={note._id}
                      href={`/grammar/${note._id}`}
                      className="flex items-center gap-3 rounded-lg px-2.5 py-3 transition-colors hover:bg-surface-secondary/50"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#E7F4EC] text-[#167A55] dark:bg-[#173424] dark:text-[#86efac]">
                        <NotebookPen className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {note.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted">
                          {note.personalSummary || "Grammar note"}
                        </p>
                      </div>
                      <span className="hidden text-[10px] text-muted sm:block">
                        {timeAgo(note.updatedAt)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<NotebookPen className="size-5" />}
                  title="Your notebook is waiting"
                  description="Write down a rule in your own words to remember it better."
                  action={
                    <Button size="sm" onPress={() => router.push("/grammar/new")}>
                      Create a note
                    </Button>
                  }
                  className="border-0 bg-transparent py-8"
                />
              ))}

            {tab === "saved" &&
              (data.recentSaved.length ? (
                <div className="divide-y divide-separator">
                  {data.recentSaved.map((content) => (
                    <Link
                      key={content._id}
                      href={`/explore/${content._id}`}
                      className="flex items-center gap-3 rounded-lg px-2.5 py-3 transition-colors hover:bg-surface-secondary/50"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#92400E] dark:bg-[#38280d] dark:text-[#fcd34d]">
                        <Bookmark className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {content.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {content.category} · {content.contentType}
                        </p>
                      </div>
                      <ChevronRight className="size-4 text-muted" />
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Compass className="size-5" />}
                  title="Nothing saved yet"
                  description="Bookmark useful learning content from Explore."
                  action={
                    <Button size="sm" variant="outline" onPress={() => router.push("/explore")}>
                      Explore library
                    </Button>
                  }
                  className="border-0 bg-transparent py-8"
                />
              ))}
          </div>
        </section>

        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-2xl bg-[#241135] p-5 text-white shadow-sm dark:bg-[#1b1028]">
            <div className="hero-grid-lines pointer-events-none absolute inset-0 opacity-20" />
            <div className="relative">
              <div className="flex items-start justify-between">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white/10">
                  <Target className="size-[18px] text-[#d7c4f8]" />
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.15em] text-[#d7c4f8]">
                  Today&apos;s focus
                </span>
              </div>
              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-white/50">
                Review queue
              </p>
              <div className="mt-1 flex items-end gap-2">
                <span className="font-display text-[3rem] leading-none">
                  {due}
                </span>
                <span className="mb-1 text-xs text-white/60">
                  {due === 1 ? "word due" : "words due"}
                </span>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-white/55">
                Your daily goal is {data.preferences.dailyReviewGoal} reviews.
                A short session is enough to keep the streak alive.
              </p>
              <Button
                className="mt-4 bg-white text-[#3b1758] hover:bg-[#f0e9fa]"
                size="sm"
                onPress={() =>
                  due
                    ? router.push("/revision")
                    : setQuickAddOpen(true)
                }
              >
                {due ? (
                  <>
                    Start review <ArrowRight className="size-3.5" />
                  </>
                ) : (
                  <>
                    <Plus className="size-3.5" /> Add a word
                  </>
                )}
              </Button>
              {data.dueWords.length > 0 && (
                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
                  {data.dueWords.slice(0, 3).map((word) => (
                    <div
                      key={word._id}
                      className="flex items-center justify-between gap-3 text-[11px]"
                    >
                      <span className="truncate font-medium text-white/85">
                        {word.word}
                      </span>
                      <span className="shrink-0 text-white/40">
                        {word.partOfSpeech || "word"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="surface-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Your collections
                </h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  Pick up where you left off
                </p>
              </div>
              <Link
                href="/collections"
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="mt-3 space-y-1">
              {data.collections.length ? (
                data.collections.map((collection) => (
                  <Link
                    key={collection._id}
                    href={`/collections/${collection._id}`}
                    className="flex items-center gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-surface-secondary"
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <CollectionIcon name={collection.icon} className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">
                        {collection.name}
                      </p>
                      <p className="text-[10px] text-muted">
                        {collection.itemCount} item
                        {collection.itemCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <ChevronRight className="size-3.5 text-muted" />
                  </Link>
                ))
              ) : (
                <p className="py-3 text-xs text-muted">
                  No collections yet. Create one to organize your words.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <section className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-accent" /> Suggested for you
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Curated vocabulary and grammar from the Explore library
              </p>
            </div>
            <Link
              href="/explore"
              className="text-[11px] font-semibold text-accent hover:underline"
            >
              Explore
            </Link>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {data.suggested.length ? (
              data.suggested.map((content) => (
                <Link
                  key={content._id}
                  href={`/explore/${content._id}`}
                  className="group rounded-xl border border-border bg-surface-secondary/25 p-3.5 transition-colors hover:border-accent/25 hover:bg-accent-soft/25"
                >
                  <span className="flex size-8 items-center justify-center rounded-lg bg-surface text-accent shadow-sm">
                    {content.contentType === "vocabulary" ? (
                      <BookOpen className="size-4" />
                    ) : (
                      <FileText className="size-4" />
                    )}
                  </span>
                  <p className="mt-2.5 line-clamp-2 text-xs font-semibold leading-5 text-foreground">
                    {content.title}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    {content.category}
                  </p>
                </Link>
              ))
            ) : (
              <p className="col-span-3 py-4 text-xs text-muted">
                New learning content will appear here once it is published.
              </p>
            )}
          </div>
        </section>

        <section className="surface-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground">Quick actions</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Keep the momentum with one small step
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              {
                label: "Add word",
                icon: CirclePlus,
                action: () => setQuickAddOpen(true),
              },
              {
                label: "Import vocabulary",
                icon: Import,
                href: "/vocabulary?import=1",
              },
              {
                label: "Grammar note",
                icon: NotebookPen,
                href: "/grammar/new",
              },
              {
                label: "Start revision",
                icon: GraduationCap,
                href: "/revision",
              },
            ].map((item) =>
              item.href ? (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center gap-2 rounded-xl border border-border px-3 py-3 text-[11px] font-semibold text-foreground transition-colors hover:border-accent/25 hover:bg-accent-soft/30 hover:text-accent"
                >
                  <item.icon className="size-4 text-accent" />
                  {item.label}
                </Link>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="flex items-center gap-2 rounded-xl border border-border px-3 py-3 text-left text-[11px] font-semibold text-foreground transition-colors hover:border-accent/25 hover:bg-accent-soft/30 hover:text-accent"
                >
                  <item.icon className="size-4 text-accent" />
                  {item.label}
                </button>
              ),
            )}
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-surface-secondary/50 px-3 py-2.5">
            <Flame className="size-4 text-warning" />
            <div className="flex-1">
              <p className="text-[10px] text-muted">
                {totalWords === 0
                  ? "Your first word starts the habit."
                  : `${truncate(firstName, 14)}, every review counts.`}
              </p>
            </div>
            <CalendarDays className="size-4 text-muted" />
          </div>
        </section>
      </div>

      {loading && (
        <div className="pointer-events-none fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-[10px] text-muted shadow-sm lg:bottom-6">
          <Spinner size="sm" /> Refreshing
        </div>
      )}

      <VocabularyForm
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        onSaved={load}
      />
    </>
  );
}
