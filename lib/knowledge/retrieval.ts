import type {
  AccessMode,
  KnowledgeChunk,
  RetrievedChunk,
  SessionUser,
  SourceReference,
} from "@/types";
import { filterChunksByAccess } from "@/lib/auth/access-control";
import { loadKnowledgeIndex } from "./index-loader";

const MAX_TOP_CHUNKS = 5;
const MIN_SIMILARITY_THRESHOLD = 0.05;

/**
 * Menghitung cosine similarity antara dua vektor berdimensi sama.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

/**
 * Mengambil maksimal 5 chunk paling relevan berdasarkan cosine similarity
 * setelah menerapkan filter hak akses dan status Published di server.
 */
export function retrieveRelevantChunks(
  queryEmbedding: number[],
  mode: AccessMode,
  user: SessionUser | null,
  topK = MAX_TOP_CHUNKS,
  overrideChunks?: KnowledgeChunk[]
): RetrievedChunk[] {
  const chunks = overrideChunks ?? loadKnowledgeIndex().chunks;
  const allowedChunks = filterChunksByAccess(chunks, mode, user);

  const scored: RetrievedChunk[] = allowedChunks
    .map((chunk) => {
      const score = cosineSimilarity(queryEmbedding, chunk.embedding);
      const { embedding: _ignored, ...chunkWithoutEmbedding } = chunk;
      void _ignored;
      return {
        chunk: chunkWithoutEmbedding,
        score,
      };
    })
    .filter((item) => item.score >= MIN_SIMILARITY_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(topK, MAX_TOP_CHUNKS));

  return scored;
}

export function mapToSourceReferences(items: RetrievedChunk[]): SourceReference[] {
  return items.map(({ chunk, score }) => ({
    chunkId: chunk.chunkId,
    documentId: chunk.documentId,
    title: chunk.title,
    documentNumber: chunk.documentNumber,
    version: chunk.version,
    category: chunk.category,
    workUnit: chunk.workUnit,
    accessMode: chunk.accessMode,
    pageNumber: chunk.pageNumber,
    section: chunk.section,
    similarityScore: Number(score.toFixed(4)),
    excerpt:
      chunk.content.length > 240
        ? `${chunk.content.slice(0, 240).trim()}...`
        : chunk.content,
  }));
}
