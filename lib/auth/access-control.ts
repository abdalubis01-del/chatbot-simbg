import type {
  AccessMode,
  DocumentManifestEntry,
  KnowledgeChunk,
  SessionUser,
  UserRole,
} from "@/types";

export function getEffectiveRole(user: SessionUser | null): UserRole {
  return user?.role ?? "PUBLIC";
}

export function canAccessInternalMode(user: SessionUser | null): boolean {
  const role = getEffectiveRole(user);
  return role === "ASN" || role === "ADMIN";
}

export function canAccessKnowledgeAdmin(user: SessionUser | null): boolean {
  const role = getEffectiveRole(user);
  return role === "ADMIN" || role === "ASN";
}

/**
 * Memastikan mode chatbot yang diminta sesuai hak akses pengguna di server.
 * Jika pengguna publik meminta mode INTERNAL, akses ditolak.
 */
export function assertChatModeAllowed(
  requestedMode: AccessMode,
  user: SessionUser | null
): void {
  if (requestedMode === "INTERNAL" && !canAccessInternalMode(user)) {
    throw new AccessDeniedError(
      "Akses ke mode INTERNAL ditolak. Silakan masuk menggunakan akun ASN atau Admin."
    );
  }
}

/**
 * Memfilter chunk pengetahuan di server berdasarkan:
 * 1. Status dokumen wajib "Published"
 * 2. Mode akses:
 *    - Mode PUBLIC hanya boleh mengakses dokumen PUBLIC (TIDAK PERNAH INTERNAL)
 *    - Mode INTERNAL (oleh ASN/ADMIN terautentikasi) dapat mengakses INTERNAL dan PUBLIC
 */
export function filterChunksByAccess<T extends Pick<KnowledgeChunk, "status" | "accessMode">>(
  chunks: T[],
  mode: AccessMode,
  user: SessionUser | null
): T[] {
  assertChatModeAllowed(mode, user);

  return chunks.filter((chunk) => {
    if (chunk.status !== "Published") return false;
    if (mode === "PUBLIC") {
      return chunk.accessMode === "PUBLIC";
    }
    return chunk.accessMode === "INTERNAL" || chunk.accessMode === "PUBLIC";
  });
}

/**
 * Memfilter daftar dokumen manifest untuk ditampilkan di Dashboard/API
 * agar dokumen INTERNAL tidak bocor ke endpoint publik.
 */
export function filterDocumentsForUser(
  documents: DocumentManifestEntry[],
  user: SessionUser | null
): DocumentManifestEntry[] {
  if (canAccessInternalMode(user)) {
    return documents;
  }
  return documents.filter(
    (doc) => doc.accessMode === "PUBLIC" && doc.status === "Published"
  );
}

export function canViewDocument(
  doc: DocumentManifestEntry,
  user: SessionUser | null
): boolean {
  if (canAccessInternalMode(user)) {
    return true;
  }
  return doc.accessMode === "PUBLIC" && doc.status === "Published";
}

export class AccessDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccessDeniedError";
  }
}
