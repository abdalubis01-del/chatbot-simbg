import fs from "fs/promises";
import path from "path";
import type { KnowledgeManifest } from "../types";
import { parseDocument } from "../lib/parsers";

async function main() {
  const rootDir = process.cwd();
  const kbRoot = path.join(rootDir, "knowledge-base");
  const manifestPath = path.join(kbRoot, "manifest.json");
  const outPath = path.join(rootDir, "src", "generated", "extracted-preview.json");

  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf-8")) as KnowledgeManifest;
  const results = [];

  for (const entry of manifest.documents) {
    if (entry.status !== "Published") {
      console.log(`[EXTRACT] Lewati ${entry.documentId} (status: ${entry.status})`);
      continue;
    }

    try {
      const parsed = await parseDocument(entry, kbRoot);
      console.log(
        `[EXTRACT] OK ${entry.documentId} (${entry.format}) -> ${parsed.sections.length} bagian, ${parsed.rawText.length} karakter`
      );
      if (parsed.warnings.length > 0) {
        parsed.warnings.forEach((w) => console.warn(`  [WARN] ${w}`));
      }
      results.push(parsed);
    } catch (err) {
      console.error(`[EXTRACT] GAGAL ${entry.documentId}:`, err);
    }
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(results, null, 2), "utf-8");
  console.log(`[EXTRACT] Pratinjau ekstraksi disimpan ke ${outPath}`);
}

main().catch((err) => {
  console.error("[EXTRACT] Kesalahan fatal:", err);
  process.exit(1);
});
