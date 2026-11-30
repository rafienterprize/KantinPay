"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Store, 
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
} from "lucide-react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

// Mock data for live transactions
const mockTransactions = [
  {
    id: "TRX001",
    studentName: "Ahmad Rifai",
    studentClass: "XII SIJA 1",
    amount: 15000,
    time: "10:30",
    status: "success" as const,
  },
  {
    id: "TRX002",
    studentName: "Nurul Hidayah",
    studentClass: "XII SIJA 1",
    amount: 12000,
    time: "10:28",
    status: "success" as const,
  },
  {
    id: "TRX003",
    studentName: "Dimas Pratama",
    studentClass: "XII SIJA 2",
    amount: 20000,
    time: "10:25",
    status: "pending" as const,
  },
  {
    id: "TRX004",
    studentName: "Siti Rahmawati",
    studentClass: "XII SIJA 1",
    amount: 10000,
    time: "10:20",
    status: "success" as const,
  },
  {
    id: "TRX005",
    studentName: "Bagus Setiawan",
    studentClass: "XII SIJA 2",
    amount: 18000,
    time: "10:15",
    status: "pending" as const,
  },
];

export default function MerchantDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [sortBy, setSortBy] = useState("time");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [todayString, setTodayString] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "success" | "pending">("all");
  const [dateFilter, setDateFilter] = useState<"today" | "week" | "month">("today");

  useEffect(() => {
    setTodayString(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
    
    // Fetch current user
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((res) => {
        setCurrentUser(res.user);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Failed to fetch current user:", error);
        setLoading(false);
      });
  }, []);

  // Mock merchant data
  const merchantData = {
    canteenName: "Kantin 1",
    ownerName: "Bu Nurhasanah",
    tenantCode: "KTN001",
    description: "Menyediakan makanan berat seperti nasi rames, ayam goreng, dan berbagai lauk pauk",
    dailyTotal: 345000,
    dailyCount: 28,
    weeklyTotal: 2400000,
    monthlyTotal: 9800000,
    isConnected: true,
  };

  // Filter transactions based on search, status, and date
  const filteredTransactions = mockTransactions.filter((trx) => {
    // Search filter
    const matchesSearch = 
      trx.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trx.studentClass.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trx.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Status filter
    const matchesStatus = statusFilter === "all" || trx.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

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
                  Portal Kantin • {merchantData.tenantCode}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                {merchantData.canteenName} - {merchantData.ownerName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {merchantData.description}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-heading px-3 py-1.5 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Kantin Buka & Aktif
              </span>
            </div>
          </div>
        </div>

        {/* Info Strip Banner matching admin dashboard */}
        <div className="rounded-2xl bg-[#D6EFFF]/60 p-4 border border-[#5CC0F7]/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-800">
            <Sparkles className="w-4 h-4 text-[#0284c7] shrink-0" />
            <span className="font-heading font-medium">
              Info Hari Ini: Semua transaksi pembayaran siswa dicatat otomatis dan akan direkap untuk pencairan harian.
            </span>
          </div>
          <span className="hidden sm:inline-block text-[11px] text-[#0284c7] font-heading font-semibold">
            {todayString || "Senin, 25 Januari 2026"}
          </span>
        </div>

        {/* 4 KPI Cards matching admin dashboard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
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
                    Penjualan Hari Ini
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  Rp {merchantData.dailyTotal.toLocaleString("id-ID")}
                </h3>
                <p className="text-[11px] text-emerald-600 font-heading font-semibold mt-1">
                  {merchantData.dailyCount} Transaksi
                </p>
              </div>

              {/* KPI 2 */}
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

              {/* KPI 3 */}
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
                <p className="text-[11px] text-emerald-600 font-heading font-semibold mt-1">
                  Akumulasi 7 Hari
                </p>
              </div>

              {/* KPI 4 */}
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

        {/* Today Live Transaction Section matching admin dashboard style */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-heading font-bold text-slate-900">
                Transaksi Hari Ini
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Live update pembayaran siswa</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading px-3 py-1.5 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Status Koneksi: Aktif
              </span>
            </div>
          </div>

          {/* Filter Options */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold transition ${
                statusFilter === "all"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setStatusFilter("success")}
              className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold transition ${
                statusFilter === "success"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Sukses
            </button>
            <button
              onClick={() => setStatusFilter("pending")}
              className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold transition ${
                statusFilter === "pending"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Pending
            </button>
          </div>

          {/* Sort and View Controls */}
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setSortBy(sortBy === "time" ? "amount" : "time")}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 hover:bg-slate-100 transition text-xs font-heading font-semibold text-slate-700"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Urutkan: {sortBy === "time" ? "Waktu" : "Nominal"}
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-xl transition ${
                  viewMode === "grid" 
                    ? "bg-[#5CC0F7] text-white" 
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-xl transition ${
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
          <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-3"}>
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
                      <span className="text-xs text-slate-500">{trx.time}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-600">{trx.studentClass}</span>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-heading font-semibold ${
                      trx.status === "success"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-amber-50 text-amber-700 border border-amber-200"
                    }`}>
                      {trx.status === "success" ? "Sukses" : "Pending"}
                    </span>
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
                    <div className="text-xs text-slate-500 mt-0.5">{trx.time}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {filteredTransactions.length === 0 && (
            <div className="py-12 text-center">
              <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">Tidak ada transaksi ditemukan</p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Menampilkan {filteredTransactions.length} dari {mockTransactions.length} transaksi</span>
            <Link
              href="/merchant/analytics"
              className="inline-flex items-center text-xs font-heading font-semibold text-[#5CC0F7] hover:text-[#48b1eb]"
            >
              <span>Lihat Analytic Page Lengkap</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Filter Modal */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Transaksi Kantin"
        description="Sesuaikan tampilan transaksi berdasarkan status dan periode waktu"
      >
        <div className="space-y-5 py-2">
          {/* Status Filter */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Status Transaksi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "all" as const, label: "Semua" },
                { value: "success" as const, label: "Sukses" },
                { value: "pending" as const, label: "Pending" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    statusFilter === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Filter */}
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
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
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

          {/* View Mode */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Mode Tampilan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "list" as const, label: "List View", icon: List },
                { value: "grid" as const, label: "Grid View", icon: LayoutGrid },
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
                setStatusFilter("all");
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
    </MerchantLayout>
  );
}
