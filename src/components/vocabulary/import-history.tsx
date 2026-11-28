"use client";

import { useEffect, useState } from "react";
import { Chip, Spinner } from "@heroui/react";
import { History } from "lucide-react";
import { ModalShell } from "@/components/ui/modal-shell";
import { EmptyState, InlineError } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { formatDate } from "@/lib/utils";
import type { ImportJob } from "@/types/domain";

export function ImportHistory({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    apiFetch<ImportJob[]>("/api/v1/vocabulary/imports")
      .then((data) => {
        if (!cancelled) setJobs(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Unable to load import history.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      title="Import history"
      description="Your recent spreadsheet imports and their validation results."
      size="md"
    >
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <InlineError message={error} />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<History className="size-5" />}
          title="No imports yet"
          description="CSV and XLSX import runs will appear here."
        />
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="rounded-xl border border-border bg-surface-secondary/30 p-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {job.fileName}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    {formatDate(job.createdAt, "MMM d, yyyy · h:mm a")} ·{" "}
                    {job.format.toUpperCase()}
                  </p>
                </div>
                <Chip
                  size="sm"
                  variant="soft"
                  color={
                    job.status === "completed"
                      ? "success"
                      : job.status === "partial"
                        ? "warning"
                        : "danger"
                  }
                >
                  {job.status}
                </Chip>
              </div>
              <div className="mt-2 flex gap-4 text-[10px] text-muted">
                <span>{job.importedRows} imported</span>
                <span>{job.invalidRows} invalid</span>
                <span>{job.totalRows} total</span>
              </div>
              {job.errors?.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-[10px] font-semibold text-warning-soft-foreground">
                    View row errors
                  </summary>
                  <div className="mt-1.5 space-y-0.5">
                    {job.errors.map((message, index) => (
                      <p key={index} className="text-[10px] leading-4 text-muted">
                        {message}
                      </p>
                    ))}
                  </div>
                </details>
              )}
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}
