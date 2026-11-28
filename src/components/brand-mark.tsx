import { BookMarked } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-9 items-center justify-center rounded-[10px] bg-accent text-accent-foreground shadow-sm">
        <BookMarked className="size-[18px]" strokeWidth={2.1} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-bold tracking-[-0.035em] text-foreground">
            Lingua
          </span>
          <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.17em] text-muted">
            English workspace
          </span>
        </span>
      )}
    </div>
  );
}
