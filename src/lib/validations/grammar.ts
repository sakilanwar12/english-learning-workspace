import { z } from "zod";
import { objectIdSchema, tagsSchema, tiptapContentSchema } from "./common";

export const grammarNoteInputSchema = z.object({
  title: z.string().trim().min(1, "A title is required").max(200),
  categoryId: objectIdSchema,
  content: tiptapContentSchema,
  personalSummary: z.string().trim().max(5000).optional().default(""),
  examples: z
    .array(z.string().trim().max(1000))
    .max(30)
    .optional()
    .default([]),
  commonMistakes: z
    .array(z.string().trim().max(1000))
    .max(30)
    .optional()
    .default([]),
  tags: tagsSchema.optional().default([]),
  status: z.enum(["active", "archived"]).optional().default("active"),
});

export const grammarNotePatchSchema = grammarNoteInputSchema.partial();

export const grammarCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(80),
});

export type GrammarNoteInput = z.infer<typeof grammarNoteInputSchema>;
