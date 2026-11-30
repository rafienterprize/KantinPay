"use client";

import React, { useState } from "react";
import Link from "next/link";
import { 
  Store, 
  Search, 
  Filter, 
  ArrowUpDown, 
  LayoutGrid, 
  List,
  Clock,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";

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
    status: "success" as const,
  },
  {
    id: "TRX004",
    studentName: "Siti Rahmawati",
    studentClass: "XII SIJA 1",
    amount: 10000,
    time: "10:20",
    status: "success" as const,
  },
];

export default function MerchantDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [sortBy, setSortBy] = useState("time");

  // Mock merchant data
  const merchantData = {
    canteenName: "Kantin 1",
    ownerName: "Bu Nurhasanah",
    tenantCode: "KTN001",
    description: "Menyediakan makanan berat seperti nasi rames, ayam goreng, dan berbagai lauk pauk",
    dailyTotal: 345000,
    dailyCount: 28,
    isConnected: true,
  };

  const filteredTransactions = mockTransactions.filter((trx) =>
    trx.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    trx.studentClass.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <MerchantLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama siswa atau kelas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5CC0F7]/20 focus:border-[#5CC0F7]"
              />
            </div>
            <button className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition">
              <Filter className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Greeting Card */}
        <div className="bg-gradient-to-br from-[#5CC0F7] to-[#38bdf8] rounded-3xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-2xl font-heading font-bold">Selamat Datang! 👋</h2>
              <p className="text-white/90 text-sm mt-1">Semoga hari ini lancar dan berkah</p>
            </div>
            <div className="text-right">
              <div className="text-xs text-white/80">Status</div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-heading font-semibold">Terhubung</span>
              </div>
            </div>
          </div>
        </div>

        {/* Canteen Info Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-xl font-heading font-bold text-slate-900">
                {merchantData.canteenName}
              </h3>
              <p className="text-sm text-slate-600 mt-1">{merchantData.ownerName}</p>
            </div>
            <div className="px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200">
              <span className="text-xs font-heading font-semibold text-slate-700">
                {merchantData.tenantCode}
              </span>
            </div>
          </div>
          
          <p className="text-sm text-slate-600 leading-relaxed">
            {merchantData.description}
          </p>
        </div>

        {/* Today Live Transaction Section */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-heading font-bold text-slate-900">
                Transaksi Hari Ini
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Live update pembayaran siswa</p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Status Koneksi</div>
              <div className="flex items-center gap-1.5 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-xs font-heading font-semibold text-emerald-700">
                  Aktif
                </span>
              </div>
            </div>
          </div>

          {/* Daily Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs text-emerald-700 font-heading mb-1">Total Penjualan</div>
              <div className="text-2xl font-heading font-bold text-emerald-900">
                Rp {merchantData.dailyTotal.toLocaleString("id-ID")}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200">
              <div className="text-xs text-blue-700 font-heading mb-1">Jumlah Transaksi</div>
              <div className="text-2xl font-heading font-bold text-blue-900">
                {merchantData.dailyCount} pembeli
              </div>
            </div>
          </div>

          {/* Filter Options */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <button className="px-4 py-2 rounded-xl bg-[#5CC0F7]/10 text-[#5CC0F7] text-xs font-heading font-semibold border border-[#5CC0F7]/20">
              Semua
            </button>
            <button className="px-4 py-2 rounded-xl bg-slate-50 text-slate-600 text-xs font-heading font-semibold hover:bg-slate-100 transition">
              Sukses
            </button>
            <button className="px-4 py-2 rounded-xl bg-slate-50 text-slate-600 text-xs font-heading font-semibold hover:bg-slate-100 transition">
              Pending
            </button>
          </div>

          {/* Sort and View Controls */}
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setSortBy(sortBy === "time" ? "amount" : "time")}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 transition text-xs font-heading font-semibold text-slate-700"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Urutkan: {sortBy === "time" ? "Waktu" : "Nominal"}
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg transition ${
                  viewMode === "grid" 
                    ? "bg-[#5CC0F7] text-white" 
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg transition ${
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
                  <div className="text-xs text-slate-600">{trx.studentClass}</div>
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
        </div>
      </div>
    </MerchantLayout>
  );
}
