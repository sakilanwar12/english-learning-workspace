const SAFE_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

export function isSafeLinkHref(href: unknown) {
  if (typeof href !== "string") return false;
  const value = href.trim();
  if (!value) return false;
  if (value.startsWith("/") || value.startsWith("#")) return true;
  try {
    const parsed = new URL(value, "https://example.invalid");
    return SAFE_LINK_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

function sanitizeNode(node: unknown): unknown {
  if (!node || typeof node !== "object") return node;
  const source = node as Record<string, unknown>;
  const next: Record<string, unknown> = {};

  if (typeof source.type === "string") next.type = source.type;
  if (typeof source.text === "string") next.text = source.text;
  if (source.attrs && typeof source.attrs === "object") {
    next.attrs = source.attrs;
  }

  if (Array.isArray(source.marks)) {
    next.marks = source.marks
      .filter((mark): mark is Record<string, unknown> => {
        if (!mark || typeof mark !== "object") return false;
        const candidate = mark as Record<string, unknown>;
        if (candidate.type !== "link") return typeof candidate.type === "string";
        const attrs = candidate.attrs as Record<string, unknown> | undefined;
        return isSafeLinkHref(attrs?.href);
      })
      .map((mark) => {
        const candidate = { ...mark };
        if (candidate.type === "link" && candidate.attrs) {
          const attrs = { ...(candidate.attrs as Record<string, unknown>) };
          if (typeof attrs.href === "string") {
            attrs.href = attrs.href.trim();
          }
          candidate.attrs = attrs;
        }
        return candidate;
      });
  }

  if (Array.isArray(source.content)) {
    next.content = source.content
      .map(sanitizeNode)
      .filter((child) => child !== null && child !== undefined);
  }

  return next;
}

/**
 * Strips unsafe link marks from a Tiptap document before storing or rendering.
 * React already escapes text; this closes the remaining javascript: URL vector.
 */
export function sanitizeTiptapContent(content: unknown) {
  if (!content || typeof content !== "object") {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }
  return sanitizeNode(content) as Record<string, unknown>;
}
