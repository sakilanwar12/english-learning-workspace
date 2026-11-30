import { cn } from "@/lib/utils";

export function PageHeader({
  actions,
  className,
}: {
  eyebrow?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  if (!actions) return null;

  return (
    <div className={cn("mb-6 flex flex-wrap items-center gap-2 sm:mb-8", className)}>
      {actions}
    </div>
  );
}
