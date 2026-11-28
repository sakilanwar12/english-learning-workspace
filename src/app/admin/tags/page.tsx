"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Input,
  Label,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import { Hash, Pencil, Search, Tag } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ModalShell } from "@/components/ui/modal-shell";
import { EmptyState, InlineError } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";

type TagRow = { tag: string; count: number };

export default function AdminTagsPage() {
  const [tags, setTags] = useState<TagRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [renaming, setRenaming] = useState<TagRow | null>(null);
  const [newTag, setNewTag] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTags(await apiFetch<TagRow[]>("/api/v1/admin/tags"));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Tags could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tags.filter((entry) => entry.tag.toLowerCase().includes(query));
  }, [tags, search]);

  async function rename() {
    if (!renaming) return;
    const trimmed = newTag.trim();
    if (!trimmed) {
      toast.danger("Enter a tag");
      return;
    }
    if (trimmed === renaming.tag) {
      setRenaming(null);
      return;
    }
    setSaving(true);
    try {
      const result = await apiFetch<{ updated: number }>("/api/v1/admin/tags", {
        method: "PATCH",
        body: JSON.stringify({ oldTag: renaming.tag, newTag: trimmed }),
      });
      toast.success(`Tag renamed on ${result.updated} record(s)`);
      setRenaming(null);
      await load();
    } catch (err) {
      toast.danger("Could not rename tag", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Content taxonomy"
        title="Tags"
        description="Tags add fine-grained topics to learning content and vocabulary items. Rename a tag everywhere at once."
      />

      <div className="mb-4 max-w-md">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search tags"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tags..."
            className="w-full pl-9"
          />
        </div>
      </div>

      {error && <InlineError message={error} />}
      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Tag className="size-5" />}
          title={search ? "No matching tags" : "No tags yet"}
          description={
            search
              ? "Try another search term."
              : "Add comma-separated tags while creating learning content."
          }
          action={
            search ? (
              <Button variant="outline" onPress={() => setSearch("")}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="surface-card overflow-hidden rounded-2xl">
          <div className="divide-y divide-separator">
            {visible.map((entry) => (
              <div
                key={entry.tag}
                className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-secondary/30"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <Hash className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-foreground">
                    {entry.tag}
                  </p>
                  <p className="text-[9px] text-muted">
                    Used {entry.count} time{entry.count === 1 ? "" : "s"} across
                    content and vocabulary items
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-[9px] text-muted">
                    {entry.count}
                  </span>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label={`Rename ${entry.tag}`}
                    onPress={() => {
                      setRenaming(entry);
                      setNewTag(entry.tag);
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ModalShell
        open={!!renaming}
        onOpenChange={(open) => !open && setRenaming(null)}
        title="Rename tag"
        description="Every content piece and vocabulary item using this tag will be updated. If the new tag already exists, the tags merge."
        footer={
          <>
            <Button variant="tertiary" onPress={() => setRenaming(null)}>
              Cancel
            </Button>
            <Button onPress={rename} isDisabled={saving}>
              {saving ? <Spinner size="sm" color="current" /> : "Rename tag"}
            </Button>
          </>
        }
      >
        <TextField className="w-full">
          <Label>Tag</Label>
          <Input
            autoFocus
            value={newTag}
            onChange={(event) => setNewTag(event.target.value)}
            maxLength={40}
          />
        </TextField>
      </ModalShell>
    </>
  );
}
