"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Chip,
  FieldError,
  Input,
  Label,
  Spinner,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  History,
  Save,
  Settings2,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SelectField } from "@/components/ui/select-field";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, InlineError, PageSkeleton } from "@/components/ui/states";
import { RichTextEditor } from "@/components/grammar/rich-text-editor";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { splitCommaValues, splitLines } from "@/lib/utils";
import type { GrammarCategory, GrammarNote } from "@/types/domain";

type SaveState = "saved" | "saving" | "unsaved" | "error";

export function GrammarWorkspace({ noteId }: { noteId?: string }) {
  const router = useRouter();
  const [categories, setCategories] = useState<GrammarCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [serverError, setServerError] = useState("");
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [content, setContent] = useState<Record<string, unknown>>({
    type: "doc",
    content: [{ type: "paragraph" }],
  });
  const [personalSummary, setPersonalSummary] = useState("");
  const [examplesText, setExamplesText] = useState("");
  const [mistakesText, setMistakesText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [currentId, setCurrentId] = useState(noteId || "");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [titleError, setTitleError] = useState("");
  const lastSavedRef = useRef("");
  const saveSequence = useRef(0);

  const buildPayload = useCallback(
    () => ({
      title: title.trim(),
      categoryId,
      content,
      personalSummary,
      examples: splitLines(examplesText),
      commonMistakes: splitLines(mistakesText),
      tags: splitCommaValues(tagsText),
    }),
    [title, categoryId, content, personalSummary, examplesText, mistakesText, tagsText],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const cats = await apiFetch<GrammarCategory[]>("/api/v1/grammar-categories");
        if (cancelled) return;
        setCategories(cats);
        if (noteId) {
          const note = await apiFetch<GrammarNote>(`/api/v1/grammar-notes/${noteId}`);
          if (cancelled) return;
          setTitle(note.title);
          setCategoryId(
            typeof note.categoryId === "string"
              ? note.categoryId
              : note.categoryId._id,
          );
          setContent(note.content || { type: "doc", content: [{ type: "paragraph" }] });
          setPersonalSummary(note.personalSummary || "");
          setExamplesText((note.examples || []).join("\n"));
          setMistakesText((note.commonMistakes || []).join("\n"));
          setTagsText((note.tags || []).join(", "));
          setCurrentId(note._id);
          lastSavedRef.current = JSON.stringify({
            title: note.title,
            categoryId:
              typeof note.categoryId === "string"
                ? note.categoryId
                : note.categoryId._id,
            content: note.content,
            personalSummary: note.personalSummary || "",
            examples: note.examples || [],
            commonMistakes: note.commonMistakes || [],
            tags: note.tags || [],
          });
          setSaveState("saved");
        } else {
          setCategoryId(cats[0]?._id || "");
          lastSavedRef.current = JSON.stringify({
            title: "",
            categoryId: cats[0]?._id || "",
            content: { type: "doc", content: [{ type: "paragraph" }] },
            personalSummary: "",
            examples: [],
            commonMistakes: [],
            tags: [],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiClientError
              ? err.message
              : "This note could not be loaded.",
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
  }, [noteId]);

  const persist = useCallback(
    async (manual = false) => {
      const payload = buildPayload();
      if (!payload.title) {
        if (manual) setTitleError("Give your note a title before saving.");
        return;
      }
      if (!payload.categoryId) {
        if (manual) setServerError("Choose a category before saving.");
        return;
      }
      const serialized = JSON.stringify(payload);
      if (!manual && serialized === lastSavedRef.current) return;

      const sequence = ++saveSequence.current;
      setSaveState("saving");
      setServerError("");
      setTitleError("");
      try {
        let saved: GrammarNote;
        if (currentId) {
          saved = await apiFetch<GrammarNote>(`/api/v1/grammar-notes/${currentId}`, {
            method: "PUT",
            body: serialized,
          });
        } else {
          saved = await apiFetch<GrammarNote>("/api/v1/grammar-notes", {
            method: "POST",
            body: serialized,
          });
          setCurrentId(saved._id);
          window.history.replaceState({}, "", `/grammar/${saved._id}`);
        }
        if (sequence === saveSequence.current) {
          lastSavedRef.current = serialized;
          setSaveState("saved");
          setLastSaved(new Date());
        }
      } catch (err) {
        if (sequence === saveSequence.current) {
          setSaveState("error");
          const message =
            err instanceof ApiClientError
              ? err.message
              : "Your note could not be saved.";
          setServerError(message);
          if (manual) toast.danger("Save failed", { description: message });
        }
      }
    },
    [buildPayload, currentId],
  );

  useEffect(() => {
    if (loading || !categories.length) return;
    const payload = buildPayload();
    if (!payload.title || !payload.categoryId) {
      setSaveState("unsaved");
      return;
    }
    const serialized = JSON.stringify(payload);
    if (serialized === lastSavedRef.current) {
      setSaveState("saved");
      return;
    }
    setSaveState("unsaved");
    const timer = setTimeout(() => {
      void persist(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, [buildPayload, categories.length, loading, persist]);

  async function handleDelete() {
    if (!currentId) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/v1/grammar-notes/${currentId}`, { method: "DELETE" });
      toast.success("Grammar note deleted");
      router.push("/grammar");
    } catch (err) {
      toast.danger("Delete failed", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <PageSkeleton />;
  if (loadError) {
    return (
      <EmptyState
        title="Note unavailable"
        description={loadError}
        action={
          <Button variant="outline" onPress={() => router.push("/grammar")}>
            Back to notebook
          </Button>
        }
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Grammar notebook"
        title={currentId ? "Edit grammar note" : "New grammar note"}
        description="Write rules in your own words. The editor autosaves as you work."
        actions={
          <>
            <Link
              href="/grammar"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent"
            >
              <ArrowLeft className="size-3.5" /> All notes
            </Link>
            <span
              className={`hidden items-center gap-1.5 text-[10px] sm:flex ${
                saveState === "error" ? "text-danger" : "text-muted"
              }`}
            >
              {saveState === "saving" ? (
                <Spinner size="sm" />
              ) : saveState === "saved" ? (
                <CheckCircle2 className="size-3.5 text-success" />
              ) : (
                <Clock3 className="size-3.5" />
              )}
              {saveState === "saving"
                ? "Saving..."
                : saveState === "saved"
                  ? lastSaved
                    ? `Saved ${lastSaved.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : "Saved"
                  : saveState === "error"
                    ? "Unsaved changes"
                    : "Unsaved changes"}
            </span>
            <Button onPress={() => persist(true)} isDisabled={saveState === "saving"}>
              <Save className="size-4" /> Save now
            </Button>
          </>
        }
      />

      {serverError && (
        <div className="mb-4">
          <InlineError message={serverError} />
        </div>
      )}

      {!categories.length ? (
        <EmptyState
          title="Create a category first"
          description="Your grammar notes need a category. Default categories are created with your account, but you can add your own."
          action={
            <Button onPress={() => router.push("/grammar/categories")}>
              Manage categories
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            <div className="surface-card rounded-2xl p-4 sm:p-5">
              <TextField
                name="title"
                isInvalid={!!titleError}
                validationBehavior="aria"
                className="w-full"
              >
                <Label>Title</Label>
                <Input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Present perfect vs. past simple"
                  className="text-base font-semibold"
                  maxLength={200}
                />
                {titleError && <FieldError>{titleError}</FieldError>}
              </TextField>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Category"
                  value={categoryId || null}
                  onChange={setCategoryId}
                  placeholder="Choose a category"
                  options={categories.map((category) => ({
                    value: category._id,
                    label: category.name,
                  }))}
                />
                <TextField name="tags" className="w-full">
                  <Label>Tags</Label>
                  <Input
                    value={tagsText}
                    onChange={(event) => setTagsText(event.target.value)}
                    placeholder="tense, writing, ielts"
                  />
                </TextField>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Note content
                </p>
                <Link
                  href="/grammar/categories"
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-accent hover:underline"
                >
                  <Settings2 className="size-3" /> Manage categories
                </Link>
              </div>
              <RichTextEditor
                content={content}
                onChange={setContent}
                placeholder="Write the rule, when to use it, and how it works..."
              />
            </div>

            <div className="surface-card rounded-2xl p-4 sm:p-5">
              <h2 className="text-sm font-semibold text-foreground">
                Personal summary
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Explain the rule as if you were teaching it to yourself.
              </p>
              <TextArea
                aria-label="Personal summary"
                value={personalSummary}
                onChange={(event) => setPersonalSummary(event.target.value)}
                rows={4}
                placeholder="The simplest version of this rule..."
                className="mt-3"
              />
            </div>
          </div>

          <aside className="space-y-4">
            <div className="surface-card rounded-2xl p-4">
              <h2 className="text-sm font-semibold text-foreground">Examples</h2>
              <p className="mt-0.5 text-[11px] leading-5 text-muted">
                One example per line. These are separate from the rich text
                content.
              </p>
              <TextArea
                aria-label="Examples"
                value={examplesText}
                onChange={(event) => setExamplesText(event.target.value)}
                rows={5}
                placeholder={"I have lived here for five years.\nShe has just finished."}
                className="mt-3 text-xs"
              />
            </div>

            <div className="surface-card rounded-2xl p-4">
              <h2 className="text-sm font-semibold text-foreground">
                Common mistakes
              </h2>
              <p className="mt-0.5 text-[11px] leading-5 text-muted">
                The errors you want to catch next time.
              </p>
              <TextArea
                aria-label="Common mistakes"
                value={mistakesText}
                onChange={(event) => setMistakesText(event.target.value)}
                rows={5}
                placeholder={"I have seen him yesterday. ❌\nI saw him yesterday. ✅"}
                className="mt-3 text-xs"
              />
            </div>

            <div className="surface-card rounded-2xl p-4">
              <div className="flex items-center gap-2">
                <History className="size-4 text-accent" />
                <p className="text-xs font-semibold text-foreground">
                  Autosave is on
                </p>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-muted">
                Your note is saved to MongoDB as structured editor JSON. Nothing
                is rendered as untrusted HTML.
              </p>
              {currentId && (
                <Button
                  variant="danger-soft"
                  fullWidth
                  size="sm"
                  className="mt-3"
                  onPress={() => setDeleteOpen(true)}
                >
                  <Trash2 className="size-3.5" /> Delete note
                </Button>
              )}
            </div>

            {currentId && (
              <Chip size="sm" variant="soft" color="accent" className="ml-1">
                Note ID {currentId.slice(-6)}
              </Chip>
            )}
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this grammar note?"
        description="The note will be removed from your notebook and from any collections. This cannot be undone."
        onConfirm={handleDelete}
        loading={deleting}
      />
    </>
  );
}
