"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Calendar,
  Users,
  DollarSign,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";

// Mock data for weekly breakdown
const weeklyData = [
  { day: "Senin", sales: 420000, transactions: 35, growth: 12 },
  { day: "Selasa", sales: 385000, transactions: 32, growth: -8 },
  { day: "Rabu", sales: 450000, transactions: 38, growth: 15 },
  { day: "Kamis", sales: 410000, transactions: 34, growth: 5 },
  { day: "Jumat", sales: 395000, transactions: 33, growth: -3 },
  { day: "Sabtu", sales: 320000, transactions: 27, growth: -18 },
];

// Mock data for transaction history
const historyData = [
  { id: "TRX001", date: "2024-01-15", time: "10:30", student: "Ahmad Rifai", class: "XII SIJA 1", amount: 15000, status: "Sukses" },
  { id: "TRX002", date: "2024-01-15", time: "10:28", student: "Nurul Hidayah", class: "XII SIJA 1", amount: 12000, status: "Sukses" },
  { id: "TRX003", date: "2024-01-15", time: "10:25", student: "Dimas Pratama", class: "XII SIJA 2", amount: 20000, status: "Sukses" },
  { id: "TRX004", date: "2024-01-15", time: "10:20", student: "Siti Rahmawati", class: "XII SIJA 1", amount: 10000, status: "Sukses" },
  { id: "TRX005", date: "2024-01-15", time: "10:15", student: "Bagus Setiawan", class: "XII SIJA 1", amount: 18000, status: "Sukses" },
  { id: "TRX006", date: "2024-01-14", time: "14:45", student: "Dewi Anggraini", class: "XII SIJA 2", amount: 15000, status: "Sukses" },
  { id: "TRX007", date: "2024-01-14", time: "14:40", student: "Fajar Maulana", class: "XII SIJA 2", amount: 13000, status: "Sukses" },
  { id: "TRX008", date: "2024-01-14", time: "14:35", student: "Rina Kusuma", class: "XII SIJA 1", amount: 16000, status: "Sukses" },
];

export default function MerchantAnalyticsPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("all");
  const itemsPerPage = 10;

  const filteredHistory = historyData.filter((item) =>
    item.student.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.class.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedHistory = filteredHistory.slice(startIndex, startIndex + itemsPerPage);

  // Calculate weekly summary
  const weeklyTotal = weeklyData.reduce((sum, day) => sum + day.sales, 0);
  const weeklyTransactions = weeklyData.reduce((sum, day) => sum + day.transactions, 0);
  const avgDaily = Math.round(weeklyTotal / weeklyData.length);

  return (
    <MerchantLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-xl hover:bg-white/80 transition"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div>
              <h1 className="text-2xl font-heading font-bold text-slate-900">Analytic Page</h1>
              <p className="text-sm text-slate-500 mt-0.5">Statistik penjualan dan transaksi</p>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari transaksi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5CC0F7]/20 focus:border-[#5CC0F7] bg-white"
              />
            </div>
            <button className="p-2 rounded-xl border border-slate-200 hover:bg-white transition bg-white">
              <Filter className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Weekly Breakdown Section */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div>
            <h2 className="text-lg font-heading font-bold text-slate-900">Weekly Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">Ringkasan penjualan minggu ini</p>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/50 border border-emerald-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-heading text-emerald-700">Total Minggu Ini</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-heading font-bold text-emerald-900">
                Rp {weeklyTotal.toLocaleString("id-ID")}
              </div>
              <div className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>+15% dari minggu lalu</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-heading text-blue-700">Total Transaksi</span>
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-heading font-bold text-blue-900">
                {weeklyTransactions} pembeli
              </div>
              <div className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>+8% dari minggu lalu</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/50 border border-amber-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-heading text-amber-700">Rata-rata Harian</span>
                <Calendar className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-heading font-bold text-amber-900">
                Rp {avgDaily.toLocaleString("id-ID")}
              </div>
              <div className="text-xs text-amber-600 mt-1 flex items-center gap-1">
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

        {/* History Table Section */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-heading font-bold text-slate-900">History Table</h2>
              <p className="text-xs text-slate-500 mt-0.5">Riwayat transaksi lengkap</p>
            </div>
            <div className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200">
              <span className="text-xs font-heading font-semibold text-emerald-700">Status Koneksi: Aktif</span>
            </div>
          </div>

          {/* Filter Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setFilterStatus("all")}
              className={`px-4 py-2 rounded-xl text-xs font-heading font-semibold transition ${
                filterStatus === "all"
                  ? "bg-[#5CC0F7] text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setFilterStatus("today")}
              className={`px-4 py-2 rounded-xl text-xs font-heading font-semibold transition ${
                filterStatus === "today"
                  ? "bg-[#5CC0F7] text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Hari Ini
            </button>
            <button
              onClick={() => setFilterStatus("week")}
              className={`px-4 py-2 rounded-xl text-xs font-heading font-semibold transition ${
                filterStatus === "week"
                  ? "bg-[#5CC0F7] text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Minggu Ini
            </button>
          </div>

          {/* Table */}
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
                {paginatedHistory.map((row) => (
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
    </MerchantLayout>
  );
}
