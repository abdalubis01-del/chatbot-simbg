"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bot,
  BookOpen,
  Activity,
  LogIn,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import type { SessionUser } from "@/types";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (active && data.authenticated) {
          setUser(data.user);
        } else if (active) {
          setUser(null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    router.refresh();
    router.push("/");
  }

  const navItems = [
    { href: "/", label: "Chatbot", icon: Bot },
    { href: "/kb", label: "Knowledge Base", icon: BookOpen },
    { href: "/kb/status", label: "Status Pemrosesan", icon: Activity },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-teal-200/70 bg-white/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center text-white shadow-sm shadow-teal-500/20 group-hover:scale-[1.03] transition-transform">
            <Bot className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-slate-900 group-hover:text-teal-700 transition-colors">
              PELAYANAN PUBLIK SIMBG
            </span>
            <span className="block text-[11px] text-teal-600 font-medium">
              Smart Assistant Layanan &amp; ASN
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-teal-50 text-teal-800 border border-teal-200/80 shadow-2xs"
                    : "text-slate-600 hover:text-teal-800 hover:bg-teal-50/60 border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Auth Action */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {user ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-900 border border-teal-200/80">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                {user.role} &bull; {user.username}
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 border border-slate-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-teal-600 text-white hover:bg-teal-700 transition-colors shadow-sm shadow-teal-600/20"
            >
              <LogIn className="w-4 h-4" />
              Masuk ASN / Admin
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden p-2 rounded-xl text-slate-600 hover:text-teal-800 hover:bg-teal-50 transition-colors cursor-pointer"
          aria-label="Buka menu navigasi"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Nav */}
      {menuOpen && (
        <div className="md:hidden border-t border-teal-100 bg-white/95 backdrop-blur-md px-4 py-3 space-y-1.5 shadow-sm">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-800 border border-teal-200/80"
                    : "text-slate-600 hover:bg-teal-50/70 hover:text-teal-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
          <div className="pt-2.5 mt-2 border-t border-slate-100">
            {user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  Masuk sebagai {user.role} ({user.username})
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-teal-600 text-white hover:bg-teal-700 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Masuk ASN / Admin
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
