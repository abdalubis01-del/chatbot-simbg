"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileText, Layers, AlertCircle } from "lucide-react";
import type {
  DocumentManifestEntry,
  DocumentProcessingReport,
  KnowledgeChunk,
} from "@/types";

interface DocDetailResponse {
  document: DocumentManifestEntry;
  report: DocumentProcessingReport | null;
  chunkCount: number;
  chunks: Omit<KnowledgeChunk, "embedding">[];
}

export default function DocumentDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<DocDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/kb/documents/${encodeURIComponent(params.id)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Dokumen tidak dapat diakses");
        setData(json);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-teal-100 p-10 text-center text-sm text-slate-500">
        Memuat detail dokumen...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/kb"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Knowledge Base
        </Link>
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error || "Dokumen tidak ditemukan."}</span>
        </div>
      </div>
    );
  }

  const { document: doc, chunks, chunkCount } = data;

  return (
    <div className="space-y-6">
      <Link
        href="/kb"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Knowledge Base
      </Link>

      <div className="bg-white rounded-2xl border border-teal-200/70 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-block text-xs font-mono text-teal-700 bg-teal-50 border border-teal-200/70 px-2.5 py-0.5 rounded-md">
              {doc.documentId}
            </span>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-2.5 flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600 shrink-0" />
              {doc.title}
            </h1>
            {doc.description && (
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                {doc.description}
              </p>
            )}
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              doc.status === "Published"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                : "bg-slate-100 text-slate-700 border border-slate-200"
            }`}
          >
            {doc.status}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-xs">
          <div className="p-3 rounded-xl bg-teal-50/40 border border-teal-100/80">
            <span className="text-slate-500 block mb-0.5">Nomor Dokumen</span>
            <span className="font-semibold text-slate-900">
              {doc.documentNumber}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-teal-50/40 border border-teal-100/80">
            <span className="text-slate-500 block mb-0.5">
              Versi &amp; Tanggal Berlaku
            </span>
            <span className="font-semibold text-slate-900">
              v{doc.version} ({doc.effectiveDate})
            </span>
          </div>
          <div className="p-3 rounded-xl bg-teal-50/40 border border-teal-100/80">
            <span className="text-slate-500 block mb-0.5">
              Kategori &amp; Mode Akses
            </span>
            <span className="font-semibold text-slate-900">
              {doc.category} &bull; {doc.accessMode}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-teal-50/40 border border-teal-100/80">
            <span className="text-slate-500 block mb-0.5">Unit Kerja</span>
            <span className="font-semibold text-slate-900">{doc.workUnit}</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Layers className="w-4 h-4 text-teal-600" />
          Daftar Chunks Terindeks ({chunkCount})
        </h2>

        {chunks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-teal-100 p-6 text-sm text-slate-500">
            Dokumen ini belum memiliki chunk terindeks (misalnya berstatus Draft/Archived).
          </div>
        ) : (
          <div className="space-y-3">
            {chunks.map((c) => (
              <div
                key={c.chunkId}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-2 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-teal-900">
                    {c.section}{" "}
                    {c.pageNumber ? `(Halaman ${c.pageNumber})` : ""}
                  </span>
                  <span className="font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                    {c.chunkId} &bull; ~{c.tokenEstimate} token
                  </span>
                </div>
                <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {c.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
