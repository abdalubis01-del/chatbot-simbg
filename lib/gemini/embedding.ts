import { createHash } from "crypto";
import { getGeminiClient, getGeminiConfig, hasGeminiApiKey } from "./client";

/**
 * Menghasilkan vektor embedding deterministik (768 dimensi) berbasis hash token/n-gram
 * HANYA digunakan apabila GEMINI_API_KEY tidak tersedia pada mode offline/testing lokal.
 */
export function generateDeterministicFallbackEmbedding(
  text: string,
  dimensions = 768
): number[] {
  const vector = new Float64Array(dimensions);
  const normalized = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);

  if (normalized.length === 0) {
    vector[0] = 1;
    return Array.from(vector);
  }

  // Unigram + bigram hashing untuk menangkap kesamaan leksikal saat offline
  const features: string[] = [...normalized];
  for (let i = 0; i < normalized.length - 1; i++) {
    features.push(`${normalized[i]}_${normalized[i + 1]}`);
  }

  for (const feat of features) {
    const hash = createHash("sha256").update(feat).digest();
    const idx1 = hash.readUInt16BE(0) % dimensions;
    const idx2 = hash.readUInt16BE(2) % dimensions;
    const sign1 = (hash[4] & 1) === 0 ? 1 : -1;
    const sign2 = (hash[5] & 1) === 0 ? 1 : -1;
    vector[idx1] += sign1 * 1.0;
    vector[idx2] += sign2 * 0.5;
  }

  // Normalisasi L2
  let norm = 0;
  for (let i = 0; i < dimensions; i++) {
    norm += vector[i] * vector[i];
  }
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < dimensions; i++) {
    vector[i] = Number((vector[i] / norm).toFixed(6));
  }

  return Array.from(vector);
}

/**
 * Membuat embedding tunggal menggunakan Gemini API (`gemini-embedding-001`, 768 dimensi).
 */
export async function generateEmbedding(
  text: string,
  options?: { allowFallback?: boolean }
): Promise<{ embedding: number[]; provider: "gemini" | "deterministic-fallback" }> {
  const { embeddingModel, embeddingDimensions } = getGeminiConfig();

  if (!hasGeminiApiKey()) {
    if (options?.allowFallback) {
      return {
        embedding: generateDeterministicFallbackEmbedding(text, embeddingDimensions),
        provider: "deterministic-fallback",
      };
    }
    throw new Error(
      "GEMINI_API_KEY belum tersedia. Embedding tidak dapat dibuat melalui Gemini API."
    );
  }

  const ai = getGeminiClient();
  const response = await ai.models.embedContent({
    model: embeddingModel,
    contents: text,
    config: {
      outputDimensionality: embeddingDimensions,
    },
  });

  const values = response.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error("Gemini API tidak mengembalikan vektor embedding.");
  }

  return {
    embedding: values,
    provider: "gemini",
  };
}
