export type AccessMode = "PUBLIC" | "INTERNAL";

export type DocumentStatus = "Published" | "Draft" | "Archived";

export type DocumentFormat = "md" | "txt" | "pdf" | "docx" | "xlsx";

export type UserRole = "PUBLIC" | "ASN" | "ADMIN";

export interface DocumentManifestEntry {
  documentId: string;
  title: string;
  category: string;
  accessMode: AccessMode;
  documentNumber: string;
  version: string;
  effectiveDate: string;
  status: DocumentStatus;
  workUnit: string;
  filePath: string; // relative to knowledge-base/
  format: DocumentFormat;
  requiresOcr?: boolean;
  ocrTextPath?: string; // optional offline OCR output path relative to knowledge-base/
  updatedAt: string;
  description?: string;
}

export interface KnowledgeManifest {
  schemaVersion: string;
  updatedAt: string;
  documents: DocumentManifestEntry[];
}

export interface ParsedSection {
  pageNumber: number | null;
  section: string;
  content: string;
}

export interface ParsedDocumentResult {
  documentId: string;
  rawText: string;
  sections: ParsedSection[];
  ocrUsed: boolean;
  warnings: string[];
}

export interface KnowledgeChunk {
  chunkId: string;
  documentId: string;
  title: string;
  category: string;
  accessMode: AccessMode;
  documentNumber: string;
  version: string;
  effectiveDate: string;
  status: DocumentStatus;
  workUnit: string;
  pageNumber: number | null;
  section: string;
  chunkIndex: number;
  tokenEstimate: number;
  content: string;
  embedding: number[];
}

export interface DocumentProcessingReport {
  documentId: string;
  title: string;
  accessMode: AccessMode;
  status: DocumentStatus;
  version: string;
  format: DocumentFormat;
  processed: boolean;
  reason: string;
  chunkCount: number;
  warnings: string[];
  updatedAt: string;
}

export interface KnowledgeIndex {
  schemaVersion: string;
  generatedAt: string;
  embeddingModel: string;
  embeddingDimensions: number;
  embeddingProvider: "gemini" | "deterministic-fallback";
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
  documents: DocumentManifestEntry[];
  reports: DocumentProcessingReport[];
  chunks: KnowledgeChunk[];
}

export interface RetrievedChunk {
  chunk: Omit<KnowledgeChunk, "embedding">;
  score: number;
}

export interface SourceReference {
  chunkId: string;
  documentId: string;
  title: string;
  documentNumber: string;
  version: string;
  category: string;
  workUnit: string;
  accessMode: AccessMode;
  pageNumber: number | null;
  section: string;
  similarityScore: number;
  excerpt: string;
}

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequestPayload {
  question: string;
  mode: AccessMode;
  history?: ChatHistoryTurn[];
}

export interface ChatResponsePayload {
  answer: string;
  mode: AccessMode;
  references: SourceReference[];
  model: string;
  retrievedCount: number;
  timestamp: string;
}

export interface SessionUser {
  username: string;
  role: UserRole;
  displayName: string;
}
