"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  ArrowLeft,
  FolderCog,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, InlineError } from "@/components/ui/states";
import { ModalShell } from "@/components/ui/modal-shell";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import type { GrammarCategory } from "@/types/domain";

export default function GrammarCategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<GrammarCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GrammarCategory | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteCategory, setDeleteCategory] = useState<GrammarCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCategories(await apiFetch<GrammarCategory[]>("/api/v1/grammar-categories"));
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

  function openCreate() {
    setEditing(null);
    setName("");
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(category: GrammarCategory) {
    setEditing(category);
    setName(category.name);
    setFormError("");
    setModalOpen(true);
  }

  async function saveCategory() {
    if (!name.trim()) {
      setFormError("Enter a category name.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        await apiFetch(`/api/v1/grammar-categories/${editing._id}`, {
          method: "PUT",
          body: JSON.stringify({ name: name.trim() }),
        });
        toast.success("Category renamed");
      } else {
        await apiFetch("/api/v1/grammar-categories", {
          method: "POST",
          body: JSON.stringify({ name: name.trim() }),
        });
        toast.success("Category created");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : "Unable to save category.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteCategory) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/v1/grammar-categories/${deleteCategory._id}`, {
        method: "DELETE",
      });
      toast.success("Category deleted");
      setDeleteCategory(null);
      await load();
    } catch (err) {
      toast.danger("Could not delete category", {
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
        eyebrow="Grammar notebook"
        title="Categories"
        description="Keep your notebook structured. Rename default categories or add your own."
        actions={
          <>
            <Button variant="outline" onPress={() => router.push("/grammar")}>
              <ArrowLeft className="size-4" /> All notes
            </Button>
            <Button onPress={openCreate}>
              <Plus className="size-4" /> New category
            </Button>
          </>
        }
      />

      {error && <InlineError message={error} />}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderCog className="size-5" />}
          title="No categories yet"
          description="Create a category to start organising your grammar notes."
          action={<Button onPress={openCreate}>Create category</Button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <div
              key={category._id}
              className="surface-card flex items-center gap-3 rounded-2xl p-4"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <NotebookPen className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {category.name}
                  </p>
                  {category.isDefault && (
                    <Chip size="sm" variant="soft">
                      Default
                    </Chip>
                  )}
                </div>
                <p className="mt-0.5 text-[10px] text-muted">
                  {category.noteCount} note{category.noteCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex shrink-0 gap-0.5">
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label={`Rename ${category.name}`}
                  onPress={() => openEdit(category)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete ${category.name}`}
                  className="text-muted hover:text-danger"
                  isDisabled={category.noteCount > 0}
                  onPress={() => setDeleteCategory(category)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalShell
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? "Rename category" : "New category"}
        description="Use a short name that is easy to scan."
        size="sm"
        footer={
          <>
            <Button variant="tertiary" onPress={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onPress={saveCategory} isDisabled={saving}>
              {saving ? (
                <Spinner size="sm" color="current" />
              ) : editing ? (
                "Save name"
              ) : (
                "Create category"
              )}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {formError && <InlineError message={formError} />}
          <TextField className="w-full" isInvalid={!!formError}>
            <Label>Category name</Label>
            <Input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Relative clauses"
              maxLength={80}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void saveCategory();
                }
              }}
            />
          </TextField>
        </div>
      </ModalShell>

      <ConfirmDialog
        open={!!deleteCategory}
        onOpenChange={(open) => !open && setDeleteCategory(null)}
        title="Delete this category?"
        description={
          deleteCategory?.noteCount
            ? "This category still has notes. Move or delete them first."
            : "This removes the category from your notebook. Notes are not affected because the category is empty."
        }
        onConfirm={handleDelete}
        loading={deleting}
      />
    </>
  );
}
