"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { useCanteenCount } from "@/hooks/useCanteenCount";

interface FooterProps {
  scrollTo?: (target: string | number | HTMLElement, options?: { offset?: number; duration?: number }) => void;
}

export function Footer({ scrollTo }: FooterProps) {
  const canteenCount = useCanteenCount();
  const handleSmoothScroll = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string
  ) => {
    e.preventDefault();
    if (scrollTo) {
      scrollTo(`#${targetId}`, { offset: -85, duration: 1.25 });
    }
  };

  return (
    <div className="relative">
      {/* Background for wave transition */}
      <div className="relative bg-white">
        {/* CTA Banner - Overlapping the Footer (half outside, half inside) */}
        <div className="relative -mb-66 sm:-mb-74 z-20 px-4 sm:px-6 pb-16 sm:pb-20">
          <div className="max-w-4xl mx-auto">
            <div className="relative bg-gradient-to-r from-[#5CC0F7] to-[#38bdf8] rounded-3xl p-12 sm:p-16 overflow-hidden shadow-2xl">
              {/* Decorative Elements */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
              
              <div className="relative z-10 text-center max-w-2xl mx-auto">
                {/* Brand Logo */}
                <motion.div
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  transition={{ duration: 0.5 }}
                  className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white p-1.5 shadow-lg overflow-hidden mb-6"
                >
                  <Image
                    src="/logo-kantinpay.png"
                    alt="KantinPay Logo"
                    width={56}
                    height={56}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </motion.div>

                {/* Heading */}
                <h2 className="text-3xl sm:text-4xl font-heading font-bold text-white mb-4">
                  Mulai Gunakan KantinPay Hari Ini
                </h2>
                
                {/* Description */}
                <p className="text-white/90 text-sm sm:text-base mb-8 leading-relaxed">
                  Satu akun untuk siswa, {canteenCount} kantin terintegrasi, dan pengelolaan keuangan koperasi sekolah yang transparan.
                </p>

                {/* CTA Button */}
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center px-8 py-4 rounded-full bg-slate-900 text-white font-heading font-bold text-base hover:bg-slate-800 hover:scale-105 active:scale-95 transition-all shadow-lg"
                >
                  Buka Portal KantinPay
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Wave Divider */}
      <div className="relative w-full overflow-hidden leading-[0] z-0">
        <svg
          className="relative block w-full h-32 sm:h-40"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1440 400"
          preserveAspectRatio="none"
        >
          {/* Wave body with light blue fill */}
          <path
            d="M0,200 C320,80 420,80 720,200 C1020,320 1120,320 1440,200 L1440,400 L0,400 Z"
            className="fill-[#D6EFFF]/40"
          />
          {/* Gray wave outline on top */}
          <path
            d="M0,200 C320,80 420,80 720,200 C1020,320 1120,320 1440,200"
            className="fill-none stroke-slate-300 stroke-[3]"
          />
        </svg>
      </div>

      {/* Footer - Light Blue Background */}
      <footer className="relative bg-[#D6EFFF]/40 pt-14 sm:pt-20">
        {/* Footer Links Section */}
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-8 pb-8 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
            {/* Brand & Socials */}
            <div className="lg:col-span-4 space-y-3.5 flex flex-col items-center lg:items-start text-center lg:text-left">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl overflow-hidden shadow-2xs">
                  <Image
                    src="/logo-kantinpay.png"
                    alt="KantinPay Logo"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-heading font-bold text-xl text-slate-900">
                  Kantin<span className="text-[#5CC0F7]">Pay</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed max-w-[260px]">
                Ekosistem pembayaran digital tertutup untuk kantin &amp; koperasi sekolah yang cepat, aman, dan bebas biaya admin.
              </p>
              {/* Social Media & Official School Links */}
              <div className="flex items-center justify-center lg:justify-start gap-2.5 pt-1">
                <a
                  href="https://www.instagram.com/smknegeri7semarang/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center hover:border-[#5CC0F7] hover:bg-[#D6EFFF]/30 transition-all group"
                  aria-label="Instagram SMKN 7 Semarang"
                  title="Instagram SMKN 7 Semarang"
                >
                  <svg 
                    className="w-4 h-4 text-slate-600 group-hover:text-[#0284c7] transition-colors" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.75" 
                    viewBox="0 0 24 24"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                  </svg>
                </a>
                <a
                  href="https://twitter.com/stembasemarang"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center hover:border-[#5CC0F7] hover:bg-[#D6EFFF]/30 transition-all group"
                  aria-label="Twitter SMKN 7 Semarang"
                  title="Twitter SMKN 7 Semarang"
                >
                  <svg 
                    className="w-4 h-4 text-slate-600 group-hover:text-[#0284c7] transition-colors" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.75" 
                    viewBox="0 0 24 24"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com/smknegeri7semarang"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center hover:border-[#5CC0F7] hover:bg-[#D6EFFF]/30 transition-all group"
                  aria-label="Facebook SMKN 7 Semarang"
                  title="Facebook SMKN 7 Semarang"
                >
                  <svg 
                    className="w-4 h-4 text-slate-600 group-hover:text-[#0284c7] transition-colors" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.75" 
                    viewBox="0 0 24 24"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                  </svg>
                </a>
                <a
                  href="https://smkn7semarang.blogspot.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center hover:border-[#5CC0F7] hover:bg-[#D6EFFF]/30 transition-all group"
                  aria-label="Blog SMKN 7 Semarang"
                  title="Blog SMKN 7 Semarang"
                >
                  <svg 
                    className="w-4 h-4 text-slate-600 group-hover:text-[#0284c7] transition-colors" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.75" 
                    viewBox="0 0 24 24"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                    <line x1="8" y1="7" x2="16" y2="7"/>
                    <line x1="8" y1="11" x2="14" y2="11"/>
                  </svg>
                </a>
                <a
                  href="https://smkn7semarang.sch.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center hover:border-[#5CC0F7] hover:bg-[#D6EFFF]/30 transition-all group"
                  aria-label="Website SMKN 7 Semarang"
                  title="Website SMKN 7 Semarang"
                >
                  <svg 
                    className="w-4 h-4 text-slate-600 group-hover:text-[#0284c7] transition-colors" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.75" 
                    viewBox="0 0 24 24"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="2" y1="12" x2="22" y2="12"/>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                  </svg>
                </a>
              </div>
            </div>

            {/* Links Card on Mobile / Clean Columns on Desktop */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-4 sm:gap-8 rounded-3xl bg-white/85 lg:bg-transparent border border-slate-200/70 lg:border-0 p-5 lg:p-0 shadow-2xs lg:shadow-none">
              {/* Fitur Links */}
              <div className="text-center lg:text-left">
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-[#0284c7] lg:text-slate-900 lg:normal-case lg:tracking-normal lg:text-sm mb-3">
                  Navigasi
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-600">
                  <li>
                    <a
                      href="#fitur"
                      onClick={(e) => handleSmoothScroll(e, "fitur")}
                      className="hover:text-[#0284c7] transition cursor-pointer"
                    >
                      Keunggulan
                    </a>
                  </li>
                  <li>
                    <a
                      href="#kantin"
                      onClick={(e) => handleSmoothScroll(e, "kantin")}
                      className="hover:text-[#0284c7] transition cursor-pointer"
                    >
                      {canteenCount} Kantin
                    </a>
                  </li>
                  <li>
                    <a
                      href="#faq"
                      onClick={(e) => handleSmoothScroll(e, "faq")}
                      className="hover:text-[#0284c7] transition cursor-pointer"
                    >
                      Tanya Jawab
                    </a>
                  </li>
                </ul>
              </div>

              {/* Koperasi Links */}
              <div className="text-center lg:text-left border-l border-slate-100 lg:border-l-0 pl-4 lg:pl-0">
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-[#0284c7] lg:text-slate-900 lg:normal-case lg:tracking-normal lg:text-sm mb-3">
                  Koperasi
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-600">
                  <li>
                    <a
                      href="#catatan"
                      onClick={(e) => handleSmoothScroll(e, "catatan")}
                      className="hover:text-[#0284c7] transition cursor-pointer"
                    >
                      Catatan Koperasi
                    </a>
                  </li>
                  <li>
                    <Link href="/login" className="hover:text-[#0284c7] transition">
                      Masuk Portal
                    </Link>
                  </li>
                  <li>
                    <a
                      href="https://wa.me/6285742040461?text=Halo%20Admin%20KantinPay%2C%20saya%20ingin%20bertanya%20tentang%20KantinPay."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#0284c7] transition"
                    >
                      Hubungi Admin
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            {/* Jam Layanan Koperasi (Desktop & Mobile clean info, no duplicate CTA button) */}
            <div className="lg:col-span-3 rounded-3xl bg-white/85 lg:bg-transparent border border-slate-200/70 lg:border-0 p-4 lg:p-0 shadow-2xs lg:shadow-none text-center lg:text-left">
              <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-[#0284c7] lg:text-slate-900 lg:normal-case lg:tracking-normal lg:text-sm mb-2.5">
                Layanan Koperasi
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Senin – Jumat • 07:00 – 15:00 WIB
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Top-up tunai &amp; pencairan harian kantin sekolah.
              </p>
            </div>
          </div>
        </div>

        {/* Copyright Bar */}
        <div className="border-t border-slate-200/80">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-5 pb-24 md:pb-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[11px] sm:text-xs text-slate-500 text-center sm:text-left">
              <p>© 2026 Ekosistem KantinPay. Hak cipta dilindungi.</p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <Link href="/privasi" className="hover:text-[#0284c7] transition">Privasi</Link>
                <span>•</span>
                <Link href="/ketentuan" className="hover:text-[#0284c7] transition">Ketentuan</Link>
                <span>•</span>
                <Link href="/legal" className="hover:text-[#0284c7] transition">Legal</Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
