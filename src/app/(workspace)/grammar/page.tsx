"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Chip,
  Input,
  Tooltip,
  toast,
} from "@heroui/react";
import {
  ArrowUpRight,
  BookOpenCheck,
  FolderCog,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SelectField } from "@/components/ui/select-field";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, InlineError, ListSkeleton } from "@/components/ui/states";
import { apiFetch, apiFetchWithMeta, ApiClientError } from "@/lib/client-api";
import { formatDate } from "@/lib/utils";
import type {
  GrammarCategory,
  GrammarNote,
  PaginationMeta,
} from "@/types/domain";

export default function GrammarPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<GrammarNote[]>([]);
  const [categories, setCategories] = useState<GrammarCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await apiFetch<GrammarCategory[]>("/api/v1/grammar-categories"));
    } catch {
      setCategories([]);
    }
  }, []);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search) params.set("search", search);
    if (categoryId) params.set("categoryId", categoryId);
    try {
      const result = await apiFetchWithMeta<GrammarNote[], PaginationMeta>(
        `/api/v1/grammar-notes?${params.toString()}`,
      );
      setNotes(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your grammar notes could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, page]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/v1/grammar-notes/${deleteId}`, { method: "DELETE" });
      toast.success("Grammar note deleted");
      setDeleteId(null);
      await loadNotes();
      await loadCategories();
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
        eyebrow="Personal notebook"
        title="Grammar Notebook"
        description="Collect rules, examples and the mistakes you want to stop making — all in your own words."
        actions={
          <>
            <Button
              variant="outline"
              onPress={() => router.push("/grammar/categories")}
            >
              <FolderCog className="size-4" /> Categories
            </Button>
            <Button onPress={() => router.push("/grammar/new")}>
              <Plus className="size-4" /> New note
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-[320px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search grammar notes"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search..."
            className="w-full pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
          <div className="min-w-0 sm:w-[210px]">
            <SelectField
              value={categoryId || null}
              onChange={(value) => {
                setCategoryId(value === "all" ? "" : value);
                setPage(1);
              }}
              placeholder="All categories"
              options={[
                { value: "all", label: "All categories" },
                ...categories.map((category) => ({
                  value: category._id,
                  label: category.name,
                })),
              ]}
            />
          </div>
        </div>
      </div>

      {error && <InlineError message={error} />}

      {loading ? (
        <div className="mt-4">
          <ListSkeleton rows={5} />
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<NotebookPen className="size-5" />}
          title={search || categoryId ? "No notes match these filters" : "Your grammar notebook is empty"}
          description={
            search || categoryId
              ? "Try another search or clear the category filter."
              : "Start with a rule you keep forgetting. Writing it in your own words makes it stick."
          }
          action={
            search || categoryId ? (
              <Button
                variant="outline"
                onPress={() => {
                  setSearchInput("");
                  setSearch("");
                  setCategoryId("");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button onPress={() => router.push("/grammar/new")}>
                <Plus className="size-4" /> Write your first note
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {notes.map((note) => {
              const category =
                typeof note.categoryId === "string"
                  ? categories.find((item) => item._id === note.categoryId)?.name
                  : note.categoryId?.name;
              return (
                <article
                  key={note._id}
                  className="group surface-card flex flex-col rounded-2xl p-4 transition-colors hover:border-accent/25"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Chip size="sm" variant="soft" color="accent">
                      {category || "Grammar"}
                    </Chip>
                    <div className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
                      <Tooltip delay={300}>
                        <Tooltip.Trigger>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            aria-label={`Edit ${note.title}`}
                            onPress={() => router.push(`/grammar/${note._id}`)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        </Tooltip.Trigger>
                        <Tooltip.Content>Edit note</Tooltip.Content>
                      </Tooltip>
                      <Tooltip delay={300}>
                        <Tooltip.Trigger>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            className="text-muted hover:text-danger"
                            aria-label={`Delete ${note.title}`}
                            onPress={() => setDeleteId(note._id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </Tooltip.Trigger>
                        <Tooltip.Content>Delete note</Tooltip.Content>
                      </Tooltip>
                    </div>
                  </div>

                  <Link href={`/grammar/${note._id}`} className="mt-3 block">
                    <h2 className="line-clamp-2 text-[15px] font-semibold leading-6 text-foreground group-hover:text-accent">
                      {note.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-3 min-h-[48px] text-[11px] leading-5 text-muted">
                      {note.personalSummary || ""}
                    </p>
                  </Link>

                  <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                    <div className="flex flex-wrap gap-1">
                      {note.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-surface-secondary px-2 py-0.5 text-[9px] text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="flex shrink-0 items-center gap-1 text-[10px] text-muted">
                      <BookOpenCheck className="size-3" />
                      {formatDate(note.updatedAt, "MMM d")}
                      <ArrowUpRight className="ml-1 size-3" />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {meta && meta.pages > 1 && (
            <div className="mt-4 flex flex-col items-center gap-2">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={page <= 1}
                  onPress={() => setPage((value) => value - 1)}
                >
                  Previous
                </Button>
                <span className="text-[11px] text-muted">
                  {meta.page} / {meta.pages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={page >= meta.pages}
                  onPress={() => setPage((value) => value + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete this grammar note?"
        description="The note will be removed from your notebook and any collections. This cannot be undone."
        onConfirm={handleDelete}
        loading={deleting}
      />
    </>
  );
}
