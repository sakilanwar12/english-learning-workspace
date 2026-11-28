import { z } from "zod";
import { objectIdSchema, tagsSchema } from "./common";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().default("");

export const vocabularyInputSchema = z.object({
  word: z
    .string()
    .trim()
    .min(1, "A word is required")
    .max(120, "Word is too long"),
  meaning: optionalText(2000),
  pronunciation: optionalText(250),
  partOfSpeech: optionalText(80),
  synonyms: z
    .array(z.string().trim().max(100))
    .max(40)
    .optional()
    .default([]),
  antonyms: z
    .array(z.string().trim().max(100))
    .max(40)
    .optional()
    .default([]),
  examples: z
    .array(z.string().trim().max(1000))
    .max(20)
    .optional()
    .default([]),
  personalNote: optionalText(4000),
  tags: tagsSchema.optional().default([]),
  status: z.enum(["active", "archived"]).optional().default("active"),
  collectionIds: z.array(objectIdSchema).max(20).optional().default([]),
});

export const vocabularyPatchSchema = z.object({
  word: z.string().trim().min(1).max(120).optional(),
  meaning: z.string().trim().max(2000).optional(),
  pronunciation: z.string().trim().max(250).optional(),
  partOfSpeech: z.string().trim().max(80).optional(),
  synonyms: z.array(z.string().trim().max(100)).max(40).optional(),
  antonyms: z.array(z.string().trim().max(100)).max(40).optional(),
  examples: z.array(z.string().trim().max(1000)).max(20).optional(),
  personalNote: z.string().trim().max(4000).optional(),
  tags: z.array(z.string().trim().max(40)).max(30).optional(),
  status: z.enum(["active", "archived"]).optional(),
  collectionIds: z.array(objectIdSchema).max(20).optional(),
});

export const bulkVocabularySchema = z.object({
  words: z.array(vocabularyInputSchema).min(1).max(2000),
});

export const bulkActionSchema = z.object({
  ids: z.array(objectIdSchema).min(1).max(2000),
  action: z.enum(["delete", "assignCollection", "archive"]),
  collectionId: objectIdSchema.optional(),
});

export const importParseSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
});

export const importConfirmSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  format: z.enum(["csv", "xlsx"]),
  headers: z.array(z.string()).max(100),
  rows: z.array(z.array(z.unknown())).min(1).max(2000),
  mapping: z.record(z.string(), z.string()),
});

export type VocabularyInput = z.infer<typeof vocabularyInputSchema>;
