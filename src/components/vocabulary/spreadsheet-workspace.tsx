"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { AgGridReact } from "ag-grid-react";
import {
  themeQuartz,
  type CellValueChangedEvent,
  type ColDef,
  type GetRowIdParams,
  type GridApi,
  type GridReadyEvent,
  type SelectionChangedEvent,
  type Theme,
} from "ag-grid-community";
import {
  Button,
  Chip,
  Dropdown,
  Input,
  Spinner,
  TextArea,
  toast,
} from "@heroui/react";
import {
  ArrowLeft,
  Check,
  Columns3,
  Download,
  ListPlus,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ModalShell } from "@/components/ui/modal-shell";
import { SelectField } from "@/components/ui/select-field";
import { InlineError } from "@/components/ui/states";
import { apiFetch, apiFetchWithMeta, ApiClientError } from "@/lib/client-api";
import { PARTS_OF_SPEECH } from "@/lib/constants";
import {
  downloadFromUrl,
  formatDate,
  splitCommaValues,
  splitLines,
} from "@/lib/utils";
import type {
  CollectionSummary,
  PaginationMeta,
  VocabularyWord,
} from "@/types/domain";

type GridRow = {
  _id: string;
  word: string;
  meaning: string;
  pronunciation: string;
  partOfSpeech: string;
  synonyms: string;
  antonyms: string;
  examples: string;
  personalNote: string;
  tags: string;
  updatedAt: string;
  _draft?: boolean;
};

const COLUMNS = [
  ["word", "Word"],
  ["meaning", "Meaning"],
  ["pronunciation", "Pronunciation"],
  ["partOfSpeech", "Part of speech"],
  ["synonyms", "Synonyms"],
  ["antonyms", "Antonyms"],
  ["examples", "Examples"],
  ["personalNote", "Personal note"],
  ["tags", "Tags"],
  ["updatedAt", "Updated"],
] as const;

function toGridRow(word: VocabularyWord): GridRow {
  return {
    _id: word._id,
    word: word.word,
    meaning: word.meaning || "",
    pronunciation: word.pronunciation || "",
    partOfSpeech: word.partOfSpeech || "",
    synonyms: word.synonyms.join(", "),
    antonyms: word.antonyms.join(", "),
    examples: word.examples.join("\n"),
    personalNote: word.personalNote || "",
    tags: word.tags.join(", "),
    updatedAt: word.updatedAt,
  };
}

function payloadFromRow(row: GridRow) {
  return {
    word: row.word,
    meaning: row.meaning,
    pronunciation: row.pronunciation,
    partOfSpeech: row.partOfSpeech,
    synonyms: splitCommaValues(row.synonyms),
    antonyms: splitCommaValues(row.antonyms),
    examples: splitLines(row.examples),
    personalNote: row.personalNote,
    tags: splitCommaValues(row.tags),
  };
}

