"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Chip,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  FileText,
  Info,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { GrammarContent } from "@/components/grammar/grammar-content";
import { EmptyState, InlineError, PageSkeleton } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import type { LearningContentDetail } from "@/types/domain";

export default function ContentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [content, setContent] = useState<LearningContentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setContent(await apiFetch<LearningContentDetail>(`/api/v1/learning-contents/${id}`));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "This learning content could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleSave() {
    if (!content) return;
    setSaving(true);
    try {
      const result = await apiFetch<{ saved: boolean }>(
        `/api/v1/learning-contents/${id}/save`,
        { method: "POST" },
      );
      setContent({ ...content, saved: result.saved });
      toast.success(result.saved ? "Saved to your library" : "Bookmark removed");
    } catch (err) {
      toast.danger("Could not update bookmark", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function copyToLibrary() {
    if (!content) return;
    setCopying(true);
    try {
      const result = await apiFetch<{ message: string }>(
        `/api/v1/learning-contents/${id}/import`,
        { method: "POST" },
      );
      setCopied(true);
      toast.success("Copied to your workspace", {
        description: result.message,
      });
    } catch (err) {
      toast.danger("Could not copy content", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setCopying(false);
    }
  }

  if (loading) return <PageSkeleton />;
  if (error || !content) {
    return (
      <EmptyState
        title="Content unavailable"
        description={error || "This content is not published."}
        action={
          <Button variant="outline" onPress={() => router.push("/explore")}>
            Back to Explore
          </Button>
        }
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={content.category}
        title={content.title}
        description={content.description}
        actions={
          <>
            <Link
              href="/explore"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent"
            >
              <ArrowLeft className="size-3.5" /> Explore
            </Link>
            <Button variant="outline" onPress={toggleSave} isDisabled={saving}>
              {saving ? (
                <Spinner size="sm" />
              ) : content.saved ? (
                <>
                  <BookmarkCheck className="size-4 text-accent" /> Saved
                </>
              ) : (
                <>
                  <Bookmark className="size-4" /> Save to library
                </>
              )}
            </Button>
            <Button onPress={copyToLibrary} isDisabled={copying || copied}>
              {copying ? (
                <Spinner size="sm" color="current" />
              ) : copied ? (
                <>
                  <Check className="size-4" /> Copied
                </>
              ) : (
                <>
                  <Copy className="size-4" />{" "}
                  {content.contentType === "vocabulary"
                    ? "Copy words"
                    : "Copy to notebook"}
                </>
              )}
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip size="sm" variant="soft" color="accent">
          {content.contentType === "vocabulary" ? (
            <BookOpen className="size-3" />
          ) : (
            <FileText className="size-3" />
          )}
          {content.contentType === "vocabulary"
            ? `${content.items.length} words`
            : "Grammar guide"}
        </Chip>
        <Chip size="sm" variant="soft">
          {content.difficulty}
        </Chip>
        {content.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-surface-secondary px-2 py-0.5 text-[9px] text-muted"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-accent/15 bg-accent-soft/40 px-4 py-3">
        <Info className="mt-0.5 size-4 shrink-0 text-accent" />
        <div>
          <p className="text-[11px] font-semibold text-foreground">
            Save keeps the original. Copy makes it yours.
          </p>
          <p className="mt-0.5 text-[10px] leading-5 text-muted">
            Bookmarking keeps this admin-managed content in your saved library.
            Copying creates separate personal records you can edit freely.
          </p>
        </div>
      </div>

      {content.contentType === "vocabulary" ? (
        <div className="space-y-2">
          {content.items.length ? (
            content.items.map((item, index) => (
              <article
                key={item._id}
                className="surface-card rounded-xl px-4 py-3.5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-display text-sm text-accent">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-sm font-semibold text-foreground">
                        {item.word}
                      </h2>
                      {item.pronunciation && (
                        <span className="text-[10px] text-muted">
                          {item.pronunciation}
                        </span>
                      )}
                      {item.partOfSpeech && (
                        <Chip size="sm" variant="soft" color="accent">
                          {item.partOfSpeech}
                        </Chip>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      {item.meaning}
                    </p>
                    {item.examples.length > 0 && (
                      <div className="mt-2 space-y-1 border-l-2 border-accent/20 pl-2.5">
                        {item.examples.map((example, exampleIndex) => (
                          <p
                            key={exampleIndex}
                            className="text-[11px] leading-5 text-muted italic"
                          >
                            {example}
                          </p>
                        ))}
                      </div>
                    )}
                    {(item.synonyms.length > 0 || item.tags.length > 0) && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {item.synonyms.map((synonym) => (
                          <span
                            key={`syn-${synonym}`}
                            className="rounded-full bg-surface-secondary px-2 py-0.5 text-[9px] text-muted"
                          >
                            ≈ {synonym}
                          </span>
                        ))}
                        {item.tags.map((tag) => (
                          <span
                            key={`tag-${tag}`}
                            className="rounded-full border border-border px-2 py-0.5 text-[9px] text-muted"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))
          ) : (
            <EmptyState
              icon={<BookOpen className="size-5" />}
              title="This set has no words yet"
            />
          )}
        </div>
      ) : content.content ? (
        <article className="surface-card rounded-2xl p-5 sm:p-7">
          <GrammarContent content={content.content} />
        </article>
      ) : (
        <InlineError message="This grammar guide has no content yet." />
      )}

      <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-accent" />
          <p className="text-[11px] text-muted">
            Ready to make this part of your own learning workspace?
          </p>
        </div>
        <Button onPress={copyToLibrary} isDisabled={copying || copied} size="sm">
          <Copy className="size-3.5" />
          {copied ? "Copied to your library" : "Copy to my library"}
        </Button>
      </div>
    </>
  );
}
