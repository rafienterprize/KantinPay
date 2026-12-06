"use client";

import React, { useState } from "react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Users,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

// Mock data for weekly breakdown
const weeklyData = [
  { day: "Senin", sales: 420000, transactions: 35, growth: 12 },
  { day: "Selasa", sales: 385000, transactions: 32, growth: -8 },
  { day: "Rabu", sales: 450000, transactions: 38, growth: 15 },
  { day: "Kamis", sales: 410000, transactions: 34, growth: 5 },
  { day: "Jumat", sales: 395000, transactions: 33, growth: -3 },
  { day: "Sabtu", sales: 320000, transactions: 27, growth: -18 },
];

// Mock data for transaction history with dates
const historyData = [
  // Today - Istirahat I (09:40-10:00)
  { id: "TRX001", date: "2024-01-15", time: "09:45", student: "Ahmad Rifai", class: "XII SIJA 1", amount: 15000, status: "Sukses", timeSlot: "istirahat1" },
  { id: "TRX002", date: "2024-01-15", time: "09:50", student: "Nurul Hidayah", class: "XII SIJA 1", amount: 12000, status: "Sukses", timeSlot: "istirahat1" },
  
  // Today - Istirahat II (11:20-12:50)
  { id: "TRX003", date: "2024-01-15", time: "11:30", student: "Dimas Pratama", class: "XII SIJA 2", amount: 20000, status: "Sukses", timeSlot: "istirahat2" },
  { id: "TRX013", date: "2024-01-15", time: "12:00", student: "Andi Saputra", class: "XII SIJA 1", amount: 13000, status: "Sukses", timeSlot: "istirahat2" },
  
  // Today - Lainnya (di luar jam istirahat)
  { id: "TRX014", date: "2024-01-15", time: "08:30", student: "Budi Santoso", class: "XII SIJA 2", amount: 11000, status: "Sukses", timeSlot: "lainnya" },
  { id: "TRX015", date: "2024-01-15", time: "13:15", student: "Citra Dewi", class: "XII SIJA 1", amount: 14000, status: "Sukses", timeSlot: "lainnya" },
  
  // Yesterday - Istirahat I
  { id: "TRX004", date: "2024-01-14", time: "09:50", student: "Siti Rahmawati", class: "XII SIJA 1", amount: 10000, status: "Sukses", timeSlot: "istirahat1" },
  
  // Yesterday - Istirahat II
  { id: "TRX005", date: "2024-01-14", time: "11:45", student: "Bagus Setiawan", class: "XII SIJA 1", amount: 18000, status: "Sukses", timeSlot: "istirahat2" },
  
  // Yesterday - Lainnya
  { id: "TRX016", date: "2024-01-14", time: "14:30", student: "Eko Prasetyo", class: "XII SIJA 2", amount: 16000, status: "Sukses", timeSlot: "lainnya" },
  
  // This week
  { id: "TRX006", date: "2024-01-13", time: "09:55", student: "Dewi Anggraini", class: "XII SIJA 2", amount: 15000, status: "Sukses", timeSlot: "istirahat1" },
  { id: "TRX007", date: "2024-01-12", time: "12:10", student: "Fajar Maulana", class: "XII SIJA 2", amount: 13000, status: "Sukses", timeSlot: "istirahat2" },
  { id: "TRX008", date: "2024-01-11", time: "09:40", student: "Rina Kusuma", class: "XII SIJA 1", amount: 16000, status: "Sukses", timeSlot: "istirahat1" },
  
  // Last week
  { id: "TRX009", date: "2024-01-08", time: "11:50", student: "Andi Wijaya", class: "XII SIJA 1", amount: 14000, status: "Sukses", timeSlot: "istirahat2" },
  { id: "TRX010", date: "2024-01-07", time: "09:48", student: "Lisa Permata", class: "XII SIJA 2", amount: 17000, status: "Sukses", timeSlot: "istirahat1" },
  
  // This month (older)
  { id: "TRX011", date: "2024-01-05", time: "11:35", student: "Rudi Hartono", class: "XII SIJA 1", amount: 12000, status: "Sukses", timeSlot: "istirahat2" },
  { id: "TRX012", date: "2024-01-03", time: "09:52", student: "Maya Sari", class: "XII SIJA 2", amount: 19000, status: "Sukses", timeSlot: "istirahat1" },
];

