import { GoogleGenAI } from "@google/genai";

let cachedClient: GoogleGenAI | null = null;

/**
 * Memastikan kode hanya berjalan di server-side dan mengembalikan instance GoogleGenAI.
 */
export function getGeminiClient(): GoogleGenAI {
  if (typeof window !== "undefined") {
    throw new Error("Gemini client hanya boleh digunakan di server-side.");
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error(
      "GEMINI_API_KEY belum dikonfigurasi di environment variables server."
    );
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey });
  }

  return cachedClient;
}

export function hasGeminiApiKey(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== "your_gemini_api_key_here");
}

export function getGeminiConfig() {
  return {
    chatModel: process.env.GEMINI_CHAT_MODEL?.trim() || "gemini-2.5-flash",
    embeddingModel:
      process.env.GEMINI_EMBEDDING_MODEL?.trim() || "gemini-embedding-001",
    embeddingDimensions: Number.parseInt(
      process.env.GEMINI_EMBEDDING_DIMENSIONS || "768",
      10
    ),
  };
}
