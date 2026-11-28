import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
  parseJson,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { splitCommaValues, splitLines } from "@/lib/utils";
import {
  vocabularyInputSchema,
  importConfirmSchema,
  type VocabularyInput,
} from "@/lib/validations/vocabulary";
import { ImportJobModel } from "@/models/ImportJob";
import { createVocabularyMany } from "@/services/vocabulary";

const FIELD_MAP = {
  word: "word",
  meaning: "meaning",
  pronunciation: "pronunciation",
  partOfSpeech: "partOfSpeech",
  synonyms: "synonyms",
  antonyms: "antonyms",
  examples: "examples",
  personalNote: "personalNote",
  tags: "tags",
} as const;

type MappableField = (typeof FIELD_MAP)[keyof typeof FIELD_MAP];

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const input = await parseJson(request, importConfirmSchema);
    await connectDB();

    const headerIndex = new Map(
      input.headers.map((header, index) => [header, index]),
    );
    const fieldIndex = new Map<MappableField, number>();
    for (const [header, field] of Object.entries(input.mapping)) {
      if (!(field in FIELD_MAP)) continue;
      const index = headerIndex.get(header);
      if (index === undefined) continue;
      fieldIndex.set(field as MappableField, index);
    }

    if (!fieldIndex.has("word")) {
      throw new AppError(
        "WORD_COLUMN_REQUIRED",
        "Map one column to the Word field before importing.",
        422,
      );
    }

    const valid: VocabularyInput[] = [];
    const errors: string[] = [];
    const get = (row: unknown[], field: MappableField) => {
      const index = fieldIndex.get(field);
      return index === undefined ? "" : String(row[index] ?? "").trim();
    };

    input.rows.forEach((row, index) => {
      const candidate = {
        word: get(row, "word"),
        meaning: get(row, "meaning"),
        pronunciation: get(row, "pronunciation"),
        partOfSpeech: get(row, "partOfSpeech"),
        synonyms: splitCommaValues(get(row, "synonyms")),
        antonyms: splitCommaValues(get(row, "antonyms")),
        examples: splitLines(get(row, "examples").replace(/\s*\|\s*/g, "\n")),
        personalNote: get(row, "personalNote"),
        tags: splitCommaValues(get(row, "tags")),
        status: "active" as const,
        collectionIds: [],
      };

      const parsed = vocabularyInputSchema.safeParse(candidate);
      if (!parsed.success) {
        errors.push(
          `Row ${index + 2}: ${parsed.error.issues[0]?.message || "Invalid row"}`,
        );
      } else {
        valid.push(parsed.data);
      }
    });

    let importedRows = 0;
    if (valid.length) {
      const created = await createVocabularyMany(user.id, valid, {
        sourceType: "manual",
      });
      importedRows = created.length;
    }

    const status =
      importedRows === 0
        ? "failed"
        : errors.length
          ? "partial"
          : "completed";

    const job = await ImportJobModel.create({
      userId: user.id,
      fileName: input.fileName,
      format: input.format,
      status,
      totalRows: input.rows.length,
      importedRows,
      invalidRows: errors.length,
      mapping: input.mapping,
      errors: errors.slice(0, 50),
    });

    return ok({
      job: {
        id: String(job._id),
        status,
        totalRows: input.rows.length,
        importedRows,
        invalidRows: errors.length,
        errors: errors.slice(0, 50),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
