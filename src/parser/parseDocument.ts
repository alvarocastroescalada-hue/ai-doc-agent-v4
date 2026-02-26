import fs from "node:fs";
import path from "node:path";
import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import * as XLSX from "xlsx";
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
    rawText = parseExcelToText(filePath);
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

function parseExcelToText(filePath: string): string {
  const workbook = XLSX.readFile(filePath, { cellDates: true });
  const parts: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    const lines = rows
      .map((row) => row.map((cell) => String(cell ?? "").trim()).filter(Boolean).join(" | "))
      .filter(Boolean);

    if (lines.length === 0) continue;

    parts.push(`[Sheet: ${sheetName}]`);
    parts.push(...lines);
  }

  return parts.join("\n");
}

function normalizeText(input: string): string {
  return String(input || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
