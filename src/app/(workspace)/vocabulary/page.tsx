"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Button,
  Chip,
  Dropdown,
  Input,
  Spinner,
  Tooltip,
  toast,
} from "@heroui/react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  History,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, InlineError, ListSkeleton } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ModalShell } from "@/components/ui/modal-shell";
import { SelectField } from "@/components/ui/select-field";
import { VocabularyForm } from "@/components/vocabulary/vocabulary-form";
import { ImportWizard } from "@/components/vocabulary/import-wizard";
import { ImportHistory } from "@/components/vocabulary/import-history";
import { apiFetch, apiFetchWithMeta, ApiClientError } from "@/lib/client-api";
import { PAGE_SIZE, PARTS_OF_SPEECH } from "@/lib/constants";
import { downloadFromUrl, formatDate } from "@/lib/utils";
import type {
  CollectionSummary,
  PaginationMeta,
  VocabularyWord,
} from "@/types/domain";

const SORT_OPTIONS = [
  { value: "updatedAt-desc", label: "Recently updated" },
  { value: "createdAt-desc", label: "Recently added" },
  { value: "word-asc", label: "Word A–Z" },
  { value: "word-desc", label: "Word Z–A" },
];

export default function VocabularyPage() {
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    pages: 0,
  });
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("");
  const [sort, setSort] = useState("updatedAt-desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignCollectionId, setAssignCollectionId] = useState("");
  const [bulkError, setBulkError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCollections = useCallback(async () => {
    try {
      const list = await apiFetch<CollectionSummary[]>("/api/v1/collections");
      setCollections(list);
    } catch {
      setCollections([]);
    }
  }, []);

  const loadWords = useCallback(async () => {
    setLoading(true);
    setError("");
    const [sortBy, order] = sort.split("-");
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      sortBy,
      order,
    });
    if (search) params.set("search", search);
    if (partOfSpeech) params.set("partOfSpeech", partOfSpeech);
    if (collectionFilter) params.set("collectionId", collectionFilter);

    try {
      const result = await apiFetchWithMeta<VocabularyWord[], PaginationMeta>(
        `/api/v1/vocabulary?${params.toString()}`,
      );
      setWords(result.data);
      setMeta(result.meta);
      setSelected(new Set());
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your vocabulary could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, partOfSpeech, collectionFilter, sort]);

  useEffect(() => {
    void loadWords();
  }, [loadWords]);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("add") === "1") setFormOpen(true);
    if (params.get("import") === "1") setImportOpen(true);
    if (params.get("add") || params.get("import")) {
      window.history.replaceState({}, "", "/vocabulary");
    }
  }, []);

  const allSelected = words.length > 0 && words.every((word) => selected.has(word._id));
  const vocabCollections = useMemo(
    () => collections.filter((collection) => collection.collectionType !== "grammar"),
    [collections],
  );

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(words.map((word) => word._id)));
  }

  function toggleOne(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/v1/vocabulary/${deleteId}`, { method: "DELETE" });
      toast.success("Word deleted");
      setDeleteId(null);
      await loadWords();
    } catch (err) {
      toast.danger("Could not delete word", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  }

  async function handleBulkDelete() {
    setBulkDeleting(true);
    try {
      await apiFetch("/api/v1/vocabulary/bulk", {
        method: "POST",
        body: JSON.stringify({
          ids: Array.from(selected),
          action: "delete",
        }),
      });
      toast.success(`${selected.size} words deleted`);
      setBulkDeleteOpen(false);
      setSelected(new Set());
      await loadWords();
    } catch (err) {
      toast.danger("Bulk delete failed", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleBulkAssign() {
    if (!assignCollectionId) {
      setBulkError("Choose a collection.");
      return;
    }
    setAssigning(true);
    setBulkError("");
    try {
      await apiFetch("/api/v1/vocabulary/bulk", {
        method: "POST",
        body: JSON.stringify({
          ids: Array.from(selected),
          action: "assignCollection",
          collectionId: assignCollectionId,
        }),
      });
      toast.success("Words added to collection");
      setAssignOpen(false);
      setAssignCollectionId("");
      setSelected(new Set());
      await loadCollections();
    } catch (err) {
      setBulkError(
        err instanceof ApiClientError ? err.message : "Could not assign these words.",
      );
    } finally {
      setAssigning(false);
    }
  }

  function exportFile(format: "csv" | "xlsx") {
    const params = new URLSearchParams({ format, scope: "all" });
    if (selected.size) {
      params.set("scope", "selected");
      params.set("ids", Array.from(selected).join(","));
    }
    downloadFromUrl(`/api/v1/vocabulary/export?${params.toString()}`);
  }

  const hasFilters = Boolean(search || partOfSpeech || collectionFilter);

  return (
    <>
      <PageHeader
        eyebrow="Personal library"
        title="My Vocabulary"
        description="Save words with your own meaning, context and notes. Duplicates are allowed because one word can have many lives."
        actions={
          <>
            <Tooltip delay={300}>
              <Tooltip.Trigger>
                <Button
                  isIconOnly
                  variant="outline"
                  aria-label="Import history"
                  onPress={() => setHistoryOpen(true)}
                >
                  <History className="size-4" />
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content>Import history</Tooltip.Content>
            </Tooltip>
            <Button variant="outline" onPress={() => setImportOpen(true)}>
              <FileUp className="size-4" /> <span className="hidden sm:inline">Import</span>
            </Button>
            <Button onPress={() => setFormOpen(true)}>
              <Plus className="size-4" /> Add word
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search vocabulary"
            placeholder="Search words, meanings, notes or tags..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="w-full pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <div className="min-w-0 sm:w-[150px]">
            <SelectField
              value={partOfSpeech || null}
              onChange={(value) => {
                setPartOfSpeech(value === "all" ? "" : value);
                setPage(1);
              }}
              placeholder="Part of speech"
              options={[
                { value: "all", label: "All parts" },
                ...PARTS_OF_SPEECH.map((value) => ({ value, label: value })),
              ]}
            />
          </div>
          <div className="min-w-0 sm:w-[154px]">
            <SelectField
              value={collectionFilter || null}
              onChange={(value) => {
                setCollectionFilter(value === "all" ? "" : value);
                setPage(1);
              }}
              placeholder="All collections"
              options={[
                { value: "all", label: "All collections" },
                ...vocabCollections.map((collection) => ({
                  value: collection._id,
                  label: collection.name,
                })),
              ]}
            />
          </div>
          <div className="col-span-2 min-w-0 sm:w-[160px]">
            <SelectField
              value={sort}
              onChange={(value) => {
                setSort(value);
                setPage(1);
              }}
              options={SORT_OPTIONS}
            />
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Dropdown>
            <Button variant="outline" size="sm">
              <Download className="size-4" /> Export
            </Button>
            <Dropdown.Popover placement="bottom right">
              <Dropdown.Menu
                aria-label="Export vocabulary"
                onAction={(key) => exportFile(key === "xlsx" ? "xlsx" : "csv")}
              >
                <Dropdown.Item id="csv" textValue="Export CSV">
                  Export CSV{" "}
                  <span className="ml-auto text-[10px] text-muted">
                    {selected.size ? "selected" : "all"}
                  </span>
                </Dropdown.Item>
                <Dropdown.Item id="xlsx" textValue="Export Excel">
                  Export Excel{" "}
                  <span className="ml-auto text-[10px] text-muted">
                    {selected.size ? "selected" : "all"}
                  </span>
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
          <Link
            href="/vocabulary/spreadsheet"
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent sm:inline-flex"
          >
            <Sparkles className="size-3.5" /> Spreadsheet
          </Link>
        </div>
      </div>

      {error && <InlineError message={error} />}

      {loading ? (
        <div className="mt-4">
          <ListSkeleton rows={7} />
        </div>
      ) : words.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-5" />}
          title={hasFilters ? "No words match these filters" : "Your vocabulary starts here"}
          description={
            hasFilters
              ? "Try a different search or clear your filters."
              : "Add a word, a phrase, or something you keep forgetting."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onPress={() => {
                  setSearchInput("");
                  setSearch("");
                  setPartOfSpeech("");
                  setCollectionFilter("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button onPress={() => setFormOpen(true)}>
                <Plus className="size-4" /> Add your first word
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-secondary/55">
                    <th className="w-10 px-3 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Select all words"
                        checked={allSelected}
                        onChange={toggleAll}
                        className="size-3.5 accent-[var(--accent)]"
                      />
                    </th>
                    <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      Word
                    </th>
                    <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      Meaning
                    </th>
                    <th className="hidden px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted lg:table-cell">
                      Type
                    </th>
                    <th className="hidden px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted xl:table-cell">
                      Tags
                    </th>
                    <th className="hidden px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted lg:table-cell">
                      Updated
                    </th>
                    <th className="w-20 px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {words.map((word) => (
                    <tr
                      key={word._id}
                      className={`border-b border-separator transition-colors last:border-0 hover:bg-surface-secondary/30 ${
                        selected.has(word._id) ? "bg-accent-soft/25" : ""
                      }`}
                    >
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${word.word}`}
                          checked={selected.has(word._id)}
                          onChange={() => toggleOne(word._id)}
                          className="size-3.5 accent-[var(--accent)]"
                        />
                      </td>
                      <td className="max-w-[190px] px-3 py-3">
                        <p className="truncate text-[13px] font-semibold text-foreground">
                          {word.word}
                        </p>
                        {word.pronunciation && (
                          <p className="mt-0.5 truncate text-[10px] text-muted">
                            {word.pronunciation}
                          </p>
                        )}
                      </td>
                      <td className="max-w-[320px] px-3 py-3">
                        <p className="truncate text-xs text-muted">
                          {word.meaning || <span className="italic">No meaning yet</span>}
                        </p>
                        {word.personalNote && (
                          <p className="mt-0.5 truncate text-[10px] text-muted/70">
                            {word.personalNote}
                          </p>
                        )}
                      </td>
                      <td className="hidden px-3 py-3 lg:table-cell">
                        {word.partOfSpeech ? (
                          <Chip size="sm" variant="soft" color="accent">
                            {word.partOfSpeech}
                          </Chip>
                        ) : (
                          <span className="text-[10px] text-muted">—</span>
                        )}
                      </td>
                      <td className="hidden max-w-[200px] px-3 py-3 xl:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {word.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-surface-secondary px-2 py-0.5 text-[9px] text-muted"
                            >
                              {tag}
                            </span>
                          ))}
                          {word.tags.length > 3 && (
                            <span className="text-[9px] text-muted">
                              +{word.tags.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="hidden px-3 py-3 text-[10px] text-muted lg:table-cell">
                        {formatDate(word.updatedAt, "MMM d")}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-0.5">
                          <Tooltip delay={300}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                aria-label={`Edit ${word.word}`}
                                onPress={() => {
                                  setEditingId(word._id);
                                  setFormOpen(true);
                                }}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content>Edit</Tooltip.Content>
                          </Tooltip>
                          <Tooltip delay={300}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                aria-label={`Delete ${word.word}`}
                                onPress={() => setDeleteId(word._id)}
                                className="text-muted hover:text-danger"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content>Delete</Tooltip.Content>
                          </Tooltip>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2 md:hidden">
            {words.map((word) => (
              <div
                key={word._id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  selected.has(word._id)
                    ? "border-accent/30 bg-accent-soft/25"
                    : "border-border bg-surface"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    aria-label={`Select ${word.word}`}
                    checked={selected.has(word._id)}
                    onChange={() => toggleOne(word._id)}
                    className="mt-1 size-4 accent-[var(--accent)]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {word.word}
                        </p>
                        {word.pronunciation && (
                          <p className="mt-0.5 text-[10px] text-muted">
                            {word.pronunciation}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-0.5">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label={`Edit ${word.word}`}
                          onPress={() => {
                            setEditingId(word._id);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${word.word}`}
                          className="text-muted"
                          onPress={() => setDeleteId(word._id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      {word.meaning || "No meaning yet"}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {word.partOfSpeech && (
                        <Chip size="sm" variant="soft" color="accent">
                          {word.partOfSpeech}
                        </Chip>
                      )}
                      {word.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-surface-secondary px-2 py-0.5 text-[9px] text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-[11px] text-muted">
              {meta.total} word{meta.total === 1 ? "" : "s"} · Page {meta.page} of{" "}
              {Math.max(meta.pages, 1)}
            </p>
            <div className="flex items-center gap-1">
              <Button
                isIconOnly
                size="sm"
                variant="outline"
                aria-label="Previous page"
                isDisabled={page <= 1}
                onPress={() => setPage((value) => Math.max(1, value - 1))}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <span className="min-w-8 text-center text-[11px] font-medium">
                {meta.page}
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
          </div>
        </>
      )}

      {selected.size > 0 && (
        <div className="fixed bottom-20 left-1/2 z-30 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-xl border border-border bg-surface p-2.5 shadow-xl lg:bottom-6">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-accent-soft px-2 py-1 text-[10px] font-bold text-accent">
              {selected.size} selected
            </span>
            <div className="ml-auto flex items-center gap-1">
              <Button size="sm" variant="ghost" onPress={() => setAssignOpen(true)}>
                <BookOpen className="size-3.5" /> Assign
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
                onPress={() => setBulkDeleteOpen(true)}
              >
                <Trash2 className="size-3.5" /> Delete
              </Button>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label="Clear selection"
                onPress={() => setSelected(new Set())}
              >
                <X className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <VocabularyForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingId(null);
        }}
        wordId={editingId}
        onSaved={loadWords}
      />

      <ImportWizard
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={loadWords}
      />
      <ImportHistory open={historyOpen} onOpenChange={setHistoryOpen} />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete this word?"
        description="The word, its revision schedule and collection memberships will be removed. Review history for this word will also be deleted."
        onConfirm={handleDelete}
        loading={deleting}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selected.size} words?`}
        description="This removes the selected words and their revision schedules. This action cannot be undone."
        onConfirm={handleBulkDelete}
        loading={bulkDeleting}
      />

      <ModalShell
        open={assignOpen}
        onOpenChange={setAssignOpen}
        title="Add to a collection"
        description="The selected words will be added without removing their other collection memberships."
        size="sm"
        footer={
          <>
            <Button variant="tertiary" onPress={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button onPress={handleBulkAssign} isDisabled={assigning}>
              {assigning ? <Spinner size="sm" color="current" /> : "Assign words"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {bulkError && <InlineError message={bulkError} />}
          <SelectField
            label="Collection"
            value={assignCollectionId || null}
            onChange={setAssignCollectionId}
            placeholder="Choose a collection"
            options={vocabCollections.map((collection) => ({
              value: collection._id,
              label: collection.name,
            }))}
          />
          {vocabCollections.length === 0 && (
            <p className="text-xs text-muted">
              Create a collection first from the Collections page.
            </p>
          )}
        </div>
      </ModalShell>
    </>
  );
}
