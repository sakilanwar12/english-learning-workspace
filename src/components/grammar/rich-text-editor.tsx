"use client";

import { useEffect, useReducer } from "react";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type RichTextEditorProps = {
  content: Record<string, unknown> | null | undefined;
  onChange?: (json: Record<string, unknown>) => void;
  editable?: boolean;
  placeholder?: string;
  className?: string;
  minHeight?: string;
};

export function RichTextEditor({
  content,
  onChange,
  editable = true,
  placeholder = "Start writing your grammar note...",
  className,
  minHeight,
}: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
      TableKit.configure({
        table: { resizable: false },
      }),
      Placeholder.configure({
        placeholder,
        includeChildren: true,
      }),
    ],
    content: (content || { type: "doc", content: [{ type: "paragraph" }] }) as JSONContent,
    editorProps: {
      attributes: {
        class: "focus:outline-none",
        ...(minHeight ? { style: `min-height:${minHeight}` } : {}),
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      onChange?.(activeEditor.getJSON() as Record<string, unknown>);
    },
  });

  const [, forceUpdate] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    if (!editor) return;
    const update = () => forceUpdate();
    editor.on("transaction", update);
    editor.on("selectionUpdate", update);
    return () => {
      editor.off("transaction", update);
      editor.off("selectionUpdate", update);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const current = JSON.stringify(editor.getJSON());
    const incoming = JSON.stringify(
      content || { type: "doc", content: [{ type: "paragraph" }] },
    );
    if (current !== incoming && !editor.isFocused) {
      editor.commands.setContent(
        (content || { type: "doc", content: [{ type: "paragraph" }] }) as JSONContent,
        { emitUpdate: false },
      );
    }
  }, [content, editor]);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editable, editor]);

  if (!editor) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-muted">
        Loading editor…
      </div>
    );
  }

  const toolbarButton =
    "flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-secondary hover:text-foreground disabled:opacity-40";

  return (
    <div
      className={cn(
        "grammar-editor overflow-hidden rounded-xl border border-border bg-surface",
        className,
      )}
    >
      {editable && (
        <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-surface-secondary/40 px-2 py-1.5">
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            className={toolbarButton}
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
          >
            <Undo2 className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo"
            className={toolbarButton}
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
          >
            <Redo2 className="size-3.5" />
          </button>
          <span className="mx-1 h-4 w-px bg-border" />
          <button
            type="button"
            aria-label="Bold"
            title="Bold"
            className={cn(toolbarButton, editor.isActive("bold") && "bg-accent-soft text-accent")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Italic"
            title="Italic"
            className={cn(toolbarButton, editor.isActive("italic") && "bg-accent-soft text-accent")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Underline"
            title="Underline"
            className={cn(
              toolbarButton,
              editor.isActive("underline") && "bg-accent-soft text-accent",
            )}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Strikethrough"
            title="Strikethrough"
            className={cn(toolbarButton, editor.isActive("strike") && "bg-accent-soft text-accent")}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="size-3.5" />
          </button>
          <span className="mx-1 h-4 w-px bg-border" />
          <button
            type="button"
            aria-label="Heading 2"
            title="Heading 2"
            className={cn(
              toolbarButton,
              editor.isActive("heading", { level: 2 }) && "bg-accent-soft text-accent",
            )}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Heading 3"
            title="Heading 3"
            className={cn(
              toolbarButton,
              editor.isActive("heading", { level: 3 }) && "bg-accent-soft text-accent",
            )}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Bullet list"
            title="Bullet list"
            className={cn(
              toolbarButton,
              editor.isActive("bulletList") && "bg-accent-soft text-accent",
            )}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Numbered list"
            title="Numbered list"
            className={cn(
              toolbarButton,
              editor.isActive("orderedList") && "bg-accent-soft text-accent",
            )}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Blockquote"
            title="Blockquote"
            className={cn(
              toolbarButton,
              editor.isActive("blockquote") && "bg-accent-soft text-accent",
            )}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Divider"
            title="Horizontal rule"
            className={toolbarButton}
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <Minus className="size-3.5" />
          </button>
          <span className="mx-1 h-4 w-px bg-border" />
          <button
            type="button"
            aria-label="Add link"
            title="Add link"
            className={cn(toolbarButton, editor.isActive("link") && "bg-accent-soft text-accent")}
            onClick={() => {
              const previous = editor.getAttributes("link").href as string | undefined;
              const url = window.prompt("Paste a URL", previous || "https://");
              if (url === null) return;
              if (!url.trim()) {
                editor.chain().focus().unsetLink().run();
                return;
              }
              editor.chain().focus().setLink({ href: url.trim() }).run();
            }}
          >
            <Link2 className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Insert table"
            title="Insert table"
            className={toolbarButton}
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
          >
            <Table2 className="size-3.5" />
          </button>
          {editor.isActive("table") && (
            <>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 text-[10px] text-muted hover:bg-surface-secondary"
                onClick={() => editor.chain().focus().addRowAfter().run()}
              >
                + row
              </button>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 text-[10px] text-muted hover:bg-surface-secondary"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
              >
                + col
              </button>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 text-[10px] text-danger/80 hover:bg-danger-soft"
                onClick={() => editor.chain().focus().deleteTable().run()}
              >
                remove
              </button>
            </>
          )}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
