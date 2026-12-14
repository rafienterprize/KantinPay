"use client";

import React, { useState, useEffect, useCallback } from "react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Users,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Clock,
  FileDown,
} from "lucide-react";
import ExcelJS from "exceljs";

interface WeeklyDay {
  day: string;
  sales: number;
  transactions: number;
  growth: number;
}

interface ChartPoint {
  time: string;
  label: string;
  slot: "istirahat1" | "istirahat2" | "lainnya";
  amount: number;
  count: number;
}

interface HistoryRow {
  id: string;
  date: string;
  time: string;
  studentName: string;
  studentClass: string;
  amount: number;
  status: string;
  timeSlot: "istirahat1" | "istirahat2" | "lainnya";
}

interface MerchantSummary {
  canteenName: string;
  salesGrowthPct: number | null;
  txGrowthPct: number | null;
}

export default function MerchantAnalyticsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [periodFilter, setPeriodFilter] = useState<"perhari" | "perminggu" | "perbulan">("perhari");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [chartPeriod, setChartPeriod] = useState<"hari-ini" | "minggu-ini">("hari-ini");
  const [timeSlot, setTimeSlot] = useState<"all" | "istirahat1" | "istirahat2" | "lainnya">("all");
  const [todayString, setTodayString] = useState("");
  const [loading, setLoading] = useState(true);

  const [merchant, setMerchant] = useState<MerchantSummary | null>(null);
  const [weeklyData, setWeeklyData] = useState<WeeklyDay[]>([]);
  const [historyData, setHistoryData] = useState<HistoryRow[]>([]);
  const [chartToday, setChartToday] = useState<ChartPoint[]>([]);
  const [chartWeek, setChartWeek] = useState<ChartPoint[]>([]);

  const itemsPerPage = 10;

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch("/api/merchant/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.merchant) setMerchant(data.merchant);
      if (Array.isArray(data.weeklyData)) setWeeklyData(data.weeklyData);
      if (Array.isArray(data.transactions)) setHistoryData(data.transactions);
      if (Array.isArray(data.chartToday)) setChartToday(data.chartToday);
      if (Array.isArray(data.chartWeek)) setChartWeek(data.chartWeek);
    } catch (error) {
      console.error("Failed to load merchant analytics:", error);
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
  }, [fetchAnalytics]);

  useRealtimeSync(fetchAnalytics);

  const filteredHistory = historyData.filter((item) => {
    const matchesSearch =
      item.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.studentClass.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTimeSlot = timeSlot === "all" || item.timeSlot === timeSlot;
    return matchesSearch && matchesTimeSlot;
  });

  const activeChartSeries = chartPeriod === "minggu-ini" ? chartWeek : chartToday;
  const filteredChartData =
    timeSlot === "all"
      ? activeChartSeries
      : activeChartSeries.filter((point) => point.slot === timeSlot);
  const maxChartAmount = Math.max(...filteredChartData.map((p) => p.amount), 1);

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedHistory = filteredHistory.slice(startIndex, startIndex + itemsPerPage);

  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];

  const formatIndonesianDate = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const getWeekRange = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    const dayOfWeek = date.getDay();
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    return `Minggu ${startOfWeek.getDate()}-${endOfWeek.getDate()} ${months[startOfWeek.getMonth()]} ${startOfWeek.getFullYear()}`;
  };

  const formatMonth = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const groupedHistory: Record<string, HistoryRow[]> = {};
  paginatedHistory.forEach((item) => {
    let groupKey = "";
    if (periodFilter === "perhari") groupKey = formatIndonesianDate(item.date);
    else if (periodFilter === "perminggu") groupKey = getWeekRange(item.date);
    else groupKey = formatMonth(item.date);

    if (!groupedHistory[groupKey]) groupedHistory[groupKey] = [];
    groupedHistory[groupKey].push(item);
  });

  const weeklyTotal = weeklyData.reduce((sum, day) => sum + day.sales, 0);
  const weeklyTransactions = weeklyData.reduce((sum, day) => sum + day.transactions, 0);
  const avgDaily = weeklyData.length > 0 ? Math.round(weeklyTotal / weeklyData.length) : 0;

  const peakPoint = filteredChartData.reduce<ChartPoint | null>((best, curr) => {
    if (curr.count === 0) return best;
    if (!best || curr.amount > best.amount) return curr;
    return best;
  }, null);

  const handleExportExcel = async () => {
    if (filteredHistory.length === 0) {
      alert("Tidak ada data untuk diekspor");
      return;
    }

    const totalPenjualan = filteredHistory.reduce((sum, row) => sum + row.amount, 0);
    const exportDate = new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Rekap Penjualan");

    // Set column widths
    worksheet.columns = [
      { width: 14 },  // No (changed from 5 to 14)
      { width: 20 },  // ID Transaksi
      { width: 20 },  // Tanggal
      { width: 15 },  // Waktu
      { width: 25 },  // Nama Siswa
      { width: 15 },  // Kelas
      { width: 15 },  // Nominal
      { width: 30 },  // Sesi
      { width: 12 },  // Status
    ];

    // Row 1: Title "Rekap Laporan Penjualan"
    worksheet.mergeCells("A1:I1");
    const titleCell = worksheet.getCell("A1");
    titleCell.value = "Rekap Laporan Penjualan";
    titleCell.font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
    titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4682A9" } }; // Dark Blue
    titleCell.alignment = { horizontal: "center", vertical: "middle" };
    worksheet.getRow(1).height = 25;

    // Row 2: Subtitle "KantinPay · Kantin Name"
    worksheet.mergeCells("A2:I2");
    const subtitleCell = worksheet.getCell("A2");
    subtitleCell.value = `KantinPay  ·  ${merchant?.canteenName || "Kantin"}`;
    subtitleCell.font = { bold: true, size: 12, color: { argb: "FF4682A9" } }; // Dark Blue text
    subtitleCell.alignment = { horizontal: "center", vertical: "middle" };
    worksheet.getRow(2).height = 20;

    // Row 3: Empty
    worksheet.getRow(3).height = 10;

    // Rows 4-9: Metadata
    const metadata = [
      ["Kantin", "", merchant?.canteenName || "N/A"],
      ["Tanggal Export", "", exportDate],
      ["Filter Periode", "", periodFilter === "perhari" ? "Per Hari" : periodFilter === "perminggu" ? "Per Minggu" : "Per Bulan"],
      ["Filter Sesi", "", timeSlot === "all" ? "Semua Sesi" : timeSlot === "istirahat1" ? "Istirahat I" : timeSlot === "istirahat2" ? "Istirahat II" : "Lainnya"],
      ["Total Transaksi", "", filteredHistory.length],
      ["Total Penjualan", "", `Rp ${totalPenjualan.toLocaleString("id-ID")}`],
    ];

    metadata.forEach((row, idx) => {
      const rowNumber = 4 + idx;
      worksheet.getRow(rowNumber).values = row;
      
      // Label cell (column A)
      const labelCell = worksheet.getCell(`A${rowNumber}`);
      labelCell.font = { bold: true, size: 11 };
      labelCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF6F4EB" } }; // Cream/Beige
      labelCell.alignment = { horizontal: "left", vertical: "middle" };
      labelCell.border = {
        top: { style: "thin", color: { argb: "FF91C8E4" } }, // Light Blue border
        bottom: { style: "thin", color: { argb: "FF91C8E4" } },
        left: { style: "thin", color: { argb: "FF91C8E4" } },
        right: { style: "thin", color: { argb: "FF91C8E4" } },
      };

      // Value cell (column C)
      const valueCell = worksheet.getCell(`C${rowNumber}`);
      valueCell.font = { size: 11 };
      valueCell.alignment = { horizontal: "left", vertical: "middle" };
      valueCell.border = {
        top: { style: "thin", color: { argb: "FF91C8E4" } }, // Light Blue border
        bottom: { style: "thin", color: { argb: "FF91C8E4" } },
        left: { style: "thin", color: { argb: "FF91C8E4" } },
        right: { style: "thin", color: { argb: "FF91C8E4" } },
      };
    });

    // Row 10: Empty
    worksheet.getRow(10).height = 10;

    // Row 11: "Detail Transaksi"
    worksheet.mergeCells("A11:I11");
    const detailTitleCell = worksheet.getCell("A11");
    detailTitleCell.value = "Detail Transaksi";
    detailTitleCell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
    detailTitleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4682A9" } }; // Dark Blue
    detailTitleCell.alignment = { horizontal: "center", vertical: "middle" };
    worksheet.getRow(11).height = 20;

    // Row 12: Table Header
    const headers = ["No", "ID Transaksi", "Tanggal", "Waktu", "Nama Siswa", "Kelas", "Nominal", "Sesi", "Status"];
    worksheet.getRow(12).values = headers;
    headers.forEach((_, colIdx) => {
      const cell = worksheet.getRow(12).getCell(colIdx + 1);
      cell.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF91C8E4" } }; // Light Blue
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.border = {
        top: { style: "thin", color: { argb: "FF749BC2" } }, // Medium Blue border
        bottom: { style: "thin", color: { argb: "FF749BC2" } },
        left: { style: "thin", color: { argb: "FF749BC2" } },
        right: { style: "thin", color: { argb: "FF749BC2" } },
      };
    });
    worksheet.getRow(12).height = 18;

    // Data rows (starting from row 13)
    filteredHistory.forEach((row, index) => {
      const rowNumber = 13 + index;
      const dataRow = [
        index + 1,
        row.id,
        formatIndonesianDate(row.date),
        `${row.time} WIB`,
        row.studentName,
        row.studentClass || "-",
        `Rp ${row.amount.toLocaleString("id-ID")}`,
        row.timeSlot === "istirahat1" 
          ? "Istirahat I (09:40-10:00)" 
          : row.timeSlot === "istirahat2" 
          ? "Istirahat II (11:20-12:50)" 
          : "Lainnya",
        row.status,
      ];

      worksheet.getRow(rowNumber).values = dataRow;
      
      // Apply styling to all cells in the data row
      dataRow.forEach((_, colIdx) => {
        const cell = worksheet.getRow(rowNumber).getCell(colIdx + 1);
        cell.font = { size: 10 };
        cell.alignment = { horizontal: "left", vertical: "middle" };
        cell.border = {
          top: { style: "thin", color: { argb: "FF91C8E4" } }, // Light Blue border
          bottom: { style: "thin", color: { argb: "FF91C8E4" } },
          left: { style: "thin", color: { argb: "FF91C8E4" } },
          right: { style: "thin", color: { argb: "FF91C8E4" } },
        };
      });
    });

    // Footer row: Total
    const footerRowNumber = 13 + filteredHistory.length;
    worksheet.getRow(footerRowNumber).values = [
      "Total",
      "",
      "",
      "",
      "",
      "",
      `Rp ${totalPenjualan.toLocaleString("id-ID")}`,
      "",
      "",
    ];

    // Apply footer styling
    for (let colIdx = 0; colIdx < 9; colIdx++) {
      const cell = worksheet.getRow(footerRowNumber).getCell(colIdx + 1);
      cell.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF749BC2" } }; // Medium Blue
      cell.alignment = { horizontal: "left", vertical: "middle" };
      cell.border = {
        top: { style: "medium", color: { argb: "FF4682A9" } }, // Dark Blue border
        bottom: { style: "medium", color: { argb: "FF4682A9" } },
        left: { style: "medium", color: { argb: "FF4682A9" } },
        right: { style: "medium", color: { argb: "FF4682A9" } },
      };
    }
    worksheet.getRow(footerRowNumber).height = 20;

    // Generate and download file
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { 
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" 
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    
    const canteenName = (merchant?.canteenName || "Kantin").replace(/\s+/g, "-");
    link.download = `Rekap-Penjualan-${canteenName}-v5.xlsx`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <MerchantLayout
      searchTerm={searchQuery}
      onSearchChange={setSearchQuery}
      onFilterClick={() => setShowFilterModal(true)}
    >
      <div className="space-y-6">
        {/* Header Section */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                  Analitik Penjualan{merchant?.canteenName ? ` • ${merchant.canteenName}` : ""}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                Analitik Penjualan
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Statistik penjualan dan transaksi lengkap secara realtime
              </p>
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
          {todayString && (
            <span className="hidden sm:inline-block text-[11px] text-[#0284c7] font-heading font-semibold">
              {todayString}
            </span>
          )}
        </div>

        {/* Weekly Breakdown Section */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-heading font-bold text-slate-900">Ringkasan Mingguan</h2>
            <p className="text-xs text-slate-500 mt-0.5">Ringkasan penjualan minggu ini</p>
          </div>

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
              <div className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-semibold">
                {merchant?.salesGrowthPct !== null && merchant?.salesGrowthPct !== undefined ? (
                  <>
                    {merchant.salesGrowthPct >= 0 ? (
                      <TrendingUp className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <TrendingDown className="w-3 h-3 text-rose-600" />
                    )}
                    <span className={merchant.salesGrowthPct >= 0 ? "text-emerald-600" : "text-rose-600"}>
                      {merchant.salesGrowthPct >= 0 ? "+" : ""}
                      {merchant.salesGrowthPct}% dari minggu lalu
                    </span>
                  </>
                ) : (
                  <span>Data minggu berjalan</span>
                )}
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
              <div className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-semibold">
                {merchant?.txGrowthPct !== null && merchant?.txGrowthPct !== undefined ? (
                  <>
                    {merchant.txGrowthPct >= 0 ? (
                      <TrendingUp className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <TrendingDown className="w-3 h-3 text-rose-600" />
                    )}
                    <span className={merchant.txGrowthPct >= 0 ? "text-emerald-600" : "text-rose-600"}>
                      {merchant.txGrowthPct >= 0 ? "+" : ""}
                      {merchant.txGrowthPct}% dari minggu lalu
                    </span>
                  </>
                ) : (
                  <span>Akumulasi minggu ini</span>
                )}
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
              <div className="text-xs text-slate-500 mt-1 font-semibold">
                Per hari sekolah (Senin–Sabtu)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {weeklyData.map((day) => (
              <div
                key={day.day}
                className="p-4 rounded-2xl border border-slate-200 hover:border-[#5CC0F7] hover:shadow-sm transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-heading font-bold text-slate-900">{day.day}</span>
                  {day.growth !== 0 && (
                    <span className={`text-xs font-semibold ${day.growth > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {day.growth > 0 ? "+" : ""}
                      {day.growth}%
                    </span>
                  )}
                </div>
                <div className="text-lg font-heading font-bold text-slate-900">
                  Rp {day.sales.toLocaleString("id-ID")}
                </div>
                <div className="text-xs text-slate-500 mt-1">{day.transactions} transaksi</div>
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
                className={`px-3 py-1 rounded-xl transition cursor-pointer ${
                  chartPeriod === "hari-ini"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Hari Ini
              </button>
              <button
                onClick={() => setChartPeriod("minggu-ini")}
                className={`px-3 py-1 rounded-xl transition cursor-pointer ${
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
            {[
              { value: "all" as const, label: "Semua Sesi" },
              { value: "istirahat1" as const, label: "Istirahat I (09:40-10:00)" },
              { value: "istirahat2" as const, label: "Istirahat II (11:20-12:50)" },
              { value: "lainnya" as const, label: "Lainnya" },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setTimeSlot(opt.value);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-heading font-semibold transition cursor-pointer ${
                  timeSlot === opt.value
                    ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Bar Chart */}
          <div className="space-y-4">
            {filteredChartData.map((point) => {
              const percentage =
                point.amount > 0
                  ? Math.max(4, Math.min(100, Math.round((point.amount / maxChartAmount) * 100)))
                  : 0;

              return (
                <div key={point.time} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-heading">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#5CC0F7]" />
                      {point.label}
                    </span>
                    <span className="text-slate-500 font-medium">
                      Rp {point.amount.toLocaleString("id-ID")} • {point.count} Transaksi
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
              {peakPoint
                ? `Puncak Transaksi: ${peakPoint.label} (${peakPoint.count} Transaksi)`
                : "Belum ada transaksi pada sesi ini"}
            </span>
            <span className="font-heading font-semibold text-[#0284c7]">
              Sinkronisasi Otomatis
            </span>
          </div>
        </div>

        {/* History Table Section */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-heading font-bold text-slate-900">Riwayat Transaksi</h2>
              <p className="text-xs text-slate-500 mt-0.5">Riwayat transaksi lengkap dari database</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={handleExportExcel}
              disabled={filteredHistory.length === 0}
              className="rounded-2xl h-9 px-4 text-xs font-heading font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileDown className="w-4 h-4" />
              Export Excel
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {[
              { value: "perhari" as const, label: "Per Hari" },
              { value: "perminggu" as const, label: "Per Minggu" },
              { value: "perbulan" as const, label: "Per Bulan" },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setPeriodFilter(opt.value);
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-2xl text-xs font-heading font-semibold transition cursor-pointer ${
                  periodFilter === opt.value
                    ? "bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            {filteredHistory.length === 0 ? (
              <div className="py-12 text-center">
                <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">
                  {loading ? "Memuat riwayat transaksi..." : "Belum ada transaksi untuk sesi ini"}
                </p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">ID Transaksi</th>
                    <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Tanggal</th>
                    <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Waktu</th>
                    <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Nama Siswa</th>
                    <th className="text-left py-3 px-4 text-xs font-heading font-bold text-slate-700">Kelas</th>
                    <th className="text-right py-3 px-4 text-xs font-heading font-bold text-slate-700">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(groupedHistory).map((periodLabel) => (
                    <React.Fragment key={periodLabel}>
                      <tr className="bg-slate-50">
                        <td colSpan={6} className="py-2 px-4">
                          <span className="text-xs font-heading font-bold text-slate-700 uppercase tracking-wider">
                            {periodLabel}
                          </span>
                        </td>
                      </tr>
                      {groupedHistory[periodLabel].map((row) => (
                        <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                          <td className="py-3 px-4 text-xs font-mono text-slate-600">{row.id}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{row.date}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{row.time} WIB</td>
                          <td className="py-3 px-4 text-xs font-heading font-semibold text-slate-900">{row.studentName}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{row.studentClass}</td>
                          <td className="py-3 px-4 text-xs font-heading font-bold text-right text-emerald-600">
                            Rp {row.amount.toLocaleString("id-ID")}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {filteredHistory.length > 0 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <div className="text-xs text-slate-500">
                Menampilkan {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredHistory.length)} dari {filteredHistory.length} transaksi
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                    disabled={safePage === 1}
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
                          safePage === page
                            ? "bg-[#5CC0F7] text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                    disabled={safePage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <ChevronRight className="w-4 h-4 text-slate-600" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filter Modal */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Analitik Kantin"
        description="Sesuaikan tampilan periode grafik dan sesi jam transaksi"
      >
        <div className="space-y-5 py-2">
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

          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Sesi Jam Transaksi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { value: "all" as const, label: "Semua" },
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
                setTimeSlot("all");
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
