import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { AccessDeniedError, assertChatModeAllowed } from "@/lib/auth/access-control";
import {
  ChatRequestSchema,
  checkRateLimit,
  getClientIp,
} from "@/lib/security/rate-limit";
import { loadKnowledgeIndex } from "@/lib/knowledge/index-loader";
import { generateEmbedding } from "@/lib/gemini/embedding";
import {
  mapToSourceReferences,
  retrieveRelevantChunks,
} from "@/lib/knowledge/retrieval";
import { GeminiServiceError, generateGroundedAnswer } from "@/lib/gemini/chat";
import type { ChatResponsePayload } from "@/types";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  // 1. Rate limiting
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`chat:${ip}`);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Batas permintaan tercapai. Silakan tunggu beberapa saat sebelum mengirim pertanyaan lagi.",
      },
      { status: 429 }
    );
  }

  // 2. Validasi input JSON & skema
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Input pertanyaan tidak valid.",
      },
      { status: 400 }
    );
  }

  const { question, mode, history } = parsed.data;

  try {
    // 3. Autentikasi & Otorisasi mode di server (bukan browser)
    const user = await getServerSession();
    assertChatModeAllowed(mode, user);

    // 4. Muat knowledge index & buat embedding pertanyaan
    const index = loadKnowledgeIndex();
    const { embedding: queryEmbedding } = await generateEmbedding(question, {
      allowFallback: index.embeddingProvider === "deterministic-fallback",
    });

    // 5, 6, 7. Retrieval cosine similarity + filter akses + top 5 chunks
    const retrievedChunks = retrieveRelevantChunks(queryEmbedding, mode, user, 5);

    // 8 & 9. Kirim konteks ke Gemini & hasilkan jawaban
    const { answer, model } = await generateGroundedAnswer({
      question,
      mode,
      history,
      retrievedChunks,
    });

    // 10. Kembalikan jawaban dan referensi sumber
    const payload: ChatResponsePayload = {
      answer,
      mode,
      references: mapToSourceReferences(retrievedChunks),
      model,
      retrievedCount: retrievedChunks.length,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(payload);
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    if (error instanceof GeminiServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error("[CHAT_API_ERROR]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { error: "Terjadi kesalahan internal saat memproses pertanyaan." },
      { status: 500 }
    );
  }
}
