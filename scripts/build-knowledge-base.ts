import "dotenv/config";
import dotenv from "dotenv";
import fs from "fs/promises";
import path from "path";
import type {
  DocumentProcessingReport,
  KnowledgeChunk,
  KnowledgeIndex,
  KnowledgeManifest,
} from "../types";
import { parseDocument } from "../lib/parsers";
import { chunkDocumentSections } from "../lib/knowledge/chunking";
import { generateEmbedding } from "../lib/gemini/embedding";
import { getGeminiConfig, hasGeminiApiKey } from "../lib/gemini/client";

// Muat .env.local jika ada
dotenv.config({ path: path.join(process.cwd(), ".env.local") });

const TARGET_TOKENS = 700;
const OVERLAP_TOKENS = 100;

async function main() {
  const rootDir = process.cwd();
  const kbRoot = path.join(rootDir, "knowledge-base");
  const manifestPath = path.join(kbRoot, "manifest.json");
  const indexPath = path.join(rootDir, "src", "generated", "kb-index.json");

  const { embeddingModel, embeddingDimensions } = getGeminiConfig();
  const useRealGemini = hasGeminiApiKey();

  if (!useRealGemini) {
    console.warn(
      "[KB:BUILD] PERINGATAN: GEMINI_API_KEY tidak ditemukan. Menggunakan deterministic-fallback embedding (768-dim) untuk build lokal/pengujian."
    );
    console.warn(
      "[KB:BUILD] Set GEMINI_API_KEY di .env.local lalu jalankan ulang `npm run kb:build` untuk menghasilkan embedding Gemini asli."
    );
  } else {
    console.log(
      `[KB:BUILD] Menggunakan Gemini Embedding (${embeddingModel}, dimensi=${embeddingDimensions}).`
    );
  }

  // 1. Membaca manifest
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf-8")) as KnowledgeManifest;
  const reports: DocumentProcessingReport[] = [];
  const allChunks: KnowledgeChunk[] = [];

  let publishedCount = 0;
  let processedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const entry of manifest.documents) {
    // 2 & 3. Validasi status Published
    if (entry.status !== "Published") {
      skippedCount++;
      reports.push({
        documentId: entry.documentId,
        title: entry.title,
        accessMode: entry.accessMode,
        status: entry.status,
        version: entry.version,
        format: entry.format,
        processed: false,
        reason: `Dilewati karena status dokumen adalah '${entry.status}' (hanya 'Published' yang diproses).`,
        chunkCount: 0,
        warnings: [],
        updatedAt: entry.updatedAt,
      });
      continue;
    }

    publishedCount++;

    try {
      // 4, 5, 6. Ekstrak teks, cleaning, pertahankan struktur
      const parsed = await parseDocument(entry, kbRoot);
      if (parsed.sections.length === 0) {
        failedCount++;
        reports.push({
          documentId: entry.documentId,
          title: entry.title,
          accessMode: entry.accessMode,
          status: entry.status,
          version: entry.version,
          format: entry.format,
          processed: false,
          reason: "Tidak ada teks yang berhasil diekstrak dari dokumen.",
          chunkCount: 0,
          warnings: parsed.warnings,
          updatedAt: entry.updatedAt,
        });
        continue;
      }

      // 7. Chunking (~700 token, overlap ~100 token)
      const baseChunks = chunkDocumentSections(entry, parsed.sections, {
        targetTokens: TARGET_TOKENS,
        overlapTokens: OVERLAP_TOKENS,
      });

      // 8. Membuat embedding per chunk
      for (const base of baseChunks) {
        const embeddingInput = `${base.title}\nBagian: ${base.section}\n\n${base.content}`;
        const { embedding } = await generateEmbedding(embeddingInput, {
          allowFallback: true,
        });

        allChunks.push({
          ...base,
          embedding,
        });
      }

      processedCount++;
      reports.push({
        documentId: entry.documentId,
        title: entry.title,
        accessMode: entry.accessMode,
        status: entry.status,
        version: entry.version,
        format: entry.format,
        processed: true,
        reason: "Berhasil diekstrak, dipecah menjadi chunk, dan dibuat embedding.",
        chunkCount: baseChunks.length,
        warnings: parsed.warnings,
        updatedAt: entry.updatedAt,
      });

      console.log(
        `[KB:BUILD] OK ${entry.documentId} (${entry.accessMode}) -> ${baseChunks.length} chunks`
      );
    } catch (err) {
      failedCount++;
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[KB:BUILD] GAGAL ${entry.documentId}: ${message}`);
      reports.push({
        documentId: entry.documentId,
        title: entry.title,
        accessMode: entry.accessMode,
        status: entry.status,
        version: entry.version,
        format: entry.format,
        processed: false,
        reason: `Gagal diproses: ${message}`,
        chunkCount: 0,
        warnings: [],
        updatedAt: entry.updatedAt,
      });
    }
  }

  // 9. Menghasilkan JSON index
  const index: KnowledgeIndex = {
    schemaVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    embeddingModel,
    embeddingDimensions,
    embeddingProvider: useRealGemini ? "gemini" : "deterministic-fallback",
    chunkConfig: {
      targetTokens: TARGET_TOKENS,
      overlapTokens: OVERLAP_TOKENS,
    },
    stats: {
      totalInManifest: manifest.documents.length,
      publishedCount,
      processedCount,
      skippedCount,
      failedCount,
      totalChunks: allChunks.length,
    },
    documents: manifest.documents,
    reports,
    chunks: allChunks,
  };

  await fs.mkdir(path.dirname(indexPath), { recursive: true });
  await fs.writeFile(indexPath, JSON.stringify(index, null, 2), "utf-8");

  console.log(
    `[KB:BUILD] Selesai! Index disimpan ke ${indexPath} (${allChunks.length} chunks dari ${processedCount} dokumen Published, ${skippedCount} dilewati, ${failedCount} gagal).`
  );
}

main().catch((err) => {
  console.error("[KB:BUILD] Kesalahan fatal:", err);
  process.exit(1);
});
