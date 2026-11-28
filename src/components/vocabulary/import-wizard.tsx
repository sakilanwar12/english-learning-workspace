"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Chip,
  ProgressBar,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  RefreshCw,
  UploadCloud,
} from "lucide-react";
import { ModalShell } from "@/components/ui/modal-shell";
import { SelectField } from "@/components/ui/select-field";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import type { ImportParseResult } from "@/types/domain";

const TARGET_FIELDS = [
  { value: "word", label: "Word", required: true },
  { value: "meaning", label: "Meaning", required: false },
  { value: "pronunciation", label: "Pronunciation", required: false },
  { value: "partOfSpeech", label: "Part of speech", required: false },
  { value: "synonyms", label: "Synonyms", required: false },
  { value: "antonyms", label: "Antonyms", required: false },
  { value: "examples", label: "Examples", required: false },
  { value: "personalNote", label: "Personal note", required: false },
  { value: "tags", label: "Tags", required: false },
] as const;

const ALIASES: Record<string, string[]> = {
  word: ["word", "vocabulary", "term", "english word"],
  meaning: ["meaning", "definition", "bangla meaning", "bengali", "english meaning"],
  pronunciation: ["pronunciation", "ipa", "phonetic"],
  partOfSpeech: ["part of speech", "pos", "type", "word type"],
  synonyms: ["synonyms", "synonym"],
  antonyms: ["antonyms", "antonym"],
  examples: ["examples", "example", "example sentence", "sentences"],
  personalNote: ["personal note", "note", "notes"],
  tags: ["tags", "tag"],
};

type Step = "upload" | "map" | "preview" | "complete";

type ImportResult = {
  job: {
    id: string;
    status: "completed" | "partial" | "failed";
    totalRows: number;
    importedRows: number;
    invalidRows: number;
    errors: string[];
  };
};

