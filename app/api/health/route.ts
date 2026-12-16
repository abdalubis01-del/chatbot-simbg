import { NextResponse } from "next/server";
import { loadKnowledgeIndex } from "@/lib/knowledge/index-loader";
import { hasGeminiApiKey } from "@/lib/gemini/client";

export const runtime = "nodejs";

export async function GET() {
  try {
    const index = loadKnowledgeIndex();
    return NextResponse.json({
      status: "ok",
      service: "PELAYANAN PUBLIK SIMBG",
      geminiConfigured: hasGeminiApiKey(),
      knowledgeBase: {
        generatedAt: index.generatedAt,
        embeddingModel: index.embeddingModel,
        embeddingProvider: index.embeddingProvider,
        totalChunks: index.stats.totalChunks,
        processedDocuments: index.stats.processedCount,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "degraded",
        error: error instanceof Error ? error.message : "Knowledge index belum siap.",
      },
      { status: 503 }
    );
  }
}
