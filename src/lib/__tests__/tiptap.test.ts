import { describe, expect, it } from "vitest";
import { isSafeLinkHref, sanitizeTiptapContent } from "@/lib/tiptap";

describe("isSafeLinkHref", () => {
  it("allows http, https, mailto, tel, anchors and relative paths", () => {
    expect(isSafeLinkHref("https://example.com")).toBe(true);
    expect(isSafeLinkHref("http://example.com/path")).toBe(true);
    expect(isSafeLinkHref("mailto:hello@example.com")).toBe(true);
    expect(isSafeLinkHref("tel:+123456789")).toBe(true);
    expect(isSafeLinkHref("/grammar")).toBe(true);
    expect(isSafeLinkHref("#rule")).toBe(true);
  });

  it("rejects script and executable protocols", () => {
    expect(isSafeLinkHref("javascript:alert(1)")).toBe(false);
    expect(isSafeLinkHref(" JAVASCRIPT:alert(1)")).toBe(false);
    expect(isSafeLinkHref("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeLinkHref("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeLinkHref("")).toBe(false);
    expect(isSafeLinkHref(null)).toBe(false);
  });
});

describe("sanitizeTiptapContent", () => {
  it("keeps safe link marks", () => {
    const result = sanitizeTiptapContent({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Example",
              marks: [
                {
                  type: "link",
                  attrs: { href: "https://example.com", target: "_blank" },
                },
              ],
            },
          ],
        },
      ],
    });
    const paragraph = (result.content as Array<Record<string, unknown>>)[0];
    const text = (paragraph.content as Array<Record<string, unknown>>)[0];
    expect(text.marks).toEqual([
      {
        type: "link",
        attrs: { href: "https://example.com", target: "_blank" },
      },
    ]);
  });

  it("removes unsafe link marks but preserves the text", () => {
    const result = sanitizeTiptapContent({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Click me",
              marks: [
                { type: "link", attrs: { href: "javascript:alert(1)" } },
                { type: "bold" },
              ],
            },
          ],
        },
      ],
    });
    const paragraph = (result.content as Array<Record<string, unknown>>)[0];
    const text = (paragraph.content as Array<Record<string, unknown>>)[0];
    expect(text.text).toBe("Click me");
    expect(text.marks).toEqual([{ type: "bold" }]);
  });

  it("returns an empty document for invalid input", () => {
    expect(sanitizeTiptapContent(null)).toEqual({
      type: "doc",
      content: [{ type: "paragraph" }],
    });
  });
});
