"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  XCircle,
  SkipForward,
  Lock,
  Cpu,
} from "lucide-react";
import type { DocumentProcessingReport } from "@/types";

interface StatusPayload {
  schemaVersion: string;
  generatedAt: string;
  embeddingModel: string;
  embeddingDimensions: number;
  embeddingProvider: string;
  chunkConfig: {
    targetTokens: number;
    overlapTokens: number;
  };
  stats: {
    totalInManifest: number;
    publishedCount: number;
    processedCount: number;
    skippedCount: number;
    failedCount: number;
    totalChunks: number;
  };
  reports: DocumentProcessingReport[];
}

export default function ProcessingStatusPage() {
  const [data, setData] = useState<StatusPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/kb/status")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Akses ditolak");
        setData(json);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-teal-100 p-10 text-center text-sm text-slate-500">
        Memuat status pemrosesan knowledge base...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-lg mx-auto mt-8 bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-8 text-center space-y-3.5">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-base font-bold text-slate-900">
          Halaman Khusus ASN &amp; Admin
        </h1>
        <p className="text-xs text-slate-600 leading-relaxed">{error}</p>
        <Link
          href="/login"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 transition-colors shadow-sm shadow-teal-600/20"
        >
          Masuk ASN / Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200/70 text-teal-600 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </span>
          Status Pemrosesan Knowledge Base
        </h1>
        <p className="text-xs text-slate-600 mt-1.5">
          Laporan hasil pipeline lokal (
          <code className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-100">
            npm run kb:build
          </code>
          ) pada {new Date(data.generatedAt).toLocaleString("id-ID")}
        </p>
      </div>

      {/* Konfigurasi Pipeline */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-teal-200/70 p-4 sm:p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-teal-600" /> Model Embedding
          </span>
          <div className="text-sm font-bold text-slate-900 mt-1.5">
            {data.embeddingModel} ({data.embeddingDimensions}d)
          </div>
          <span className="text-[11px] text-teal-700 font-mono">
            provider: {data.embeddingProvider}
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-teal-200/70 p-4 sm:p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Konfigurasi Chunk
          </span>
          <div className="text-sm font-bold text-slate-900 mt-1.5">
            ~{data.chunkConfig.targetTokens} token / overlap{" "}
            {data.chunkConfig.overlapTokens}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-teal-200/70 p-4 sm:p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Dokumen Diproses
          </span>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            {data.stats.processedCount} / {data.stats.totalInManifest}
          </div>
          <span className="text-[11px] text-slate-500">
            Dilewati: {data.stats.skippedCount} &bull; Gagal:{" "}
            {data.stats.failedCount}
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-teal-200/70 p-4 sm:p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Total Chunks
          </span>
          <div className="text-xl font-bold text-teal-800 mt-1">
            {data.stats.totalChunks}
          </div>
        </div>
      </div>

      {/* Tabel Laporan Per Dokumen */}
      <div className="bg-white rounded-2xl border border-teal-200/70 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-teal-50/80 border-b border-teal-100 text-[11px] font-semibold uppercase tracking-wider text-teal-900">
                <th className="py-3.5 px-4">Document ID</th>
                <th className="py-3.5 px-4">Judul</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Hasil</th>
                <th className="py-3.5 px-4">Chunks</th>
                <th className="py-3.5 px-4">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {data.reports.map((rep) => (
                <tr
                  key={rep.documentId}
                  className="hover:bg-teal-50/40 transition-colors"
                >
                  <td className="py-3.5 px-4 font-mono text-teal-900">
                    {rep.documentId}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">
                    {rep.title}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{rep.status}</td>
                  <td className="py-3.5 px-4">
                    {rep.processed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-4 h-4" /> Berhasil
                      </span>
                    ) : rep.status !== "Published" ? (
                      <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                        <SkipForward className="w-4 h-4" /> Dilewati
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                        <XCircle className="w-4 h-4" /> Gagal
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-teal-800">
                    {rep.chunkCount}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{rep.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