export function ImportWizard({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("upload");
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parseResult, setParseResult] = useState<ImportParseResult | null>(null);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);

  useEffect(() => {
    if (!open) {
      const timer = setTimeout(() => {
        setStep("upload");
        setParseResult(null);
        setFieldMapping({});
        setError("");
        setResult(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [open]);

  function autoMap(headers: string[]) {
    const mapping: Record<string, string> = {};
    for (const target of TARGET_FIELDS) {
      const aliases = [target.value.toLowerCase(), target.label.toLowerCase(), ...(ALIASES[target.value] || [])];
      const header = headers.find((item) =>
        aliases.includes(item.trim().toLowerCase()),
      );
      if (header) mapping[target.value] = header;
    }
    return mapping;
  }

  async function handleFile(file: File) {
    setError("");
    setParsing(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const data = await apiFetch<ImportParseResult>(
        "/api/v1/vocabulary/import/parse",
        { method: "POST", body: form },
      );
      setParseResult(data);
      setFieldMapping(autoMap(data.headers));
      setStep("map");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "The file could not be read.",
      );
    } finally {
      setParsing(false);
    }
  }

  async function confirmImport() {
    if (!parseResult) return;
    if (!fieldMapping.word) {
      setError("Choose the column that contains the words.");
      return;
    }
    const mapping: Record<string, string> = {};
    for (const [field, header] of Object.entries(fieldMapping)) {
      if (header) mapping[header] = field;
    }

    setError("");
    setImporting(true);
    try {
      const data = await apiFetch<ImportResult>(
        "/api/v1/vocabulary/import/confirm",
        {
          method: "POST",
          body: JSON.stringify({
            fileName: parseResult.fileName,
            format: parseResult.format,
            headers: parseResult.headers,
            rows: parseResult.rows,
            mapping,
          }),
        },
      );
      setResult(data);
      setStep("complete");
      if (data.job.importedRows > 0) {
        toast.success("Import complete", {
          description: `${data.job.importedRows} words were added.`,
        });
        onImported?.();
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "The import could not be completed.",
      );
    } finally {
      setImporting(false);
    }
  }

  const previewColumns = useMemo(() => {
    const fields = Object.entries(fieldMapping)
      .filter(([, header]) => header)
      .slice(0, 4);
    return fields;
  }, [fieldMapping]);

  const stepIndex = ["upload", "map", "preview", "complete"].indexOf(step);

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      title="Import vocabulary"
      description="Bring words from CSV or Excel. You will map columns and review errors before anything is saved."
      size="lg"
      footer={
        step === "upload" ? (
          <Button variant="tertiary" onPress={() => onOpenChange(false)}>
            Cancel
          </Button>
        ) : step === "map" ? (
          <>
            <Button
              variant="tertiary"
              onPress={() => {
                setStep("upload");
                setParseResult(null);
                setError("");
              }}
            >
              <ArrowLeft className="size-4" /> Back
            </Button>
            <Button
              onPress={() => {
                if (!fieldMapping.word) {
                  setError("Choose the column that contains the words.");
                  return;
                }
                setError("");
                setStep("preview");
              }}
            >
              Preview import
            </Button>
          </>
        ) : step === "preview" ? (
          <>
            <Button variant="tertiary" onPress={() => setStep("map")}>
              <ArrowLeft className="size-4" /> Mapping
            </Button>
            <Button onPress={confirmImport} isDisabled={importing}>
              {importing ? (
                <Spinner size="sm" color="current" />
              ) : (
                `Import ${parseResult?.rows.length || 0} rows`
              )}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              onPress={() => {
                setStep("upload");
                setParseResult(null);
                setFieldMapping({});
                setResult(null);
                setError("");
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
            >
              <RefreshCw className="size-4" /> Import another
            </Button>
            <Button onPress={() => onOpenChange(false)}>Done</Button>
          </>
        )
      }
    >
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted">
          <span>Upload</span>
          <span>Map</span>
          <span>Preview</span>
          <span>Done</span>
        </div>
        <ProgressBar
          aria-label="Import progress"
          value={((stepIndex + 1) / 4) * 100}
          size="sm"
        >
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
          {error}
        </div>
      )}

      {step === "upload" && (
        <div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="group flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-secondary/40 px-6 py-14 text-center transition-colors hover:border-accent/40 hover:bg-accent-soft/25"
          >
            {parsing ? (
              <Spinner size="lg" />
            ) : (
              <>
                <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <UploadCloud className="size-6" />
                </span>
                <span className="text-sm font-semibold text-foreground">
                  Choose a CSV or XLSX file
                </span>
                <span className="mt-1 text-xs text-muted">
                  Up to 5 MB and 2,000 rows
                </span>
              </>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-surface-secondary px-3.5 py-3">
            <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-muted" />
            <p className="text-[11px] leading-5 text-muted">
              The first row should contain column names. CSV exports from Excel,
              Google Sheets and Numbers are supported.
            </p>
          </div>
        </div>
      )}

      {step === "map" && parseResult && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip size="sm" variant="soft" color="accent">
              {parseResult.fileName}
            </Chip>
            <Chip size="sm" variant="soft">
              {parseResult.totalRows} data rows
            </Chip>
            {parseResult.truncated && (
              <Chip size="sm" variant="soft" color="warning">
                First 2,000 rows only
              </Chip>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {TARGET_FIELDS.map((field) => (
              <SelectField
                key={field.value}
                label={field.required ? `${field.label} *` : field.label}
                value={fieldMapping[field.value] || null}
                placeholder="Not imported"
                options={parseResult.headers.map((header) => ({
                  value: header,
                  label: header,
                }))}
                onChange={(header) => {
                  setFieldMapping((current) => {
                    const next = { ...current };
                    for (const [key, value] of Object.entries(next)) {
                      if (value === header) delete next[key];
                    }
                    next[field.value] = header;
                    return next;
                  });
                }}
              />
            ))}
          </div>
          <p className="text-[11px] leading-5 text-muted">
            <strong className="font-semibold text-foreground">Word</strong> is
            required. Synonyms and tags can be comma-separated; examples can use
            line breaks or a pipe (|).
          </p>
        </div>
      )}

      {step === "preview" && parseResult && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted">
              Showing the first {Math.min(8, parseResult.rows.length)} of{" "}
              {parseResult.rows.length} rows.
            </p>
            <Chip size="sm" variant="soft" color="success">
              {previewColumns.length} mapped fields
            </Chip>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead className="bg-surface-secondary">
                <tr>
                  {previewColumns.map(([field]) => (
                    <th
                      key={field}
                      className="border-b border-border px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted"
                    >
                      {TARGET_FIELDS.find((item) => item.value === field)?.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parseResult.rows.slice(0, 8).map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-separator last:border-0">
                    {previewColumns.map(([field, header]) => {
                      const headerIndex = parseResult.headers.indexOf(header);
                      return (
                        <td
                          key={field}
                          className="max-w-[260px] truncate px-3 py-2 text-xs text-foreground"
                        >
                          {row[headerIndex] || (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] leading-5 text-muted">
            Invalid rows are reported after import. Valid rows are saved; no
            errors are silently discarded.
          </p>
        </div>
      )}

      {step === "complete" && result && (
        <div className="py-2">
          <span
            className={`mb-4 flex size-12 items-center justify-center rounded-2xl ${
              result.job.status === "failed"
                ? "bg-danger-soft text-danger"
                : "bg-success-soft text-success"
            }`}
          >
            <CheckCircle2 className="size-6" />
          </span>
          <h3 className="text-lg font-semibold text-foreground">
            {result.job.status === "failed"
              ? "No rows were imported"
              : "Import finished"}
          </h3>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              ["Total", result.job.totalRows],
              ["Imported", result.job.importedRows],
              ["Invalid", result.job.invalidRows],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-border bg-surface-secondary/40 p-3 text-center"
              >
                <p className="text-xl font-semibold text-foreground">{value}</p>
                <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted">
                  {label}
                </p>
              </div>
            ))}
          </div>
          {result.job.errors.length > 0 && (
            <div className="mt-4 max-h-40 space-y-1 overflow-y-auto rounded-xl border border-warning/20 bg-warning-soft/50 p-3">
              {result.job.errors.map((message, index) => (
                <p key={index} className="text-[11px] leading-5 text-warning-soft-foreground">
                  {message}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}
