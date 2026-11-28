import { clsx, type ClassValue } from "clsx";
import { format, formatDistanceToNow, isValid } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeWord(word: string) {
  return word.trim().toLocaleLowerCase("en-US").replace(/\s+/g, " ");
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "L"
  );
}

export function truncate(value: string, length = 100) {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1).trimEnd()}…`;
}

export function formatDate(value: string | Date, pattern = "MMM d, yyyy") {
  const date = value instanceof Date ? value : new Date(value);
  if (!isValid(date)) return "—";
  return format(date, pattern);
}

export function timeAgo(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (!isValid(date)) return "—";
  return formatDistanceToNow(date, { addSuffix: true });
}

export function splitCommaValues(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function splitLines(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).map((v) => v.trim()).filter(Boolean);
  }
  if (typeof value === "string") return splitCommaValues(value);
  return [];
}

export function getPosterColor(index: number) {
  return [
    "bg-[#F1E8FA] text-[#5610A5]",
    "bg-[#E7F4EC] text-[#167A55]",
    "bg-[#FEF3C7] text-[#92400E]",
    "bg-[#E8F0FE] text-[#1D4ED8]",
    "bg-[#FCE7F3] text-[#9D174D]",
  ][index % 5];
}

export function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

/**
 * Trigger a file download for an API route without navigating the app.
 * The browser still owns cookie handling and Content-Disposition behavior.
 */
export function downloadFromUrl(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}
