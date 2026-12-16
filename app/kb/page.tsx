"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Lock,
  Globe,
  FileText,
  Clock,
  Activity,
  ExternalLink,
  Layers,
} from "lucide-react";
import type { DocumentManifestEntry } from "@/types";

interface EnrichedDoc extends DocumentManifestEntry {
  chunkCount: number;
}

export default function KnowledgeBaseDashboardPage() {
  const [docs, setDocs] = useState<EnrichedDoc[]>([]);
  const [role, setRole] = useState<string>("PUBLIC");
  const [generatedAt, setGeneratedAt] = useState<string>("");
  const [search, setSearch] = useState("");
  const [accessFilter, setAccessFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/kb/documents")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal memuat dokumen");
        setDocs(data.documents || []);
        setRole(data.role || "PUBLIC");
        setGeneratedAt(data.generatedAt || "");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredDocs = useMemo(() => {
    return docs.filter((d) => {
      const matchSearch =
        d.title.toLowerCase().includes(search.toLowerCase()) ||
        d.documentNumber.toLowerCase().includes(search.toLowerCase()) ||
        d.category.toLowerCase().includes(search.toLowerCase()) ||
        d.workUnit.toLowerCase().includes(search.toLowerCase());
      const matchAccess =
        accessFilter === "ALL" || d.accessMode === accessFilter;
      return matchSearch && matchAccess;
    });
  }, [docs, search, accessFilter]);

  const totalChunks = useMemo(
    () => docs.reduce((acc, d) => acc + d.chunkCount, 0),
    [docs]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200/70 text-teal-600 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            Dashboard Knowledge Base SIMBG
          </h1>
          <p className="text-xs text-slate-600 mt-1.5">
            Inventaris dokumen pengetahuan resmi yang terindeks. Pembaruan dokumen dilakukan secara lokal via Git sebelum deployment Vercel.
          </p>
        </div>

        <Link
          href="/kb/status"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 transition-colors shadow-sm shadow-teal-600/20 self-start shrink-0"
        >
          <Activity className="w-4 h-4" />
          Status Pemrosesan
        </Link>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-teal-200/70 p-4 sm:p-5 shadow-2xs flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-slate-500">
              Dokumen Terlihat ({role})
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {docs.length}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-teal-200/70 p-4 sm:p-5 shadow-2xs flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-slate-500">
              Total Chunks Terindeks
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {totalChunks}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-teal-200/70 p-4 sm:p-5 shadow-2xs flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-slate-500">
              Pembaruan Index Terakhir
            </span>
            <div className="text-sm font-semibold text-slate-900 mt-2">
              {generatedAt ? new Date(generatedAt).toLocaleString("id-ID") : "-"}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white rounded-2xl border border-teal-200/70 p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor dokumen, kategori, atau unit kerja..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-teal-500 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-slate-50/50 focus:bg-white transition-colors"
          />
        </div>
        <select
          value={accessFilter}
          onChange={(e) => setAccessFilter(e.target.value)}
          className="rounded-xl border border-slate-200 focus:border-teal-500 px-3.5 py-2.5 text-sm text-slate-700 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition-colors"
        >
          <option value="ALL">Semua Akses</option>
          <option value="PUBLIC">PUBLIC</option>
          {role !== "PUBLIC" && <option value="INTERNAL">INTERNAL</option>}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-teal-100 p-10 text-center text-sm text-slate-500">
          Memuat inventaris dokumen...
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-teal-200/70 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-teal-50/80 border-b border-teal-100 text-[11px] font-semibold uppercase tracking-wider text-teal-900">
                  <th className="py-3.5 px-4">Dokumen</th>
                  <th className="py-3.5 px-4">Kategori &amp; Unit</th>
                  <th className="py-3.5 px-4">Akses</th>
                  <th className="py-3.5 px-4">Versi</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Chunks</th>
                  <th className="py-3.5 px-4">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => (
                  <tr
                    key={doc.documentId}
                    className="hover:bg-teal-50/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-teal-600 shrink-0" />
                        <span>{doc.title}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 pl-6">
                        {doc.documentId} &bull; No: {doc.documentNumber}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-medium text-slate-800">
                        {doc.category}
                      </div>
                      <div className="text-slate-500 mt-0.5">{doc.workUnit}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {doc.accessMode === "INTERNAL" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
                          <Lock className="w-3 h-3" /> INTERNAL
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/70">
                          <Globe className="w-3 h-3" /> PUBLIC
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-600">
                      v{doc.version}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          doc.status === "Published"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-teal-800">
                      {doc.chunkCount}
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/kb/${doc.documentId}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-teal-700 hover:text-teal-900 hover:bg-teal-50 transition-colors"
                      >
                        Detail <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
                {filteredDocs.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-sm text-slate-500"
                    >
                      Tidak ada dokumen yang sesuai dengan filter pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
