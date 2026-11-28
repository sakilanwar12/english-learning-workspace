import { Readable } from "node:stream";
import ExcelJS from "exceljs";
import {
  AppError,
  assertSameOrigin,
  handleApiError,
  ok,
} from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { cellToString, dedupeHeaders } from "@/lib/spreadsheet";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 2000;

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await requireApiUser();
    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      throw new AppError("FILE_REQUIRED", "Choose a CSV or XLSX file to import.", 400);
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new AppError(
        "FILE_TOO_LARGE",
        "Please upload a file smaller than 5 MB.",
        413,
      );
    }

    const fileName = file.name || "vocabulary";
    const extension = fileName.split(".").pop()?.toLowerCase();
    if (extension !== "csv" && extension !== "xlsx") {
      throw new AppError(
        "UNSUPPORTED_FILE",
        "Only .csv and .xlsx files are supported.",
        400,
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = new ExcelJS.Workbook();

    try {
      if (extension === "xlsx") {
        await workbook.xlsx.load(
          buffer as unknown as Parameters<typeof workbook.xlsx.load>[0],
        );
      } else {
        await workbook.csv.read(Readable.from([buffer]));
      }
    } catch {
      throw new AppError(
        "PARSE_FAILED",
        "That file could not be read. Check that it is a valid spreadsheet.",
        400,
      );
    }

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new AppError("EMPTY_FILE", "The spreadsheet has no sheets.", 400);
    }

    const headerRow = sheet.getRow(1);
    const headers = dedupeHeaders(
      Array.from({ length: Math.max(headerRow.cellCount, 1) }, (_, index) =>
        headerRow.getCell(index + 1).value,
      ),
    ).filter(Boolean);

    const rows: string[][] = [];
    const lastRow = Math.min(sheet.rowCount, MAX_ROWS + 1);
    for (let rowIndex = 2; rowIndex <= lastRow; rowIndex += 1) {
      const row = sheet.getRow(rowIndex);
      const values = headers.map((_, index) =>
        cellToString(row.getCell(index + 1).value),
      );
      if (values.some(Boolean)) rows.push(values);
    }

    if (!headers.length) {
      throw new AppError("NO_HEADERS", "Add a header row to your file.", 400);
    }
    if (!rows.length) {
      throw new AppError(
        "NO_ROWS",
        "No data rows were found below the header row.",
        400,
      );
    }

    return ok({
      fileName,
      format: extension,
      headers,
      rows: rows.slice(0, MAX_ROWS),
      totalRows: rows.length,
      truncated: rows.length > MAX_ROWS,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
