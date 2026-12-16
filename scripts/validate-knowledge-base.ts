import fs from "fs/promises";
import path from "path";
import { z } from "zod";
import type { KnowledgeIndex } from "../types";

const ManifestEntrySchema = z.object({
  documentId: z.string().min(3),
  title: z.string().min(3),
  category: z.string().min(2),
  accessMode: z.enum(["PUBLIC", "INTERNAL"]),
  documentNumber: z.string().min(2),
  version: z.string().min(1),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  status: z.enum(["Published", "Draft", "Archived"]),
  workUnit: z.string().min(2),
  filePath: z.string().min(3),
  format: z.enum(["md", "txt", "pdf", "docx", "xlsx"]),
  requiresOcr: z.boolean().optional(),
  ocrTextPath: z.string().optional(),
  updatedAt: z.string().min(10),
  description: z.string().optional(),
});

const ManifestSchema = z.object({
  schemaVersion: z.string().min(1),
  updatedAt: z.string().min(10),
  documents: z.array(ManifestEntrySchema).min(1),
});

async function main() {
  const rootDir = process.cwd();
  const kbRoot = path.join(rootDir, "knowledge-base");
  const manifestPath = path.join(kbRoot, "manifest.json");

  console.log("[KB:VALIDATE] Memeriksa manifest:", manifestPath);
  const rawManifest = await fs.readFile(manifestPath, "utf-8");
  const parsedJson = JSON.parse(rawManifest);
  const manifest = ManifestSchema.parse(parsedJson);

  const seenIds = new Set<string>();
  let errors = 0;

  for (const doc of manifest.documents) {
    if (seenIds.has(doc.documentId)) {
      console.error(`  [ERROR] Duplikat documentId: ${doc.documentId}`);
      errors++;
    }
    seenIds.add(doc.documentId);

    const fullDocPath = path.resolve(kbRoot, doc.filePath);
    if (!fullDocPath.startsWith(path.resolve(kbRoot) + path.sep)) {
      console.error(`  [ERROR] Path traversal terdeteksi pada ${doc.documentId}: ${doc.filePath}`);
      errors++;
      continue;
    }

    try {
      await fs.access(fullDocPath);
    } catch {
      console.error(`  [ERROR] File tidak ditemukan untuk ${doc.documentId}: ${doc.filePath}`);
      errors++;
    }

    // Pastikan dokumen INTERNAL berada di folder internal/ dan PUBLIC di public/
    if (doc.accessMode === "INTERNAL" && !doc.filePath.startsWith("internal/")) {
      console.error(`  [ERROR] Dokumen INTERNAL ${doc.documentId} harus berada di folder internal/`);
      errors++;
    }
    if (doc.accessMode === "PUBLIC" && !doc.filePath.startsWith("public/")) {
      console.error(`  [ERROR] Dokumen PUBLIC ${doc.documentId} harus berada di folder public/`);
      errors++;
    }
  }

  // Validasi generated index jika sudah ada
  const indexPath = path.join(rootDir, "src", "generated", "kb-index.json");
  try {
    const rawIndex = await fs.readFile(indexPath, "utf-8");
    const index = JSON.parse(rawIndex) as KnowledgeIndex;
    console.log(
      `[KB:VALIDATE] Index ditemukan: ${index.chunks.length} chunks, provider=${index.embeddingProvider}, dim=${index.embeddingDimensions}`
    );
    for (const chunk of index.chunks) {
      if (chunk.status !== "Published") {
        console.error(`  [ERROR] Chunk non-Published ditemukan di index: ${chunk.chunkId}`);
        errors++;
      }
      if (chunk.embedding.length !== index.embeddingDimensions) {
        console.error(
          `  [ERROR] Dimensi embedding tidak sesuai pada ${chunk.chunkId}: ${chunk.embedding.length} != ${index.embeddingDimensions}`
        );
        errors++;
      }
    }
  } catch {
    console.log("[KB:VALIDATE] src/generated/kb-index.json belum ada (jalankan npm run kb:build untuk membuatnya).");
  }

  if (errors > 0) {
    console.error(`[KB:VALIDATE] Gagal dengan ${errors} kesalahan.`);
    process.exit(1);
  }

  console.log(
    `[KB:VALIDATE] Validasi sukses! Total dokumen di manifest: ${manifest.documents.length} (Published: ${manifest.documents.filter((d) => d.status === "Published").length}).`
  );
}

main().catch((err) => {
  console.error("[KB:VALIDATE] Kesalahan fatal:", err);
  process.exit(1);
});
