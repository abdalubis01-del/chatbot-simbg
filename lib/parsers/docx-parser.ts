import mammoth from "mammoth";
import type { ParsedSection } from "@/types";
import { cleanExtractedText } from "./text-cleaner";
import { parseMarkdownOrText } from "./markdown-parser";

/**
 * Parser DOCX menggunakan mammoth.
 */
export async function parseDocxDocument(filePath: string): Promise<ParsedSection[]> {
  const result = await mammoth.extractRawText({ path: filePath });
  const cleaned = cleanExtractedText(result.value || "");
  if (!cleaned) return [];
  return parseMarkdownOrText(cleaned, "Isi Dokumen DOCX");
}
