import type { DocumentManifestEntry, KnowledgeChunk, ParsedSection } from "@/types";
import { estimateTokens } from "@/lib/parsers/text-cleaner";

export interface ChunkingOptions {
  targetTokens?: number;
  overlapTokens?: number;
}

const DEFAULT_TARGET_TOKENS = 700;
const DEFAULT_OVERLAP_TOKENS = 100;

/**
 * Memecah teks section menjadi beberapa segmen dengan target ~700 token dan overlap ~100 token,
 * berusaha memotong pada batas paragraf atau kalimat agar konteks tetap utuh.
 */
function splitSectionText(
  text: string,
  targetTokens: number,
  overlapTokens: number
): string[] {
  const totalTokens = estimateTokens(text);
  if (totalTokens <= targetTokens) {
    return [text.trim()];
  }

  const targetChars = targetTokens * 4;
  const overlapChars = Math.min(overlapTokens * 4, Math.floor(targetChars / 2));

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + targetChars, text.length);

    if (end < text.length) {
      // Cari pemisah paragraf atau kalimat terdekat sebelum `end`
      const slice = text.slice(start, end);
      const lastParagraph = slice.lastIndexOf("\n\n");
      const lastNewline = slice.lastIndexOf("\n");
      const lastPeriod = slice.lastIndexOf(". ");

      if (lastParagraph > targetChars * 0.5) {
        end = start + lastParagraph;
      } else if (lastNewline > targetChars * 0.5) {
        end = start + lastNewline;
      } else if (lastPeriod > targetChars * 0.5) {
        end = start + lastPeriod + 1;
      }
    }

    const piece = text.slice(start, end).trim();
    if (piece.length > 0) {
      chunks.push(piece);
    }

    if (end >= text.length) break;

    const nextStart = end - overlapChars;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

/**
 * Mengubah daftar ParsedSection dari satu dokumen menjadi array KnowledgeChunk (tanpa embedding).
 */
export function chunkDocumentSections(
  entry: DocumentManifestEntry,
  sections: ParsedSection[],
  options: ChunkingOptions = {}
): Omit<KnowledgeChunk, "embedding">[] {
  const targetTokens = options.targetTokens ?? DEFAULT_TARGET_TOKENS;
  const overlapTokens = options.overlapTokens ?? DEFAULT_OVERLAP_TOKENS;

  const result: Omit<KnowledgeChunk, "embedding">[] = [];
  let chunkIndex = 0;

  for (const sec of sections) {
    const pieces = splitSectionText(sec.content, targetTokens, overlapTokens);
    for (const piece of pieces) {
      result.push({
        chunkId: `${entry.documentId}::chunk-${String(chunkIndex).padStart(4, "0")}`,
        documentId: entry.documentId,
        title: entry.title,
        category: entry.category,
        accessMode: entry.accessMode,
        documentNumber: entry.documentNumber,
        version: entry.version,
        effectiveDate: entry.effectiveDate,
        status: entry.status,
        workUnit: entry.workUnit,
        pageNumber: sec.pageNumber,
        section: sec.section,
        chunkIndex,
        tokenEstimate: estimateTokens(piece),
        content: piece,
      });
      chunkIndex += 1;
    }
  }

  return result;
}
