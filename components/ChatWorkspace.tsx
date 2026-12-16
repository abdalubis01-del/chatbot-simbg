"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Send,
  RotateCcw,
  FileText,
  Lock,
  Globe,
  AlertCircle,
  Loader2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Bot,
  ArrowRight,
  Download,
  ExternalLink,
  Eye,
} from "lucide-react";
import type {
  AccessMode,
  ChatResponsePayload,
  SessionUser,
  SourceReference,
} from "@/types";

interface PdfLink {
  label: string;
  url: string;
}

const PDF_LINK_REGEX =
  /\[([^\]]+)\]\(((?:https?:\/\/[^\s)]+|\/[^\s)]+)\.pdf)\)|((?:https?:\/\/[^\s)]+|\/[^\s)]+)\.pdf)/gi;

function extractPdfLinks(content: string): PdfLink[] {
  const seen = new Set<string>();
  const links: PdfLink[] = [];
  for (const match of content.matchAll(PDF_LINK_REGEX)) {
    const url = (match[2] || match[3] || "").trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const label = (match[1] || url.split("/").pop() || "Dokumen PDF").trim();
    links.push({ label, url });
  }
  return links;
}

function renderMessageContent(content: string) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  for (const match of content.matchAll(PDF_LINK_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push(content.slice(lastIndex, idx));
    }
    const url = (match[2] || match[3] || "").trim();
    const label = (match[1] || url).trim();
    parts.push(
      <a
        key={`${idx}-${url}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-teal-700 underline decoration-teal-400 hover:text-teal-900"
      >
        <FileText className="w-3.5 h-3.5 inline shrink-0" />
        {label}
      </a>
    );
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }
  return parts.length > 0 ? parts : content;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  references?: SourceReference[];
  model?: string;
  timestamp: string;
}

const PUBLIC_PROMPTS = [
  "Apa saja persyaratan administrasi dan teknis pengajuan PBG di SIMBG?",
  "Bagaimana alur pelayanan PBG dan berapa lama waktu verifikasi berkas?",
  "Bagaimana cara menghitung retribusi PBG dan di mana pembayaran dilakukan?",
  "Berapa lama masa berlaku SLF untuk rumah tinggal dan bangunan usaha?",
];

const INTERNAL_PROMPTS = [
  "Bagaimana SOP verifikasi administrasi PBG bagi operator dinas?",
  "Apa format penomoran Surat Tugas TPA/TPT dan batas waktu disposisi?",
  "Apa saja komponen Laporan Kinerja Bulanan operator SIMBG?",
  "Tampilkan template Berita Acara Hasil Konsultasi (BAHK) PBG.",
];

export default function ChatWorkspace() {
  const [mode, setMode] = useState<AccessMode>("PUBLIC");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedRefs, setExpandedRefs] = useState<Record<string, boolean>>({});
  const [expandedPdfs, setExpandedPdfs] = useState<Record<string, boolean>>({});

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated) {
          setUser(data.user);
        } else {
          setUser(null);
          setMode("PUBLIC");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const canUseInternal = user?.role === "ASN" || user?.role === "ADMIN";

  function handleNewConversation() {
    setMessages([]);
    setError(null);
    setInput("");
  }

  function toggleRefs(messageId: string) {
    setExpandedRefs((prev) => ({ ...prev, [messageId]: !prev[messageId] }));
  }

  function togglePdfPreview(key: string) {
    setExpandedPdfs((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function sendQuestion(questionText?: string) {
    const q = (questionText ?? input).trim();
    if (!q || loading) return;

    if (mode === "INTERNAL" && !canUseInternal) {
      setError("Mode INTERNAL memerlukan login ASN atau Admin terlebih dahulu.");
      return;
    }

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: q,
      timestamp: new Date().toISOString(),
    };

    const historyPayload = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!questionText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          mode,
          history: historyPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses pertanyaan.");
        return;
      }

      const payload = data as ChatResponsePayload;
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: payload.answer,
        references: payload.references,
        model: payload.model,
        timestamp: payload.timestamp,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setLoading(false);
    }
  }

  const samplePrompts = mode === "INTERNAL" ? INTERNAL_PROMPTS : PUBLIC_PROMPTS;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
      {/* Sidebar Info & Mode */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-2xl border border-teal-200/70 shadow-sm p-5 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200/70 mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
              Asisten Resmi SIMBG
            </span>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Asisten Pelayanan SIMBG
            </h1>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Chatbot berbasis Knowledge Base resmi untuk informasi layanan publik masyarakat dan dukungan administrasi ASN.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Mode Akses Chatbot
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-teal-50/70 border border-teal-100">
              <button
                type="button"
                onClick={() => {
                  setMode("PUBLIC");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === "PUBLIC"
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-teal-900 hover:bg-white/70"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                PUBLIC
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!canUseInternal) {
                    setError(
                      "Masuk sebagai ASN atau Admin untuk mengaktifkan mode INTERNAL."
                    );
                    return;
                  }
                  setMode("INTERNAL");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === "INTERNAL"
                    ? "bg-teal-700 text-white shadow-sm"
                    : canUseInternal
                    ? "text-teal-900 hover:bg-white/70"
                    : "text-slate-400 hover:text-slate-500"
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                INTERNAL
              </button>
            </div>
            {!canUseInternal && (
              <p className="text-[11px] text-slate-500 leading-relaxed pt-0.5">
                Mode INTERNAL terkunci.{" "}
                <Link
                  href="/login"
                  className="text-teal-700 font-semibold hover:text-teal-800 underline underline-offset-2"
                >
                  Masuk sebagai ASN/Admin
                </Link>{" "}
                untuk mengakses SOP, regulasi internal, dan template kedinasan.
              </p>
            )}
          </div>

          <div className="hidden lg:block pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-800 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              Contoh Pertanyaan ({mode})
            </p>
            <div className="space-y-2">
              {samplePrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendQuestion(prompt)}
                  disabled={loading}
                  className="w-full group flex items-start justify-between gap-2 text-left text-xs px-3.5 py-2.5 rounded-xl bg-teal-50/50 hover:bg-teal-50 text-slate-700 hover:text-teal-950 border border-teal-100/80 hover:border-teal-300 transition-all cursor-pointer disabled:opacity-50"
                >
                  <span className="leading-relaxed">{prompt}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <section className="lg:col-span-8 flex flex-col bg-white rounded-2xl border border-teal-200/70 shadow-sm overflow-hidden h-[72vh] min-h-[500px] max-h-[760px]">
        {/* Chat Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-teal-600 to-cyan-600 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold flex items-center gap-2 flex-wrap">
              <span>Ruang Tanya Jawab SIMBG</span>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-white/20 backdrop-blur-xs uppercase tracking-wide">
                Mode {mode}
              </span>
            </div>
            <p className="text-[11px] text-teal-50/90 truncate mt-0.5">
              Jawaban didasarkan pada dokumen resmi berstatus Published
            </p>
          </div>
          <button
            type="button"
            onClick={handleNewConversation}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Percakapan Baru</span>
            <span className="sm:hidden">Baru</span>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#f8fdfd]">
          {messages.length === 0 && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center py-6 px-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200/70 text-teal-600 flex items-center justify-center mb-3.5 shadow-2xs">
                <Bot className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Selamat datang di Pelayanan Publik SIMBG
              </h2>
              <p className="text-xs text-slate-600 max-w-md mt-1.5 leading-relaxed">
                Ajukan pertanyaan seputar persyaratan PBG/SLF, alur layanan, retribusi, atau pilih salah satu topik cepat di bawah ini.
              </p>

              {/* Quick prompts visible on mobile/tablet when empty */}
              <div className="lg:hidden w-full max-w-md mt-5 grid grid-cols-1 gap-2 text-left">
                {samplePrompts.slice(0, 3).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendQuestion(prompt)}
                    className="flex items-center justify-between gap-2 text-xs px-3.5 py-2.5 rounded-xl bg-white hover:bg-teal-50 text-slate-700 border border-teal-200/70 transition-colors cursor-pointer"
                  >
                    <span className="line-clamp-2">{prompt}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-teal-600 text-white rounded-br-sm shadow-sm shadow-teal-600/15"
                    : "bg-white border border-slate-200/80 text-slate-800 rounded-bl-sm shadow-2xs"
                }`}
              >
                <div className="whitespace-pre-wrap">
                  {msg.role === "assistant"
                    ? renderMessageContent(msg.content)
                    : msg.content}
                </div>

                {msg.role === "assistant" &&
                  (() => {
                    const pdfLinks = extractPdfLinks(msg.content);
                    if (pdfLinks.length === 0) return null;
                    return (
                      <div className="mt-3 space-y-2">
                        {pdfLinks.map((pdf) => {
                          const previewKey = `${msg.id}-${pdf.url}`;
                          const isPreviewOpen = !!expandedPdfs[previewKey];
                          return (
                            <div
                              key={pdf.url}
                              className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-2.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 font-medium text-slate-800 min-w-0">
                                  <FileText className="w-4 h-4 text-teal-700 shrink-0" />
                                  <span className="truncate">{pdf.label}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => togglePdfPreview(previewKey)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-teal-700 hover:bg-teal-100/60 font-medium transition-colors cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    {isPreviewOpen ? "Tutup Preview" : "Preview"}
                                  </button>
                                  <a
                                    href={pdf.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium transition-colors"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Buka
                                  </a>
                                  <a
                                    href={pdf.url}
                                    download
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 text-white hover:bg-teal-700 font-medium transition-colors"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    Unduh
                                  </a>
                                </div>
                              </div>
                              {isPreviewOpen && (
                                <div className="mt-2.5">
                                  <iframe
                                    src={pdf.url}
                                    title={pdf.label}
                                    className="w-full h-96 rounded-lg border border-slate-200 bg-white"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                {msg.role === "assistant" &&
                  msg.references &&
                  msg.references.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => toggleRefs(msg.id)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Referensi Sumber ({msg.references.length} dokumen)
                        {expandedRefs[msg.id] ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {expandedRefs[msg.id] && (
                        <div className="mt-2.5 space-y-2">
                          {msg.references.map((ref) => (
                            <div
                              key={ref.chunkId}
                              className="p-3 rounded-xl bg-teal-50/60 border border-teal-100 text-xs space-y-1"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  href={`/kb/${ref.documentId}`}
                                  className="font-semibold text-teal-900 hover:text-teal-700 hover:underline"
                                >
                                  {ref.title}
                                </Link>
                                <span className="shrink-0 px-2 py-0.5 rounded-md bg-teal-100/80 text-teal-800 text-[10px] font-mono font-medium">
                                  Skor {ref.similarityScore.toFixed(3)}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600">
                                No:{" "}
                                <span className="font-medium text-slate-800">
                                  {ref.documentNumber}
                                </span>{" "}
                                &bull; Versi {ref.version} &bull;{" "}
                                {ref.pageNumber
                                  ? `Hal. ${ref.pageNumber}`
                                  : "Hal. -"}{" "}
                                &bull; {ref.section}
                              </div>
                              <p className="text-[11px] text-slate-500 italic leading-relaxed">
                                &ldquo;{ref.excerpt}&rdquo;
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl rounded-bl-sm bg-white border border-teal-100 text-xs font-medium text-teal-800 shadow-2xs">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                Mencari referensi resmi dan menyusun jawaban...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mx-4 mb-2.5 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          className="p-3.5 sm:p-4 border-t border-teal-100 bg-white flex items-end gap-2.5"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendQuestion();
              }
            }}
            placeholder={`Tulis pertanyaan Anda untuk mode ${mode}... (Enter untuk kirim)`}
            className="flex-1 resize-none rounded-xl border border-slate-200 focus:border-teal-500 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-slate-50/50 focus:bg-white transition-colors"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || input.trim().length < 3}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm shadow-teal-600/20 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </form>
      </section>
    </div>
  );
}
