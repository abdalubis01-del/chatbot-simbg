import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { canViewDocument } from "@/lib/auth/access-control";
import { loadKnowledgeIndex } from "@/lib/knowledge/index-loader";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getServerSession();
  const index = loadKnowledgeIndex();

  const doc = index.documents.find((d) => d.documentId === id);
  if (!doc) {
    return NextResponse.json(
      { error: "Dokumen tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!canViewDocument(doc, user)) {
    return NextResponse.json(
      { error: "Anda tidak memiliki hak akses untuk melihat dokumen ini." },
      { status: 403 }
    );
  }

  const chunks = index.chunks
    .filter((c) => c.documentId === doc.documentId)
    .map(({ embedding: _ignored, ...rest }) => {
      void _ignored;
      return rest;
    });

  const report = index.reports.find((r) => r.documentId === doc.documentId) ?? null;

  return NextResponse.json({
    document: doc,
    report,
    chunkCount: chunks.length,
    chunks,
  });
}
