import { Types } from "mongoose";
import { format as formatDate } from "date-fns";
import ExcelJS from "exceljs";
import { AppError, handleApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { CollectionItemModel } from "@/models/CollectionItem";
import { CollectionModel } from "@/models/Collection";
import { VocabularyWordModel } from "@/models/VocabularyWord";

const HEADERS = [
  "Word",
  "Meaning",
  "Pronunciation",
  "Part of Speech",
  "Synonyms",
  "Antonyms",
  "Examples",
  "Personal Note",
  "Tags",
  "Created At",
  "Updated At",
];

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
    const scope = searchParams.get("scope") || "all";
    const userId = new Types.ObjectId(user.id);

    const filter: Record<string, unknown> = {
      userId,
      status: "active",
    };

    if (scope === "selected") {
      const ids = (searchParams.get("ids") || "")
        .split(",")
        .filter((id) => Types.ObjectId.isValid(id))
        .slice(0, 5000);
      if (!ids.length) {
        throw new AppError(
          "NO_SELECTION",
          "Select at least one word to export.",
          400,
        );
      }
      filter._id = { $in: ids };
    }

    if (scope === "collection") {
      const collectionId = searchParams.get("collectionId");
      if (!collectionId || !Types.ObjectId.isValid(collectionId)) {
        throw new AppError("COLLECTION_REQUIRED", "Choose a valid collection.", 400);
      }
      const collection = await CollectionModel.findOne({
        _id: collectionId,
        userId,
      })
        .select("_id name")
        .lean();
      if (!collection) {
        throw new AppError("COLLECTION_NOT_FOUND", "Collection not found.", 404);
      }
      const items = await CollectionItemModel.find({
        collectionId,
        userId,
        itemType: "vocabulary",
      })
        .select("itemId")
        .lean();
      filter._id = { $in: items.map((item) => item.itemId) };
    }

    const words = await VocabularyWordModel.find(filter)
      .sort({ updatedAt: -1 })
      .limit(5000)
      .lean();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "QVocab";
    const sheet = workbook.addWorksheet("Vocabulary");
    sheet.columns = [
      { width: 22 },
      { width: 38 },
      { width: 20 },
      { width: 18 },
      { width: 28 },
      { width: 28 },
      { width: 48 },
      { width: 38 },
      { width: 24 },
      { width: 20 },
      { width: 20 },
    ];

    sheet.addRow(HEADERS);
    for (const word of words) {
      sheet.addRow([
        word.word,
        word.meaning,
        word.pronunciation,
        word.partOfSpeech,
        word.synonyms.join(", "),
        word.antonyms.join(", "),
        word.examples.join("\n"),
        word.personalNote,
        word.tags.join(", "),
        word.createdAt ? formatDate(new Date(word.createdAt), "yyyy-MM-dd HH:mm") : "",
        word.updatedAt ? formatDate(new Date(word.updatedAt), "yyyy-MM-dd HH:mm") : "",
      ]);
    }

    const header = sheet.getRow(1);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF5610A5" },
    };
    header.alignment = { vertical: "middle" };
    header.height = 24;
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: HEADERS.length },
    };

    const rawBuffer =
      format === "xlsx"
        ? await workbook.xlsx.writeBuffer()
        : await workbook.csv.writeBuffer();
    const buffer = Buffer.from(rawBuffer as ArrayBuffer);
    const body =
      format === "csv"
        ? Buffer.concat([Buffer.from("\uFEFF", "utf8"), buffer])
        : buffer;
    const fileName = `qvocab-vocabulary-${formatDate(new Date(), "yyyy-MM-dd")}.${format}`;

    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type":
          format === "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
