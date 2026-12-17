# PELAYANAN PUBLIK SIMBG — Chatbot Smart Assistant

Aplikasi web asisten cerdas berbasis **Next.js App Router + TypeScript + Tailwind CSS + Google Gemini API (`@google/genai`)** dengan pendekatan **file-based Knowledge Base** (JSON + Markdown + Gemini Embedding). Aplikasi ini dirancang tanpa database eksternal (tanpa Supabase, Firebase, MongoDB, PostgreSQL, SQLite, atau Pinecone) dan siap dideploy ke **Vercel**.

---

## Arsitektur Aplikasi

1. **Chat Engine (`app/api/chat/route.ts`, `components/ChatWorkspace.tsx`)**
   - Mengelola pertanyaan pengguna, mode (`PUBLIC` / `INTERNAL`), riwayat sementara (maksimal 10 pesan), dan menampilkan jawaban beserta referensi sumber resmi.
2. **Knowledge Engine (`lib/knowledge/`)**
   - Membaca `src/generated/kb-index.json` secara read-only di server.
   - Melakukan vector similarity (cosine similarity) di TypeScript.
   - Memfilter dokumen berdasarkan status `Published` dan hak akses (`PUBLIC` vs `INTERNAL`) di server.
3. **Knowledge Management (`app/kb/`, `app/kb/[id]/`, `app/kb/status/`)**
   - Dashboard inventaris dokumen, detail chunk, versi, status pemrosesan, dan waktu pembaruan index.
4. **Gemini Engine (`lib/gemini/`)**
   - Embedding (`gemini-embedding-001`, 768 dimensi) saat build KB lokal dan saat query chat.
   - Generasi jawaban (`gemini-2.5-flash`) dengan *system prompt* anti-halusinasi dan proteksi *prompt injection*.

---

## Struktur Folder

```text
├── app/
│   ├── api/
│   │   ├── auth/          # login, logout, me (HttpOnly HMAC session)
│   │   ├── chat/          # POST /api/chat (RAG pipeline)
│   │   ├── health/        # GET /api/health
│   │   └── kb/            # documents, documents/[id], status
│   ├── kb/                # Dashboard Knowledge Base, Detail, Status
│   ├── login/             # Halaman login ASN & Admin
│   └── page.tsx           # Halaman utama Chatbot
├── components/            # Navbar & ChatWorkspace
├── knowledge-base/
│   ├── manifest.json      # Metadata resmi seluruh dokumen
│   ├── internal/          # sop/, regulasi/, administrasi/, template/
│   └── public/            # pelayanan/, regulasi/, faq/
├── lib/
│   ├── auth/              # session.ts, access-control.ts
│   ├── gemini/            # client.ts, embedding.ts, chat.ts, system-prompt.ts
│   ├── knowledge/         # chunking.ts, index-loader.ts, retrieval.ts
│   ├── parsers/           # md/txt, pdf (+ OCR offline), docx, xlsx
│   └── security/          # rate-limit.ts & Zod validation
├── scripts/
│   ├── extract-documents.ts
│   ├── build-knowledge-base.ts
│   ├── validate-knowledge-base.ts
│   └── run-tests.ts
├── src/generated/
│   └── kb-index.json      # Generated Knowledge Index
└── types/
    └── index.ts
```

---

## Panduan Instalasi Lokal

1. **Prasyarat**: Node.js >= 20 dan npm.
2. **Instalasi dependensi**:
   ```bash
   npm install
   ```
3. **Konfigurasi Environment Variables**:
   Salin `.env.example` menjadi `.env.local` dan isi variabel berikut:
   ```bash
   cp .env.example .env.local
   ```
   - `GEMINI_API_KEY`: API Key dari Google AI Studio.
   - `AUTH_SESSION_SECRET`: String acak minimal 32 karakter (`openssl rand -hex 32`).
   - `ADMIN_USERNAME` & `ADMIN_PASSWORD`: Kredensial Admin KB.
   - `ASN_USERNAME` & `ASN_PASSWORD`: Kredensial ASN (akses mode `INTERNAL`).
4. **Validasi & Bangun Knowledge Base Index**:
   ```bash
   npm run kb:validate
   npm run kb:build
   ```
5. **Jalankan Pengujian & Server Pengembangan**:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run dev
   ```
   Buka `http://localhost:3000`.

---

## Panduan Pengelolaan Dokumen Knowledge Base

1. Simpan file dokumen sumber ke folder yang sesuai:
   - Dokumen publik: `knowledge-base/public/{pelayanan|regulasi|faq}/`
   - Dokumen internal ASN: `knowledge-base/internal/{sop|regulasi|administrasi|template}/`
2. Format yang didukung: `.md`, `.txt`, `.pdf`, `.docx`, `.xlsx`.
   - Untuk **PDF hasil scan**, jalankan OCR secara offline (misalnya Tesseract) dan simpan hasil teksnya lalu isi field `requiresOcr: true` dan `ocrTextPath` di `manifest.json`.
3. Daftarkan metadata dokumen di `knowledge-base/manifest.json` (`documentId`, `title`, `category`, `accessMode`, `documentNumber`, `version`, `effectiveDate`, `status`, `workUnit`, `filePath`, `format`, `updatedAt`).
   - Hanya dokumen dengan `status: "Published"` yang akan masuk ke index RAG. Dokumen `Draft` atau `Archived` otomatis dilewati.
4. Jalankan pipeline pemrosesan lokal:
   ```bash
   npm run kb:validate
   npm run kb:extract   # opsional, untuk meninjau hasil ekstraksi teks
   npm run kb:build     # menghasilkan src/generated/kb-index.json
   ```
5. Commit perubahan `knowledge-base/` dan `src/generated/kb-index.json` ke Git, lalu deploy ulang.

---

## Panduan Deployment ke Vercel

1. Push repository ke GitHub / GitLab / Bitbucket.
2. Buat project baru di **Vercel** dan hubungkan ke repository tersebut.
3. Pada **Vercel Project Settings -> Environment Variables**, tambahkan seluruh variabel dari `.env.example`:
   - `GEMINI_API_KEY`
   - `AUTH_SESSION_SECRET`
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD`
   - `ASN_USERNAME`, `ASN_PASSWORD`
   - *(Pastikan TIDAK ada rahasia yang memakai prefix `NEXT_PUBLIC_`)*
4. Pastikan `src/generated/kb-index.json` sudah di-commit ke Git (dibangun secara lokal sebelum push agar tidak perlu membangun embedding ulang di Vercel build).
5. `next.config.ts` sudah dikonfigurasi dengan `outputFileTracingExcludes` untuk mengecualikan file mentah `knowledge-base/internal/**/*` dari bundle publik serverless.
6. Klik **Deploy**. Setiap kali ada pembaruan dokumen, jalankan `npm run kb:build` secara lokal, commit ke Git, dan Vercel akan otomatis melakukan deployment ulang.
# chatbot-simbg
# chatbotsimbg2
# chatbotsimbg2
# chatbotsimbg2
# chatbotsimbg2
