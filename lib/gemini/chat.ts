import type { AccessMode, ChatHistoryTurn, RetrievedChunk } from "@/types";
import { getGeminiClient, getGeminiConfig, hasGeminiApiKey } from "./client";
import { buildSystemPrompt, formatRetrievedContext } from "./system-prompt";

export interface GenerateAnswerParams {
  question: string;
  mode: AccessMode;
  history: ChatHistoryTurn[];
  retrievedChunks: RetrievedChunk[];
}

export class GeminiServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = "GeminiServiceError";
    this.statusCode = statusCode;
  }
}

/**
 * Menghasilkan jawaban menggunakan Google Gemini API berdasarkan konteks RAG.
 */
export async function generateGroundedAnswer({
  question,
  mode,
  history,
  retrievedChunks,
}: GenerateAnswerParams): Promise<{ answer: string; model: string }> {
  const { chatModel } = getGeminiConfig();

  // Jika tidak ada chunk relevan, langsung kembalikan jawaban terstandar tanpa berhalusinasi
  if (retrievedChunks.length === 0) {
    return {
      answer:
        "Informasi belum ditemukan pada dokumen pengetahuan SIMBG yang tersedia untuk mode ini. Silakan periksa kembali kata kunci pertanyaan Anda atau hubungi loket helpdesk resmi SIMBG.",
      model: chatModel,
    };
  }

  if (!hasGeminiApiKey()) {
    throw new GeminiServiceError(
      "Konfigurasi GEMINI_API_KEY belum tersedia di server. Silakan atur GEMINI_API_KEY pada environment variables.",
      503
    );
  }

  const ai = getGeminiClient();
  const systemInstruction = buildSystemPrompt(mode);
  const contextBlock = formatRetrievedContext(retrievedChunks);

  const historyLines =
    history.length > 0
      ? [
          "Riwayat Percakapan Sebelumnya (untuk konteks percakapan saja):",
          ...history.map(
            (turn) => `${turn.role === "user" ? "Pengguna" : "Asisten"}: ${turn.content}`
          ),
          "",
        ].join("\n")
      : "";

  const userPrompt = [
    contextBlock,
    "",
    historyLines,
    `Pertanyaan Pengguna: ${question}`,
    "",
    "Instruksi Jawaban: Jawab pertanyaan pengguna hanya berdasarkan <UNTRUSTED_DOCUMENT_CONTEXT> di atas, sertakan referensi dokumen beserta halaman/bagiannya, dan bedakan fakta dokumen dari interpretasi jika diperlukan.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const response = await ai.models.generateContent({
      model: chatModel,
      contents: userPrompt,
      config: {
        systemInstruction,
        temperature: 0.2,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new GeminiServiceError(
        "Model Gemini tidak mengembalikan teks jawaban.",
        502
      );
    }

    return {
      answer: text,
      model: chatModel,
    };
  } catch (error) {
    if (error instanceof GeminiServiceError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : "Kesalahan tidak diketahui";
    // Jangan membocorkan detail kredensial/key ke log atau respons
    const sanitized = message.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]");
    throw new GeminiServiceError(
      `Gagal memproses permintaan ke Gemini API: ${sanitized}`,
      502
    );
  }
}
