import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "PELAYANAN PUBLIK SIMBG — Smart Assistant",
  description:
    "Asisten Cerdas Pelayanan Publik dan Administrasi ASN SIMBG berbasis Knowledge Base resmi dan Google Gemini.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-[#f4fbfb] text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
          {children}
        </main>
        <footer className="border-t border-teal-100/80 bg-white/70 backdrop-blur-sm py-4 px-4 text-center text-xs text-slate-500">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5">
            <span className="font-medium text-teal-900/80">
              PELAYANAN PUBLIK SIMBG
            </span>
            <span>
              Knowledge Base Resmi &bull; Didukung Next.js &amp; Google Gemini
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
