import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/logo-mark";

export function BrandMark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="shadow-sm" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-bold tracking-[-0.035em] text-foreground">
            {APP_NAME}
          </span>
          <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.17em] text-muted">
            My Language Space
          </span>
        </span>
      )}
    </div>
  );
}
