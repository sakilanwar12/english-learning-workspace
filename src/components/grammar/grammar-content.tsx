"use client";

import { RichTextEditor } from "@/components/grammar/rich-text-editor";
import { sanitizeTiptapContent } from "@/lib/tiptap";

export function GrammarContent({
  content,
  className,
}: {
  content: Record<string, unknown> | null | undefined;
  className?: string;
}) {
  return (
    <div className="grammar-prose">
      <RichTextEditor
        content={sanitizeTiptapContent(content)}
        editable={false}
        className={`border-0 bg-transparent shadow-none ${className || ""}`}
      />
    </div>
  );
}
