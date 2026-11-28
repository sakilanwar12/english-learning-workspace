"use client";

import { Button, Spinner } from "@heroui/react";
import { AlertTriangle } from "lucide-react";
import { ModalShell } from "@/components/ui/modal-shell";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
  loading = false,
  danger = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
  danger?: boolean;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      size="sm"
      footer={
        <>
          <Button
            variant="tertiary"
            onPress={() => onOpenChange(false)}
            isDisabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onPress={onConfirm}
            isDisabled={loading}
          >
            {loading ? <Spinner size="sm" color="current" /> : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
          <AlertTriangle className="size-5" />
        </span>
        <p className="text-sm leading-6 text-muted">{description}</p>
      </div>
    </ModalShell>
  );
}
