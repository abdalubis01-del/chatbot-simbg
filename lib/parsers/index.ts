import fs from "fs/promises";
import path from "path";
import type { DocumentManifestEntry, ParsedDocumentResult } from "@/types";
import { parseMarkdownOrText } from "./markdown-parser";
import { parsePdfDocument } from "./pdf-parser";
import { parseDocxDocument } from "./docx-parser";
import { parseXlsxDocument } from "./xlsx-parser";

/**
 * Dispatcher parser dokumen berdasarkan format pada manifest.json.
 * Mendukung: md, txt, pdf (+ OCR offline), docx, xlsx.
 */
export async function parseDocument(
  entry: DocumentManifestEntry,
  kbRootDir: string
): Promise<ParsedDocumentResult> {
  const fullPath = path.resolve(kbRootDir, entry.filePath);
  // Cegah path traversal di luar folder knowledge-base
  const resolvedRoot = path.resolve(kbRootDir);
  if (!fullPath.startsWith(resolvedRoot + path.sep)) {
    throw new Error(`Path dokumen tidak valid (keluar dari direktori KB): ${entry.filePath}`);
  }

  const warnings: string[] = [];
  let ocrUsed = false;
  let sections = [];

  switch (entry.format) {
    case "md":
    case "txt": {
      const raw = await fs.readFile(fullPath, "utf-8");
      sections = parseMarkdownOrText(raw, entry.title);
      break;
    }
    case "pdf": {
      const pdfRes = await parsePdfDocument(fullPath, entry, kbRootDir);
      sections = pdfRes.sections;
      ocrUsed = pdfRes.ocrUsed;
      warnings.push(...pdfRes.warnings);
      break;
    }
    case "docx": {
      sections = await parseDocxDocument(fullPath);
      break;
    }
    case "xlsx": {
      sections = parseXlsxDocument(fullPath);
      break;
    }
    default: {
      throw new Error(`Format dokumen tidak didukung: ${String(entry.format)}`);
    }
  }

  const rawText = sections.map((s) => `[${s.section}]\n${s.content}`).join("\n\n");

  return {
    documentId: entry.documentId,
    rawText,
    sections,
    ocrUsed,
    warnings,
  };
}
