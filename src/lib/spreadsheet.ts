export type SpreadsheetCell = string | number | boolean | null;

export function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    const candidate = value as {
      text?: unknown;
      result?: unknown;
      richText?: Array<{ text?: string }>;
      hyperlink?: string;
    };
    if (typeof candidate.text === "string") return candidate.text.trim();
    if (typeof candidate.result === "string") return candidate.result.trim();
    if (Array.isArray(candidate.richText)) {
      return candidate.richText.map((part) => part.text || "").join("").trim();
    }
    if (typeof candidate.hyperlink === "string") return candidate.hyperlink;
  }
  return String(value).trim();
}

export function dedupeHeaders(values: unknown[]): string[] {
  const seen = new Map<string, number>();
  return values.map((value, index) => {
    const base = cellToString(value) || `Column ${index + 1}`;
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}
