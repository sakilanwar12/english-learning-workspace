"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Input,
  Spinner,
  toast,
} from "@heroui/react";
import { BookOpen, Check, NotebookPen, Plus, Search } from "lucide-react";
import { ModalShell } from "@/components/ui/modal-shell";
import { EmptyState, InlineError } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import type {
  CollectionDetail,
  GrammarNote,
  PaginationMeta,
  VocabularyWord,
} from "@/types/domain";

type ItemType = "vocabulary" | "grammar";

export function AddItemsModal({
  open,
  onOpenChange,
  collection,
  existingItemIds,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collection: CollectionDetail["collection"];
  existingItemIds: string[];
  onAdded: () => void;
}) {
  const [itemType, setItemType] = useState<ItemType>(
    collection.collectionType === "grammar" ? "grammar" : "vocabulary",
  );
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [notes, setNotes] = useState<GrammarNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [addingId, setAddingId] = useState("");
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    setAddedIds(new Set());
    setSearch("");
    setError("");
    setItemType(
      collection.collectionType === "grammar" ? "grammar" : "vocabulary",
    );
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [wordResult, noteResult] = await Promise.all([
          collection.collectionType !== "grammar"
            ? apiFetch<{ data: VocabularyWord[]; meta: PaginationMeta } | VocabularyWord[]>(
                "/api/v1/vocabulary?limit=300&sortBy=word&order=asc",
              )
            : Promise.resolve([] as VocabularyWord[]),
          collection.collectionType !== "vocabulary"
            ? apiFetch<GrammarNote[]>("/api/v1/grammar-notes?limit=200")
            : Promise.resolve([] as GrammarNote[]),
        ]);
        if (cancelled) return;
        setWords(Array.isArray(wordResult) ? wordResult : wordResult.data);
        setNotes(noteResult);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Items could not be loaded.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [open, collection.collectionType]);

  const visibleWords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return words.filter((word) => {
      if (addedIds.has(word._id) || existingItemIds.includes(word._id)) return false;
      if (!query) return true;
      return (
        word.word.toLowerCase().includes(query) ||
        word.meaning.toLowerCase().includes(query)
      );
    });
  }, [words, search, addedIds, existingItemIds]);

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notes.filter((note) => {
      if (addedIds.has(note._id) || existingItemIds.includes(note._id)) return false;
      if (!query) return true;
      return (
        note.title.toLowerCase().includes(query) ||
        (note.personalSummary || "").toLowerCase().includes(query)
      );
    });
  }, [notes, search, addedIds, existingItemIds]);

  async function addItem(type: ItemType, id: string) {
    setAddingId(id);
    setError("");
    try {
      await apiFetch(`/api/v1/collections/${collection._id}/items`, {
        method: "POST",
        body: JSON.stringify({ itemType: type, itemId: id }),
      });
      setAddedIds((current) => new Set(current).add(id));
      toast.success("Added to collection");
      onAdded();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Could not add this item.",
      );
    } finally {
      setAddingId("");
    }
  }

  const showVocabulary = collection.collectionType !== "grammar";
  const showGrammar = collection.collectionType !== "vocabulary";

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      title="Add to collection"
      description={`Choose items from your private library for “${collection.name}”.`}
      size="lg"
      footer={<Button onPress={() => onOpenChange(false)}>Done</Button>}
    >
      <div className="space-y-4">
        {showVocabulary && showGrammar && (
          <div className="inline-flex rounded-lg border border-border bg-surface-secondary/50 p-0.5">
            <button
              type="button"
              onClick={() => setItemType("vocabulary")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                itemType === "vocabulary"
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-muted"
              }`}
            >
              <BookOpen className="size-3.5" /> Vocabulary
            </button>
            <button
              type="button"
              onClick={() => setItemType("grammar")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                itemType === "grammar"
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-muted"
              }`}
            >
              <NotebookPen className="size-3.5" /> Grammar
            </button>
          </div>
        )}

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search items"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by word, meaning or title..."
            className="w-full pl-9"
          />
        </div>

        {error && <InlineError message={error} />}
        {loading ? (
          <div className="flex justify-center py-14">
            <Spinner />
          </div>
        ) : itemType === "vocabulary" && showVocabulary ? (
          visibleWords.length ? (
            <div className="max-h-[45vh] space-y-1 overflow-y-auto pr-1">
              {visibleWords.map((word) => (
                <div
                  key={word._id}
                  className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-display text-sm text-accent">
                    {word.word[0]?.toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {word.word}
                    </p>
                    <p className="truncate text-[10px] text-muted">
                      {word.meaning || "No meaning"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    isDisabled={addingId === word._id}
                    onPress={() => addItem("vocabulary", word._id)}
                  >
                    {addingId === word._id ? (
                      <Spinner size="sm" />
                    ) : (
                      <>
                        <Plus className="size-3.5" /> Add
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title={search ? "No matching words" : "All words are already here"}
              description={
                search
                  ? "Try a different search."
                  : "Add more words from My Vocabulary first."
              }
              className="py-10"
            />
          )
        ) : visibleNotes.length ? (
          <div className="max-h-[45vh] space-y-1 overflow-y-auto pr-1">
            {visibleNotes.map((note) => (
              <div
                key={note._id}
                className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <NotebookPen className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {note.title}
                  </p>
                  <p className="truncate text-[10px] text-muted">
                    {note.personalSummary || "Grammar note"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  isDisabled={addingId === note._id}
                  onPress={() => addItem("grammar", note._id)}
                >
                  {addingId === note._id ? (
                    <Spinner size="sm" />
                  ) : (
                    <>
                      <Plus className="size-3.5" /> Add
                    </>
                  )}
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title={search ? "No matching notes" : "All notes are already here"}
            description={
              search
                ? "Try a different search."
                : "Write more grammar notes first."
            }
            className="py-10"
          />
        )}

        {addedIds.size > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] text-success">
            <Check className="size-3.5" /> {addedIds.size} item
            {addedIds.size === 1 ? "" : "s"} added this session
          </div>
        )}
      </div>
    </ModalShell>
  );
}
