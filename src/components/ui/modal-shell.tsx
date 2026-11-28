"use client";

import { Modal } from "@heroui/react";
import { cn } from "@/lib/utils";

export function ModalShell({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "xs" | "sm" | "md" | "lg" | "cover" | "full";
  className?: string;
}) {
  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onOpenChange} variant="blur">
      <Modal.Container size={size} placement="center" scroll="inside">
        <Modal.Dialog className={cn("max-h-[90dvh]", className)}>
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading className="font-display text-[1.65rem] leading-none text-foreground">
              {title}
            </Modal.Heading>
            {description && (
              <p className="mt-1.5 pr-8 text-xs leading-5 text-muted">
                {description}
              </p>
            )}
          </Modal.Header>
          <Modal.Body className="py-4">{children}</Modal.Body>
          {footer && <Modal.Footer>{footer}</Modal.Footer>}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
