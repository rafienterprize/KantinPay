"use client";

import React, { useEffect, useRef, useState, lazy, Suspense } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Utensils,
  Smartphone,
  Wallet,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Zap,
  Lock,
  Layers,
  Store,
  Clock,
  Coins,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { FloatingNavbar } from "@/components/navigation/FloatingNavbar";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { AnimatedCard, AnimatedFadeIn } from "@/components/ui/AnimatedCard";
import { PhoneMockup } from "@/components/ui/PhoneMockup";
import { useLenisScroll } from "@/components/providers/SmoothScrollProvider";
import { usePublicCanteenStats } from "@/hooks/useCanteenCount";

// Hero components: DON'T lazy load - they're immediately visible (above the fold)
import { VantaCloudsBackground } from "@/components/ui/VantaCloudsBackground";
import { HeroPhone3D } from "@/components/ui/HeroPhone3D";

// Footer: Lazy load - it's below the fold
const Footer = dynamic(
  () => import("@/components/ui/Footer").then(mod => ({ default: mod.Footer })),
  { ssr: false }
);

export default function LandingPage() {
  const { scrollTo } = useLenisScroll();
  const decorativeBackgroundRef = useRef<HTMLDivElement>(null);
  const { canteenCount, canteens: publicCanteens } = usePublicCanteenStats();
  const canteenLabel = canteenCount > 0 ? `${canteenCount} Kantin` : "Kantin";
  const canteenLower = canteenCount > 0 ? `${canteenCount} kantin` : "kantin";
  
  // FAQ accordion active item state
  const [activeFaq, setActiveFaq] = useState<string | null>("faq-1");
  const [activeFaqCategory, setActiveFaqCategory] = useState<string>("all");

  // Buku Besar canteen slider (max 3 per slide)
  const CANTEENS_PER_SLIDE = 3;
  const [canteenSlide, setCanteenSlide] = useState(0);
  const [canteenSlideDir, setCanteenSlideDir] = useState(1);
  const totalCanteenSlides = Math.max(1, Math.ceil(publicCanteens.length / CANTEENS_PER_SLIDE));
  const safeCanteenSlide = Math.min(canteenSlide, totalCanteenSlides - 1);
  const visibleCanteens = publicCanteens.slice(
    safeCanteenSlide * CANTEENS_PER_SLIDE,
    safeCanteenSlide * CANTEENS_PER_SLIDE + CANTEENS_PER_SLIDE
  );

  const handleNextCanteenSlide = () => {
    setCanteenSlideDir(1);
    setCanteenSlide((prev) => (prev + 1) % totalCanteenSlides);
  };

  const handlePrevCanteenSlide = () => {
    setCanteenSlideDir(-1);
    setCanteenSlide((prev) => (prev - 1 + totalCanteenSlides) % totalCanteenSlides);
  };

  useEffect(() => {
    const cleanup: (() => void)[] = [];

    const setAnimationState = (root: Element, isVisible: boolean) => {
      root.querySelectorAll("*").forEach((element) => {
        const el = element as HTMLElement;
        if (el.className && typeof el.className === "string" && el.className.includes("animate-")) {
          el.style.animationPlayState = isVisible ? "running" : "paused";
        }
      });
    };

    if (decorativeBackgroundRef.current) {
      const root = decorativeBackgroundRef.current;
      const observer = new IntersectionObserver(
        ([entry]) => setAnimationState(root, entry.isIntersecting),
        { rootMargin: "100px 0px" } // Reduced from 300px - more aggressive
      );
      observer.observe(root);
      cleanup.push(() => observer.disconnect());
    }

    document.querySelectorAll("[data-lp-marquee]").forEach((marquee) => {
      const observer = new IntersectionObserver(
        ([entry]) => setAnimationState(marquee, entry.isIntersecting),
        { rootMargin: "50px 0px" } // Reduced from 200px
      );
      observer.observe(marquee);
      cleanup.push(() => observer.disconnect());
    });

    return () => cleanup.forEach((dispose) => dispose());
  }, []);

  const toggleFaq = (id: string) => {
    setActiveFaq(activeFaq === id ? null : id);
  };

  const faqData = [
    {
      category: "Dasar KantinPay",
      items: [
        {
          id: "faq-1",
          question: "Apa itu KantinPay dan bagaimana cara kerjanya?",
          answer:
            `KantinPay adalah ekosistem pembayaran digital tertutup (closed-loop) khusus sekolah. Siswa menyetor tunai di koperasi sekolah untuk mendapatkan saldo digital. Saldo tersebut dapat dibelanjakan langsung di ${canteenLower} sekolah baik melalui website maupun WhatsApp bot.`,
        },
        {
          id: "faq-2",
          question: "Mengapa menggunakan KantinPay dibanding QRIS umum?",
          answer:
            "Banyak siswa tidak memiliki kuota internet reguler saat jam istirahat atau hanya memiliki paket khusus WhatsApp/chat. KantinPay dirancang agar siswa tetap dapat bertransaksi lancar via WhatsApp bot tanpa kuota internet penuh.",
        },
        {
          id: "faq-3",
          question: "Berapa banyak kantin yang didukung saat ini?",
          answer:
            canteenCount > 0
              ? `KantinPay secara resmi mengintegrasikan ${canteenCount} kantin sekolah (Kantin 1 sampai Kantin ${canteenCount}), mulai dari kantin makanan berat, soto, mie ayam, hingga minuman segar dan aneka snack.`
              : `KantinPay mengintegrasikan seluruh kantin sekolah, mulai dari kantin makanan berat, soto, mie ayam, hingga minuman segar dan aneka snack.`,
        },
      ],
    },
    {
      category: "Saldo & Top Up",
      items: [
        {
          id: "faq-4",
          question: "Bagaimana cara siswa mengisi ulang (top-up) saldo?",
          answer:
            "Siswa cukup mendatangi loket koperasi sekolah dengan membawa uang tunai. Petugas koperasi akan memasukkan NIS siswa dan saldo akan bertambah seketika secara realtime.",
        },
        {
          id: "faq-5",
          question: "Apakah saldo siswa bisa menjadi minus?",
          answer:
            "Tidak. Mesin pembayaran KantinPay menerapkan validasi atomik di sisi server dengan perlindungan anti-minus. Jika saldo tidak mencukupi, transaksi otomatis ditolak sebelum diproses.",
        },
        {
          id: "faq-6",
          question: "Apakah ada biaya admin saat top-up atau pembayaran?",
          answer:
            "Tidak ada biaya admin sama sekali. Sistem ini dikelola mandiri oleh koperasi sekolah untuk kesejahteraan seluruh warga sekolah.",
        },
      ],
    },
    {
      category: "WhatsApp Bot",
      items: [
        {
          id: "faq-7",
          question: "Bagaimana cara bertransaksi lewat WhatsApp Bot?",
          answer:
            `Cukup kirim pesan 'BAYAR' ke nomor resmi WhatsApp KantinPay. Bot akan menampilkan daftar ${canteenLower}. Balas dengan nomor kantin pilihan dan masukkan nominal pembayaran untuk menyelesaikan transaksi.`,
        },
        {
          id: "faq-8",
          question: "Apakah bot bisa digunakan untuk cek saldo dan riwayat?",
          answer:
            "Bisa. Siswa dapat mengirim kata kunci 'SALDO' untuk memeriksa saldo terkini atau 'RIWAYAT' untuk melihat 5 transaksi terakhir.",
        },
      ],
    },
    {
      category: "Koperasi & Tenant",
      items: [
        {
          id: "faq-9",
          question: "Bagaimana pedagang kantin menerima uang hasil penjualan?",
          answer:
            "Setiap sore hari setelah jam operasional sekolah selesai, pengurus koperasi melakukan rekap harian settlement dan mencairkan total penjualan langsung ke pedagang kantin sesuai nomor referensi audit.",
        },
        {
          id: "faq-10",
          question: "Apakah pedagang kantin bisa memantau transaksi harian?",
          answer:
            "Ya, setiap pedagang kantin memiliki akses ke Dashboard Merchant mereka sendiri untuk melihat pembeli yang masuk dan total omset harian secara realtime.",
        },
      ],
    },
  ];

  // Marquee items for the ticker strip
  const marqueeItems = [
    "PEMBAYARAN DIGITAL",
    canteenCount > 0 ? `${canteenCount} KANTIN TERINTEGRASI` : "KANTIN TERINTEGRASI",
    "WHATSAPP BOT",
    "SALDO REALTIME",
    "ANTI MINUS",
    "KOPERASI SEKOLAH",
    "SETTLEMENT HARIAN",
    "CLOSED-LOOP SYSTEM",
  ];

  return (
    <>
      {/* Floating Pill Navigation & Mobile Fixed Bars (outside overflow-x-clip wrapper so fixed positioning always sticks to viewport) */}
      <FloatingNavbar />

      <div className="min-h-screen bg-[#FFFFFF] text-slate-800 selection:bg-[#D6EFFF] pb-24 md:pb-0 relative overflow-x-clip" suppressHydrationWarning>
      {/* Full Page Animated Background - Middle & Bottom Sections (desktop only to keep mobile silky smooth) */}
      {/* Simplified: Reduce number of animated elements for better performance */}
      <div ref={decorativeBackgroundRef} className="hidden md:block absolute inset-0 w-full h-full pointer-events-none z-0 overflow-hidden">
        {/* ===== MIDDLE SECTION (1000-2000px) ===== */}
        
        {/* Large Gradient Blobs - Middle (reduced from 2 to 2 but with simpler animations) */}
        <div className="absolute top-[1100px] right-20 w-[380px] h-[380px] rounded-full bg-gradient-to-tl from-[#D6EFFF]/30 to-transparent blur-3xl opacity-80" />
        <div className="absolute top-[1500px] left-10 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-[#5CC0F7]/20 to-transparent blur-3xl opacity-80" />

        {/* Dashed Circle - Middle Left (removed animate-rotate for performance) */}
        <svg className="absolute top-[1400px] left-32 w-52 h-52 opacity-20" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="85" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="8 8" />
        </svg>

        {/* ===== BOTTOM SECTION (2000-3200px) ===== */}
        
        {/* Large Gradient Blobs - Bottom (static for performance) */}
        <div className="absolute top-[2200px] left-1/4 w-[400px] h-[400px] rounded-full bg-gradient-to-tr from-[#38bdf8]/18 to-transparent blur-3xl opacity-80" />
        <div className="absolute top-[2800px] right-16 w-[360px] h-[360px] rounded-full bg-gradient-to-bl from-[#D6EFFF]/25 to-transparent blur-3xl opacity-80" />

        {/* Dashed Circle - Bottom Right (static) */}
        <svg className="absolute top-[2650px] right-36 w-48 h-48 opacity-22" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="78" fill="none" stroke="#5CC0F7" strokeWidth="2" strokeDasharray="10 10" />
        </svg>

      </div>

      {/* =========================================================================
          1. HERO SECTION (Full-bleed Vanta.js Clouds Background + Text Left + Phone Right)
         ========================================================================= */}
      <section className="relative w-full overflow-hidden z-10">
        <VantaCloudsBackground />
        <div className="relative min-h-svh flex flex-col justify-center pt-20 pb-8 sm:pt-24 sm:pb-10 px-4 sm:px-6 max-w-6xl mx-auto z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center relative z-10">
          {/* Left Column: Text & CTA */}
          <div className="lg:col-span-6 text-center lg:text-left">
            {/* Main Headline with GSAP Animation */}
            <div className="mb-4">
              <AnimatedHeading
                as="h1"
                text="Jajan di sekolah, tercatat rapi."
                className="text-4xl sm:text-5xl md:text-6xl font-heading font-bold text-slate-900 tracking-tight leading-[1.1] pb-1"
                scrub={false}
              />
            </div>

            {/* Paragraph Description */}
            <AnimatedFadeIn direction="up" delay={0.2}>
              <p className="mt-5 text-base sm:text-lg text-slate-700 max-w-lg mx-auto lg:mx-0 leading-relaxed">
                Solusi pembayaran digital sekolah tertutup yang praktis dan cepat. Tetap bisa bertransaksi di {canteenLower} sekolah meski hanya menggunakan paket chat WhatsApp.
              </p>
            </AnimatedFadeIn>

            {/* CTA Buttons & Micro badges with Motion */}
            <AnimatedFadeIn direction="up" delay={0.3}>
              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3.5 w-full sm:w-auto">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
                  <Link
                    href="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-2xl bg-slate-900 text-white font-heading font-semibold text-sm hover:bg-slate-800 active:scale-95 transition shadow-sm"
                  >
                    <span>Masuk Portal KantinPay</span>
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
                  <a
                    href="#kantin"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo("#kantin", { offset: -85, duration: 1.25 });
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#D6EFFF] text-slate-900 font-heading font-semibold text-sm hover:bg-[#c2e5fc] active:scale-95 transition border border-[#5CC0F7]/30 cursor-pointer"
                  >
                    <span>Jelajahi {canteenLabel}</span>
                  </a>
                </motion.div>
              </div>

              <p className="mt-4 text-xs text-slate-600 font-heading">
                Didukung kasir koperasi sekolah • Bebas biaya admin • Aman &amp; instan
              </p>
            </AnimatedFadeIn>
          </div>

          {/* Right Column: Real 3D Apple iPhone 18 Pro Frame with Unchanged KantinPay UI Screen */}
          <div className="lg:col-span-6 flex justify-center relative">
            <HeroPhone3D>
              <div className="relative flex-1 min-h-0 w-full h-full overflow-hidden bg-white pb-1.5">
                <img
                  src="/hero-student-preview.webp"
                  alt="Tampilan Dashboard Siswa KantinPay"
                  style={{ width: "100%", height: "100%" }}
                  className="block object-fill select-none pointer-events-none"
                />
              </div>
            </HeroPhone3D>
          </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          2. MARQUEE TICKER STRIP (Horizontal infinite scroll text band)
         ========================================================================= */}
      <div data-lp-marquee className="relative overflow-hidden border-y border-[#D1D1D1]/40 bg-[#D6EFFF]/30 py-4">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span
              key={idx}
              className="mx-6 sm:mx-10 text-xs sm:text-sm font-heading font-bold text-slate-500 uppercase tracking-widest"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* =========================================================================
          3. SPLIT SECTION — Text Left, Cooperative Ledger Card Right
             (Referensi: "Crafting brand experiences" layout)
         ========================================================================= */}
      <section id="fitur" className="relative py-20 sm:py-28 px-4 sm:px-6 max-w-6xl mx-auto z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center relative z-10">
          {/* Left: Large headline + sub-text */}
          <div className="space-y-6 text-center lg:text-left">
            <AnimatedHeading
              as="h2"
              text="Ekosistem terpadu. Koperasi & kantin selalu selaras."
              className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-slate-900 leading-[1.12] pb-1"
              scrub={true}
            />
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md mx-auto lg:mx-0">
              KantinPay bertindak sebagai jembatan keuangan tertutup di sekolah. Koperasi mengelola penerimaan dana setoran tunai siswa, sementara kantin fokus melayani pesanan tanpa repot menyiapkan uang kembalian.
            </p>
            <div className="pt-1 flex justify-center lg:justify-start">
              <span className="inline-flex items-center gap-1.5 text-xs font-heading font-semibold text-[#0284c7]">
                <CheckCircle2 className="w-4 h-4 text-[#5CC0F7]" />
                Rekonsiliasi transaksi otomatis setiap saat
              </span>
            </div>
          </div>

          {/* Right: Visual Ledger Card */}
          <AnimatedCard hoverEffect={true} delay={0.1} className="w-full">
            <div className="w-full bg-white rounded-3xl p-6 shadow-md border border-slate-200/80 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h4 className="font-heading font-bold text-xs text-slate-900">
                    Buku Besar Koperasi Sekolah
                  </h4>
                  <p className="text-[10px] text-slate-400">Status Pembukuan Harian</p>
                </div>
                <span className="text-[11px] font-heading font-semibold text-[#0284c7]">
                  Sinkron Realtime
                </span>
              </div>

              {/* Mini ledger rows — max 3 per slide, privacy-safe (no revenue/omset exposed publicly) */}
              <div className="overflow-hidden">
                {publicCanteens.length > 0 ? (
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={safeCanteenSlide}
                      initial={{ opacity: 0, x: canteenSlideDir > 0 ? 28 : -28 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: canteenSlideDir > 0 ? -28 : 28 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-2 text-xs"
                    >
                      {visibleCanteens.map((canteen) => (
                        <div
                          key={canteen.id}
                          className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <span className="font-heading font-bold text-slate-800 block text-xs truncate">
                              {canteen.name}
                            </span>
                            <span className="text-[11px] text-slate-500 truncate block">
                              {canteen.ownerName} • {canteen.category}
                            </span>
                          </div>
                          <span
                            className={`text-xs font-heading font-semibold shrink-0 ${
                              canteen.isOpenNow ? "text-[#0284c7]" : "text-slate-400"
                            }`}
                          >
                            {canteen.isOpenNow ? "Buka" : "Tutup"}
                          </span>
                        </div>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="font-heading font-bold text-slate-800 block text-xs">
                          Mitra Kantin Sekolah
                        </span>
                        <span className="text-[11px] text-slate-500">Memuat daftar kantin...</span>
                      </div>
                      <span className="text-xs font-heading font-semibold text-[#0284c7]">
                        Aktif
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between gap-3 text-xs text-slate-500 font-heading">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span>Mitra Kantin Terdaftar:</span>
                  {totalCanteenSlides > 1 && (
                    <span className="font-bold text-slate-900">
                      {canteenCount} Kantin
                    </span>
                  )}
                </div>
                {totalCanteenSlides > 1 ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums mr-1">
                      {safeCanteenSlide + 1}/{totalCanteenSlides}
                    </span>
                    <button
                      type="button"
                      onClick={handlePrevCanteenSlide}
                      aria-label="Kantin sebelumnya"
                      className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:border-[#5CC0F7] hover:bg-[#D6EFFF]/40 hover:text-[#0284c7] transition cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextCanteenSlide}
                      aria-label="Kantin berikutnya"
                      className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:border-[#5CC0F7] hover:bg-[#D6EFFF]/40 hover:text-[#0284c7] transition cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <span className="font-bold text-slate-900 text-sm">
                    {canteenCount > 0 ? `${canteenCount} Kantin Aktif` : "Terhubung"}
                  </span>
                )}
              </div>
            </div>
          </AnimatedCard>
        </div>
      </section>

      {/* =========================================================================
          4. SPLIT SECTION — Phone Left, Service List Right
             (Referensi: "Deep into brand experience" layout — image kiri, list kanan)
         ========================================================================= */}
      <section id="kantin" className="relative py-20 sm:py-28 px-4 sm:px-6 max-w-6xl mx-auto border-t border-slate-100 z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center relative z-10">
          {/* Left: Static CSS Phone showing WhatsApp Bot (no animations!) */}
          <div className="flex justify-center relative order-2 lg:order-1">
            <PhoneMockup>
              <div className="relative w-full h-full overflow-hidden bg-[#ECE5DD]">
                <img
                  src="/contohwa.webp?v=2"
                  alt="Contoh Transaksi Bot WhatsApp KantinPay"
                  className="w-full h-full object-cover object-top select-none pointer-events-none"
                />
              </div>
            </PhoneMockup>
          </div>

          {/* Right: Service list (like reference — vertical stacked items with separator) */}
          <div className="space-y-6 order-1 lg:order-2 text-center lg:text-left">
            <AnimatedHeading
              as="h2"
              text="Ketika kuota reguler habis, jajan tetap jalan lancar."
              className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-slate-900 leading-[1.12] pb-1"
              scrub={true}
            />

            {/* Stacked service items (like reference layout) */}
            <div className="space-y-0 divide-y divide-slate-100">
              {[
                { label: "WHATSAPP BOT", desc: "Bayar lewat pesan teks, tanpa perlu kuota reguler" },
                { label: "PORTAL WEB", desc: "Dashboard lengkap untuk siswa, kantin, dan koperasi" },
                { label: "SALDO DIGITAL", desc: "Setoran tunai berubah instan menjadi saldo digital" },
                { label: "SETTLEMENT HARIAN", desc: "Pencairan dana ke pedagang kantin setiap sore hari" },
              ].map((item, idx) => (
                <AnimatedFadeIn key={item.label} direction="up" delay={idx * 0.08}>
                  <div className="py-5 flex flex-col lg:flex-row items-center lg:justify-between group cursor-default">
                    <div>
                      <h4 className="font-heading font-bold text-sm sm:text-base text-slate-900 uppercase tracking-wider">
                        {item.label}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                    <div className="hidden lg:block w-2 h-2 rounded-full bg-[#5CC0F7] shrink-0 opacity-0 group-hover:opacity-100 transition" />
                  </div>
                </AnimatedFadeIn>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          5. CENTERED HEADING + VERTICAL STACKED CARDS
             (Referensi: "Helping brands thrive" layout — heading di tengah, item cards vertikal)
         ========================================================================= */}
      <section className="relative py-20 sm:py-28 px-4 sm:px-6 max-w-5xl mx-auto border-t border-slate-100 z-10">
        <div className="text-center mb-14">
          <AnimatedHeading
            as="h2"
            text="Hal penting saat Anda menggunakannya"
            className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-slate-900 leading-[1.12] pb-1"
            scrub={true}
          />
          <p className="text-sm text-slate-500 mt-3 max-w-xl mx-auto">
            Dirancang berdasarkan riset nyata kebutuhan siswa dan pedagang di kantin sekolah.
          </p>
        </div>

        {/* Stacked vertical cards (like reference project list) */}
        <div className="space-y-4">
          {[
            {
              icon: <Zap className="w-5 h-5" />,
              iconBg: "bg-[#D6EFFF] text-[#0284c7]",
              title: "Kecepatan Transaksi 2 Detik",
              desc: "Antrean kantin bergerak cepat tanpa waktu terbuang untuk menghitung uang kertas dan koin.",
              tag: "PERFORMA",
            },
            {
              icon: <Layers className="w-5 h-5" />,
              iconBg: "bg-emerald-50 text-emerald-600",
              title: "Pemisahan Rekening Payable",
              desc: "Uang siswa dan saldo milik pedagang dipisahkan secara tertib dalam pembukuan koperasi.",
              tag: "KEAMANAN",
            },
            {
              icon: <Smartphone className="w-5 h-5" />,
              iconBg: "bg-amber-50 text-amber-600",
              title: "Ramah Paket WhatsApp",
              desc: "Siswa tanpa kuota reguler tetap bisa jajan dengan mudah menggunakan perintah bot WhatsApp.",
              tag: "AKSESIBILITAS",
            },
            {
              icon: <Lock className="w-5 h-5" />,
              iconBg: "bg-sky-50 text-sky-600",
              title: "Integritas Finansial ACID",
              desc: "Setiap pemotongan saldo berjalan dalam transaksi database yang dapat di-rollback otomatis jika gagal.",
              tag: "RELIABILITAS",
            },
          ].map((item, idx) => (
            <AnimatedCard
              key={item.title}
              hoverEffect={true}
              delay={idx * 0.06}
              className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-[#5CC0F7]/50 hover:shadow-md transition-all"
            >
              <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-6">
                <div className={`w-11 h-11 rounded-2xl ${item.iconBg} flex items-center justify-center shrink-0`}>
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row items-center sm:items-center sm:justify-between gap-1 sm:gap-4 mb-1.5">
                    <h4 className="font-heading font-bold text-base sm:text-lg text-slate-900">
                      {item.title}
                    </h4>
                    <span className="text-[10px] font-heading font-bold text-slate-400 uppercase tracking-widest shrink-0">
                      {item.tag}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            </AnimatedCard>
          ))}
        </div>
      </section>

      {/* =========================================================================
          6. SECOND MARQUEE TICKER STRIP
         ========================================================================= */}
      <div data-lp-marquee className="relative overflow-hidden border-y border-[#D1D1D1]/40 bg-[#D6EFFF]/20 py-4">
        <div className="flex animate-marquee-reverse whitespace-nowrap">
          {[
            "TRANSAKSI INSTAN",
            "REKAP OTOMATIS",
            "BEBAS BIAYA ADMIN",
            "BOT WHATSAPP",
            "SALDO AMAN",
            "AUDIT TRAIL",
            "DASHBOARD REALTIME",
            "KOPERASI DIGITAL",
            "TRANSAKSI INSTAN",
            "REKAP OTOMATIS",
            "BEBAS BIAYA ADMIN",
            "BOT WHATSAPP",
            "SALDO AMAN",
            "AUDIT TRAIL",
            "DASHBOARD REALTIME",
            "KOPERASI DIGITAL",
          ].map((item, idx) => (
            <span
              key={idx}
              className="mx-6 sm:mx-10 text-xs sm:text-sm font-heading font-bold text-slate-400 uppercase tracking-widest"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* =========================================================================
          7. SPLIT — Phone Left, Bullet Points Right (Payment Speed)
             (Referensi: tetap zig-zag, tapi lebih spaced)
         ========================================================================= */}
      <section className="relative py-20 sm:py-28 px-4 sm:px-6 max-w-6xl mx-auto z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          {/* Phone Left: 3D Easy Payment Screen */}
          <div className="flex justify-center relative order-2 lg:order-1">
            <PhoneMockup>
              <div className="relative w-full h-full overflow-hidden bg-[#ffff]">
                <img
                  src="/detail-pembayaran.webp"
                  alt="Contoh Transaksi Bot WhatsApp KantinPay"
                  className="w-full h-full object-cover object-top select-none pointer-events-none"
                />
              </div>
            </PhoneMockup>
          </div>

          {/* Right: Text + Bullet Points */}
          <div className="space-y-5 order-1 lg:order-2 text-center lg:text-left">
            <AnimatedHeading
              as="h2"
              text="Pembayaran instan. Bahkan saat antrean penuh."
              className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-slate-900 leading-[1.12] pb-1"
              scrub={true}
            />
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
              Jam istirahat sekolah hanya berlangsung singkat. KantinPay menghilangkan waktu tunggu mencari uang pas dan uang kembalian receh.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
              Cukup pilih nomor kantin, ketikkan nominal, dan konfirmasi. Notifikasi masuk seketika ke layar pengelola kantin dalam hitungan 2 detik.
            </p>

            {/* 3 Bullet Points */}
            <div className="space-y-3 pt-2 flex flex-col items-center lg:items-start">
              <AnimatedFadeIn direction="up" delay={0.1}>
                <div className="flex items-center justify-center lg:justify-start gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] shrink-0" />
                  <span className="text-sm font-heading font-semibold text-slate-800">
                    Riwayat transaksi abadi, tidak pernah hilang
                  </span>
                </div>
              </AnimatedFadeIn>
              <AnimatedFadeIn direction="up" delay={0.2}>
                <div className="flex items-center justify-center lg:justify-start gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-sm font-heading font-semibold text-slate-800">
                    Proteksi saldo anti-minus pada setiap pembelian
                  </span>
                </div>
              </AnimatedFadeIn>
              <AnimatedFadeIn direction="up" delay={0.3}>
                <div className="flex items-center justify-center lg:justify-start gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-sm font-heading font-semibold text-slate-800">
                    Rekap nomor referensi unik untuk setiap transaksi
                  </span>
                </div>
              </AnimatedFadeIn>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          8. HISTORY PHONE + TEXT (zig-zag: Text Left, Phone Right)
         ========================================================================= */}
      <section className="relative py-20 sm:py-28 px-4 sm:px-6 max-w-6xl mx-auto border-t border-slate-100 z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          {/* Left: Text */}
          <div className="space-y-5 text-center lg:text-left">
            <AnimatedHeading
              as="h2"
              text="Bawa riwayatmu ke mana saja."
              className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-slate-900 leading-[1.12] pb-1"
              scrub={true}
            />
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
              Semua jejak pembayaran terekam kekal dalam basis data sekolah. Siswa dapat memeriksa pengeluaran uang saku secara mandiri, sementara orang tua dan pengurus koperasi mendapatkan transparansi finansial penuh.
            </p>

            <div className="pt-1 flex justify-center lg:justify-start">
              <span className="inline-flex items-center gap-1.5 text-xs font-heading font-semibold text-[#0284c7]">
                <Zap className="w-4 h-4 text-[#5CC0F7]" />
                Rata-rata kecepatan transaksi di bawah 2 detik
              </span>
            </div>
          </div>

          {/* Right: 3D Phone History View */}
          <div className="flex justify-center relative">
            <PhoneMockup>
              <div className="relative w-full h-full overflow-hidden bg-[#ffff]">
                <img
                  src="/riwayat-transaksi.webp"
                  alt="Contoh Transaksi Bot WhatsApp KantinPay"
                  className="w-full h-full object-cover object-top select-none pointer-events-none"
                />
              </div>
            </PhoneMockup>
          </div>
        </div>
      </section>

      {/* =========================================================================
          9. CATATAN KOPERASI (Full-Width Pastel Band + Centered Paper Card)
             (Referensi: "Kind words, big ego boost" testimonial style)
         ========================================================================= */}
      <section id="catatan" className="relative py-20 sm:py-28 px-4 sm:px-6 bg-gradient-to-b from-[#D6EFFF]/50 via-[#EBF7FF]/80 to-[#D6EFFF]/30 border-y border-[#5CC0F7]/20 z-10">
        <div className="max-w-3xl mx-auto text-center">
          <AnimatedHeading
            as="h2"
            text="Catatan dari Pengurus Koperasi"
            className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-slate-900 mb-10 leading-[1.12] pb-1"
            scrub={true}
          />

          <AnimatedCard hoverEffect={true} delay={0.1}>
            <div className="bg-[#FFFDF9] rounded-3xl p-7 sm:p-12 shadow-md border border-slate-200 text-center sm:text-left space-y-4 relative">
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-sans">
                Ide awal dari KantinPay lahir dari sebuah pengamatan sederhana di kantin sekolah kami. Setiap kali jam istirahat berbunyi, ratusan siswa berdesakan di depan {canteenLower}, antre menghitung uang receh, dan banyak yang batal jajan karena waktu istirahat yang sangat terbatas.
              </p>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-sans">
                Kami juga menemukan fakta bahwa mayoritas siswa memang memiliki ponsel, namun sering kali kuota internet mereka habis atau hanya terbatas pada paket chat WhatsApp. Dari sanalah kami merancang ekosistem ini: sebuah sistem pembayaran tertutup yang dikelola koperasi sekolah, aman dari minus, dan bisa diakses via web maupun bot WhatsApp.
              </p>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-sans">
                Harapan kami, KantinPay bukan hanya mempermudah siswa jajan dan membantu pedagang kantin merekap penjualan, tetapi juga menjadi sarana edukasi literasi keuangan digital yang bertanggung jawab bagi seluruh siswa sekolah.
              </p>

              <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <h5 className="font-heading font-bold text-slate-900 text-sm">
                    Pengurus Koperasi Sekolah
                  </h5>
                  <p className="text-xs text-slate-400">SMK Negeri 7 Semarang — Ekosistem KantinPay</p>
                </div>

                <div className="w-10 h-10 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center font-heading font-bold text-sm">
                  KP
                </div>
              </div>
            </div>
          </AnimatedCard>
        </div>
      </section>

      {/* =========================================================================
          10. FAQ (Left Sticky Sidebar + Right Accordions)
         ========================================================================= */}
      <section id="faq" className="relative py-20 sm:py-28 px-4 sm:px-6 max-w-6xl mx-auto z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Sticky Sidebar */}
          <div className="lg:col-span-4 text-center lg:text-left">
            <div className="lg:sticky lg:top-28 space-y-4">
              <span className="text-xs font-heading font-bold text-[#0284c7] uppercase tracking-wider">
                Bantuan &amp; Panduan
              </span>
              <AnimatedHeading
                as="h2"
                text="Pertanyaan yang sering diajukan."
                className="text-3xl sm:text-4xl font-heading font-bold text-slate-900 leading-tight pb-1"
                scrub={true}
              />
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto lg:mx-0">
                Punya pertanyaan seputar cara penggunaan, top-up saldo, atau pendaftaran kantin? Temukan jawabannya di sini.
              </p>

              {/* Category Pills */}
              <div className="pt-4 flex flex-wrap justify-center lg:justify-start lg:flex-col gap-2">
                {[
                  { id: "all", label: "Semua Kategori" },
                  { id: "Dasar KantinPay", label: "Dasar KantinPay" },
                  { id: "Saldo & Top Up", label: "Saldo & Top Up" },
                  { id: "WhatsApp Bot", label: "WhatsApp Bot" },
                  { id: "Koperasi & Tenant", label: "Koperasi & Tenant" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveFaqCategory(cat.id)}
                    className={`text-center lg:text-left px-3.5 py-2 rounded-xl text-xs font-heading font-semibold transition cursor-pointer ${
                      activeFaqCategory === cat.id
                        ? "bg-[#D6EFFF] text-[#0284c7] font-bold"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Accordion List with Motion */}
          <div className="lg:col-span-8 space-y-8">
            {faqData
              .filter(
                (section) =>
                  activeFaqCategory === "all" || section.category === activeFaqCategory
              )
              .map((section) => (
                <div key={section.category} className="space-y-3">
                  <div className="flex items-center justify-center lg:justify-start gap-2 pb-2 border-b border-slate-100">
                    <span className="w-2 h-2 rounded-full bg-[#5CC0F7]" />
                    <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-400">
                      {section.category}
                    </h4>
                  </div>

                  <div className="space-y-2">
                    {section.items.map((item, idx) => {
                      const isOpen = activeFaq === item.id;
                      return (
                        <AnimatedCard
                          key={item.id}
                          hoverEffect={false}
                          delay={idx * 0.04}
                          className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden transition-all duration-200"
                        >
                          <button
                            onClick={() => toggleFaq(item.id)}
                            className="w-full p-4 sm:p-5 flex items-center justify-between text-center sm:text-left gap-4 cursor-pointer"
                          >
                            <span className="font-heading font-bold text-sm text-slate-900 flex-1">
                              {item.question}
                            </span>
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform ${
                                isOpen
                                  ? "bg-[#D6EFFF] text-[#0284c7] rotate-180"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              <ChevronDown className="w-4 h-4" />
                            </span>
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.28, ease: "easeInOut" }}
                                className="overflow-hidden"
                              >
                                <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-50 text-center sm:text-left">
                                  {item.answer}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </AnimatedCard>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          11. FOOTER
         ========================================================================= */}
      <Footer scrollTo={scrollTo} />
      </div>
    </>
  );
}
