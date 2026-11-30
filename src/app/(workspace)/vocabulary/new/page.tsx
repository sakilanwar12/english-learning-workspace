"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Input,
  Label,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { InlineError } from "@/components/ui/states";
import { SelectField } from "@/components/ui/select-field";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { PARTS_OF_SPEECH } from "@/lib/constants";
import { splitCommaValues } from "@/lib/utils";

type WordRow = {
  id: number;
  word: string;
  meaning: string;
  pronunciation: string;
  partOfSpeech: string;
  tags: string;
};

function emptyRow(id: number): WordRow {
  return {
    id,
    word: "",
    meaning: "",
    pronunciation: "",
    partOfSpeech: "",
    tags: "",
  };
}

export default function NewVocabularyPage() {
  const router = useRouter();
  const nextId = useRef(1);
  const [rows, setRows] = useState<WordRow[]>([emptyRow(0)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateRow(id: number, key: keyof WordRow, value: string) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [key]: value } : row)),
    );
  }

  function addRow() {
    setRows((current) => [...current, emptyRow(nextId.current++)]);
  }

  function removeRow(id: number) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  async function save() {
    const words = rows.filter((row) => row.word.trim());
    if (!words.length) {
      setError("Add at least one word.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await apiFetch<{ created: number }>(
        "/api/v1/vocabulary/bulk?mode=create",
        {
          method: "POST",
          body: JSON.stringify({
            words: words.map((row) => ({
              word: row.word.trim(),
              meaning: row.meaning.trim(),
              pronunciation: row.pronunciation.trim(),
              partOfSpeech: row.partOfSpeech,
              synonyms: [],
              antonyms: [],
              examples: [],
              personalNote: "",
              tags: splitCommaValues(row.tags),
              status: "active",
              collectionIds: [],
            })),
          }),
        },
      );
      toast.success(`${result.created} word${result.created === 1 ? "" : "s"} added`);
      router.push("/vocabulary");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not add these words.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        actions={
          <>
            <Link href="/vocabulary">
              <Button variant="outline" isDisabled={saving}>
                <ArrowLeft className="size-4" /> Back
              </Button>
            </Link>
            <Button onPress={save} isDisabled={saving}>
              {saving ? <Spinner size="sm" color="current" /> : "Save"}
            </Button>
          </>
        }
      />

      {error && <InlineError message={error} />}

      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.id} className="surface-card rounded-2xl p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <TextField className="w-full">
                <Label>Word</Label>
                <Input
                  value={row.word}
                  onChange={(event) => updateRow(row.id, "word", event.target.value)}
                  autoComplete="off"
                />
              </TextField>
              <TextField className="w-full">
                <Label>Meaning</Label>
                <Input
                  value={row.meaning}
                  onChange={(event) => updateRow(row.id, "meaning", event.target.value)}
                  autoComplete="off"
                />
              </TextField>
              <TextField className="w-full">
                <Label>Pronunciation</Label>
                <Input
                  value={row.pronunciation}
                  onChange={(event) =>
                    updateRow(row.id, "pronunciation", event.target.value)
                  }
                  autoComplete="off"
                />
              </TextField>
              <SelectField
                label="Part of speech"
                value={row.partOfSpeech || null}
                onChange={(value) => updateRow(row.id, "partOfSpeech", value)}
                placeholder="—"
                options={PARTS_OF_SPEECH.map((value) => ({
                  value,
                  label: value,
                }))}
              />
            </div>
            <div className="mt-3 flex items-end gap-3">
              <TextField className="w-full max-w-md">
                <Label>Tags</Label>
                <Input
                  value={row.tags}
                  onChange={(event) => updateRow(row.id, "tags", event.target.value)}
                  autoComplete="off"
                />
              </TextField>
              <Button
                isIconOnly
                variant="ghost"
                aria-label={`Remove row ${row.id + 1}`}
                className="mb-0.5 text-muted hover:text-danger"
                isDisabled={rows.length === 1}
                onPress={() => removeRow(row.id)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button variant="outline" className="mt-3" onPress={addRow}>
        <Plus className="size-4" /> Add another
      </Button>
    </>
  );
}
