"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Button,
  Chip,
  Input,
  Label,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import {
  FolderTree,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ModalShell } from "@/components/ui/modal-shell";
import { EmptyState, InlineError } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";

type CategoryRow = {
  name: string;
  total: number;
  published: number;
  draft: number;
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [renaming, setRenaming] = useState<CategoryRow | null>(null);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCategories(await apiFetch<CategoryRow[]>("/api/v1/admin/categories"));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Categories could not be loaded.",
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
    return categories.filter((category) =>
      category.name.toLowerCase().includes(query),
    );
  }, [categories, search]);

  async function rename() {
    if (!renaming) return;
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.danger("Enter a category name");
      return;
    }
    if (trimmed === renaming.name) {
      setRenaming(null);
      return;
    }
    setSaving(true);
    try {
      const result = await apiFetch<{ updated: number }>("/api/v1/admin/categories", {
        method: "PATCH",
        body: JSON.stringify({ oldName: renaming.name, newName: trimmed }),
      });
      toast.success(`Category renamed on ${result.updated} content item(s)`);
      setRenaming(null);
      await load();
    } catch (err) {
      toast.danger("Could not rename category", {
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
        title="Categories"
        description="Categories group learning content in Explore. Renaming updates every content item that uses that category."
        actions={
          <Link href="/admin/vocabulary/new">
            <Button>
              <Plus className="size-4" /> New content
            </Button>
          </Link>
        }
      />

      <div className="mb-4 max-w-md">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search categories"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories..."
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
          icon={<FolderTree className="size-5" />}
          title={search ? "No matching categories" : "No categories yet"}
          description={
            search
              ? "Try another search term."
              : "A category is created whenever you assign one to learning content."
          }
          action={
            search ? (
              <Button variant="outline" onPress={() => setSearch("")}>
                Clear search
              </Button>
            ) : (
              <Link href="/admin/vocabulary/new">
                <Button>Create learning content</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((category) => {
            const publishedRatio =
              category.total > 0 ? (category.published / category.total) * 100 : 0;
            return (
              <article
                key={category.name}
                className="surface-card rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <FolderTree className="size-4" />
                  </span>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    aria-label={`Rename ${category.name}`}
                    onPress={() => {
                      setRenaming(category);
                      setNewName(category.name);
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </div>
                <h2 className="mt-2 text-[13px] font-semibold text-foreground">
                  {category.name}
                </h2>
                <p className="mt-0.5 text-[10px] text-muted">
                  {category.total} content item{category.total === 1 ? "" : "s"}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-secondary">
                  <div
                    className="h-full rounded-full bg-success"
                    style={{ width: `${publishedRatio}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[9px]">
                  <span className="text-muted">
                    {Math.round(publishedRatio)}% published
                  </span>
                  <div className="flex gap-1">
                    <Chip size="sm" variant="soft" color="success">
                      {category.published}
                    </Chip>
                    <Chip size="sm" variant="soft" color="warning">
                      {category.draft}
                    </Chip>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ModalShell
        open={!!renaming}
        onOpenChange={(open) => !open && setRenaming(null)}
        title="Rename category"
        description="All published and draft content in this category will be updated."
        footer={
          <>
            <Button variant="tertiary" onPress={() => setRenaming(null)}>
              Cancel
            </Button>
            <Button onPress={rename} isDisabled={saving}>
              {saving ? <Spinner size="sm" color="current" /> : "Rename category"}
            </Button>
          </>
        }
      >
        <TextField className="w-full">
          <Label>Category name</Label>
          <Input
            autoFocus
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            maxLength={100}
          />
        </TextField>
        <p className="mt-2 text-[10px] leading-5 text-muted">
          If another category already has this name, the content will merge into
          it.
        </p>
      </ModalShell>
    </>
  );
}
