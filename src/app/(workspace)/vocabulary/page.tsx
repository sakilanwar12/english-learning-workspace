"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgGridReact, type CustomCellRendererProps } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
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
  Dropdown,
  Input,
  Spinner,
  TextArea,
  Tooltip,
  toast,
} from "@heroui/react";
import {
  BookOpen,
  Check,
  Columns3,
  Download,
  FileUp,
  History,
  ListPlus,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, InlineError, ListSkeleton } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ModalShell } from "@/components/ui/modal-shell";
import { SelectField } from "@/components/ui/select-field";
import { VocabularyForm } from "@/components/vocabulary/vocabulary-form";
import { ImportWizard } from "@/components/vocabulary/import-wizard";
import { ImportHistory } from "@/components/vocabulary/import-history";
import { apiFetch, apiFetchWithMeta, ApiClientError } from "@/lib/client-api";
import { PAGE_SIZE, PARTS_OF_SPEECH } from "@/lib/constants";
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

ModuleRegistry.registerModules([AllCommunityModule]);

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

function VocabularyContent() {
  const [rows, setRows] = useState<GridRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    pages: 0,
  });
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignCollectionId, setAssignCollectionId] = useState("");
  const [bulkError, setBulkError] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState("");
  const [pasting, setPasting] = useState(false);
  const gridApiRef = useRef<GridApi<GridRow> | null>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const gridTheme: Theme = useMemo(
    () =>
      themeQuartz.withParams({
        accentColor: "#5610a5",
        backgroundColor: "#ffffff",
        foregroundColor: "#202027",
        borderColor: "#e4dfea",
        headerBackgroundColor: "#f6f2fb",
        headerTextColor: "#71717a",
        oddRowBackgroundColor: "#fcfbfd",
        selectedRowBackgroundColor: "#f1e8fa",
        fontFamily: "var(--font-manrope), ui-sans-serif, sans-serif",
        fontSize: 12,
        headerFontWeight: 600,
        wrapperBorderRadius: 12,
        cellHorizontalPadding: 12,
      }),
    [],
  );

  useEffect(() => {
    const timerMap = timers.current;
    return () => {
      for (const timer of timerMap.values()) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCollections = useCallback(async () => {
    try {
      const list = await apiFetch<CollectionSummary[]>("/api/v1/collections");
      setCollections(list.filter((item) => item.collectionType !== "grammar"));
    } catch {
      setCollections([]);
    }
  }, []);

  const loadWords = useCallback(async () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      limit: "2000",
      status: "active",
      sortBy: "updatedAt",
      order: "desc",
    });
    if (search) params.set("search", search);
    if (partOfSpeech) params.set("partOfSpeech", partOfSpeech);
    if (collectionFilter) params.set("collectionId", collectionFilter);

    try {
      const result = await apiFetchWithMeta<VocabularyWord[], PaginationMeta>(
        `/api/v1/vocabulary?${params.toString()}`,
      );
      setRows(result.data.map(toGridRow));
      setMeta(result.meta);
      setSelected(new Set());
      setSaveState("saved");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your vocabulary could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, partOfSpeech, collectionFilter]);

  useEffect(() => {
    void loadWords();
  }, [loadWords]);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("add") === "1") setFormOpen(true);
    if (params.get("import") === "1") setImportOpen(true);
    if (params.get("add") || params.get("import")) {
      params.delete("add");
      params.delete("import");
      const query = params.toString();
      window.history.replaceState(
        {},
        "",
        query ? `/vocabulary?${query}` : "/vocabulary",
      );
    }
  }, []);

  const saveRow = useCallback(async (row: GridRow) => {
    if (!row.word.trim()) return;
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
        setMeta((current) => ({ ...current, total: current.total + 1 }));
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
  }, []);

  const scheduleSave = useCallback(
    (row: GridRow) => {
      const existing = timers.current.get(row._id);
      if (existing) clearTimeout(existing);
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
      gridApiRef.current?.paginationGoToFirstPage();
      gridApiRef.current?.startEditingCell({ rowIndex: 0, colKey: "word" });
    }, 100);
  }, []);

  const selectedIds = useMemo(
    () => Array.from(selected).filter((id) => !id.startsWith("draft-")),
    [selected],
  );

  function exportFile(format: "csv" | "xlsx") {
    const params = new URLSearchParams({ format, scope: "all" });
    if (selectedIds.length) {
      params.set("scope", "selected");
      params.set("ids", selectedIds.join(","));
    }
    downloadFromUrl(`/api/v1/vocabulary/export?${params.toString()}`);
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/v1/vocabulary/${deleteId}`, { method: "DELETE" });
      toast.success("Word deleted");
      setDeleteId(null);
      await loadWords();
    } catch (err) {
      toast.danger("Could not delete word", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) {
      setRows((current) => current.filter((row) => !selected.has(row._id)));
      setSelected(new Set());
      setBulkDeleteOpen(false);
      return;
    }
    setBulkDeleting(true);
    try {
      await apiFetch("/api/v1/vocabulary/bulk", {
        method: "POST",
        body: JSON.stringify({ ids: selectedIds, action: "delete" }),
      });
      toast.success(`${selected.size} words deleted`);
      setBulkDeleteOpen(false);
      await loadWords();
    } catch (err) {
      toast.danger("Bulk delete failed", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleBulkAssign() {
    if (!assignCollectionId) {
      setBulkError("Choose a collection.");
      return;
    }
    if (!selectedIds.length) {
      setBulkError("Wait for new rows to save before assigning them.");
      return;
    }
    setAssigning(true);
    setBulkError("");
    try {
      await apiFetch("/api/v1/vocabulary/bulk", {
        method: "POST",
        body: JSON.stringify({
          ids: selectedIds,
          action: "assignCollection",
          collectionId: assignCollectionId,
        }),
      });
      toast.success("Words added to collection");
      setAssignOpen(false);
      setAssignCollectionId("");
      setSelected(new Set());
      gridApiRef.current?.deselectAll();
    } catch (err) {
      setBulkError(
        err instanceof ApiClientError ? err.message : "Could not assign these words.",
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
        { method: "POST", body: JSON.stringify({ words }) },
      );
      toast.success(`${result.created} rows added`);
      setPasteOpen(false);
      setPasteText("");
      await loadWords();
    } catch (err) {
      setPasteError(
        err instanceof ApiClientError ? err.message : "The rows could not be added.",
      );
    } finally {
      setPasting(false);
    }
  }

  const deleteRenderer = useCallback(
    (params: CustomCellRendererProps<GridRow>) => (
      <button
        type="button"
        aria-label={`Delete ${params.data?.word ?? "word"}`}
        onClick={() => setDeleteId(params.data?._id ?? null)}
        className="rounded-md p-1.5 text-muted transition-colors hover:text-danger"
      >
        <Trash2 className="size-3.5" />
      </button>
    ),
    [],
  );

  const columnDefs = useMemo<ColDef<GridRow>[]>(() => {
    const editable = (
      field: keyof GridRow,
      headerName: string,
      width: number,
    ): ColDef<GridRow> => ({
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
      {
        colId: "actions",
        headerName: "",
        width: 70,
        sortable: false,
        filter: false,
        resizable: false,
        cellRenderer: deleteRenderer,
      },
    ];
  }, [deleteRenderer]);

  const defaultColDef = useMemo<ColDef<GridRow>>(
    () => ({ sortable: true, filter: true, resizable: true }),
    [],
  );

  function toggleColumn(columnId: string) {
    const next = new Set(hiddenColumns);
    const currentlyHidden = next.has(columnId);
    if (currentlyHidden) next.delete(columnId);
    else next.add(columnId);
    setHiddenColumns(next);
    gridApiRef.current?.setColumnsVisible([columnId], currentlyHidden);
  }

  const hasFilters = Boolean(search || partOfSpeech || collectionFilter);

  return (
    <>
      <PageHeader
        eyebrow="Personal library"
        title="My Vocabulary"
        description="Save words with your own meaning, context and notes. Duplicates are allowed because one word can have many lives."
        actions={
          <>
            <Tooltip delay={300}>
              <Tooltip.Trigger>
                <Button
                  isIconOnly
                  variant="outline"
                  aria-label="Import history"
                  onPress={() => setHistoryOpen(true)}
                >
                  <History className="size-4" />
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content>Import history</Tooltip.Content>
            </Tooltip>
            <Button variant="outline" onPress={() => setImportOpen(true)}>
              <FileUp className="size-4" /> <span className="hidden sm:inline">Import</span>
            </Button>
            <Button onPress={() => setFormOpen(true)}>
              <Plus className="size-4" /> Add word
            </Button>
          </>
        }
      />

      <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search vocabulary"
            placeholder="Search words, meanings, notes or tags..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="w-full pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <div className="w-[130px] min-w-0">
            <SelectField
              value={partOfSpeech || null}
              onChange={(value) => setPartOfSpeech(value === "all" ? "" : value)}
              placeholder="Part of speech"
              options={[
                { value: "all", label: "All parts" },
                ...PARTS_OF_SPEECH.map((value) => ({ value, label: value })),
              ]}
            />
          </div>
          <div className="w-[150px] min-w-0">
            <SelectField
              value={collectionFilter || null}
              onChange={(value) => setCollectionFilter(value === "all" ? "" : value)}
              placeholder="All collections"
              options={[
                { value: "all", label: "All collections" },
                ...collections.map((collection) => ({
                  value: collection._id,
                  label: collection.name,
                })),
              ]}
            />
          </div>
          <Button size="sm" onPress={addRow}>
            <Plus className="size-3.5" /> Add row
          </Button>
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
                aria-label="Export vocabulary"
                onAction={(key) => exportFile(key === "xlsx" ? "xlsx" : "csv")}
              >
                <Dropdown.Item id="csv" textValue="Export CSV">
                  CSV {selectedIds.length ? "(selected)" : "(all)"}
                </Dropdown.Item>
                <Dropdown.Item id="xlsx" textValue="Export Excel">
                  Excel {selectedIds.length ? "(selected)" : "(all)"}
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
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

      {!loading && rows.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-5" />}
          title={hasFilters ? "No words match these filters" : "Your vocabulary starts here"}
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onPress={() => {
                  setSearchInput("");
                  setSearch("");
                  setPartOfSpeech("");
                  setCollectionFilter("");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button onPress={addRow}>
                <Plus className="size-4" /> Add row
              </Button>
            )
          }
        />
      ) : (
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
                  setSelected(
                    new Set(event.api.getSelectedRows().map((row) => row._id)),
                  );
                }}
                onCellValueChanged={onCellValueChanged}
                onGridReady={(params: GridReadyEvent<GridRow>) => {
                  gridApiRef.current = params.api;
                }}
                pagination
                paginationPageSize={50}
                paginationPageSizeSelector={[25, 50, 100]}
                suppressClipboardPaste={false}
                stopEditingWhenCellsLoseFocus
                singleClickEdit
                animateRows={false}
                overlayNoRowsTemplate='<span style="font-size:12px;color:#71717a">No words yet.</span>'
              />
            )}
          </div>
        </div>
      )}

      {selected.size > 0 && (
        <div className="fixed bottom-20 left-1/2 z-30 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-xl border border-border bg-surface p-2.5 shadow-xl lg:bottom-6">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-accent-soft px-2 py-1 text-[10px] font-bold text-accent">
              {selected.size} selected
            </span>
            <div className="ml-auto flex items-center gap-1">
              <Button size="sm" variant="ghost" onPress={() => setAssignOpen(true)}>
                <BookOpen className="size-3.5" /> Assign
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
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
                  setSelected(new Set());
                  gridApiRef.current?.deselectAll();
                }}
              >
                <X className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <VocabularyForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={loadWords}
      />

      <ImportWizard
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={loadWords}
      />
      <ImportHistory open={historyOpen} onOpenChange={setHistoryOpen} />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete this word?"
        description="The word, its revision schedule and collection memberships will be removed. Review history for this word will also be deleted."
        onConfirm={handleDelete}
        loading={deleting}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selected.size} words?`}
        description="This removes the selected words and their revision schedules. This action cannot be undone."
        onConfirm={handleBulkDelete}
        loading={bulkDeleting}
      />

      <ModalShell
        open={assignOpen}
        onOpenChange={setAssignOpen}
        title="Add to a collection"
        description="The selected words will be added without removing their other collection memberships."
        size="sm"
        footer={
          <>
            <Button variant="tertiary" onPress={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button onPress={handleBulkAssign} isDisabled={assigning}>
              {assigning ? <Spinner size="sm" color="current" /> : "Assign words"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {bulkError && <InlineError message={bulkError} />}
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
        </div>
      </ModalShell>
    </>
  );
}

export default function VocabularyPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={7} />}>
      <VocabularyContent />
    </Suspense>
  );
}
