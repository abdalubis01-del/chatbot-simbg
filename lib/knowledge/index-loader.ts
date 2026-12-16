import fs from "fs";
import path from "path";
import type { KnowledgeIndex } from "@/types";

let cachedIndex: KnowledgeIndex | null = null;

/**
 * Memuat generated knowledge index dari `src/generated/kb-index.json`.
 * Bersifat read-only agar kompatibel penuh dengan Vercel serverless runtime.
 */
export function loadKnowledgeIndex(): KnowledgeIndex {
  if (cachedIndex) {
    return cachedIndex;
  }

  const indexPath = path.join(process.cwd(), "src", "generated", "kb-index.json");
  if (!fs.existsSync(indexPath)) {
    throw new Error(
      "Knowledge index (src/generated/kb-index.json) belum tersedia. Jalankan `npm run kb:build` terlebih dahulu."
    );
  }

  const raw = fs.readFileSync(indexPath, "utf-8");
  cachedIndex = JSON.parse(raw) as KnowledgeIndex;
  return cachedIndex;
}

export function resetKnowledgeIndexCache(): void {
  cachedIndex = null;
}
