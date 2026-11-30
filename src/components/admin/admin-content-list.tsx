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
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectField } from "@/components/ui/select-field";
import { EmptyState, InlineError } from "@/components/ui/states";
import { apiFetch, apiFetchWithMeta, ApiClientError } from "@/lib/client-api";
import { formatDate } from "@/lib/utils";
import type { LearningContentItem, PaginationMeta } from "@/types/domain";

type AdminContent = {
  _id: string;
  title: string;
  description: string;
  contentType: "vocabulary" | "grammar";
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  tags: string[];
  status: "draft" | "published";
  content?: { type: "doc"; content?: unknown[] };
  items?: LearningContentItem[];
  itemCount?: number;
  publishedAt?: string;
  updatedAt: string;
  createdAt: string;
};

export function AdminContentList({
  contentType,
}: {
  contentType: "vocabulary" | "grammar";
}) {
  const [contents, setContents] = useState<AdminContent[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminContent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const basePath = `/admin/${contentType}`;
  const label = contentType === "vocabulary" ? "vocabulary set" : "grammar guide";

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      contentType,
      page: String(page),
      limit: "10",
    });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    try {
      const result = await apiFetchWithMeta<AdminContent[], PaginationMeta>(
        `/api/v1/admin/content?${params.toString()}`,
      );
      setContents(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Admin content could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [contentType, search, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function togglePublish(content: AdminContent) {
    setBusyId(content._id);
    try {
      const detail = await apiFetch<AdminContent>(
        `/api/v1/admin/content/${content._id}`,
      );
      const nextStatus = detail.status === "published" ? "draft" : "published";
      await apiFetch(`/api/v1/admin/content/${content._id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: detail.title,
          description: detail.description,
          contentType: detail.contentType,
          difficulty: detail.difficulty,
          category: detail.category,
          tags: detail.tags,
          status: nextStatus,
          content: detail.content,
          items: (detail.items || []).map((item) => ({
            word: item.word,
            meaning: item.meaning,
            pronunciation: item.pronunciation,
            partOfSpeech: item.partOfSpeech,
            synonyms: item.synonyms,
            antonyms: item.antonyms,
            examples: item.examples,
            tags: item.tags,
          })),
        }),
      });
      toast.success(
        nextStatus === "published" ? "Published to Explore" : "Moved to draft",
      );
      await load();
    } catch (err) {
      toast.danger("Could not change publish status", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setBusyId("");
    }
  }

  async function deleteContent() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/v1/admin/content/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("Content deleted");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.danger("Delete failed", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Admin content"
        title={contentType === "vocabulary" ? "Vocabulary Sets" : "Grammar Guides"}
        description={
          contentType === "vocabulary"
            ? "Publish curated word sets for every learner to explore and copy."
            : "Publish grammar references that learners can read and copy into their notebook."
        }
        actions={
          <Link href={`${basePath}/new`}>
            <Button>
              <Plus className="size-4" /> New {label}
            </Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-[320px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search admin content"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search..."
            className="w-full pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
          <div className="min-w-0 sm:w-[170px]">
            <SelectField
              value={status || "all"}
              onChange={(value) => {
                setStatus(value === "all" ? "" : value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All statuses" },
                { value: "published", label: "Published" },
                { value: "draft", label: "Draft" },
              ]}
            />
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
          icon={<FileText className="size-5" />}
          title={search || status ? "No matching content" : `No ${label}s yet`}
          description={
            search || status
              ? "Try clearing the search or status filter."
              : `Create your first ${label} and publish it for learners.`
          }
          action={
            search || status ? (
              <Button
                variant="outline"
                onPress={() => {
                  setSearchInput("");
                  setSearch("");
                  setStatus("");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Link href={`${basePath}/new`}>
                <Button>
                  <Plus className="size-4" /> New {label}
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="surface-card overflow-hidden rounded-2xl">
            <div className="hidden grid-cols-[1fr_150px_110px_100px_140px] items-center gap-3 border-b border-border bg-surface-secondary/40 px-4 py-2.5 text-[9px] font-bold uppercase tracking-wider text-muted md:grid">
              <span>Content</span>
              <span>Category</span>
              <span>Status</span>
              <span>Updated</span>
              <span className="text-right">Actions</span>
            </div>
            <div className="divide-y divide-separator">
              {contents.map((content) => (
                <div
                  key={content._id}
                  className="grid gap-3 px-4 py-3 transition-colors hover:bg-surface-secondary/30 md:grid-cols-[1fr_150px_110px_100px_140px] md:items-center"
                >
                  <div className="min-w-0">
                    <Link
                      href={`${basePath}/${content._id}`}
                      className="line-clamp-1 text-xs font-semibold text-foreground hover:text-accent"
                    >
                      {content.title}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted">
                      <span className="capitalize">{content.difficulty}</span>
                      <span>·</span>
                      <span>
                        {contentType === "vocabulary"
                          ? `${content.itemCount || 0} words`
                          : "Grammar guide"}
                      </span>
                    </div>
                  </div>
                  <span className="truncate text-[10px] text-muted">
                    {content.category}
                  </span>
                  <div>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={content.status === "published" ? "success" : "warning"}
                    >
                      {content.status}
                    </Chip>
                  </div>
                  <span className="text-[10px] text-muted">
                    {formatDate(content.updatedAt, "MMM d, yyyy")}
                  </span>
                  <div className="flex items-center gap-1 md:justify-end">
                    <Button
                      size="sm"
                      variant="ghost"
                      onPress={() => togglePublish(content)}
                      isDisabled={busyId === content._id}
                    >
                      {busyId === content._id ? (
                        <Spinner size="sm" />
                      ) : content.status === "published" ? (
                        "Unpublish"
                      ) : (
                        "Publish"
                      )}
                    </Button>
                    {content.status === "published" && (
                      <Link href={`/explore/${content._id}`} target="_blank">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label="View public page"
                        >
                          <Eye className="size-3.5" />
                        </Button>
                      </Link>
                    )}
                    <Link href={`${basePath}/${content._id}`}>
                      <Button
                        isIconOnly
                        size="sm"
                        variant="ghost"
                        aria-label="Edit content"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    </Link>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      aria-label="Delete content"
                      className="text-muted hover:text-danger"
                      onPress={() => setDeleteTarget(content)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {meta && meta.pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button
                isIconOnly
                size="sm"
                variant="outline"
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
                size="sm"
                variant="outline"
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

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete “${deleteTarget?.title || "this content"}”?`}
        description="The content and its vocabulary items are permanently removed. Learners who already copied it keep their personal copies."
        onConfirm={deleteContent}
        loading={deleting}
      />
    </>
  );
}
