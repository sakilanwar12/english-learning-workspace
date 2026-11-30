"use client";

import Link from "next/link";
import { Button, Input } from "@heroui/react";
import { Plus, Search as SearchIcon } from "lucide-react";
import { SelectField } from "@/components/ui/select-field";
import { PARTS_OF_SPEECH } from "@/lib/constants";
import type { CollectionSummary } from "@/types/domain";

const SORT_OPTIONS = [
  { value: "updatedAt-desc", label: "Recently updated" },
  { value: "createdAt-desc", label: "Recently added" },
  { value: "word-asc", label: "Word A–Z" },
  { value: "word-desc", label: "Word Z–A" },
];

export function VocabularyFilters({
  searchInput,
  onSearchChange,
  partOfSpeech,
  onPartOfSpeechChange,
  collectionFilter,
  onCollectionChange,
  sort,
  onSortChange,
  collections,
}: {
  searchInput: string;
  onSearchChange: (value: string) => void;
  partOfSpeech: string;
  onPartOfSpeechChange: (value: string) => void;
  collectionFilter: string;
  onCollectionChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
  collections: CollectionSummary[];
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative w-full sm:w-[320px]">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          aria-label="Search vocabulary"
          placeholder="Search..."
          value={searchInput}
          onChange={(event) => onSearchChange(event.target.value)}
          className="w-full pl-9"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
        <div className="min-w-0 sm:w-[150px]">
          <SelectField
            value={partOfSpeech || null}
            onChange={(value) => onPartOfSpeechChange(value === "all" ? "" : value)}
            placeholder="Part of speech"
            options={[
              { value: "all", label: "All parts" },
              ...PARTS_OF_SPEECH.map((value) => ({ value, label: value })),
            ]}
          />
        </div>
        <div className="min-w-0 sm:w-[154px]">
          <SelectField
            value={collectionFilter || null}
            onChange={(value) => onCollectionChange(value === "all" ? "" : value)}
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
        <div className="col-span-2 min-w-0 sm:w-[160px]">
          <SelectField
            value={sort}
            onChange={onSortChange}
            options={SORT_OPTIONS}
          />
        </div>
      </div>
      <Link href="/vocabulary/new">
        <Button>
          <Plus className="size-4" /> Add word
        </Button>
      </Link>
    </div>
  );
}
