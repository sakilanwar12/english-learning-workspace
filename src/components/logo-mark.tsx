import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={cn("size-9", className)}
    >
      <rect width="40" height="40" rx="11" fill="#5610A5" />
      <circle
        cx="20"
        cy="18.5"
        r="8.1"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.4"
      />
      <path
        d="M23.9 23.1 28.7 28.1"
        stroke="#FFFFFF"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
