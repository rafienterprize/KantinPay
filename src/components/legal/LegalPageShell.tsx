import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

interface LegalPageShellProps {
  activeTab: "privasi" | "ketentuan" | "legal";
  badge: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  children: React.ReactNode;
}

const TABS = [
  { id: "privasi", label: "Kebijakan Privasi", href: "/privasi" },
  { id: "ketentuan", label: "Syarat & Ketentuan", href: "/ketentuan" },
  { id: "legal", label: "Informasi Legal", href: "/legal" },
] as const;

export function LegalPageShell({
  activeTab,
  badge,
  title,
  subtitle,
  updatedAt,
  children,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col selection:bg-[#D6EFFF]">
      {/* Simple Sticky Header */}
      <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl overflow-hidden shadow-2xs group-hover:scale-105 transition-transform">
            <Image
              src="/logo-kantinpay.png"
              alt="KantinPay Logo"
              width={36}
              height={36}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-heading font-bold text-lg tracking-tight text-slate-900">
            Kantin<span className="text-[#5CC0F7]">Pay</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-heading font-semibold text-slate-700 bg-slate-100 hover:bg-[#D6EFFF]/60 hover:text-[#0284c7] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Tab Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          {TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold border transition ${
                  isActive
                    ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-[#5CC0F7]/60 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {/* Document Card */}
        <article className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-6 sm:p-10 space-y-8">
          <div className="border-b border-slate-100 pb-6 space-y-2">
            <span className="text-xs font-heading font-semibold uppercase tracking-wider text-[#0284c7]">
              {badge}
            </span>
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              {subtitle}
            </p>
            <p className="text-[11px] text-slate-400 pt-1">
              Terakhir diperbarui: {updatedAt}
            </p>
          </div>

          <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
            {children}
          </div>
        </article>
      </main>

      {/* Compact Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-5 px-4 text-center text-xs text-slate-500">
        © 2026 Ekosistem KantinPay • SMK Negeri 7 Semarang. Hak cipta dilindungi.
      </footer>
    </div>
  );
}
