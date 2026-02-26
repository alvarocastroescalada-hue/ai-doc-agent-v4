import fs from "node:fs";
import path from "node:path";
import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import ExcelJS from "exceljs";
import { v4 as uuid } from "uuid";
import { ParsedDocument } from "../types/models";

export async function parseDocument(filePath: string): Promise<ParsedDocument> {
  const filename = path.basename(filePath);
  const extension = path.extname(filename).toLowerCase();

  let rawText = "";

  if (extension === ".pdf") {
    const buffer = fs.readFileSync(filePath);
    const parsed = await pdfParse(buffer);
    rawText = parsed.text || "";
  } else if (extension === ".docx") {
    const buffer = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value || "";
  } else if (extension === ".txt" || extension === ".md") {
    rawText = fs.readFileSync(filePath, "utf-8");
  } else if (extension === ".xlsx" || extension === ".xls") {
    rawText = await parseExcelToText(filePath);
  } else {
    throw new Error(`Formato no soportado: ${extension}. Usa PDF/TXT/DOCX/XLSX/XLS.`);
  }

  return {
    documentId: `doc_${uuid()}`,
    filename,
    extension,
    rawText: normalizeText(rawText)
  };
}

async function parseExcelToText(filePath: string): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const parts: string[] = [];

  workbook.eachSheet((sheet) => {
    const lines: string[] = [];

    sheet.eachRow({ includeEmpty: false }, (row) => {
      const values = row.values as Array<string | number | Date | null | undefined>;
      const cells = values
        .slice(1)
        .map((cell) => String(cell ?? "").trim())
        .filter(Boolean);

      if (cells.length > 0) {
        lines.push(cells.join(" | "));
      }
    });

    if (lines.length > 0) {
      parts.push(`[Sheet: ${sheet.name}]`);
      parts.push(...lines);
    }
  });

  return parts.join("\n");
}

function normalizeText(input: string): string {
  return String(input || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
