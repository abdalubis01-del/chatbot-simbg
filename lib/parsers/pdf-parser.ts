import fs from "fs/promises";
import path from "path";
import type { DocumentManifestEntry, ParsedSection } from "@/types";
import { cleanExtractedText } from "./text-cleaner";
import { parseMarkdownOrText } from "./markdown-parser";

/**
 * Parser PDF menggunakan pdf-parse.
 * Untuk PDF hasil scan (teks kosong atau requiresOcr=true), membaca hasil OCR offline
 * dari `entry.ocrTextPath` (misalnya hasil Tesseract/PaddleOCR lokal).
 */
export async function parsePdfDocument(
  filePath: string,
  entry: DocumentManifestEntry,
  kbRootDir: string
): Promise<{ sections: ParsedSection[]; ocrUsed: boolean; warnings: string[] }> {
  const warnings: string[] = [];
  const dataBuffer = await fs.readFile(filePath);

  // Import dinamis agar kompatibel dengan ESM/tsx & Next.js serverExternalPackages
  const pdfParseModule = await import("pdf-parse");
  const pdfParse = pdfParseModule.default ?? (pdfParseModule as unknown as (buf: Buffer) => Promise<{ text: string; numpages: number }>);
  const parsed = await pdfParse(dataBuffer);
  const extracted = cleanExtractedText(parsed.text || "");

  const looksScanned = entry.requiresOcr || extracted.length < 60;

  if (looksScanned) {
    if (entry.ocrTextPath) {
      const ocrFullPath = path.resolve(kbRootDir, entry.ocrTextPath);
      try {
        const ocrRaw = await fs.readFile(ocrFullPath, "utf-8");
        const ocrSections = parseMarkdownOrText(ocrRaw, "Hasil OCR Offline");
        return {
          sections: ocrSections,
          ocrUsed: true,
          warnings: [
            `PDF terdeteksi sebagai hasil scan; menggunakan teks OCR offline dari ${entry.ocrTextPath}.`,
          ],
        };
      } catch {
        warnings.push(
          `ocrTextPath (${entry.ocrTextPath}) tidak ditemukan atau gagal dibaca.`
        );
      }
    } else {
      warnings.push(
        "PDF terdeteksi sebagai hasil scan/minim teks. Jalankan OCR offline (mis. tesseract) dan simpan hasilnya ke ocrTextPath di manifest.json."
      );
    }
  }

  if (!extracted) {
    return { sections: [], ocrUsed: false, warnings };
  }

  // Bagi per halaman jika ada form-feed atau fallback per bagian
  const rawPages = (parsed.text || "").split(/\f/);
  if (rawPages.length > 1) {
    const sections: ParsedSection[] = [];
    rawPages.forEach((pageText, idx) => {
      const cleanedPage = cleanExtractedText(pageText);
      if (cleanedPage) {
        sections.push({
          pageNumber: idx + 1,
          section: `Halaman ${idx + 1}`,
          content: cleanedPage,
        });
      }
    });
    return { sections, ocrUsed: false, warnings };
  }

  return {
    sections: parseMarkdownOrText(extracted, "Isi Dokumen PDF"),
    ocrUsed: false,
    warnings,
  };
}
