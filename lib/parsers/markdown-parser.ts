import type { ParsedSection } from "@/types";
import { cleanExtractedText } from "./text-cleaner";

const PAGE_MARKER_RE = /^<!--\s*page:\s*(\d+)\s*-->$/i;
const HEADING_RE = /^(#{1,4})\s+(.+)$/;
const PASAL_RE = /^(Pasal\s+\d+[^.\n]*|Bagian\s+\d+[^.\n]*|BAB\s+[IVXLCDM]+[^.\n]*)/i;

/**
 * Mem-parse dokumen Markdown atau TXT dengan mempertahankan penanda halaman
 * (<!-- page: N -->) dan struktur bagian/pasal.
 */
export function parseMarkdownOrText(rawContent: string, defaultSection = "Umum"): ParsedSection[] {
  const cleaned = cleanExtractedText(rawContent);
  if (!cleaned) return [];

  const lines = cleaned.split("\n");
  const sections: ParsedSection[] = [];

  let currentPage: number | null = 1;
  let currentSection = defaultSection;
  let buffer: string[] = [];

  const flush = () => {
    const content = buffer.join("\n").trim();
    if (content.length > 0) {
      sections.push({
        pageNumber: currentPage,
        section: currentSection,
        content,
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();

    const pageMatch = trimmed.match(PAGE_MARKER_RE);
    if (pageMatch) {
      flush();
      currentPage = Number.parseInt(pageMatch[1], 10);
      continue;
    }

    const headingMatch = trimmed.match(HEADING_RE);
    if (headingMatch) {
      flush();
      currentSection = headingMatch[2].trim();
      buffer.push(trimmed);
      continue;
    }

    const pasalMatch = trimmed.match(PASAL_RE);
    if (pasalMatch && trimmed.length < 120) {
      flush();
      currentSection = pasalMatch[1].trim();
      buffer.push(trimmed);
      continue;
    }

    buffer.push(line);
  }

  flush();
  return sections;
}
