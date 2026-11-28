"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, Chip, Spinner, toast } from "@heroui/react";
import {
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { CollectionForm } from "@/components/collections/collection-form";
import { CollectionIcon } from "@/components/collections/collection-icon";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, InlineError } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { formatDate } from "@/lib/utils";
import type { CollectionSummary } from "@/types/domain";

export default function CollectionsPage() {
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CollectionSummary | null>(null);
  const [deleteCollection, setDeleteCollection] =
    useState<CollectionSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCollections(await apiFetch<CollectionSummary[]>("/api/v1/collections"));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Collections could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete() {
    if (!deleteCollection) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/v1/collections/${deleteCollection._id}`, {
        method: "DELETE",
      });
      toast.success("Collection deleted");
      setDeleteCollection(null);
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
        eyebrow="My library"
        title="My Collections"
        description="Group words and grammar notes around a purpose — an exam, a book, a project, or a mood."
        actions={
          <Button
            onPress={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" /> New collection
          </Button>
        }
      />

      {error && <InlineError message={error} />}
      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner />
        </div>
      ) : collections.length === 0 ? (
        <EmptyState
          icon={<Layers className="size-5" />}
          title="No collections yet"
          description="Start with a collection like IELTS Vocabulary or Difficult Words. You can also use the defaults created with your account."
          action={
            <Button
              onPress={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <FolderPlus className="size-4" /> Create collection
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((collection) => (
            <article
              key={collection._id}
              className="group surface-card flex flex-col rounded-2xl p-4 transition-colors hover:border-accent/25"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <CollectionIcon name={collection.icon} className="size-5" />
                </span>
                <div className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label={`Edit ${collection.name}`}
                    onPress={() => {
                      setEditing(collection);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    className="text-muted hover:text-danger"
                    aria-label={`Delete ${collection.name}`}
                    onPress={() => setDeleteCollection(collection)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>

              <Link href={`/collections/${collection._id}`} className="mt-3 block">
                <h2 className="text-[15px] font-semibold text-foreground group-hover:text-accent">
                  {collection.name}
                </h2>
                <p className="mt-1 line-clamp-2 min-h-[32px] text-[11px] leading-5 text-muted">
                  {collection.description || "A private space for your learning."}
                </p>
              </Link>

              <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                <div className="flex items-center gap-2">
                  <Chip size="sm" variant="soft" color="accent">
                    {collection.itemCount} item
                    {collection.itemCount === 1 ? "" : "s"}
                  </Chip>
                  <span className="text-[9px] uppercase tracking-wider text-muted">
                    {collection.collectionType}
                  </span>
                </div>
                <span className="text-[10px] text-muted">
                  {formatDate(collection.updatedAt, "MMM d")}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <CollectionForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        initial={editing}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleteCollection}
        onOpenChange={(open) => !open && setDeleteCollection(null)}
        title="Delete this collection?"
        description="The collection is removed, but the vocabulary and grammar notes inside it stay in your library."
        onConfirm={handleDelete}
        loading={deleting}
      />
    </>
  );
}
