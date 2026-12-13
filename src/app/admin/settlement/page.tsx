"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import {
  Receipt,
  Store,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
  FileDown,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { formatRupiah } from "@/lib/utils";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { MerchantSettlement } from "@/types";

export default function SettlementPage() {
  const [settlements, setSettlements] = useState<MerchantSettlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSettlement, setSelectedSettlement] = useState<MerchantSettlement | null>(null);
  const [processLoading, setProcessLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "processing" | "settled">("all");
  const [sortBy, setSortBy] = useState<"default" | "amount-desc" | "tx-desc">("default");
  const [showSettleAllModal, setShowSettleAllModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportDone, setExportDone] = useState(false);

  const handleDownloadCsv = () => {
    const headers = ["Referensi", "Nama Kantin", "Jumlah Transaksi", "Total Penjualan", "Status"];
    const rows = settlements.map((s) => [
      s.referenceNumber,
      `"${s.canteenName}"`,
      s.transactionCount,
      s.totalAmount,
      s.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekap-settlement-kantinpay-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExportDone(true);
  };

  const fetchSettlements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settlement");
      const data = await res.json();
      let list: MerchantSettlement[] = data.settlements || [];

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        list = list.filter(
          (s) =>
            s.canteenName.toLowerCase().includes(q) ||
            s.referenceNumber.toLowerCase().includes(q)
        );
      }
      if (statusFilter !== "all") {
        list = list.filter((s) => s.status === statusFilter);
      }
      if (sortBy === "amount-desc") {
        list = [...list].sort((a, b) => b.totalAmount - a.totalAmount);
      } else if (sortBy === "tx-desc") {
        list = [...list].sort((a, b) => b.transactionCount - a.transactionCount);
      }
      setSettlements(list);
    } catch {
      console.error("Failed to load settlements");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter, sortBy]);

  useEffect(() => {
    fetchSettlements();
  }, [fetchSettlements]);

  useRealtimeSync(fetchSettlements);

  const handleOpenAction = (settlement: MerchantSettlement) => {
    setSelectedSettlement(settlement);
    setFeedback(null);
  };

  const handleUpdateStatus = async (action: "process" | "settle") => {
    if (!selectedSettlement) return;
    setProcessLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/settlement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settlementId: selectedSettlement.id,
          action,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Gagal memproses settlement");
        setProcessLoading(false);
        return;
      }

      fetchSettlements();
      setFeedback(data.message);
      setTimeout(() => {
        setSelectedSettlement(null);
      }, 1000);
    } catch {
      setFeedback("Terjadi kesalahan jaringan.");
    } finally {
      setProcessLoading(false);
    }
  };

  const handleSettleAll = async () => {
    setShowSettleAllModal(false);
    for (const s of settlements.filter((x) => x.status !== "settled")) {
      await fetch("/api/admin/settlement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settlementId: s.id, action: "settle" }),
      });
    }
    fetchSettlements();
  };

  return (
    <AdminLayout
      pageTitle="Rekap Pencairan"
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onFilterClick={() => setShowFilterModal(true)}
    >
      <div className="space-y-6">
        {/* Top Header Card: Rekap Harian Tenant matching wireframe */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                Rekonsiliasi Keuangan Koperasi
              </span>
            </div>
            <h1 className="text-2xl font-heading font-bold text-slate-900 mt-0.5">
              Rekap Harian Tenant
            </h1>
            <p className="text-xs text-slate-500">
              Pantau akumulasi penjualan harian {settlements.length} kantin sekolah dan lakukan pencairan dana (settlement) sore hari.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-heading">
            <span className="px-3 py-1.5 rounded-2xl bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40 font-semibold">
              {settlements.length} Tenant Terdaftar
            </span>
          </div>
        </div>

        {/* Tenant Cards + Status Settlement Grid (3 columns across) matching settlement.png */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-44 rounded-3xl bg-white border border-slate-200/80 p-5 space-y-3"
              >
                <div className="h-5 w-1/3 bg-slate-100 rounded-md animate-pulse" />
                <div className="h-8 w-2/3 bg-slate-100 rounded-md animate-pulse" />
                <div className="h-4 w-1/2 bg-slate-100 rounded-md animate-pulse" />
              </div>
            ))
          ) : settlements.length === 0 ? (
            <div className="col-span-full rounded-3xl bg-white border border-[#D1D1D1]/60 p-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center mx-auto">
                <Store className="w-6 h-6" />
              </div>
              <h3 className="font-heading font-bold text-sm text-slate-900">
                Belum Ada Rekap Tenant
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Tambahkan kantin di menu Data Kantin terlebih dahulu agar rekap penjualan harian otomatis muncul di halaman ini.
              </p>
            </div>
          ) : (
            settlements.map((s) => {
              const statusBadges = {
                pending: {
                  label: "Pending",
                  variant: "warning" as const,
                  icon: Clock,
                },
                processing: {
                  label: "Processing",
                  variant: "primary" as const,
                  icon: Clock,
                },
                settled: {
                  label: "Settled",
                  variant: "success" as const,
                  icon: CheckCircle2,
                },
              };

              const badge = statusBadges[s.status];
              const BadgeIcon = badge.icon;

              return (
                <div
                  key={s.id}
                  className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs hover:border-[#5CC0F7] transition flex flex-col justify-between"
                >
                  <div>
                    {/* Header card with name and status */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <h4 className="font-heading font-bold text-base text-slate-900 leading-snug">
                          {s.canteenName}
                        </h4>
                        <span className="text-[10px] font-mono text-slate-400">
                          {s.referenceNumber}
                        </span>
                      </div>
                      <Badge variant={badge.variant} size="sm">
                        <BadgeIcon className="w-3 h-3 mr-0.5" />
                        <span>{badge.label}</span>
                      </Badge>
                    </div>

                    {/* Total Amount & Transactions */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 mb-3 space-y-1">
                      <span className="text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider block">
                        {s.status === "settled"
                          ? "Total Dana Dicairkan"
                          : "Dana Belum Dicairkan"}
                      </span>
                      <h3 className="text-xl font-heading font-bold text-slate-900">
                        {formatRupiah(s.totalAmount)}
                      </h3>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {s.transactionCount}{" "}
                        {s.status === "settled"
                          ? "Transaksi Dicairkan"
                          : "Transaksi Belum Dicairkan"}
                      </p>
                    </div>
                  </div>

                  {/* Settlement Action Button matching wireframe */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1 font-heading">
                      <Calendar className="w-3 h-3" />
                      {s.settlementDate}
                    </span>

                    <div className="flex items-center gap-2">
                      {s.status === "settled" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            window.open(
                              `/api/settlement/invoice/${encodeURIComponent(s.id)}?download=1`,
                              "_blank",
                              "noopener,noreferrer"
                            )
                          }
                          className="rounded-2xl text-xs px-2.5 h-8 font-heading text-[#0284c7] border-[#5CC0F7]/50 bg-[#D6EFFF]/35 hover:bg-[#D6EFFF]/70"
                          title="Unduh Invoice PDF"
                        >
                          <FileDown className="w-3.5 h-3.5 mr-1" />
                          <span>PDF</span>
                        </Button>
                      )}
                      <Button
                        variant={s.status === "settled" ? "outline" : "primary"}
                        size="sm"
                        onClick={() => handleOpenAction(s)}
                        className="rounded-2xl text-xs px-3.5 h-8 font-heading"
                      >
                        <span>{s.status === "settled" ? "Lihat Bukti" : "Proses Cair"}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Section: Quick Action matching wireframe green box */}
        <div className="p-6 rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-[#0284c7]" />
              <span className="font-heading font-bold text-sm text-slate-900">
                Pencairan Massal Sore Hari (Settlement Koperasi)
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Selesaikan pencairan dana penjualan ke seluruh rekening {settlements.length} pedagang kantin sekaligus setelah jam sekolah berakhir.
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setExportDone(false);
                setShowExportModal(true);
              }}
              className="rounded-2xl text-xs gap-1.5 flex-1 sm:flex-none border-slate-200"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-500" />
              <span>Ekspor Rekap</span>
            </Button>

            <Button
              variant="primary"
              size="md"
              disabled={settlements.filter((x) => x.status !== "settled").length === 0}
              onClick={() => setShowSettleAllModal(true)}
              className="rounded-2xl text-xs px-6 flex-1 sm:flex-none shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              <span>Selesaikan Semua</span>
            </Button>
          </div>
        </div>
      </div>

      {/* EXPORT REKAP POPUP MODAL */}
      <Modal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        title="Ekspor Laporan Rekap Settlement"
        description="Unduh laporan harian penjualan seluruh tenant kantin dalam format Excel/CSV atau cetak PDF"
      >
        <div className="space-y-4 py-2">
          <div className="p-4 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-600 block">Total Tenant Direkap</span>
              <span className="font-heading font-bold text-slate-900 text-sm">
                {settlements.length} Kantin Sekolah
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-600 block">Total Nominal</span>
              <span className="font-heading font-bold text-[#0284c7] text-sm">
                {formatRupiah(
                  settlements.reduce((sum, s) => sum + s.totalAmount, 0)
                )}
              </span>
            </div>
          </div>

          {exportDone && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Laporan CSV berhasil diunduh ke perangkat Anda!</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setShowExportModal(false);
                window.print();
              }}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Cetak / Simpan PDF
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleDownloadCsv}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              <FileSpreadsheet className="w-4 h-4 mr-1.5" />
              Unduh Excel (.CSV)
            </Button>
          </div>
        </div>
      </Modal>

      {/* DETAIL & ACTION MODAL */}
      <Modal
        isOpen={Boolean(selectedSettlement)}
        onClose={() => setSelectedSettlement(null)}
        title="Detail Settlement Tenant"
        description="Verifikasi pembukuan dan status pencairan dana kantin"
      >
        {selectedSettlement && (
          <div className="space-y-4 py-1">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-[#D6EFFF]/50 to-white border border-[#5CC0F7]/40 space-y-1">
              <span className="text-[10px] font-mono text-slate-500">
                Ref: {selectedSettlement.referenceNumber}
              </span>
              <h4 className="font-heading font-bold text-base text-slate-900">
                {selectedSettlement.canteenName}
              </h4>
              <p className="text-xs text-slate-600">
                Periode Rekap: {selectedSettlement.settlementDate}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-slate-400 block font-heading">
                  {selectedSettlement.status === "settled"
                    ? "Total Dana Dicairkan"
                    : "Dana Belum Dicairkan"}
                </span>
                <span className="font-heading font-bold text-base text-slate-900">
                  {formatRupiah(selectedSettlement.totalAmount)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-slate-400 block font-heading">Jumlah Transaksi</span>
                <span className="font-heading font-bold text-base text-slate-900">
                  {selectedSettlement.transactionCount} Transaksi
                </span>
              </div>
            </div>

            {/* Ringkasan Per Tanggal (matches PDF invoice 1:1 — no per-student clutter) */}
            {selectedSettlement.dailyBreakdown && selectedSettlement.dailyBreakdown.length > 0 && (
              <div className="rounded-2xl border border-slate-200 overflow-hidden text-xs">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between font-heading font-bold text-slate-600">
                  <span>Ringkasan Per Tanggal</span>
                  <span>Subtotal</span>
                </div>
                <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto no-scrollbar">
                  {selectedSettlement.dailyBreakdown.map((row) => (
                    <div
                      key={row.dateLabel}
                      className="px-3.5 py-2 flex items-center justify-between bg-white"
                    >
                      <div>
                        <span className="font-heading font-semibold text-slate-800">
                          {row.dateLabel}
                        </span>
                        <span className="text-[11px] text-slate-400 ml-2">
                          ({row.count} transaksi)
                        </span>
                      </div>
                      <span className="font-heading font-bold text-slate-900">
                        {formatRupiah(row.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {feedback && (
              <div className="p-3 rounded-2xl bg-[#D6EFFF]/60 border border-[#5CC0F7]/40 text-[#0284c7] text-xs flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedSettlement(null)}
                  className="rounded-2xl h-10 text-xs whitespace-nowrap sm:px-5"
                >
                  Tutup
                </Button>

                {selectedSettlement.status === "pending" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={processLoading}
                    onClick={() => handleUpdateStatus("process")}
                    className="flex-1 rounded-2xl h-10 text-xs whitespace-nowrap"
                  >
                    Tandai Diproses
                  </Button>
                )}

                {selectedSettlement.status !== "settled" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    loading={processLoading}
                    onClick={() => handleUpdateStatus("settle")}
                    className="flex-1 rounded-2xl h-10 text-xs whitespace-nowrap"
                  >
                    Cairkan Selesai
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      window.open(
                        `/api/settlement/invoice/${encodeURIComponent(selectedSettlement.id)}?download=1`,
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                    className="flex-1 rounded-2xl h-10 text-xs whitespace-nowrap"
                  >
                    <FileDown className="w-4 h-4 mr-1.5" />
                    Unduh Invoice PDF
                  </Button>
                )}
              </div>

              {selectedSettlement.status !== "settled" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    window.open(
                      `/api/settlement/invoice/${encodeURIComponent(selectedSettlement.id)}`,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                  className="w-full rounded-2xl h-9 text-xs text-[#0284c7] border-[#5CC0F7]/50 bg-[#D6EFFF]/35 hover:bg-[#D6EFFF]/70"
                >
                  <FileDown className="w-3.5 h-3.5 mr-1.5" />
                  Pratinjau / Unduh Draft Invoice PDF
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Filter Modal */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter Rekap Pencairan"
        description="Saring daftar pencairan kantin berdasarkan status dan urutan nominal"
      >
        <div className="space-y-5 py-2">
          {/* Status Filter */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Status Pencairan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "all" as const, label: "Semua Status" },
                { value: "pending" as const, label: "Menunggu" },
                { value: "processing" as const, label: "Diproses" },
                { value: "settled" as const, label: "Selesai Cair" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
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

          {/* Sort By */}
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Urutkan Berdasarkan
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { value: "default" as const, label: "Bawaan" },
                { value: "amount-desc" as const, label: "Nominal Tertinggi" },
                { value: "tx-desc" as const, label: "Transaksi Terbanyak" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSortBy(opt.value)}
                  className={`px-3 py-2.5 rounded-2xl text-xs font-heading font-semibold border transition cursor-pointer ${
                    sortBy === opt.value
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
                setStatusFilter("all");
                setSortBy("default");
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

      {/* Settle All Confirmation Modal */}
      <Modal
        isOpen={showSettleAllModal}
        onClose={() => setShowSettleAllModal(false)}
        title="Konfirmasi Pencairan Serentak"
        description="Proses seluruh pencairan kantin yang masih menunggu"
      >
        <div className="space-y-4 py-2 text-center">
          <div className="flex items-center justify-center w-12 h-12 mx-auto rounded-2xl bg-[#D6EFFF] text-[#0284c7]">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Apakah Anda yakin ingin memproses pencairan serentak untuk seluruh kantin yang belum cair?
          </p>
          <div className="flex gap-2.5 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettleAllModal(false)}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSettleAll}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Ya, Proses Semua
            </Button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
