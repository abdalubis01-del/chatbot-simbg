import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { filterDocumentsForUser } from "@/lib/auth/access-control";
import { loadKnowledgeIndex } from "@/lib/knowledge/index-loader";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getServerSession();
    const index = loadKnowledgeIndex();
    const visibleDocs = filterDocumentsForUser(index.documents, user);

    const chunkCountByDoc = new Map<string, number>();
    for (const chunk of index.chunks) {
      chunkCountByDoc.set(
        chunk.documentId,
        (chunkCountByDoc.get(chunk.documentId) ?? 0) + 1
      );
    }

    const enriched = visibleDocs.map((doc) => ({
      ...doc,
      chunkCount: chunkCountByDoc.get(doc.documentId) ?? 0,
    }));

    return NextResponse.json({
      generatedAt: index.generatedAt,
      role: user?.role ?? "PUBLIC",
      totalVisible: enriched.length,
      documents: enriched,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Gagal memuat daftar dokumen knowledge base.",
      },
      { status: 500 }
    );
  }
}
