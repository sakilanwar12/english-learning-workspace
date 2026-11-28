"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Chip,
  Input,
  Tooltip,
  toast,
} from "@heroui/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Download,
  GripVertical,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { CollectionForm } from "@/components/collections/collection-form";
import { AddItemsModal } from "@/components/collections/add-items-modal";
import { CollectionIcon } from "@/components/collections/collection-icon";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, PageSkeleton } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { downloadFromUrl, formatDate } from "@/lib/utils";
import type { CollectionDetail } from "@/types/domain";

type Filter = "all" | "vocabulary" | "grammar";

export default function CollectionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [detail, setDetail] = useState<CollectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDetail(await apiFetch<CollectionDetail>(`/api/v1/collections/${id}`));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "This collection could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleItems = useMemo(() => {
    if (!detail) return [];
    const query = search.trim().toLowerCase();
    return detail.items.filter((item) => {
      if (filter !== "all" && item.itemType !== filter) return false;
      if (!query || !item.data) return true;
      if ("word" in item.data) {
        return (
          item.data.word.toLowerCase().includes(query) ||
          item.data.meaning.toLowerCase().includes(query)
        );
      }
      return (
        item.data.title.toLowerCase().includes(query) ||
        item.data.personalSummary.toLowerCase().includes(query)
      );
    });
  }, [detail, filter, search]);

  async function removeItem() {
    if (!removeId) return;
    setRemoving(true);
    try {
      await apiFetch(`/api/v1/collections/${id}/items/${removeId}`, {
        method: "DELETE",
      });
      toast.success("Removed from collection");
      setRemoveId(null);
      await load();
    } catch (err) {
      toast.danger("Could not remove item", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setRemoving(false);
    }
  }

  async function reorder(nextItems: CollectionDetail["items"]) {
    if (!detail) return;
    const previous = detail;
    setDetail({ ...detail, items: nextItems });
    try {
      await apiFetch(`/api/v1/collections/${id}/items`, {
        method: "PUT",
        body: JSON.stringify({ itemIds: nextItems.map((item) => item.id) }),
      });
    } catch (err) {
      setDetail(previous);
      toast.danger("Could not reorder items", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    }
  }

  function moveItem(itemId: string, direction: -1 | 1) {
    if (!detail) return;
    const current = [...detail.items];
    const index = current.findIndex((item) => item.id === itemId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    void reorder(current);
  }

  function handleDrop(targetId: string) {
    if (!detail || !dragId || dragId === targetId) return;
    const current = [...detail.items];
    const from = current.findIndex((item) => item.id === dragId);
    const to = current.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = current.splice(from, 1);
    current.splice(to, 0, moved);
    setDragId(null);
    void reorder(current);
  }

  if (loading) return <PageSkeleton />;
  if (error || !detail) {
    return (
      <EmptyState
        title="Collection unavailable"
        description={error || "This collection could not be found."}
        action={
          <Button variant="outline" onPress={() => router.push("/collections")}>
            Back to collections
          </Button>
        }
      />
    );
  }

  const { collection, items } = detail;
  const existingItemIds = items.map((item) => item.itemId);
  const vocabCount = items.filter((item) => item.itemType === "vocabulary").length;
  const grammarCount = items.filter((item) => item.itemType === "grammar").length;
  const canExport = collection.collectionType !== "grammar" && vocabCount > 0;
  const summaryForEdit = {
    ...collection,
    itemCount: items.length,
    vocabularyCount: vocabCount,
    grammarCount,
  } as CollectionDetail["collection"] & {
    itemCount: number;
    vocabularyCount: number;
    grammarCount: number;
  };

  return (
    <>
      <PageHeader
        eyebrow={`${collection.collectionType} collection`}
        title={
          <span className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <CollectionIcon name={collection.icon} className="size-5" />
            </span>
            {collection.name}
          </span>
        }
        description={collection.description || "A private collection in your workspace."}
        actions={
          <>
            <Link
              href="/collections"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent"
            >
              <ArrowLeft className="size-3.5" /> Collections
            </Link>
            <Button variant="outline" onPress={() => setEditOpen(true)}>
              <Pencil className="size-4" /> Edit
            </Button>
            <Button onPress={() => setAddOpen(true)}>
              <Plus className="size-4" /> Add items
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip size="sm" variant="soft" color="accent">
          {items.length} item{items.length === 1 ? "" : "s"}
        </Chip>
        <Chip size="sm" variant="soft">
          <BookOpen className="size-3" /> {vocabCount} words
        </Chip>
        <Chip size="sm" variant="soft">
          <NotebookPen className="size-3" /> {grammarCount} notes
        </Chip>
        <span className="ml-auto text-[10px] text-muted">
          Updated {formatDate(collection.updatedAt, "MMM d, yyyy")}
        </span>
        {canExport && (
          <Button
            size="sm"
            variant="outline"
            onPress={() =>
              downloadFromUrl(
                `/api/v1/vocabulary/export?format=csv&scope=collection&collectionId=${collection._id}`,
              )
            }
          >
            <Download className="size-3.5" /> Export words
          </Button>
        )}
      </div>

      <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search collection"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search this collection..."
            className="w-full pl-9"
          />
        </div>
        {collection.collectionType === "mixed" && (
          <div className="inline-flex w-fit rounded-lg border border-border bg-surface-secondary/50 p-0.5">
            {[
              ["all", "All"],
              ["vocabulary", "Words"],
              ["grammar", "Grammar"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value as Filter)}
                className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  filter === value
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {visibleItems.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-5" />}
          title={
            items.length === 0
              ? "This collection is empty"
              : "No items match this view"
          }
          description={
            items.length === 0
              ? "Add words and grammar notes to make this collection useful."
              : "Try a different search or filter."
          }
          action={
            items.length === 0 ? (
              <Button onPress={() => setAddOpen(true)}>
                <Plus className="size-4" /> Add your first item
              </Button>
            ) : (
              <Button
                variant="outline"
                onPress={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-1.5">
          {visibleItems.map((item, index) => {
            const data = item.data;
            if (!data) return null;
            const isWord = item.itemType === "vocabulary" && "word" in data;
            const noteData = "title" in data ? data : null;
            return (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragId(item.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => handleDrop(item.id)}
                className={`group flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-3 transition-colors hover:border-accent/20 ${
                  dragId === item.id ? "opacity-50" : ""
                }`}
              >
                <span className="hidden cursor-grab text-muted active:cursor-grabbing sm:flex">
                  <GripVertical className="size-4" />
                </span>
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                    isWord
                      ? "bg-accent-soft font-display text-sm text-accent"
                      : "bg-[#E7F4EC] text-[#167A55] dark:bg-[#173424] dark:text-[#86efac]"
                  }`}
                >
                  {isWord ? (
                    data.word[0]?.toUpperCase()
                  ) : (
                    <NotebookPen className="size-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {isWord ? (
                      <p className="truncate text-[13px] font-semibold text-foreground">
                        {data.word}
                      </p>
                    ) : (
                      <Link
                        href={`/grammar/${item.itemId}`}
                        className="truncate text-[13px] font-semibold text-foreground hover:text-accent"
                      >
                        {noteData?.title}
                      </Link>
                    )}
                    <Chip size="sm" variant="soft" color={isWord ? "accent" : "success"}>
                      {isWord ? "Word" : "Grammar"}
                    </Chip>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted">
                    {isWord
                      ? "meaning" in data
                        ? data.meaning || "No meaning"
                        : "No meaning"
                      : noteData?.personalSummary || "Grammar note"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <div className="hidden sm:flex">
                    <Tooltip delay={300}>
                      <Tooltip.Trigger>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label="Move up"
                          isDisabled={index === 0}
                          onPress={() =>
                            moveItem(
                              item.id,
                              -1,
                            )
                          }
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                      </Tooltip.Trigger>
                      <Tooltip.Content>Move up</Tooltip.Content>
                    </Tooltip>
                    <Tooltip delay={300}>
                      <Tooltip.Trigger>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label="Move down"
                          isDisabled={index === items.length - 1}
                          onPress={() =>
                            moveItem(
                              item.id,
                              1,
                            )
                          }
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </Tooltip.Trigger>
                      <Tooltip.Content>Move down</Tooltip.Content>
                    </Tooltip>
                  </div>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label="Remove from collection"
                    className="text-muted hover:text-danger"
                    onPress={() => setRemoveId(item.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <p className="mt-3 text-[10px] text-muted">
          Drag items to reorder, or use the arrow controls on mobile. Ordering is
          saved automatically.
        </p>
      )}

      <AddItemsModal
        open={addOpen}
        onOpenChange={setAddOpen}
        collection={collection}
        existingItemIds={existingItemIds}
        onAdded={load}
      />

      <CollectionForm
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={summaryForEdit}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!removeId}
        onOpenChange={(open) => !open && setRemoveId(null)}
        title="Remove from collection?"
        description="The item stays in your personal library. Only this collection membership is removed."
        confirmLabel="Remove"
        onConfirm={removeItem}
        loading={removing}
      />
    </>
  );
}
