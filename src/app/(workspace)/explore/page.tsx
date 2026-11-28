"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Chip,
  Input,
  Spinner,
  toast,
} from "@heroui/react";
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Search,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SelectField } from "@/components/ui/select-field";
import { EmptyState, InlineError } from "@/components/ui/states";
import { apiFetch, apiFetchWithMeta, ApiClientError } from "@/lib/client-api";
import { DIFFICULTIES } from "@/lib/constants";
import type {
  LearningContentSummary,
  PaginationMeta,
} from "@/types/domain";

type ContentType = "all" | "vocabulary" | "grammar";

type ContentMeta = PaginationMeta & { categories: string[] };

export default function ExplorePage() {
  const [contents, setContents] = useState<LearningContentSummary[]>([]);
  const [meta, setMeta] = useState<ContentMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [type, setType] = useState<ContentType>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);
  const [savingId, setSavingId] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "12" });
    if (type !== "all") params.set("contentType", type);
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (difficulty) params.set("difficulty", difficulty);
    try {
      const result = await apiFetchWithMeta<LearningContentSummary[], ContentMeta>(
        `/api/v1/learning-contents?${params.toString()}`,
      );
      setContents(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Explore content could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [type, search, category, difficulty, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleSave(content: LearningContentSummary) {
    setSavingId(content._id);
    try {
      const result = await apiFetch<{ saved: boolean }>(
        `/api/v1/learning-contents/${content._id}/save`,
        { method: "POST" },
      );
      setContents((current) =>
        current.map((item) =>
          item._id === content._id ? { ...item, saved: result.saved } : item,
        ),
      );
      toast.success(result.saved ? "Saved to your library" : "Removed from saved");
    } catch (err) {
      toast.danger("Could not update saved content", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setSavingId("");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Learning library"
        title="Explore"
        description="Curated vocabulary sets and grammar guides you can bookmark or copy into your own workspace."
        actions={
          <Link
            href="/collections"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent"
          >
            <Bookmark className="size-3.5" /> My collections
          </Link>
        }
      />

      <section className="relative mb-5 overflow-hidden rounded-2xl border border-border bg-surface p-5 sm:p-7">
        <div className="hero-grid-lines pointer-events-none absolute inset-0 opacity-[0.22]" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent">
              <Sparkles className="size-3" /> Thoughtfully collected
            </span>
            <h2 className="mt-3 font-display text-[2rem] leading-[1.05] text-foreground">
              Learn something worth keeping today.
            </h2>
            <p className="mt-2 text-xs leading-5 text-muted">
              Save a bookmark to keep the original in your library, or copy it to
              make it completely your own.
            </p>
          </div>
          <div className="hidden size-24 shrink-0 items-center justify-center rounded-full border border-accent/15 bg-accent-soft/60 text-accent sm:flex">
            <Compass className="size-9" strokeWidth={1.5} />
          </div>
        </div>
      </section>

      <div className="mb-4 space-y-3 rounded-2xl border border-border bg-surface p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="inline-flex w-fit rounded-lg border border-border bg-surface-secondary/50 p-0.5">
            {[
              ["all", "All"],
              ["vocabulary", "Vocabulary"],
              ["grammar", "Grammar"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setType(value as ContentType);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  type === value
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              aria-label="Search learning content"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search sets, topics, tags..."
              className="w-full pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <div className="sm:w-[170px]">
              <SelectField
                value={category || null}
                onChange={(value) => {
                  setCategory(value === "all" ? "" : value);
                  setPage(1);
                }}
                placeholder="All categories"
                options={[
                  { value: "all", label: "All categories" },
                  ...(meta?.categories || []).map((name) => ({
                    value: name,
                    label: name,
                  })),
                ]}
              />
            </div>
            <div className="sm:w-[145px]">
              <SelectField
                value={difficulty || null}
                onChange={(value) => {
                  setDifficulty(value === "all" ? "" : value);
                  setPage(1);
                }}
                placeholder="Difficulty"
                options={[
                  { value: "all", label: "Any level" },
                  ...DIFFICULTIES.map((value) => ({
                    value,
                    label: value.charAt(0).toUpperCase() + value.slice(1),
                  })),
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {error && <InlineError message={error} />}

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner />
        </div>
      ) : contents.length === 0 ? (
        <EmptyState
          icon={<Compass className="size-5" />}
          title="Nothing published here yet"
          description={
            search || category || difficulty
              ? "Try clearing a filter or searching for another topic."
              : "The admin has not published learning content for this tab yet."
          }
          action={
            search || category || difficulty ? (
              <Button
                variant="outline"
                onPress={() => {
                  setSearchInput("");
                  setSearch("");
                  setCategory("");
                  setDifficulty("");
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {contents.map((content) => (
              <article
                key={content._id}
                className="group surface-card flex flex-col rounded-2xl p-4 transition-colors hover:border-accent/25"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex size-9 items-center justify-center rounded-xl ${
                      content.contentType === "vocabulary"
                        ? "bg-accent-soft text-accent"
                        : "bg-[#E7F4EC] text-[#167A55] dark:bg-[#173424] dark:text-[#86efac]"
                    }`}
                  >
                    {content.contentType === "vocabulary" ? (
                      <BookOpen className="size-[18px]" />
                    ) : (
                      <FileText className="size-[18px]" />
                    )}
                  </span>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label={content.saved ? "Remove bookmark" : "Save to library"}
                    isDisabled={savingId === content._id}
                    onPress={() => toggleSave(content)}
                  >
                    {savingId === content._id ? (
                      <Spinner size="sm" />
                    ) : content.saved ? (
                      <BookmarkCheck className="size-4 text-accent" />
                    ) : (
                      <Bookmark className="size-4" />
                    )}
                  </Button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-accent">
                    {content.category}
                  </span>
                  <span className="text-[9px] text-muted">·</span>
                  <span className="text-[9px] capitalize text-muted">
                    {content.difficulty}
                  </span>
                </div>

                <Link href={`/explore/${content._id}`} className="mt-1.5 block">
                  <h2 className="line-clamp-2 text-[15px] font-semibold leading-6 text-foreground group-hover:text-accent">
                    {content.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 min-h-[40px] text-[11px] leading-5 text-muted">
                    {content.description || "Open to read this learning content."}
                  </p>
                </Link>

                <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                  <div className="flex flex-wrap gap-1">
                    {content.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-surface-secondary px-2 py-0.5 text-[9px] text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <Chip size="sm" variant="soft" color={content.saved ? "accent" : "default"}>
                    {content.contentType === "vocabulary"
                      ? `${content.itemCount ?? 0} words`
                      : "Guide"}
                  </Chip>
                </div>
              </article>
            ))}
          </div>

          {meta && meta.pages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-2">
              <Button
                isIconOnly
                variant="outline"
                size="sm"
                aria-label="Previous page"
                isDisabled={page <= 1}
                onPress={() => setPage((value) => value - 1)}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <span className="text-[11px] text-muted">
                {meta.page} / {meta.pages}
              </span>
              <Button
                isIconOnly
                variant="outline"
                size="sm"
                aria-label="Next page"
                isDisabled={page >= meta.pages}
                onPress={() => setPage((value) => value + 1)}
              >
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
