"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Chip,
  Input,
  Label,
  Spinner,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import {
  ArrowLeft,
  ClipboardPaste,
  Eye,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { RichTextEditor } from "@/components/grammar/rich-text-editor";
import { SelectField } from "@/components/ui/select-field";
import { InlineError, PageSkeleton } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import {
  CONTENT_CATEGORIES,
  DIFFICULTIES,
  PARTS_OF_SPEECH,
} from "@/lib/constants";
import { adminContentInputSchema } from "@/lib/validations/collections";
import { formatDate, cn } from "@/lib/utils";
import type { LearningContentItem } from "@/types/domain";

type ContentType = "vocabulary" | "grammar";

type AdminContentDetail = {
  _id: string;
  title: string;
  description: string;
  contentType: ContentType;
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  tags: string[];
  status: "draft" | "published";
  content?: { type: "doc"; content?: unknown[] };
  items: LearningContentItem[];
  publishedAt?: string;
  updatedAt: string;
};

type WordRow = {
  key: string;
  word: string;
  meaning: string;
  pronunciation: string;
  partOfSpeech: string;
  synonyms: string;
  antonyms: string;
  examples: string;
  tags: string;
};

function newRow(partial?: Partial<WordRow>): WordRow {
  return {
    key: crypto.randomUUID(),
    word: "",
    meaning: "",
    pronunciation: "",
    partOfSpeech: "",
    synonyms: "",
    antonyms: "",
    examples: "",
    tags: "",
    ...partial,
  };
}

const emptyDoc = { type: "doc", content: [{ type: "paragraph" }] };

export function AdminContentEditor({ contentType }: { contentType: ContentType }) {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const isNew = id === "new";
  const basePath = `/admin/${contentType}`;

  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(
    contentType === "vocabulary" ? "Daily Vocabulary" : "Grammar Rules",
  );
  const [difficulty, setDifficulty] = useState<
    "beginner" | "intermediate" | "advanced"
  >("intermediate");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [content, setContent] = useState<Record<string, unknown>>(emptyDoc);
  const [rows, setRows] = useState<WordRow[]>([newRow()]);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteValue, setPasteValue] = useState("");

  const load = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    setError("");
    try {
      const detail = await apiFetch<AdminContentDetail>(
        `/api/v1/admin/content/${id}`,
      );
      setTitle(detail.title);
      setDescription(detail.description);
      setCategory(detail.category);
      setDifficulty(detail.difficulty);
      setTags(detail.tags.join(", "));
      setStatus(detail.status);
      setContent(detail.content || emptyDoc);
      setRows(
        detail.items.length
          ? detail.items.map((item) =>
              newRow({
                word: item.word,
                meaning: item.meaning,
                pronunciation: item.pronunciation,
                partOfSpeech: item.partOfSpeech,
                synonyms: item.synonyms.join(", "),
                antonyms: item.antonyms.join(", "),
                examples: item.examples.join("\n"),
                tags: item.tags.join(", "),
              }),
            )
          : [newRow()],
      );
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "This content could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    void load();
  }, [load]);

  const categoryOptions = useMemo(() => {
    const values = new Set(CONTENT_CATEGORIES);
    if (category) values.add(category);
    return Array.from(values).map((value) => ({ value, label: value }));
  }, [category]);

  function updateRow(key: string, field: keyof WordRow, value: string) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  }

  function parsePaste() {
    const lines = pasteValue
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) {
      toast.danger("Nothing to import", {
        description: "Paste at least one row first.",
      });
      return;
    }
    const parsed = lines.map((line) => {
      const cells = line.split("\t");
      return newRow({
        word: (cells[0] || "").trim(),
        meaning: (cells[1] || "").trim(),
        pronunciation: (cells[2] || "").trim(),
        partOfSpeech: (cells[3] || "").trim(),
        synonyms: (cells[4] || "").trim(),
        antonyms: (cells[5] || "").trim(),
        examples: (cells[6] || "").trim(),
        tags: (cells[7] || "").trim(),
      });
    });
    setRows((current) => [...current.filter((row) => row.word.trim()), ...parsed]);
    setPasteValue("");
    setPasteOpen(false);
    toast.success(`${parsed.length} row${parsed.length === 1 ? "" : "s"} added`);
  }

  async function save() {
    const cleanRows = rows
      .filter((row) => row.word.trim())
      .map((row) => ({
        word: row.word.trim(),
        meaning: row.meaning.trim(),
        pronunciation: row.pronunciation.trim(),
        partOfSpeech: row.partOfSpeech.trim(),
        synonyms: row.synonyms
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        antonyms: row.antonyms
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        examples: row.examples
          .split(/\r?\n/)
          .map((value) => value.trim())
          .filter(Boolean),
        tags: row.tags
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
      }));

    if (contentType === "vocabulary" && cleanRows.length === 0) {
      setError("Add at least one vocabulary word before saving.");
      return;
    }

    const payload = {
      title,
      description,
      contentType,
      difficulty,
      category,
      tags: tags
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      status,
      content: contentType === "grammar" ? content : undefined,
      items: contentType === "vocabulary" ? cleanRows : [],
    };
    const parsed = adminContentInputSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check the form.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (isNew) {
        const created = await apiFetch<{ _id: string }>("/api/v1/admin/content", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        toast.success(
          status === "published" ? "Published to Explore" : "Draft created",
        );
        router.replace(`${basePath}/${created._id}`);
      } else {
        await apiFetch(`/api/v1/admin/content/${id}`, {
          method: "PUT",
          body: JSON.stringify(parsed.data),
        });
        setSavedAt(new Date().toISOString());
        toast.success(
          status === "published" ? "Content updated and published" : "Draft saved",
        );
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Could not save content.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageSkeleton />;
  if (error && !isNew && !title) {
    return (
      <div className="space-y-3">
        <InlineError message={error} />
        <Link href={basePath}>
          <Button variant="outline">Back to list</Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={contentType === "vocabulary" ? "Vocabulary set" : "Grammar guide"}
        title={isNew ? `New ${contentType === "vocabulary" ? "set" : "guide"}` : title || "Untitled"}
        description={
          isNew
            ? "Create learning content that every user can explore."
            : `Last saved ${formatDate(savedAt || new Date().toISOString(), "MMM d, h:mm a")}`
        }
        actions={
          <>
            <Link
              href={basePath}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent"
            >
              <ArrowLeft className="size-3.5" /> All{" "}
              {contentType === "vocabulary" ? "sets" : "guides"}
            </Link>
            {status === "published" && !isNew && (
              <Link href={`/explore/${id}`} target="_blank">
                <Button variant="outline">
                  <Eye className="size-4" /> Preview
                </Button>
              </Link>
            )}
            <Button onPress={save} isDisabled={saving}>
              {saving ? (
                <Spinner size="sm" color="current" />
              ) : (
                <>
                  <Save className="size-4" />
                  {status === "published" ? "Save & publish" : "Save draft"}
                </>
              )}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          {error && <InlineError message={error} />}
          <section className="surface-card rounded-2xl p-5">
            <div className="space-y-4">
              <TextField className="w-full">
                <Label>Title</Label>
                <Input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={
                    contentType === "vocabulary"
                      ? "e.g. 30 IELTS Academic Words"
                      : "e.g. Mastering the Present Perfect"
                  }
                  maxLength={200}
                />
              </TextField>
              <TextField className="w-full">
                <Label>Description</Label>
                <TextArea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="A short summary shown on the Explore card."
                />
              </TextField>
            </div>
          </section>

          {contentType === "vocabulary" ? (
            <section className="surface-card rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Vocabulary items
                  </h2>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {rows.filter((row) => row.word.trim()).length} word
                    {rows.filter((row) => row.word.trim()).length === 1 ? "" : "s"}{" "}
                    · inline editing, add rows, or paste from a spreadsheet
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => setPasteOpen((value) => !value)}
                  >
                    <ClipboardPaste className="size-3.5" /> Paste rows
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => setRows((current) => [...current, newRow()])}
                  >
                    <Plus className="size-3.5" /> Add row
                  </Button>
                </div>
              </div>

              {pasteOpen && (
                <div className="mt-3 rounded-xl border border-accent/20 bg-accent-soft/30 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-foreground">
                        Paste tab-separated rows
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        Column order: Word · Meaning · Pronunciation · Part of
                        speech · Synonyms · Antonyms · Examples · Tags
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close paste panel"
                      onClick={() => setPasteOpen(false)}
                      className="text-muted hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                  <TextArea
                    className="mt-2 w-full font-mono text-[10px]"
                    rows={6}
                    value={pasteValue}
                    onChange={(event) => setPasteValue(event.target.value)}
                    placeholder={"lucid\tclear and easy to understand\t/ˈluːsɪd/\tAdjective\tclear, coherent\tconfusing\tA lucid explanation.\tIELTS"}
                  />
                  <div className="mt-2 flex gap-1.5">
                    <Button size="sm" onPress={parsePaste}>
                      Import rows
                    </Button>
                    <Button
                      size="sm"
                      variant="tertiary"
                      onPress={() => {
                        setPasteValue("");
                        setPasteOpen(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div className="mt-3 overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[980px] border-collapse text-[10px]">
                  <thead>
                    <tr className="bg-surface-secondary/50 text-left text-[8px] font-bold uppercase tracking-wider text-muted">
                      <th className="w-8 border-b border-border px-2 py-2">#</th>
                      <th className="min-w-[130px] border-b border-border px-2 py-2">
                        Word *
                      </th>
                      <th className="min-w-[180px] border-b border-border px-2 py-2">
                        Meaning
                      </th>
                      <th className="min-w-[100px] border-b border-border px-2 py-2">
                        Pronunciation
                      </th>
                      <th className="min-w-[100px] border-b border-border px-2 py-2">
                        Part of speech
                      </th>
                      <th className="min-w-[110px] border-b border-border px-2 py-2">
                        Synonyms
                      </th>
                      <th className="min-w-[110px] border-b border-border px-2 py-2">
                        Antonyms
                      </th>
                      <th className="min-w-[160px] border-b border-border px-2 py-2">
                        Examples
                      </th>
                      <th className="min-w-[100px] border-b border-border px-2 py-2">
                        Tags
                      </th>
                      <th className="w-8 border-b border-border px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={row.key} className="border-b border-separator last:border-0">
                        <td className="px-2 py-1 text-center text-muted">
                          {index + 1}
                        </td>
                        <td className="p-1">
                          <input
                            value={row.word}
                            onChange={(event) =>
                              updateRow(row.key, "word", event.target.value)
                            }
                            placeholder="Word"
                            className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            value={row.meaning}
                            onChange={(event) =>
                              updateRow(row.key, "meaning", event.target.value)
                            }
                            placeholder="Meaning"
                            className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            value={row.pronunciation}
                            onChange={(event) =>
                              updateRow(row.key, "pronunciation", event.target.value)
                            }
                            placeholder="/..."
                            className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          />
                        </td>
                        <td className="p-1">
                          <select
                            value={row.partOfSpeech}
                            onChange={(event) =>
                              updateRow(row.key, "partOfSpeech", event.target.value)
                            }
                            className="w-full rounded-md border border-transparent bg-transparent px-1 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          >
                            <option value="">—</option>
                            {PARTS_OF_SPEECH.map((part) => (
                              <option key={part} value={part}>
                                {part}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-1">
                          <input
                            value={row.synonyms}
                            onChange={(event) =>
                              updateRow(row.key, "synonyms", event.target.value)
                            }
                            placeholder="comma, separated"
                            className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            value={row.antonyms}
                            onChange={(event) =>
                              updateRow(row.key, "antonyms", event.target.value)
                            }
                            placeholder="comma, separated"
                            className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          />
                        </td>
                        <td className="p-1">
                          <textarea
                            value={row.examples}
                            onChange={(event) =>
                              updateRow(row.key, "examples", event.target.value)
                            }
                            rows={2}
                            placeholder="One per line"
                            className="w-full resize-y rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            value={row.tags}
                            onChange={(event) =>
                              updateRow(row.key, "tags", event.target.value)
                            }
                            placeholder="comma, separated"
                            className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-[10px] text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                          />
                        </td>
                        <td className="p-1">
                          <button
                            type="button"
                            aria-label={`Delete row ${index + 1}`}
                            onClick={() =>
                              setRows((current) =>
                                current.length === 1
                                  ? [newRow()]
                                  : current.filter((item) => item.key !== row.key),
                              )
                            }
                            className="flex size-6 items-center justify-center rounded text-muted hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[9px] text-muted">
                Only the word column is required. Commas separate synonyms,
                antonyms and tags. Each line becomes a separate example.
              </p>
            </section>
          ) : (
            <section className="surface-card rounded-2xl p-4">
              <h2 className="text-sm font-semibold text-foreground">
                Grammar content
              </h2>
              <p className="mt-0.5 text-[10px] text-muted">
                Rich text with headings, lists, tables, links and quotes. Stored as
                structured JSON and rendered safely.
              </p>
              <div className="mt-3">
                <RichTextEditor
                  content={content}
                  onChange={setContent}
                  placeholder="Explain the rule, then show examples and common mistakes..."
                  minHeight="360px"
                />
              </div>
              <p className="mt-2 text-[9px] text-muted">
                Tip: use headings for “Rule”, “Examples” and “Common mistakes” so
                the guide is easy to scan.
              </p>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <section className="surface-card rounded-2xl p-4">
            <h2 className="text-xs font-semibold text-foreground">
              Publishing
            </h2>
            <div className="mt-3 space-y-3">
              <SelectField
                label="Status"
                value={status}
                onChange={(value) => setStatus(value as "draft" | "published")}
                options={[
                  { value: "draft", label: "Draft — admin only" },
                  { value: "published", label: "Published — visible in Explore" },
                ]}
              />
              <div
                className={cn(
                  "rounded-lg border px-3 py-2 text-[10px] leading-4",
                  status === "published"
                    ? "border-success/20 bg-success-soft text-success-soft-foreground"
                    : "border-warning/20 bg-warning-soft text-warning-soft-foreground",
                )}
              >
                {status === "published"
                  ? "Learners can find, bookmark and copy this content."
                  : "Only administrators can see this content right now."}
              </div>
              <Button fullWidth onPress={save} isDisabled={saving}>
                {saving ? <Spinner size="sm" color="current" /> : "Save content"}
              </Button>
              {!isNew && (
                <p className="text-center text-[9px] text-muted">
                  {status === "published"
                    ? "Updates are visible immediately."
                    : "Publish when the content is ready."}
                </p>
              )}
            </div>
          </section>

          <section className="surface-card rounded-2xl p-4">
            <h2 className="text-xs font-semibold text-foreground">
              Classification
            </h2>
            <div className="mt-3 space-y-3">
              <SelectField
                label="Category"
                value={category}
                onChange={setCategory}
                options={categoryOptions}
              />
              <SelectField
                label="Difficulty"
                value={difficulty}
                onChange={(value) =>
                  setDifficulty(value as "beginner" | "intermediate" | "advanced")
                }
                options={DIFFICULTIES.map((value) => ({
                  value,
                  label: value.charAt(0).toUpperCase() + value.slice(1),
                }))}
              />
              <TextField className="w-full">
                <Label>Tags</Label>
                <Input
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="ielts, academic, writing"
                />
              </TextField>
              <p className="text-[9px] leading-4 text-muted">
                Separate tags with commas. Tags help learners search Explore.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface-secondary/40 p-4">
            <h2 className="text-xs font-semibold text-foreground">
              Content summary
            </h2>
            <div className="mt-2 space-y-1.5 text-[10px]">
              <div className="flex justify-between">
                <span className="text-muted">Type</span>
                <span className="capitalize text-foreground">{contentType}</span>
              </div>
              {contentType === "vocabulary" && (
                <div className="flex justify-between">
                  <span className="text-muted">Words</span>
                  <span className="text-foreground">
                    {rows.filter((row) => row.word.trim()).length}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Status</span>
                <Chip
                  size="sm"
                  variant="soft"
                  color={status === "published" ? "success" : "warning"}
                >
                  {status}
                </Chip>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
