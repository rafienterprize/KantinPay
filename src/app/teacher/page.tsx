"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TeacherLayout } from "@/components/teacher/TeacherLayout";
import { formatRupiah } from "@/lib/utils";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import {
  Wallet,
  Receipt,
  Users,
  Crown,
  Store,
  Clock,
  Sparkles,
  TrendingUp,
  Lock,
  CheckCircle2,
} from "lucide-react";

interface TeacherDashboardData {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: "teacher";
    nip?: string;
    department?: string;
    isDepartmentCoordinator?: boolean;
    privacyMode?: boolean;
    whatsappNumber?: string;
    balance: number;
  };
  department: string;
  coordinator: {
    id: string;
    fullName: string;
    whatsappNumber?: string;
  } | null;
  stats: {
    myBalance: number;
    myTotalTransactions: number;
    myTotalSpending: number;
    departmentTeachersCount: number;
    totalDepartmentBalance: number;
  };
  recentTransactions: Array<{
    id: string;
    type: "payment" | "topup" | "settlement";
    amount: number;
    description: string;
    canteenName?: string;
    createdAt: string;
  }>;
}

export default function TeacherDashboardPage() {
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [todayString, setTodayString] = useState("");
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/teacher/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setData(json);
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
    fetchData();
  }, [fetchData]);

  useRealtimeSync(fetchData);

  const user = data?.user;

  const handleTogglePrivacy = async () => {
    if (!user || privacyLoading) return;
    const nextVal = !Boolean(user.privacyMode);
    setPrivacyLoading(true);
    setPrivacyNotice(null);
    try {
      const res = await fetch("/api/teacher/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ privacyMode: nextVal }),
      });
      const resData = await res.json();
      if (res.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                user: { ...prev.user, privacyMode: Boolean(resData.privacyMode) },
              }
            : prev
        );
        setPrivacyNotice(resData.message || null);
        fetchData();
      }
    } catch {
      // ignore
    } finally {
      setPrivacyLoading(false);
    }
  };

  return (
    <TeacherLayout user={user}>
      <div className="space-y-6">
        {/* Greeting Header */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                  {user?.isDepartmentCoordinator
                    ? `Portal Koordinator Guru • ${data?.department || ""}`
                    : `Portal Guru • ${data?.department || ""}`}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                Selamat Datang, {user?.fullName || "Guru"}!
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {user?.isDepartmentCoordinator
                  ? `Pantau saldo pribadi, bayar di kantin sekolah, dan kelola top-up saldo rekan ${data?.department}.`
                  : `Pantau saldo pribadi, riwayat transaksi kantin, dan daftar rekan ${data?.department}.`}
              </p>
            </div>

            {user?.isDepartmentCoordinator && (
              <span className="text-xs font-heading px-3 py-1.5 rounded-2xl bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40 flex items-center gap-1.5 font-semibold shrink-0 self-start sm:self-center">
                <Crown className="w-3.5 h-3.5" />
                Koordinator Top-Up
              </span>
            )}
          </div>
        </div>

        {/* Info Strip */}
        <div className="rounded-2xl bg-[#D6EFFF]/60 p-4 border border-[#5CC0F7]/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-800">
            <Sparkles className="w-4 h-4 text-[#0284c7] shrink-0" />
            <span className="font-heading font-medium">
              {user?.isDepartmentCoordinator
                ? `Sebagai Koordinator ${data?.department}, Anda dapat melakukan top-up saldo untuk rekan guru di kelompok Anda.`
                : data?.coordinator
                ? `Koordinator Top-Up ${data?.department}: ${data.coordinator.fullName}. Anda juga bisa top-up langsung di loket Koperasi.`
                : `Anda dapat bertransaksi di kantin sekolah lewat website ini maupun melalui WhatsApp Bot KantinPay.`}
            </span>
          </div>
          {todayString && (
            <span className="hidden sm:inline-block text-[11px] text-[#0284c7] font-heading font-semibold shrink-0">
              {todayString}
            </span>
          )}
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading || !data ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Saldo KantinPay Anda
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {formatRupiah(data.stats.myBalance)}
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Siap Digunakan
                </p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Transaksi Anda
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {data.stats.myTotalTransactions} Transaksi
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Pembayaran Kantin
                </p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Belanja Kantin
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {formatRupiah(data.stats.myTotalSpending)}
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Tercatat Otomatis
                </p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Rekan {data.department}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {data.stats.departmentTeachersCount} Guru
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Terdaftar di Kelompok Ini
                </p>
              </div>
            </>
          )}
        </div>

        {/* 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Quick Actions */}
          <div className="lg:col-span-5 space-y-4">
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
                Bayar di Kantin Sekolah
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Pilih kantin tujuan dan masukkan nominal pembayaran langsung dari saldo KantinPay Anda.
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <Link
                  href="/teacher/pay"
                  className="inline-flex items-center text-xs font-heading font-semibold text-[#5CC0F7] hover:text-[#0284c7]"
                >
                  Buka Halaman Bayar Kantin
                </Link>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-heading font-bold text-[#0284c7] uppercase tracking-wider">
                  {user?.isDepartmentCoordinator ? "Akses Koordinator" : "Kelompok Guru"}
                </span>
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  {user?.isDepartmentCoordinator ? (
                    <Crown className="w-4 h-4" />
                  ) : (
                    <Users className="w-4 h-4" />
                  )}
                </div>
              </div>
              <h4 className="font-heading font-bold text-base text-slate-900">
                {user?.isDepartmentCoordinator
                  ? `Top-Up Rekan ${data?.department || "Guru"}`
                  : `Daftar Rekan ${data?.department || "Guru"}`}
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {user?.isDepartmentCoordinator
                  ? "Terima setoran tunai dari rekan guru di jurusan Anda dan tambahkan saldo digital mereka secara instan."
                  : "Lihat daftar rekan guru dan informasi koordinator top-up di kelompok/jurusan Anda."}
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <Link
                  href="/teacher/colleagues"
                  className="inline-flex items-center text-xs font-heading font-semibold text-[#5CC0F7] hover:text-[#0284c7]"
                >
                  {user?.isDepartmentCoordinator
                    ? "Buka Daftar Guru & Top Up"
                    : "Lihat Daftar Rekan Guru"}
                </Link>
              </div>
            </div>

            {/* Mode Privasi Saldo & Transaksi Card (Matching Student Dashboard 1:1) */}
            <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-heading font-bold text-[#0284c7] uppercase tracking-wider">
                    Pengaturan Privasi
                  </span>
                  <h4 className="font-heading font-bold text-base text-slate-900 mt-0.5 flex items-center gap-2">
                    <span>Privasi Saldo &amp; Transaksi</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-heading font-bold ${
                        user?.privacyMode
                          ? "bg-[#D6EFFF] text-[#0284c7]"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {user?.privacyMode ? "ON" : "OFF"}
                    </span>
                  </h4>
                </div>

                {/* ON / OFF Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(user?.privacyMode)}
                  aria-label="Aktifkan Mode Privasi Saldo dan Transaksi"
                  disabled={privacyLoading || !user}
                  onClick={handleTogglePrivacy}
                  className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer mt-1 ${
                    user?.privacyMode ? "bg-[#5CC0F7]" : "bg-slate-300"
                  } ${privacyLoading ? "opacity-60" : ""}`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      user?.privacyMode ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {user?.privacyMode ? (
                  <>
                    <strong className="text-slate-800">Mode Privasi Aktif:</strong> Saldo Anda disembunyikan (<span className="font-heading font-bold text-slate-700">Rp ••••••</span>) dari rekan guru, dan Anda juga tidak dapat melihat saldo rekan guru lainnya.
                  </>
                ) : (
                  <>
                    Aktifkan untuk menjaga kerahasiaan nominal saldo &amp; riwayat transaksi Anda dari rekan guru. Berlaku <strong>timbal balik</strong>: jika Anda menyembunyikan milik sendiri, Anda juga tidak dapat melihat milik rekan guru.
                  </>
                )}
              </p>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-[11px] text-slate-600 leading-relaxed">
                <Lock className="w-3.5 h-3.5 text-[#0284c7] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-800">Catatan:</strong> Pengaturan privasi ini <strong className="text-slate-800">tidak berlaku bagi Koordinator Guru</strong> &amp; Admin Koperasi. Koordinator tetap dapat melihat saldo Anda untuk kebutuhan top-up kelompok.
                </span>
              </div>

              {privacyNotice && (
                <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#5CC0F7] shrink-0 mt-0.5" />
                  <span>{privacyNotice}</span>
                </p>
              )}
            </div>
          </div>

          {/* Right: Recent Transactions */}
          <div className="lg:col-span-7 rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="font-heading font-bold text-base text-slate-900">
                  Riwayat Transaksi Anda
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Catatan pembayaran kantin dan top-up saldo terbaru
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Memuat riwayat transaksi...
              </div>
            ) : (data?.recentTransactions || []).length === 0 ? (
              <div className="py-12 text-center">
                <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-500">
                  Belum ada riwayat transaksi pada akun Anda.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data!.recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-heading font-bold text-slate-900 truncate">
                        {tx.canteenName || (tx.type === "topup" ? "Top-Up Saldo" : "Pembayaran Kantin")}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {tx.description} •{" "}
                        {new Date(tx.createdAt).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        WIB
                      </p>
                    </div>
                    <span
                      className={`text-xs font-heading font-bold shrink-0 ${
                        tx.type === "topup" ? "text-emerald-600" : "text-rose-500"
                      }`}
                    >
                      {tx.type === "topup" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </TeacherLayout>
  );
}