export function SpreadsheetWorkspace() {
  const { resolvedTheme } = useTheme();
  const [rows, setRows] = useState<GridRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<GridRow[]>([]);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignCollectionId, setAssignCollectionId] = useState("");
  const [assignError, setAssignError] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState("");
  const [pasting, setPasting] = useState(false);
  const gridApiRef = useRef<GridApi<GridRow> | null>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const isDark = resolvedTheme === "dark";

  const gridTheme: Theme = useMemo(
    () =>
      themeQuartz.withParams({
        accentColor: isDark ? "#9b6be8" : "#5610a5",
        backgroundColor: isDark ? "#1a1721" : "#ffffff",
        foregroundColor: isDark ? "#f7f4fb" : "#202027",
        borderColor: isDark ? "#332c3f" : "#e4dfea",
        headerBackgroundColor: isDark ? "#221d2b" : "#f6f2fb",
        headerTextColor: isDark ? "#a8a1b4" : "#71717a",
        oddRowBackgroundColor: isDark ? "#1d1924" : "#fcfbfd",
        selectedRowBackgroundColor: isDark ? "#2d2140" : "#f1e8fa",
        fontFamily: "var(--font-manrope), ui-sans-serif, sans-serif",
        fontSize: 12,
        headerFontWeight: 600,
        wrapperBorderRadius: 12,
        cellHorizontalPadding: 12,
      }),
    [isDark],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [result, collectionList] = await Promise.all([
        apiFetchWithMeta<VocabularyWord[], PaginationMeta>(
          "/api/v1/vocabulary?limit=2000&status=active&sortBy=updatedAt&order=desc",
        ),
        apiFetch<CollectionSummary[]>("/api/v1/collections"),
      ]);
      setRows(result.data.map(toGridRow));
      setMeta(result.meta);
      setCollections(
        collectionList.filter((collection) => collection.collectionType !== "grammar"),
      );
      setSaveState("saved");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "The spreadsheet could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timerMap = timers.current;
    return () => {
      for (const timer of timerMap.values()) clearTimeout(timer);
    };
  }, []);

  const saveRow = useCallback(
    async (row: GridRow) => {
      if (!row.word.trim()) return;
      if (!row._draft && row._id.startsWith("draft-")) return;
      setSaveState("saving");
      try {
        if (row._draft) {
          const created = await apiFetch<VocabularyWord>("/api/v1/vocabulary", {
            method: "POST",
            body: JSON.stringify(payloadFromRow(row)),
          });
          setRows((current) =>
            current.map((item) =>
              item._id === row._id ? toGridRow(created) : item,
            ),
          );
        } else {
          const updated = await apiFetch<VocabularyWord>(
            `/api/v1/vocabulary/${row._id}`,
            {
              method: "PUT",
              body: JSON.stringify(payloadFromRow(row)),
            },
          );
          setRows((current) =>
            current.map((item) =>
              item._id === row._id
                ? { ...item, updatedAt: updated.updatedAt }
                : item,
            ),
          );
        }
        setSaveState("saved");
        setLastSaved(new Date());
      } catch (err) {
        setSaveState("error");
        toast.danger("Autosave failed", {
          description:
            err instanceof ApiClientError
              ? err.message
              : "Your last cell change was not saved.",
        });
      }
    },
    [],
  );

  const scheduleSave = useCallback(
    (row: GridRow) => {
      if (timers.current.has(row._id)) {
        clearTimeout(timers.current.get(row._id));
      }
      const timer = setTimeout(() => {
        timers.current.delete(row._id);
        void saveRow(row);
      }, 900);
      timers.current.set(row._id, timer);
    },
    [saveRow],
  );

  const onCellValueChanged = useCallback(
    (event: CellValueChangedEvent<GridRow>) => {
      const row = event.data;
      if (row._draft && !row.word.trim()) return;
      scheduleSave(row);
    },
    [scheduleSave],
  );

  const addRow = useCallback(() => {
    const draft: GridRow = {
      _id: `draft-${Date.now()}`,
      word: "",
      meaning: "",
      pronunciation: "",
      partOfSpeech: "",
      synonyms: "",
      antonyms: "",
      examples: "",
      personalNote: "",
      tags: "",
      updatedAt: new Date().toISOString(),
      _draft: true,
    };
    setRows((current) => [draft, ...current]);
    setTimeout(() => {
      gridApiRef.current?.startEditingCell({
        rowIndex: 0,
        colKey: "word",
      });
    }, 100);
  }, []);

  const columnDefs = useMemo<ColDef<GridRow>[]>(() => {
    const editable = (field: keyof GridRow, headerName: string, width: number): ColDef<GridRow> => ({
      field,
      headerName,
      editable: true,
      width,
      minWidth: 110,
      cellClass: "text-[12px]",
    });
    return [
      editable("word", "Word", 180),
      editable("meaning", "Meaning", 300),
      editable("pronunciation", "Pronunciation", 170),
      {
        ...editable("partOfSpeech", "Part of speech", 150),
        cellEditor: "agSelectCellEditor",
        cellEditorParams: { values: ["", ...PARTS_OF_SPEECH] },
      },
      editable("synonyms", "Synonyms", 200),
      editable("antonyms", "Antonyms", 200),
      editable("examples", "Examples", 300),
      editable("personalNote", "Personal note", 300),
      editable("tags", "Tags", 180),
      {
        field: "updatedAt",
        headerName: "Updated",
        editable: false,
        width: 130,
        valueFormatter: (params) =>
          params.value ? formatDate(params.value, "MMM d, HH:mm") : "—",
        cellClass: "text-[11px] text-muted",
      },
    ];
  }, []);

  const defaultColDef = useMemo<ColDef<GridRow>>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      suppressMovable: false,
    }),
    [],
  );

  function exportFile(format: "csv" | "xlsx") {
    const params = new URLSearchParams({ format, scope: "all" });
    if (selected.length) {
      params.set("scope", "selected");
      params.set("ids", selected.map((row) => row._id).filter((id) => !id.startsWith("draft-")).join(","));
    }
    downloadFromUrl(`/api/v1/vocabulary/export?${params.toString()}`);
  }

  async function handleBulkDelete() {
    const ids = selected.map((row) => row._id).filter((id) => !id.startsWith("draft-"));
    setBulkDeleting(true);
    try {
      if (ids.length) {
        await apiFetch("/api/v1/vocabulary/bulk", {
          method: "POST",
          body: JSON.stringify({ ids, action: "delete" }),
        });
      }
      setRows((current) =>
        current.filter((row) => !selected.some((item) => item._id === row._id)),
      );
      setSelected([]);
      setBulkDeleteOpen(false);
      toast.success(`${selected.length} rows removed`);
    } catch (err) {
      toast.danger("Delete failed", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleAssign() {
    if (!assignCollectionId) {
      setAssignError("Choose a collection.");
      return;
    }
    const ids = selected.map((row) => row._id).filter((id) => !id.startsWith("draft-"));
    if (!ids.length) {
      setAssignError("Wait for the new row to save before assigning it.");
      return;
    }
    setAssigning(true);
    setAssignError("");
    try {
      await apiFetch("/api/v1/vocabulary/bulk", {
        method: "POST",
        body: JSON.stringify({
          ids,
          action: "assignCollection",
          collectionId: assignCollectionId,
        }),
      });
      toast.success("Words assigned to collection");
      setAssignOpen(false);
      setAssignCollectionId("");
      setSelected([]);
    } catch (err) {
      setAssignError(
        err instanceof ApiClientError ? err.message : "Could not assign these rows.",
      );
    } finally {
      setAssigning(false);
    }
  }

  async function handlePaste() {
    setPasteError("");
    const lines = pasteText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) {
      setPasteError("Paste at least one row.");
      return;
    }
    const words = lines.map((line) => {
      const cells = line.split("\t");
      return {
        word: cells[0]?.trim() || "",
        meaning: cells[1]?.trim() || "",
        pronunciation: cells[2]?.trim() || "",
        partOfSpeech: cells[3]?.trim() || "",
        synonyms: splitCommaValues(cells[4] || ""),
        antonyms: splitCommaValues(cells[5] || ""),
        examples: splitLines(cells[6] || ""),
        personalNote: cells[7]?.trim() || "",
        tags: splitCommaValues(cells[8] || ""),
        status: "active" as const,
        collectionIds: [],
      };
    });
    if (words.some((word) => !word.word)) {
      setPasteError("Every row needs a word in the first column.");
      return;
    }
    setPasting(true);
    try {
      const result = await apiFetch<{ created: number }>(
        "/api/v1/vocabulary/bulk?mode=create",
        {
          method: "POST",
          body: JSON.stringify({ words }),
        },
      );
      toast.success(`${result.created} rows added`);
      setPasteOpen(false);
      setPasteText("");
      await load();
    } catch (err) {
      setPasteError(
        err instanceof ApiClientError ? err.message : "The rows could not be added.",
      );
    } finally {
      setPasting(false);
    }
  }

  function toggleColumn(columnId: string) {
    const next = new Set(hiddenColumns);
    const currentlyHidden = next.has(columnId);
    if (currentlyHidden) next.delete(columnId);
    else next.add(columnId);
    setHiddenColumns(next);
    gridApiRef.current?.setColumnsVisible([columnId], currentlyHidden);
  }

  return (
    <>
      <PageHeader
        eyebrow="Spreadsheet view"
        title="Vocabulary sheet"
        description="Edit cells in place, add rows, and let autosave handle the rest. Changes are saved to your private library."
        actions={
          <>
            <Link
              href="/vocabulary"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent"
            >
              <ArrowLeft className="size-3.5" /> List view
            </Link>
            <Button size="md" onPress={addRow}>
              <Plus className="size-4" /> Add row
            </Button>
          </>
        }
      />

      <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search spreadsheet"
            placeholder="Search across all columns..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button variant="outline" size="sm" onPress={() => setPasteOpen(true)}>
            <ListPlus className="size-3.5" /> Paste rows
          </Button>
          <Dropdown>
            <Button variant="outline" size="sm">
              <Columns3 className="size-3.5" /> Columns
            </Button>
            <Dropdown.Popover placement="bottom right">
              <Dropdown.Menu
                aria-label="Toggle columns"
                onAction={(key) => toggleColumn(String(key))}
              >
                {COLUMNS.map(([id, label]) => (
                  <Dropdown.Item key={id} id={id} textValue={label}>
                    <span className="flex w-4 items-center">
                      {!hiddenColumns.has(id) && <Check className="size-3.5" />}
                    </span>
                    {label}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
          <Dropdown>
            <Button variant="outline" size="sm">
              <Download className="size-3.5" /> Export
            </Button>
            <Dropdown.Popover placement="bottom right">
              <Dropdown.Menu
                aria-label="Export spreadsheet"
                onAction={(key) => exportFile(key === "xlsx" ? "xlsx" : "csv")}
              >
                <Dropdown.Item id="csv" textValue="Export CSV">
                  CSV {selected.length ? "(selected)" : "(all)"}
                </Dropdown.Item>
                <Dropdown.Item id="xlsx" textValue="Export Excel">
                  Excel {selected.length ? "(selected)" : "(all)"}
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
          {selected.length > 0 && (
            <>
              <Chip size="sm" variant="soft" color="accent">
                {selected.length} selected
              </Chip>
              <Button variant="outline" size="sm" onPress={() => setAssignOpen(true)}>
                Assign
              </Button>
              <Button
                variant="danger-soft"
                size="sm"
                onPress={() => setBulkDeleteOpen(true)}
              >
                <Trash2 className="size-3.5" /> Delete
              </Button>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label="Clear selection"
                onPress={() => {
                  setSelected([]);
                  gridApiRef.current?.deselectAll();
                }}
              >
                <X className="size-3.5" />
              </Button>
            </>
          )}
          <span
            className={`ml-auto hidden items-center gap-1.5 text-[10px] lg:flex ${
              saveState === "error" ? "text-danger" : "text-muted"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                saveState === "saving"
                  ? "animate-pulse bg-warning"
                  : saveState === "error"
                    ? "bg-danger"
                    : "bg-success"
              }`}
            />
            {saveState === "saving"
              ? "Saving..."
              : saveState === "error"
                ? "Save failed"
                : lastSaved
                  ? `Saved ${lastSaved.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Autosave on"}
          </span>
        </div>
      </div>

      {error && <InlineError message={error} />}
      {meta && meta.total > 2000 && (
        <div className="mb-3 rounded-xl border border-warning/20 bg-warning-soft px-3.5 py-2.5 text-[11px] text-warning-soft-foreground">
          Showing the 2,000 most recently updated words. Use the list view to
          search the rest of your library.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="ag-theme-custom h-[min(68vh,720px)] w-full">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Spinner size="lg" />
            </div>
          ) : (
            <AgGridReact<GridRow>
              theme={gridTheme}
              rowData={rows}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              getRowId={(params: GetRowIdParams<GridRow>) => params.data._id}
              rowSelection={{ mode: "multiRow" }}
              onSelectionChanged={(event: SelectionChangedEvent<GridRow>) => {
                setSelected(event.api.getSelectedRows());
              }}
              onCellValueChanged={onCellValueChanged}
              onGridReady={(params: GridReadyEvent<GridRow>) => {
                gridApiRef.current = params.api;
              }}
              quickFilterText={search}
              pagination
              paginationPageSize={50}
              paginationPageSizeSelector={[25, 50, 100]}
              suppressClipboardPaste={false}
              stopEditingWhenCellsLoseFocus
              singleClickEdit
              animateRows={false}
              overlayNoRowsTemplate='<span style="font-size:12px;color:#71717a">No words yet. Click "Add row" to start.</span>'
            />
          )}
        </div>
      </div>

      <p className="mt-2 text-[10px] text-muted">
        Tip: click a cell to edit, press Enter to move down, and paste a single
        cell value directly. For whole rows, use Paste rows.
      </p>

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selected.length} rows?`}
        description="The selected words and their revision schedules will be permanently removed."
        onConfirm={handleBulkDelete}
        loading={bulkDeleting}
      />

      <ModalShell
        open={assignOpen}
        onOpenChange={setAssignOpen}
        title="Assign selected words"
        description="They will also stay in any collections they already belong to."
        size="sm"
        footer={
          <>
            <Button variant="tertiary" onPress={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button onPress={handleAssign} isDisabled={assigning}>
              {assigning ? <Spinner size="sm" color="current" /> : "Assign"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {assignError && <InlineError message={assignError} />}
          <SelectField
            label="Collection"
            value={assignCollectionId || null}
            onChange={setAssignCollectionId}
            placeholder="Choose a collection"
            options={collections.map((collection) => ({
              value: collection._id,
              label: collection.name,
            }))}
          />
        </div>
      </ModalShell>

      <ModalShell
        open={pasteOpen}
        onOpenChange={setPasteOpen}
        title="Paste rows from a spreadsheet"
        description="Copy rows from Excel or Google Sheets, then paste below. Columns use tabs: Word, Meaning, Pronunciation, Part of speech, Synonyms, Antonyms, Examples, Note, Tags."
        size="md"
        footer={
          <>
            <Button variant="tertiary" onPress={() => setPasteOpen(false)}>
              Cancel
            </Button>
            <Button onPress={handlePaste} isDisabled={pasting}>
              {pasting ? <Spinner size="sm" color="current" /> : "Add rows"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {pasteError && <InlineError message={pasteError} />}
          <TextArea
            aria-label="Pasted rows"
            value={pasteText}
            onChange={(event) => setPasteText(event.target.value)}
            rows={9}
            placeholder={"serendipity\tA happy accident\nresilient\tAble to recover quickly"}
            className="font-mono text-xs"
          />
          <p className="text-[10px] leading-5 text-muted">
            One row per line. Only the first column (Word) is required. Synonyms,
            antonyms and tags use commas; examples use a pipe (|).
          </p>
        </div>
      </ModalShell>
    </>
  );
}
