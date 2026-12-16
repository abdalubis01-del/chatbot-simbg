/**
 * Utility untuk membersihkan teks hasil ekstraksi dokumen tanpa menghilangkan
 * struktur paragraf, heading, daftar, dan penanda halaman.
 */
export function cleanExtractedText(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[\t\f\v]+/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Mengestimasi jumlah token dari teks (pendekatan ~4 karakter per token untuk bahasa Indonesia/Inggris).
 */
export function estimateTokens(text: string): number {
  const normalized = text.trim();
  if (!normalized) return 0;
  return Math.ceil(normalized.length / 4);
}
