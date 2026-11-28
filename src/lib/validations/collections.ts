import { z } from "zod";
import { objectIdSchema, tagsSchema } from "./common";

export const collectionInputSchema = z.object({
  name: z.string().trim().min(1, "Collection name is required").max(100),
  description: z.string().trim().max(800).optional().default(""),
  icon: z.string().trim().max(60).optional().default("BookOpen"),
  collectionType: z.enum(["vocabulary", "grammar", "mixed"]).default("vocabulary"),
  visibility: z.enum(["private", "public"]).optional().default("private"),
});

export const collectionItemInputSchema = z.object({
  itemType: z.enum(["vocabulary", "grammar"]),
  itemId: objectIdSchema,
});

export const collectionReorderSchema = z.object({
  itemIds: z.array(objectIdSchema).min(1).max(500),
});

export const collectionBulkAssignSchema = z.object({
  vocabularyIds: z.array(objectIdSchema).min(1).max(2000),
  collectionId: objectIdSchema,
});

const adminVocabularyItemSchema = z.object({
  word: z.string().trim().min(1).max(120),
  meaning: z.string().trim().max(2000).optional().default(""),
  pronunciation: z.string().trim().max(250).optional().default(""),
  partOfSpeech: z.string().trim().max(80).optional().default(""),
  synonyms: z.array(z.string().trim().max(100)).max(40).optional().default([]),
  antonyms: z.array(z.string().trim().max(100)).max(40).optional().default([]),
  examples: z.array(z.string().trim().max(1000)).max(20).optional().default([]),
  tags: tagsSchema.optional().default([]),
});

export const adminContentInputSchema = z.object({
  title: z.string().trim().min(1, "A title is required").max(200),
  description: z.string().trim().max(2000).optional().default(""),
  contentType: z.enum(["vocabulary", "grammar"]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  category: z.string().trim().min(1, "A category is required").max(100),
  tags: tagsSchema.optional().default([]),
  status: z.enum(["draft", "published"]).default("draft"),
  content: z.unknown().optional(),
  items: z.array(adminVocabularyItemSchema).max(500).optional().default([]),
});
