"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@heroui/react";

const SpreadsheetWorkspace = dynamic(
  () =>
    import("@/components/vocabulary/spreadsheet-workspace").then(
      (mod) => mod.SpreadsheetWorkspace,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-64" />
        </div>
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-[min(68vh,720px)] rounded-2xl" />
      </div>
    ),
  },
);

export default function SpreadsheetPage() {
  return <SpreadsheetWorkspace />;
}
