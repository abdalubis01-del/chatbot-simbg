import * as XLSX from "xlsx";
import type { ParsedSection } from "@/types";
import { cleanExtractedText } from "./text-cleaner";

/**
 * Parser XLSX menggunakan SheetJS (xlsx).
 * Setiap sheet dikonversi menjadi section terstruktur agar kolom dan baris tetap terbaca.
 */
export function parseXlsxDocument(filePath: string): ParsedSection[] {
  const workbook = XLSX.readFile(filePath);
  const sections: ParsedSection[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });

    if (rows.length === 0) continue;

    const lines = rows.map((row, idx) => {
      const pairs = Object.entries(row)
        .filter(([, val]) => String(val).trim() !== "")
        .map(([key, val]) => `${key}: ${String(val).trim()}`);
      return `Baris ${idx + 1}: ${pairs.join(" | ")}`;
    });

    const content = cleanExtractedText(lines.join("\n"));
    if (content) {
      sections.push({
        pageNumber: null,
        section: `Sheet: ${sheetName}`,
        content,
      });
    }
  }

  return sections;
}
