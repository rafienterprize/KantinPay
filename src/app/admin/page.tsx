"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AdminLayout } from "@/components/admin/AdminLayout";
import {
  Users,
  Wallet,
  Receipt,
  TrendingUp,
  UserPlus,
  Sparkles,
  Store,
  Calendar,
  CheckCircle2,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { useCanteenCount } from "@/hooks/useCanteenCount";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";

interface AnalyticsData {
  kpis: {
    totalStudents: number;
    totalStudentBalance: number;
    totalTransactions: number;
    totalTransactionValue: number;
  };
  chart: Array<{ time: string; amount: number; count: number }>;
  chartWeek?: Array<{ time: string; amount: number; count: number }>;
  unpaidSummary?: {
    unpaidClassesCount: number;
    totalUnpaidAmount: number;
    frozenClassesCount: number;
    classes: Array<{
      className: string;
      remainingAmount: number;
      dueAt: string | null;
      isFrozen: boolean;
    }>;
  };
}

export default function AdminDashboardPage() {
  const canteenCount = useCanteenCount();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [chartPeriod, setChartPeriod] = useState<"hari-ini" | "minggu-ini">("hari-ini");
  const [chartTimeSlot, setChartTimeSlot] = useState<"all" | "pagi" | "siang">("all");
  const [todayString, setTodayString] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const fetchAnalytics = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/analytics", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.kpis) setData(json);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setTodayString(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );

    fetchAnalytics();

    // Fetch current user
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((res) => setCurrentUser(res.user))
      .catch((error) => console.error("Failed to fetch current user:", error));
  }, [fetchAnalytics]);

  useRealtimeSync(fetchAnalytics);

  return (
    <AdminLayout
      pageTitle="Dashboard Koperasi"
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onFilterClick={() => setShowFilterModal(true)}
    >
      <div className="space-y-6">
        {/* Greetings Section matching wireframe */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                  Panel Pengurus Koperasi
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                Selamat Datang, {currentUser?.fullName || "Admin"}!
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Pantau seluruh sirkulasi pembayaran digital kantin sekolah dan saldo kasir hari ini.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-heading px-3 py-1.5 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Koperasi Buka & Aktif
              </span>
            </div>
          </div>
        </div>

        {/* More Greetings / Quick Announcement banner */}
        <div className="rounded-2xl bg-[#D6EFFF]/60 p-4 border border-[#5CC0F7]/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-800">
            <Sparkles className="w-4 h-4 text-[#0284c7] shrink-0" />
            <span className="font-heading font-medium">
              Info Hari Ini: Rekap harian seluruh {canteenCount} kantin sekolah telah disinkronkan otomatis. Seluruh transaksi kasir aman.
            </span>
          </div>
          {todayString && (
            <span className="hidden sm:inline-block text-[11px] text-[#0284c7] font-heading font-semibold">
              {todayString}
            </span>
          )}
        </div>

        {/* 4 KPI Cards in a row matching wireframe */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading || !data?.kpis ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              {/* KPI 1 */}
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Siswa Terdaftar
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {data.kpis.totalStudents} Siswa
                </h3>
                <p className="text-[11px] text-emerald-600 font-heading font-semibold mt-1">
                  {data.kpis.totalStudents > 0 ? "Terdaftar di Sistem" : "Belum Ada Siswa"}
                </p>
              </div>

              {/* KPI 2 */}
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Saldo Siswa
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {formatRupiah(data.kpis.totalStudentBalance)}
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Tersimpan di Kas Koperasi
                </p>
              </div>

              {/* KPI 3 */}
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Transaksi
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {data.kpis.totalTransactions} Transaksi
                </h3>
                <p className="text-[11px] text-emerald-600 font-heading font-semibold mt-1">
                  Hari Ini Selesai
                </p>
              </div>

              {/* KPI 4 */}
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Nilai Transaksi
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {formatRupiah(data.kpis.totalTransactionValue)}
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Omset Kantin Hari Ini
                </p>
              </div>
            </>
          )}
        </div>

        {/* Bottom Section matching wireframe: Left: 3 Quick Action cards; Right: Grafik Aktivitas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: 3 Quick Action Cards */}
          <div className="lg:col-span-5 space-y-4">
            {/* Quick Action 1 */}
            <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-heading font-bold text-[#0284c7] uppercase tracking-wider">
                  Aksi Cepat
                </span>
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
              </div>
              <h4 className="font-heading font-bold text-base text-slate-900">
                Top Up Saldo Siswa
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Terima setoran tunai dari siswa di loket koperasi sekolah dan tambahkan saldo digital secara instan.
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href="/admin/students"
                  className="inline-flex items-center text-xs font-heading font-semibold text-[#5CC0F7] hover:text-[#48b1eb]"
                >
                  <span>Buka Tabel Siswa & Top Up</span>
                </Link>
              </div>
            </div>

            {/* Quick Action 2 - Data Per Kelas & Tagihan Kelas */}
            <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-heading font-bold text-[#0284c7] uppercase tracking-wider">
                  Aksi Cepat • Tagihan Kelas
                </span>
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <h4 className="font-heading font-bold text-base text-slate-900">
                Data Per Kelas &amp; Tagihan Koperasi
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Pantau tagihan top-up ketua kelas yang belum disetor (tenggat 1x24 jam) serta kelola status pembayaran per kelas.
              </p>

              {/* Live Unpaid Class Billing Summary */}
              {data?.unpaidSummary && data.unpaidSummary.unpaidClassesCount > 0 ? (
                <div className="mt-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-heading font-bold text-amber-800">
                      {data.unpaidSummary.unpaidClassesCount} Kelas Belum Bayar
                    </span>
                    <span className="font-heading font-bold text-amber-900">
                      {formatRupiah(data.unpaidSummary.totalUnpaidAmount)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {data.unpaidSummary.classes.slice(0, 3).map((cls) => (
                      <Link
                        key={cls.className}
                        href={`/admin/classes/${encodeURIComponent(cls.className)}`}
                        className="flex items-center justify-between text-[11px] bg-white/80 hover:bg-white px-2.5 py-1.5 rounded-xl border border-amber-200/70 transition"
                      >
                        <span className="font-heading font-semibold text-slate-800">
                          {cls.className}{" "}
                          {cls.isFrozen && (
                            <span className="text-rose-600 font-bold">(Dibekukan)</span>
                          )}
                        </span>
                        <span className="font-heading font-bold text-amber-700">
                          {formatRupiah(cls.remainingAmount)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-3 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-heading font-semibold text-emerald-700">
                  Semua tagihan kelas saat ini sudah lunas
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href="/admin/classes"
                  className="inline-flex items-center text-xs font-heading font-semibold text-[#5CC0F7] hover:text-[#48b1eb]"
                >
                  <span>Lihat Data &amp; Tagihan Per Kelas</span>
                </Link>
              </div>
            </div>

            {/* Quick Action 3 */}
            <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-heading font-bold text-[#0284c7] uppercase tracking-wider">
                  Aksi Cepat
                </span>
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <Store className="w-4 h-4" />
                </div>
              </div>
              <h4 className="font-heading font-bold text-base text-slate-900">
                Kelola Kantin &amp; Pencairan
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Pantau omset harian {canteenCount} kantin sekolah dan selesaikan pencairan dana settlement sore hari.
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href="/admin/settlement"
                  className="inline-flex items-center text-xs font-heading font-semibold text-[#5CC0F7] hover:text-[#48b1eb]"
                >
                  <span>Lihat Rekap Harian {canteenCount} Tenant</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Grafik Aktivitas */}
          <div className="lg:col-span-7 rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h4 className="font-heading font-bold text-base text-slate-900">
                    Grafik Aktivitas
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Distribusi volume transaksi pembayaran siswa per jam istirahat
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl text-xs font-heading font-semibold">
                  <button
                    onClick={() => setChartPeriod("hari-ini")}
                    className={`px-3 py-1 rounded-xl transition ${
                      chartPeriod === "hari-ini"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Hari Ini
                  </button>
                  <button
                    onClick={() => setChartPeriod("minggu-ini")}
                    className={`px-3 py-1 rounded-xl transition ${
                      chartPeriod === "minggu-ini"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Minggu Ini
                  </button>
                </div>
              </div>

              {/* Visualized Bar Chart with real database numbers */}
              {(() => {
                const activeSeries =
                  chartPeriod === "minggu-ini"
                    ? data?.chartWeek || data?.chart || []
                    : data?.chart || [];
                const filteredPoints = activeSeries.filter((point) => {
                  const hour = parseInt(point.time.split(":")[0] || "0", 10);
                  if (chartTimeSlot === "pagi") return hour <= 10;
                  if (chartTimeSlot === "siang") return hour > 10;
                  return true;
                });
                const maxAmount = Math.max(...filteredPoints.map((p) => p.amount), 1);

                return (
                  <div className="mt-6 space-y-4">
                    {filteredPoints.map((point) => {
                      const percentage =
                        point.amount > 0
                          ? Math.max(4, Math.min(100, Math.round((point.amount / maxAmount) * 100)))
                          : 0;

                      return (
                        <div key={point.time} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-heading">
                            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#5CC0F7]" />
                              {point.time} WIB
                            </span>
                            <span className="text-slate-500 font-medium">
                              {formatRupiah(point.amount)} • {point.count} Transaksi
                            </span>
                          </div>
                          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#5CC0F7] to-[#38bdf8] rounded-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {(() => {
                  const activeSeries =
                    chartPeriod === "minggu-ini"
                      ? data?.chartWeek || data?.chart || []
                      : data?.chart || [];
                  const peak = activeSeries.reduce<{ time: string; amount: number; count: number } | null>(
                    (best, curr) => {
                      if (curr.count === 0) return best;
                      if (!best || curr.amount > best.amount) return curr;
                      return best;
                    },
                    null
                  );
                  return peak
                    ? `Puncak Transaksi: Pukul ${peak.time} WIB (${peak.count} Transaksi)`
                    : "Belum ada transaksi pada periode ini";
                })()}
              </span>
              <span className="font-heading font-semibold text-[#0284c7]">
                Sinkronisasi Otomatis
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Modal */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Aktivitas Koperasi"
        description="Sesuaikan tampilan periode dan sesi jam transaksi pada grafik aktivitas"
      >
        <div className="space-y-5 py-2">
          {/* Periode Grafik */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Periode Grafik
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "hari-ini" as const, label: "Hari Ini" },
                { value: "minggu-ini" as const, label: "Minggu Ini" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setChartPeriod(opt.value)}
                  className={`px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    chartPeriod === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sesi Jam Transaksi */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Sesi Jam Istirahat
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "all" as const, label: "Semua Jam" },
                { value: "pagi" as const, label: "Istirahat I" },
                { value: "siang" as const, label: "Istirahat II" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setChartTimeSlot(opt.value)}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    chartTimeSlot === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setChartPeriod("hari-ini");
                setChartTimeSlot("all");
              }}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Reset Filter
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowFilterModal(false)}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Terapkan
            </Button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