// Mock data for chart
const chartData = [
  { time: "09:40", label: "09:40 WIB", amount: 85000, count: 7, slot: "istirahat1" },
  { time: "09:45", label: "09:45 WIB", amount: 120000, count: 10, slot: "istirahat1" },
  { time: "09:50", label: "09:50 WIB", amount: 95000, count: 8, slot: "istirahat1" },
  { time: "09:55", label: "09:55 WIB", amount: 78000, count: 6, slot: "istirahat1" },
  { time: "11:20", label: "11:20 WIB", amount: 150000, count: 12, slot: "istirahat2" },
  { time: "11:40", label: "11:40 WIB", amount: 180000, count: 15, slot: "istirahat2" },
  { time: "12:00", label: "12:00 WIB", amount: 200000, count: 18, slot: "istirahat2" },
  { time: "12:30", label: "12:30 WIB", amount: 165000, count: 14, slot: "istirahat2" },
  { time: "08:30", label: "08:30 WIB", amount: 45000, count: 4, slot: "lainnya" },
  { time: "13:00", label: "13:00 WIB", amount: 60000, count: 5, slot: "lainnya" },
  { time: "14:30", label: "14:30 WIB", amount: 55000, count: 5, slot: "lainnya" },
];

export default function MerchantAnalyticsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [periodFilter, setPeriodFilter] = useState<"perhari" | "perminggu" | "perbulan">("perhari");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [chartPeriod, setChartPeriod] = useState<"hari-ini" | "minggu-ini">("hari-ini");
  const [timeSlot, setTimeSlot] = useState<"istirahat1" | "istirahat2" | "lainnya">("istirahat1");
  const itemsPerPage = 10;

  const filteredHistory = historyData.filter((item) => {
    // Search filter
    const matchesSearch =
      item.student.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.class.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Time slot filter
    let matchesTimeSlot = true;
    if (timeSlot === "istirahat1") {
      matchesTimeSlot = item.timeSlot === "istirahat1";
    } else if (timeSlot === "istirahat2") {
      matchesTimeSlot = item.timeSlot === "istirahat2";
    } else if (timeSlot === "lainnya") {
      matchesTimeSlot = item.timeSlot === "lainnya";
    }
    
    return matchesSearch && matchesTimeSlot;
  });

  // Filter chart data based on time slot
  const filteredChartData = chartData.filter((point) => {
    if (timeSlot === "istirahat1") return point.slot === "istirahat1";
    if (timeSlot === "istirahat2") return point.slot === "istirahat2";
    if (timeSlot === "lainnya") return point.slot === "lainnya";
    return true;
  });

  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedHistory = filteredHistory.slice(startIndex, startIndex + itemsPerPage);

  // Helper function to format date in Indonesian
  const formatIndonesianDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  // Helper function to get week range
  const getWeekRange = (dateStr: string) => {
    const date = new Date(dateStr);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1)); // Monday
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Sunday
    
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    
    return `Minggu ${startOfWeek.getDate()}-${endOfWeek.getDate()} ${months[startOfWeek.getMonth()]} ${startOfWeek.getFullYear()}`;
  };

  // Helper function to format month
  const formatMonth = (dateStr: string) => {
    const date = new Date(dateStr);
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  // Group transactions by period
  const groupedHistory: { [key: string]: typeof historyData } = {};
  paginatedHistory.forEach((item) => {
    let groupKey = "";
    
    if (periodFilter === "perhari") {
      // Group by exact date: "15 Januari 2024"
      groupKey = formatIndonesianDate(item.date);
    } else if (periodFilter === "perminggu") {
      // Group by week range: "Minggu 8-14 Januari 2024"
      groupKey = getWeekRange(item.date);
    } else if (periodFilter === "perbulan") {
      // Group by month: "Januari 2024"
      groupKey = formatMonth(item.date);
    }
    
    if (!groupedHistory[groupKey]) {
      groupedHistory[groupKey] = [];
    }
    groupedHistory[groupKey].push(item);
  });

  // Calculate weekly summary
  const weeklyTotal = weeklyData.reduce((sum, day) => sum + day.sales, 0);
  const weeklyTransactions = weeklyData.reduce((sum, day) => sum + day.transactions, 0);
  const avgDaily = Math.round(weeklyTotal / weeklyData.length);

  const todayString = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <MerchantLayout
      searchTerm={searchQuery}
      onSearchChange={setSearchQuery}
      onFilterClick={() => setShowFilterModal(true)}
    >
      <div className="space-y-6">
        {/* Header Section matching admin dashboard */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                  Analytic Page • Kantin 1
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                Analytic Page
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Statistik penjualan dan transaksi lengkap
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-heading px-3 py-1.5 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Status Koneksi: Aktif
              </span>
            </div>
          </div>
        </div>

        {/* Info Strip Banner */}
        <div className="rounded-2xl bg-[#D6EFFF]/60 p-4 border border-[#5CC0F7]/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-800">
            <Sparkles className="w-4 h-4 text-[#0284c7] shrink-0" />
            <span className="font-heading font-medium">
              Info Hari Ini: Rekap harian seluruh transaksi diperbarui otomatis setiap sinkronisasi kasir.
            </span>
          </div>
          <span className="hidden sm:inline-block text-[11px] text-[#0284c7] font-heading font-semibold">
            {todayString}
          </span>
        </div>

        {/* Weekly Breakdown Section matching admin dashboard style */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-heading font-bold text-slate-900">Weekly Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">Ringkasan penjualan minggu ini</p>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-3xl p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-heading font-medium text-slate-500">Total Minggu Ini</span>
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-heading font-bold text-slate-900">
                Rp {weeklyTotal.toLocaleString("id-ID")}
              </div>
              <div className="text-xs text-emerald-600 mt-1 flex items-center gap-1 font-semibold">
                <TrendingUp className="w-3 h-3" />
                <span>+15% dari minggu lalu</span>
              </div>
            </div>

            <div className="rounded-3xl p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-heading font-medium text-slate-500">Total Transaksi</span>
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-heading font-bold text-slate-900">
                {weeklyTransactions} pembeli
              </div>
              <div className="text-xs text-emerald-600 mt-1 flex items-center gap-1 font-semibold">
                <TrendingUp className="w-3 h-3" />
                <span>+8% dari minggu lalu</span>
              </div>
            </div>

            <div className="rounded-3xl p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-heading font-medium text-slate-500">Rata-rata Harian</span>
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-heading font-bold text-slate-900">
                Rp {avgDaily.toLocaleString("id-ID")}
              </div>
              <div className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-semibold">
                <TrendingDown className="w-3 h-3" />
                <span>-2% dari minggu lalu</span>
              </div>
            </div>
          </div>

          {/* Daily Breakdown Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {weeklyData.map((day) => (
              <div
                key={day.day}
                className="p-4 rounded-2xl border border-slate-200 hover:border-[#5CC0F7] hover:shadow-sm transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-heading font-bold text-slate-900">{day.day}</span>
                  <span className={`text-xs font-semibold ${day.growth >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {day.growth >= 0 ? "+" : ""}{day.growth}%
                  </span>
                </div>
                <div className="text-lg font-heading font-bold text-slate-900">
                  Rp {day.sales.toLocaleString("id-ID")}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {day.transactions} transaksi
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Grafik Aktivitas Section */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-heading font-bold text-slate-900">Grafik Aktivitas</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribusi volume transaksi per jam istirahat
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

          {/* Time Slot Filter */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
            <span className="text-xs font-heading font-semibold text-slate-600 mr-1">Sesi:</span>
            <button
              onClick={() => setTimeSlot("istirahat1")}
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-semibold transition ${
                timeSlot === "istirahat1"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Istirahat I (09:40-10:00)
            </button>
            <button
              onClick={() => setTimeSlot("istirahat2")}
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-semibold transition ${
                timeSlot === "istirahat2"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Istirahat II (11:20-12:50)
            </button>
            <button
              onClick={() => setTimeSlot("lainnya")}
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-semibold transition ${
                timeSlot === "lainnya"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Lainnya
            </button>
          </div>

          {/* Bar Chart */}
          <div className="space-y-4">
            {filteredChartData.map((point) => {
              const multiplier = chartPeriod === "minggu-ini" ? 5 : 1;
              const displayAmount = point.amount * multiplier;
              const displayCount = point.count * multiplier;
              const maxAmount = 200000 * multiplier;
              const percentage = Math.min(100, Math.round((displayAmount / maxAmount) * 100));

              return (
                <div key={point.time} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-heading">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#5CC0F7]" />
                      {point.label}
                    </span>
                    <span className="text-slate-500 font-medium">
                      Rp {displayAmount.toLocaleString("id-ID")} • {displayCount} Transaksi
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

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Puncak Transaksi: Istirahat I (09:40-10:00) & Istirahat II (11:20-12:50)
            </span>
            <span className="font-heading font-semibold text-[#0284c7]">
              Sinkronisasi Otomatis
            </span>
          </div>
        </div>

        {/* History Table Section matching admin dashboard style */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-heading font-bold text-slate-900">History Table</h2>
              <p className="text-xs text-slate-500 mt-0.5">Riwayat transaksi lengkap</p>
            </div>
          </div>

          {/* Filter Buttons - Per Hari, Per Minggu, Per Bulan */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setPeriodFilter("perhari");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold transition ${
                periodFilter === "perhari"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Per Hari
            </button>
            <button
              onClick={() => {
                setPeriodFilter("perminggu");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold transition ${
                periodFilter === "perminggu"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Per Minggu
            </button>
            <button
              onClick={() => {
                setPeriodFilter("perbulan");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold transition ${
                periodFilter === "perbulan"
                  ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Per Bulan
            </button>
          </div>

          {/* Table with Grouped Rows */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">ID Transaksi</th>
                  <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Tanggal</th>
                  <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Waktu</th>
                  <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Nama Siswa</th>
                  <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Kelas</th>
                  <th className="text-right py-3 px-4 text-xs font-heading font-bold text-slate-700">Nominal</th>
                  <th className="text-center py-3 px-4 text-xs font-heading font-bold text-slate-700">Status</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(groupedHistory).map((periodLabel) => (
                  <React.Fragment key={periodLabel}>
                    {/* Period Header Row */}
                    <tr className="bg-slate-50">
                      <td colSpan={7} className="py-2 px-4">
                        <span className="text-xs font-heading font-bold text-slate-700 uppercase tracking-wider">
                          {periodLabel}
                        </span>
                      </td>
                    </tr>
                    {/* Transaction Rows in this period */}
                    {groupedHistory[periodLabel].map((row) => (
                      <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                        <td className="py-3 px-4 text-xs font-mono text-slate-600">{row.id}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{row.date}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{row.time}</td>
                        <td className="py-3 px-4 text-xs font-heading font-semibold text-slate-900">{row.student}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{row.class}</td>
                        <td className="py-3 px-4 text-xs font-heading font-bold text-right text-emerald-600">
                          Rp {row.amount.toLocaleString("id-ID")}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-heading font-semibold border border-emerald-200">
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <div className="text-xs text-slate-500">
              Menampilkan {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredHistory.length)} dari {filteredHistory.length} transaksi
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="w-4 h-4 text-slate-600" />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-heading font-semibold transition ${
                      currentPage === page
                        ? "bg-[#5CC0F7] text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Modal matching admin dashboard */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Analytics Kantin"
        description="Sesuaikan tampilan periode grafik dan sesi jam transaksi"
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

          {/* Sesi Jam Istirahat */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Sesi Jam Transaksi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "istirahat1" as const, label: "Istirahat I" },
                { value: "istirahat2" as const, label: "Istirahat II" },
                { value: "lainnya" as const, label: "Lainnya" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTimeSlot(opt.value)}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    timeSlot === opt.value
                      ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-1 px-1">
              Istirahat I: 09:40-10:00 • Istirahat II: 11:20-12:50 • Lainnya: Selain jam istirahat
            </p>
          </div>

          {/* Filter Riwayat - Updated to Per Hari/Per Minggu/Per Bulan */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Filter Riwayat Transaksi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "perhari" as const, label: "Per Hari" },
                { value: "perminggu" as const, label: "Per Minggu" },
                { value: "perbulan" as const, label: "Per Bulan" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setPeriodFilter(opt.value);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    periodFilter === opt.value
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
                setTimeSlot("istirahat1");
                setPeriodFilter("perhari");
                setCurrentPage(1);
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
