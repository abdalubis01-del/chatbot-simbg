import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { canAccessKnowledgeAdmin } from "@/lib/auth/access-control";
import { loadKnowledgeIndex } from "@/lib/knowledge/index-loader";

export const runtime = "nodejs";

export async function GET() {
  const user = await getServerSession();
  if (!canAccessKnowledgeAdmin(user)) {
    return NextResponse.json(
      { error: "Akses ditolak. Halaman status pemrosesan hanya untuk ASN/Admin." },
      { status: 403 }
    );
  }

  const index = loadKnowledgeIndex();
  return NextResponse.json({
    schemaVersion: index.schemaVersion,
    generatedAt: index.generatedAt,
    embeddingModel: index.embeddingModel,
    embeddingDimensions: index.embeddingDimensions,
    embeddingProvider: index.embeddingProvider,
    chunkConfig: index.chunkConfig,
    stats: index.stats,
    reports: index.reports,
  });
}
