"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  LayoutGrid,
  List,
  Clock,
  CheckCircle2,
  Sparkles,
  Wallet,
  Receipt,
  TrendingUp,
  Users,
  Bell,
  BellOff,
  Store,
  Save,
  FileDown,
} from "lucide-react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";

interface MerchantInfo {
  id: string;
  canteenName: string;
  ownerName: string;
  tenantCode: string;
  description: string;
  status: string;
  whatsappNotifyEnabled?: boolean;
  openTime?: string;
  closeTime?: string;
  manualOverride?: "auto" | "open" | "closed";
  isOpenNow?: boolean;
  operatingReason?: string;
  dailyTotal: number;
  dailyCount: number;
  weeklyTotal: number;
  monthlyTotal: number;
}

interface MerchantTx {
  id: string;
  date: string;
  time: string;
  createdAt: string;
  studentName: string;
  studentClass: string;
  amount: number;
  status: "success" | "pending" | "failed";
}

interface MerchantSettlementItem {
  id: string;
  canteenId: string;
  canteenName: string;
  totalAmount: number;
  transactionCount: number;
  status: "pending" | "processing" | "settled";
  referenceNumber: string;
  settlementDate: string;
  settledAt?: string;
}

export default function MerchantDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [sortBy, setSortBy] = useState<"time" | "amount">("time");
  const [loading, setLoading] = useState(true);
  const [merchantData, setMerchantData] = useState<MerchantInfo | null>(null);
  const [transactions, setTransactions] = useState<MerchantTx[]>([]);
  const [settlements, setSettlements] = useState<MerchantSettlementItem[]>([]);
  const [todayString, setTodayString] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showAllInvoicesModal, setShowAllInvoicesModal] = useState(false);
  const [dateFilter, setDateFilter] = useState<"today" | "week" | "month">("today");
  const [togglingNotif, setTogglingNotif] = useState(false);
  const [openTimeInput, setOpenTimeInput] = useState("06:30");
  const [closeTimeInput, setCloseTimeInput] = useState("15:30");
  const [savingHours, setSavingHours] = useState(false);
  const [hoursFeedback, setHoursFeedback] = useState<string | null>(null);

  const handleUpdateOperatingHours = async (payload: {
    openTime?: string;
    closeTime?: string;
    manualOverride?: "auto" | "open" | "closed";
  }) => {
    if (!merchantData || savingHours) return;
    setSavingHours(true);
    setHoursFeedback(null);
    try {
      const res = await fetch("/api/merchant/operating-hours", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setMerchantData((prev) =>
          prev
            ? {
                ...prev,
                openTime: data.openTime,
                closeTime: data.closeTime,
                manualOverride: data.manualOverride,
                isOpenNow: data.isOpenNow,
                operatingReason: data.reason,
              }
            : prev
        );
        if (data.openTime) setOpenTimeInput(data.openTime);
        if (data.closeTime) setCloseTimeInput(data.closeTime);
        setHoursFeedback(data.message || "Pengaturan jam operasional disimpan.");
        setTimeout(() => setHoursFeedback(null), 3500);
      } else {
        setHoursFeedback(data.error || "Gagal menyimpan pengaturan.");
      }
    } catch {
      setHoursFeedback("Terjadi gangguan jaringan.");
    } finally {
      setSavingHours(false);
    }
  };

  const handleToggleWhatsappNotif = async () => {
    if (!merchantData || togglingNotif) return;
    const nextEnabled = merchantData.whatsappNotifyEnabled === false;
    setTogglingNotif(true);
    setMerchantData({ ...merchantData, whatsappNotifyEnabled: nextEnabled });
    try {
      const res = await fetch("/api/merchant/whatsapp-notif", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      if (!res.ok) {
        setMerchantData({ ...merchantData, whatsappNotifyEnabled: !nextEnabled });
      }
    } catch {
      setMerchantData({ ...merchantData, whatsappNotifyEnabled: !nextEnabled });
    } finally {
      setTogglingNotif(false);
    }
  };

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/merchant/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.merchant) {
        setMerchantData(data.merchant);
        if (data.merchant.openTime) setOpenTimeInput(data.merchant.openTime);
        if (data.merchant.closeTime) setCloseTimeInput(data.merchant.closeTime);
      }
      if (Array.isArray(data.transactions)) setTransactions(data.transactions);
      if (Array.isArray(data.settlements)) setSettlements(data.settlements);
    } catch (error) {
      console.error("Failed to fetch merchant dashboard:", error);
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

    fetchDashboard();
  }, [fetchDashboard]);

  useRealtimeSync(fetchDashboard);

  const nowMs = Date.now();
  const todayKeyWib = new Date(nowMs + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const filteredTransactions = transactions
    .filter((trx) => {
      const matchesSearch =
        trx.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        trx.studentClass.toLowerCase().includes(searchQuery.toLowerCase()) ||
        trx.id.toLowerCase().includes(searchQuery.toLowerCase());

      let matchesDate = true;
      if (dateFilter === "today") {
        matchesDate = trx.date === todayKeyWib;
      } else if (dateFilter === "week") {
        const d = new Date(trx.createdAt).getTime();
        matchesDate = !Number.isNaN(d) && nowMs - d <= 7 * 24 * 60 * 60 * 1000;
      } else if (dateFilter === "month") {
        const d = new Date(trx.createdAt).getTime();
        matchesDate = !Number.isNaN(d) && nowMs - d <= 31 * 24 * 60 * 60 * 1000;
      }

      return matchesSearch && matchesDate;
    })
    .sort((a, b) => {
      if (sortBy === "amount") return b.amount - a.amount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const formatShortDate = (dateStr: string) => {
    const d = new Date(dateStr + "T00:00:00");
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const periodLabel =
    dateFilter === "today"
      ? "Transaksi Hari Ini"
      : dateFilter === "week"
      ? "Transaksi Minggu Ini"
      : "Transaksi Bulan Ini";

  return (
    <MerchantLayout
      searchTerm={searchQuery}
      onSearchChange={setSearchQuery}
      onFilterClick={() => setShowFilterModal(true)}
    >
      <div className="space-y-6">
        {/* Greetings Section matching admin dashboard */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                  Portal Kantin{merchantData?.tenantCode ? ` • ${merchantData.tenantCode}` : ""}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                {merchantData
                  ? `${merchantData.canteenName} - ${merchantData.ownerName}`
                  : "Memuat Data Kantin..."}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {merchantData?.description ||
                  "Pantau seluruh transaksi pembayaran digital siswa di kantin Anda."}
              </p>
            </div>
          </div>
        </div>

        {/* Info Strip Banner */}
        <div className="rounded-2xl bg-[#D6EFFF]/60 p-4 border border-[#5CC0F7]/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-800">
            <Sparkles className="w-4 h-4 text-[#0284c7] shrink-0" />
            <span className="font-heading font-medium">
              Info Hari Ini: Semua transaksi pembayaran siswa dicatat otomatis dan akan direkap untuk pencairan harian.
            </span>
          </div>
          {todayString && (
            <span className="hidden sm:inline-block text-[11px] text-[#0284c7] font-heading font-semibold">
              {todayString}
            </span>
          )}
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading || !merchantData ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Penjualan Hari Ini
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  Rp {merchantData.dailyTotal.toLocaleString("id-ID")}
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  {merchantData.dailyCount} Transaksi
                </p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Pembeli
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {merchantData.dailyCount} Siswa
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Transaksi Hari Ini
                </p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Penjualan Minggu Ini
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  Rp {merchantData.weeklyTotal.toLocaleString("id-ID")}
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Akumulasi 7 Hari
                </p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Penjualan Bulan Ini
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  Rp {merchantData.monthlyTotal.toLocaleString("id-ID")}
                </h3>
                <p className="text-[11px] text-slate-500 font-heading mt-1">
                  Omset Bulan Berjalan
                </p>
              </div>
            </>
          )}
        </div>

        {/* 2-Column Controls: Left = Operating Hours, Right = WA Notif & Settlement PDF */}
        {merchantData && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {/* Left Card: Operating Hours & Manual Open/Close */}
            <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                      merchantData.isOpenNow !== false
                        ? "bg-[#D6EFFF] text-[#0284c7]"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-heading font-bold text-slate-900">
                      Jam Operasional Kantin
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {merchantData.operatingReason ||
                        `Buka sesuai jadwal (${merchantData.openTime || "06:30"}–${
                          merchantData.closeTime || "15:30"
                        } WIB)`}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-xs font-heading font-bold shrink-0 ${
                    merchantData.isOpenNow !== false ? "text-[#0284c7]" : "text-rose-600"
                  }`}
                >
                  {merchantData.isOpenNow !== false ? "Buka" : "Tutup"}
                </span>
              </div>

              {/* Schedule Time Inputs + Save */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-end">
                <div>
                  <label className="text-[11px] font-heading font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                    Jam Buka
                  </label>
                  <input
                    type="time"
                    value={openTimeInput}
                    onChange={(e) => setOpenTimeInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-heading font-semibold text-slate-800 focus:outline-none focus:border-[#5CC0F7] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-heading font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                    Jam Tutup
                  </label>
                  <input
                    type="time"
                    value={closeTimeInput}
                    onChange={(e) => setCloseTimeInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-heading font-semibold text-slate-800 focus:outline-none focus:border-[#5CC0F7] focus:bg-white"
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={savingHours}
                  onClick={() =>
                    handleUpdateOperatingHours({
                      openTime: openTimeInput,
                      closeTime: closeTimeInput,
                    })
                  }
                  className="col-span-2 sm:col-span-1 rounded-xl h-10 px-3 text-xs font-heading whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  Simpan
                </Button>
              </div>

              {/* 3-Button Mode Row (No nested bubble wrapper) */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <span className="text-[11px] font-heading font-semibold text-slate-500 uppercase tracking-wider block">
                  Kontrol Status Manual
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "auto", label: "Sesuai Jadwal" },
                      { key: "open", label: "Buka Manual" },
                      { key: "closed", label: "Tutup Manual" },
                    ] as const
                  ).map((opt) => {
                    const active = (merchantData.manualOverride || "auto") === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={savingHours}
                        onClick={() =>
                          handleUpdateOperatingHours({ manualOverride: opt.key })
                        }
                        className={`h-9 px-2 rounded-xl text-xs font-heading font-semibold border transition cursor-pointer disabled:opacity-60 ${
                          active
                            ? opt.key === "closed"
                              ? "bg-rose-500 text-white border-rose-500"
                              : "bg-[#5CC0F7] text-white border-[#5CC0F7]"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {hoursFeedback && (
                  <p className="text-xs text-[#0284c7] font-medium pt-1">
                    {hoursFeedback}
                  </p>
                )}
              </div>
            </div>

            {/* Right Column: 2 Separate Cards (Notif WA + Invoice Pencairan) */}
            <div className="flex flex-col gap-4">
              {/* Card 1: WhatsApp Notification Toggle */}
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                      merchantData.whatsappNotifyEnabled !== false
                        ? "bg-[#D6EFFF] text-[#0284c7]"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {merchantData.whatsappNotifyEnabled !== false ? (
                      <Bell className="w-5 h-5" />
                    ) : (
                      <BellOff className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-heading font-bold text-slate-900">
                      Notifikasi Pembayaran WhatsApp
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {merchantData.whatsappNotifyEnabled !== false
                        ? "Aktif untuk setiap pembayaran masuk"
                        : "Nonaktif — notif pencairan & keamanan tetap masuk"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleWhatsappNotif}
                  disabled={togglingNotif}
                  aria-label="Toggle Notifikasi Pembayaran WhatsApp"
                  className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    merchantData.whatsappNotifyEnabled !== false
                      ? "bg-[#5CC0F7]"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      merchantData.whatsappNotifyEnabled !== false
                        ? "translate-x-7"
                        : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Card 2: Settlement PDF Invoices (Shows only latest 1 + "Lihat Semua" modal if > 1) */}
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs space-y-3 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center shrink-0">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-heading font-bold text-slate-900">
                        Invoice Pencairan Dana
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Bukti pencairan PDF tersedia otomatis setelah dana dicairkan koperasi.
                      </p>
                    </div>
                  </div>
                  {settlements.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setShowAllInvoicesModal(true)}
                      className="text-xs font-heading font-bold text-[#0284c7] hover:underline shrink-0 cursor-pointer"
                    >
                      Lihat Semua ({settlements.length})
                    </button>
                  )}
                </div>

                {settlements.length === 0 ? (
                  <p className="text-xs text-slate-400 pt-1">
                    Belum ada rekap pencairan untuk kantin Anda.
                  </p>
                ) : (
                  <div className="pt-1">
                    {settlements.slice(0, 1).map((stl) => (
                      <div
                        key={stl.id}
                        className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/70 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-heading font-bold text-slate-900 truncate">
                            {stl.settlementDate}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {stl.transactionCount} transaksi •{" "}
                            <strong className="text-slate-800">
                              Rp {stl.totalAmount.toLocaleString("id-ID")}
                            </strong>
                          </p>
                          <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                            {stl.referenceNumber}
                          </p>
                        </div>

                        {stl.status === "settled" ? (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              window.open(
                                `/api/settlement/invoice/${encodeURIComponent(stl.id)}?download=1`,
                                "_blank",
                                "noopener,noreferrer"
                              )
                            }
                            className="rounded-xl h-8 px-3 text-xs font-heading whitespace-nowrap shrink-0"
                          >
                            <FileDown className="w-3.5 h-3.5 mr-1" />
                            Unduh PDF
                          </Button>
                        ) : (
                          <span className="text-xs font-heading font-semibold text-slate-400 shrink-0">
                            {stl.status === "processing"
                              ? "Sedang Diproses"
                              : "Menunggu Cair"}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Live Transaction Section */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-heading font-bold text-slate-900">
                {periodLabel}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pembaruan pembayaran siswa secara realtime
              </p>
            </div>
          </div>

          {/* Sort and View Controls */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSortBy(sortBy === "time" ? "amount" : "time")}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 hover:bg-slate-100 transition text-xs font-heading font-semibold text-slate-700 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Urutkan: {sortBy === "time" ? "Waktu" : "Nominal"}
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-xl transition cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[#5CC0F7] text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-xl transition cursor-pointer ${
                  viewMode === "list"
                    ? "bg-[#5CC0F7] text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Transaction List/Grid */}
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                : "space-y-3"
            }
          >
            {filteredTransactions.map((trx) => (
              <div
                key={trx.id}
                className={`p-4 rounded-2xl border border-slate-200 hover:border-[#5CC0F7]/40 hover:shadow-sm transition ${
                  viewMode === "list" ? "flex items-center justify-between" : ""
                }`}
              >
                <div className={viewMode === "list" ? "flex-1" : "space-y-2"}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-heading font-semibold text-slate-900">
                      {trx.studentName}
                    </span>
                    {viewMode === "grid" && (
                      <span className="text-xs text-slate-500">
                        {formatShortDate(trx.date)} • {trx.time} WIB
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-600">{trx.studentClass}</span>
                  </div>
                  {viewMode === "grid" && (
                    <div className="text-lg font-heading font-bold text-emerald-600">
                      Rp {trx.amount.toLocaleString("id-ID")}
                    </div>
                  )}
                </div>
                {viewMode === "list" && (
                  <div className="text-right">
                    <div className="text-sm font-heading font-bold text-emerald-600">
                      Rp {trx.amount.toLocaleString("id-ID")}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {formatShortDate(trx.date)} • {trx.time} WIB
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {!loading && filteredTransactions.length === 0 && (
            <div className="py-12 text-center">
              <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">Belum ada transaksi pada periode ini</p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Menampilkan {filteredTransactions.length} dari {transactions.length} total transaksi
            </span>
            <Link
              href="/merchant/analytics"
              className="inline-flex items-center text-xs font-heading font-semibold text-[#0284c7] hover:text-[#5CC0F7]"
            >
              <span>Lihat Analitik Lengkap</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Filter Modal */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Transaksi Kantin"
        description="Sesuaikan tampilan transaksi berdasarkan periode waktu dan mode tampilan"
      >
        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Periode Waktu
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "today" as const, label: "Hari Ini" },
                { value: "week" as const, label: "Minggu Ini" },
                { value: "month" as const, label: "Bulan Ini" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDateFilter(opt.value)}
                  className={`px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    dateFilter === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Mode Tampilan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "list" as const, label: "Daftar", icon: List },
                { value: "grid" as const, label: "Grid", icon: LayoutGrid },
              ].map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setViewMode(opt.value)}
                    className={`px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer flex items-center justify-center gap-2 ${
                      viewMode === opt.value
                        ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDateFilter("today");
                setViewMode("list");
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
      {/* All Settlement Invoices History Modal */}
      <Modal
        isOpen={showAllInvoicesModal}
        onClose={() => setShowAllInvoicesModal(false)}
        title="Riwayat Invoice Pencairan Dana"
        description="Arsip bukti pencairan dana kantin Anda dari Koperasi Sekolah"
        maxWidth="lg"
      >
        <div className="py-2 space-y-2.5 max-h-96 overflow-y-auto no-scrollbar">
          {settlements.map((stl) => (
            <div
              key={stl.id}
              className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-heading font-bold text-slate-900 truncate">
                  {stl.settlementDate}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {stl.transactionCount} transaksi •{" "}
                  <strong className="text-slate-800">
                    Rp {stl.totalAmount.toLocaleString("id-ID")}
                  </strong>
                </p>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                  {stl.referenceNumber}
                </p>
              </div>

              {stl.status === "settled" ? (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    window.open(
                      `/api/settlement/invoice/${encodeURIComponent(stl.id)}?download=1`,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                  className="rounded-xl h-8 px-3 text-xs font-heading whitespace-nowrap shrink-0"
                >
                  <FileDown className="w-3.5 h-3.5 mr-1" />
                  Unduh PDF
                </Button>
              ) : (
                <span className="text-xs font-heading font-semibold text-slate-400 shrink-0">
                  {stl.status === "processing" ? "Sedang Diproses" : "Menunggu Cair"}
                </span>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </MerchantLayout>
  );
}
