import assert from "node:assert/strict";
import { generateEmbedding, generateDeterministicFallbackEmbedding } from "../lib/gemini/embedding";
import { cosineSimilarity, retrieveRelevantChunks, mapToSourceReferences } from "../lib/knowledge/retrieval";
import { loadKnowledgeIndex } from "../lib/knowledge/index-loader";
import { AccessDeniedError, filterDocumentsForUser } from "../lib/auth/access-control";
import { ChatRequestSchema, checkRateLimit } from "../lib/security/rate-limit";
import { createSessionToken, verifySessionToken, authenticateCredentials } from "../lib/auth/session";
import { generateGroundedAnswer } from "../lib/gemini/chat";
import type { SessionUser } from "../types";

async function run() {
  console.log("=== MENJALANKAN PENGUJIAN PELAYANAN PUBLIK SIMBG ===");

  const index = loadKnowledgeIndex();
  assert.ok(index.chunks.length > 0, "Index harus memiliki minimal 1 chunk");
  console.log(`1. [OK] Knowledge Index dimuat (${index.chunks.length} chunks, provider=${index.embeddingProvider})`);

  // Uji Dokumen tidak aktif (Draft) tidak masuk ke chunks
  const draftChunks = index.chunks.filter((c) => c.documentId === "DOC-PUB-DRAFT-001");
  assert.equal(draftChunks.length, 0, "Dokumen berstatus Draft tidak boleh masuk ke chunks terindeks");
  console.log("2. [OK] Dokumen tidak aktif (Draft) tidak terindeks ke RAG");

  // Uji Embedding & Cosine Similarity
  const vecA = generateDeterministicFallbackEmbedding("persyaratan PBG SIMBG KTP KRK", 768);
  const vecB = generateDeterministicFallbackEmbedding("persyaratan PBG SIMBG KTP KRK", 768);
  assert.equal(vecA.length, 768, "Dimensi embedding harus 768");
  assert.ok(cosineSimilarity(vecA, vecB) > 0.99, "Cosine similarity teks identik harus ~1");
  console.log("3. [OK] Embedding 768-dimensi & cosine similarity valid");

  // Uji Retrieval & Referensi Sumber untuk PUBLIC
  const qEmb = (await generateEmbedding("persyaratan administrasi PBG SIMBG", { allowFallback: true })).embedding;
  const publicResults = retrieveRelevantChunks(qEmb, "PUBLIC", null, 5);
  assert.ok(publicResults.length > 0 && publicResults.length <= 5, "Retrieval PUBLIC harus mengembalikan 1..5 chunks");
  assert.ok(
    publicResults.every((r) => r.chunk.accessMode === "PUBLIC" && r.chunk.status === "Published"),
    "Retrieval PUBLIC tidak boleh mengandung dokumen INTERNAL atau non-Published"
  );
  const refs = mapToSourceReferences(publicResults);
  assert.ok(refs[0].documentNumber && refs[0].version, "Referensi sumber harus memuat nomor dokumen & versi");
  console.log(`4. [OK] Retrieval PUBLIC & referensi sumber (${refs[0].documentId} v${refs[0].version})`);

  // Uji Filter Akses: Guest PUBLIC mencoba mode INTERNAL harus ditolak
  assert.throws(
    () => retrieveRelevantChunks(qEmb, "INTERNAL", null, 5),
    AccessDeniedError,
    "Pengguna publik harus ditolak mengakses mode INTERNAL"
  );
  console.log("5. [OK] Keamanan RBAC: Mode INTERNAL ditolak untuk pengguna publik");

  // Uji Filter Akses: ASN terautentikasi dapat mengakses mode INTERNAL
  const asnUser: SessionUser = { username: "asn.simbg", role: "ASN", displayName: "ASN Test" };
  const internalQuery = (await generateEmbedding("SOP verifikasi administrasi PBG operator", { allowFallback: true })).embedding;
  const internalResults = retrieveRelevantChunks(internalQuery, "INTERNAL", asnUser, 5);
  assert.ok(
    internalResults.some((r) => r.chunk.accessMode === "INTERNAL"),
    "ASN terautentikasi harus dapat mengambil chunk INTERNAL"
  );
  console.log("6. [OK] Mode INTERNAL mengembalikan dokumen SOP internal untuk ASN");

  // Uji filterDocumentsForUser menyembunyikan dokumen INTERNAL & Draft dari publik
  const publicVisibleDocs = filterDocumentsForUser(index.documents, null);
  assert.ok(
    publicVisibleDocs.every((d) => d.accessMode === "PUBLIC" && d.status === "Published"),
    "Dashboard publik hanya boleh melihat dokumen PUBLIC + Published"
  );
  console.log("7. [OK] Endpoint dokumen publik tidak membocorkan dokumen INTERNAL/Draft");

  // Uji Dokumen tidak ditemukan (retrieval kosong -> jawaban standar tanpa halusinasi)
  const notFoundAnswer = await generateGroundedAnswer({
    question: "Apa resep masakan nasi goreng?",
    mode: "PUBLIC",
    history: [],
    retrievedChunks: [],
  });
  assert.ok(
    notFoundAnswer.answer.includes("belum ditemukan"),
    "Jika sumber tidak ditemukan, jawaban harus menyatakan informasi belum ditemukan"
  );
  console.log("8. [OK] Penanganan dokumen/informasi tidak ditemukan berjalan aman");

  // Uji Validasi Input & Batas Riwayat
  const invalidInput = ChatRequestSchema.safeParse({ question: "a", mode: "PUBLIC" });
  assert.equal(invalidInput.success, false, "Pertanyaan < 3 karakter harus ditolak");
  const tooManyHistory = ChatRequestSchema.safeParse({
    question: "Apa itu PBG?",
    mode: "PUBLIC",
    history: Array.from({ length: 12 }, () => ({ role: "user", content: "hi" })),
  });
  assert.equal(tooManyHistory.success, false, "Riwayat > 10 pesan harus ditolak");
  console.log("9. [OK] Validasi input & pembatasan riwayat percakapan bekerja");

  // Uji Session Token & Autentikasi & Rate Limit
  const authed = authenticateCredentials("admin.simbg", "AdminSimbg2026!");
  assert.equal(authed?.role, "ADMIN");
  const token = createSessionToken(authed!);
  const verified = verifySessionToken(token);
  assert.equal(verified?.username, "admin.simbg");

  const rl1 = checkRateLimit("test-ip", 2, 60_000);
  const rl2 = checkRateLimit("test-ip", 2, 60_000);
  const rl3 = checkRateLimit("test-ip", 2, 60_000);
  assert.equal(rl1.allowed, true);
  assert.equal(rl2.allowed, true);
  assert.equal(rl3.allowed, false);
  console.log("10. [OK] Autentikasi HMAC session & rate limiting berfungsi");

  console.log("=== SEMUA 10 PENGUJIAN BERHASIL ===");
}

run().catch((err) => {
  console.error("TEST GAGAL:", err);
  process.exit(1);
});
