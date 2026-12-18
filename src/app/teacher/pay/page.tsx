"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TeacherLayout } from "@/components/teacher/TeacherLayout";
import { Canteen, PayLaterConfig, StudentPayLaterStatus, Transaction } from "@/types";
import { formatRupiah, formatNominalInput, parseNominalInput } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, SkeletonCard } from "@/components/ui/Skeleton";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import {
  Store,
  Wallet,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Receipt,
  Clock,
  Utensils,
} from "lucide-react";

export default function TeacherPayPage() {
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("Guru");
  const [balance, setBalance] = useState(0);
  const [isBalanceFrozen, setIsBalanceFrozen] = useState(false);
  const [balanceFreezeReason, setBalanceFreezeReason] = useState<string | null>(null);
  const [payLater, setPayLater] = useState<StudentPayLaterStatus | null>(null);
  const [payLaterConfig, setPayLaterConfig] = useState<PayLaterConfig | null>(null);
  const [canteens, setCanteens] = useState<Canteen[]>([]);
  const [myTransactions, setMyTransactions] = useState<Transaction[]>([]);
  const [selectedCanteen, setSelectedCanteen] = useState<Canteen | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Insufficient Balance Choice Modal (PayLater or Top Up)
  const [shortfallModalOpen, setShortfallModalOpen] = useState(false);
  const [showTopUpGuide, setShowTopUpGuide] = useState(false);

  // Digital Receipt Modal
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [receiptBalance, setReceiptBalance] = useState<number>(0);
  const [receiptMethod, setReceiptMethod] = useState<"balance" | "paylater">("balance");
  const [receiptBalanceUsed, setReceiptBalanceUsed] = useState<number>(0);
  const [receiptPayLaterAdded, setReceiptPayLaterAdded] = useState<number>(0);

  const fetchPayData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/teacher/pay", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setFullName(data.fullName || "");
      setDepartment(data.department || "Guru");
      setBalance(data.balance || 0);
      setIsBalanceFrozen(Boolean(data.isBalanceFrozen));
      setBalanceFreezeReason(data.balanceFreezeReason || null);
      setPayLater(data.payLater || null);
      setPayLaterConfig(data.payLaterConfig || null);
      const nextCanteens: Canteen[] = data.canteens || [];
      setCanteens(nextCanteens);
      setMyTransactions(data.myTransactions || []);
      setSelectedCanteen((prev) => {
        if (prev) {
          const refreshed = nextCanteens.find((c) => c.id === prev.id);
          if (refreshed && refreshed.status === "active" && refreshed.isOpenNow !== false) {
            return refreshed;
          }
        }
        return (
          nextCanteens.find(
            (c) => c.status === "active" && c.isOpenNow !== false
          ) || null
        );
      });
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayData(false);
  }, [fetchPayData]);

  useRealtimeSync(() => {
    fetchPayData(true);
  });

  const numericAmount = Math.floor(Number(amount)) || 0;
  const isInsufficientBalance = numericAmount > balance;
  const balanceToUse = Math.max(0, Math.min(balance, numericAmount));
  const payLaterShortfall = Math.max(0, numericAmount - balanceToUse);
  const isPayLaterFrozen = Boolean(payLater?.isBalanceFrozen);
  const isFrozen = isBalanceFrozen || isPayLaterFrozen;
  const canCoverWithPayLater = Boolean(
    payLater &&
      payLater.canUsePayLater &&
      !isFrozen &&
      payLaterShortfall > 0 &&
      payLaterShortfall <= payLater.remainingLimit
  );

  const filteredCanteens = canteens
    .filter((c) => {
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.ownerName.toLowerCase().includes(q) ||
        (c.category || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const executePayment = async (method: "balance" | "paylater") => {
    if (!selectedCanteen) return;
    setSubmitting(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/teacher/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          canteenId: selectedCanteen.id,
          amount: numericAmount,
          note: note.trim() || undefined,
          method,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Gagal memproses pembayaran.");
        setShortfallModalOpen(false);
        return;
      }

      setShortfallModalOpen(false);
      setShowTopUpGuide(false);
      setReceiptTx(data.transaction || null);
      setReceiptMethod(method);
      setReceiptBalanceUsed(data.balanceUsed ?? balanceToUse);
      setReceiptPayLaterAdded(data.payLaterAmount ?? (method === "paylater" ? payLaterShortfall : 0));
      setReceiptBalance(data.remainingBalance ?? (method === "paylater" ? 0 : balance - numericAmount));
      setBalance(data.remainingBalance ?? (method === "paylater" ? 0 : balance - numericAmount));
      if (data.payLater) setPayLater(data.payLater);
      setAmount("");
      setNote("");
      fetchPayData(true);
    } catch {
      setErrorMessage("Terjadi gangguan jaringan. Silakan coba kembali.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!selectedCanteen) {
      setErrorMessage("Silakan pilih kantin tujuan terlebih dahulu.");
      return;
    }
    if (isFrozen) {
      setErrorMessage(
        balanceFreezeReason ||
          "Saldo Anda sedang dibekukan sementara. Hubungi Admin Koperasi."
      );
      return;
    }
    if (numericAmount < 1000) {
      setErrorMessage("Nominal pembayaran minimal Rp 1.000.");
      return;
    }
    if (isInsufficientBalance) {
      setShowTopUpGuide(false);
      setShortfallModalOpen(true);
      return;
    }

    await executePayment("balance");
  };

  return (
    <>
      <TeacherLayout searchTerm={searchTerm} onSearchChange={setSearchTerm}>
        <div className="space-y-6">
          {/* 1. Full-Width Header Card (Matching Student Pay Page) */}
          <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                  <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                    Pembayaran Digital Web • {department}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                  Bayar Kantin Lewat Website
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Pilih kantin tujuan, masukkan nominal jajan, dan tunjukkan bukti pembayaran digital ke penjual kantin.
                </p>
              </div>

              {/* Live Personal Balance Pill */}
              <div className="px-5 py-3 rounded-2xl bg-[#D6EFFF]/60 border border-[#5CC0F7]/40 flex items-center gap-3 shrink-0">
                <div className="w-9 h-9 rounded-xl bg-[#5CC0F7] text-white flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-heading font-semibold text-[#0284c7] uppercase block">
                    Saldo Pribadi Anda
                  </span>
                  <span className="text-lg font-heading font-bold text-slate-900">
                    {loading ? "..." : formatRupiah(balance)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Freeze Warning Banner if Teacher Balance is Frozen */}
          {isBalanceFrozen && (
            <div className="rounded-3xl p-5 bg-rose-50 border border-rose-200 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-sm text-rose-900">
                  Saldo Akun Anda Sedang Dibekukan
                </h3>
                <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                  {balanceFreezeReason ||
                    "Saldo Anda dibekukan sementara oleh sistem atau Admin Koperasi. Hubungi pengurus koperasi untuk membuka bekuan."}
                </p>
              </div>
            </div>
          )}

          {/* 2. Main 2-Column Layout: Left = Canteen Picker, Right = Payment Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Select Canteen Grid */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading font-bold text-base text-slate-900">
                    1. Pilih Kantin Tujuan ({canteens.length} Kantin)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Klik salah satu kantin sekolah di bawah ini
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              ) : filteredCanteens.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 p-10 text-center text-xs text-slate-400">
                  Kantin tidak ditemukan.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredCanteens.map((canteen) => {
                    const isSelected = selectedCanteen?.id === canteen.id;
                    const isClosed = canteen.status !== "active" || canteen.isOpenNow === false;

                    return (
                      <button
                        key={canteen.id}
                        type="button"
                        disabled={isClosed}
                        onClick={() => {
                          setSelectedCanteen(canteen);
                          setErrorMessage("");
                        }}
                        className={`text-left p-4 rounded-3xl border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isSelected
                            ? "bg-[#D6EFFF]/50 border-[#5CC0F7] shadow-sm ring-2 ring-[#5CC0F7]/30"
                            : "bg-white border-[#D1D1D1]/60 hover:border-[#5CC0F7]/70"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-[#5CC0F7] text-white"
                                : "bg-[#D6EFFF] text-[#0284c7]"
                            }`}
                          >
                            <Store className="w-5 h-5" />
                          </div>
                          <span
                            className={`text-[10px] font-heading font-semibold px-2.5 py-0.5 rounded-full ${
                              isClosed
                                ? "bg-rose-50 text-rose-600 border border-rose-200"
                                : "bg-[#D6EFFF] text-[#0284c7]"
                            }`}
                          >
                            {isClosed ? "Tutup" : "Buka"}
                          </span>
                        </div>
                        <h3 className="font-heading font-bold text-sm text-slate-900">
                          {canteen.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {canteen.ownerName}
                        </p>
                        {canteen.openTime && canteen.closeTime && (
                          <p className="text-[11px] text-slate-400 mt-1">
                            {isClosed && canteen.manualOverride === "closed"
                              ? "Tutup sementara"
                              : `Jam ${canteen.openTime}–${canteen.closeTime} WIB`}
                          </p>
                        )}
                        {canteen.category && (
                          <span className="inline-block mt-2 text-[10px] font-heading font-semibold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600">
                            {canteen.category}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Payment Form Card */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handlePay}
                className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5 lg:sticky lg:top-6"
              >
                <div>
                  <h2 className="font-heading font-bold text-base text-slate-900">
                    2. Detail Pembayaran
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transaksi diproses instan &amp; bebas biaya admin
                  </p>
                </div>

                {/* Selected Canteen Summary */}
                <div className="p-4 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#5CC0F7] text-white flex items-center justify-center shrink-0">
                    <Utensils className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-heading font-semibold text-[#0284c7] uppercase block">
                      Kantin Tujuan
                    </span>
                    <p className="font-heading font-bold text-sm text-slate-900 truncate">
                      {selectedCanteen ? selectedCanteen.name : "Belum dipilih"}
                    </p>
                    {selectedCanteen && (
                      <p className="text-[11px] text-slate-500 truncate">
                        {selectedCanteen.ownerName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Amount Input */}
                <div className="space-y-2.5">
                  <Input
                    label="Nominal Pembayaran (Rp)"
                    type="text"
                    inputMode="numeric"
                    value={formatNominalInput(amount)}
                    onChange={(e) => {
                      const digits = parseNominalInput(e.target.value);
                      if (digits && Number(digits) > 10000000) return;
                      setAmount(digits);
                      setErrorMessage("");
                    }}
                    placeholder="Contoh: 15.000"
                    disabled={submitting || isBalanceFrozen}
                  />

                  {/* Quick Nominal Pills */}
                  <div className="grid grid-cols-3 gap-2">
                    {[5000, 10000, 12000, 15000, 20000, 25000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        disabled={submitting || isBalanceFrozen}
                        onClick={() => {
                          setAmount(String(val));
                          setErrorMessage("");
                        }}
                        className={`py-2 px-2 rounded-xl text-xs font-heading font-semibold border transition cursor-pointer disabled:opacity-50 ${
                          numericAmount === val
                            ? "bg-[#D6EFFF] text-[#0284c7] border-[#5CC0F7]"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {formatRupiah(val)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Menu Note */}
                <Input
                  label="Catatan Pesanan (Opsional)"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Nasi Goreng + Es Teh"
                  disabled={submitting || isBalanceFrozen}
                />

                {/* Balance Preview */}
                {numericAmount > 0 && (
                  <div
                    className={`p-3.5 rounded-2xl border space-y-1 text-xs ${
                      isInsufficientBalance
                        ? "bg-rose-50 border-rose-200 text-rose-700"
                        : "bg-slate-50 border-slate-200 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-semibold">
                        {isInsufficientBalance
                          ? "Saldo Utama Kurang"
                          : "Sisa Saldo Setelah Bayar"}
                      </span>
                      <span className="font-heading font-bold text-sm">
                        {isInsufficientBalance
                          ? `Kurang ${formatRupiah(payLaterShortfall)}`
                          : formatRupiah(balance - numericAmount)}
                      </span>
                    </div>
                    {isInsufficientBalance && (
                      <p className="text-[11px] text-rose-600/90">
                        Klik tombol Bayar untuk memilih opsi <strong>PayLater</strong> (pakai saldo utama {formatRupiah(balanceToUse)} + sisanya {formatRupiah(payLaterShortfall)} ke PayLater) atau <strong>Top Up</strong>.
                      </p>
                    )}
                  </div>
                )}

                {/* Error Feedback */}
                {errorMessage && (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Pay Button */}
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  disabled={!selectedCanteen || numericAmount <= 0 || isFrozen}
                  className="w-full rounded-2xl"
                >
                  <span>
                    {numericAmount > 0
                      ? `Bayar ${formatRupiah(numericAmount)}`
                      : "Bayar Sekarang"}
                  </span>
                </Button>
              </form>
            </div>
          </div>

          {/* 3. Personal Transaction History (Identical to Student Pay Page) */}
          <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Riwayat Transaksi Saya
                </h3>
                <p className="text-xs text-slate-500">
                  Catatan pembayaran kantin &amp; top-up pribadi Anda
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>

            {loading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-14 w-full rounded-2xl" />
                <Skeleton className="h-14 w-full rounded-2xl" />
                <Skeleton className="h-14 w-full rounded-2xl" />
              </div>
            ) : myTransactions.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Belum ada riwayat transaksi.
              </div>
            ) : (
              <div className="space-y-2">
                {myTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-heading font-bold text-slate-900 truncate">
                        {tx.canteenName || (tx.type === "topup" ? "Top Up Saldo" : "Kantin")}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {tx.description} • {tx.referenceNumber}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-heading font-bold block ${
                          tx.type === "topup" ? "text-emerald-600" : "text-rose-500"
                        }`}
                      >
                        {tx.type === "topup" ? "+" : "-"}
                        {formatRupiah(tx.amount)}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        WIB
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </TeacherLayout>

      {/* Digital Receipt Modal */}
      <Modal
        isOpen={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        title="Bukti Pembayaran Digital"
        description="Tunjukkan bukti ini kepada penjual kantin"
        maxWidth="sm"
      >
        {receiptTx && (
          <div className="py-2 space-y-4">
            <div className="p-5 rounded-3xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/40 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                {receiptMethod === "paylater" ? "Pembayaran PayLater Berhasil" : "Pembayaran Berhasil"}
              </p>
              <p className="text-3xl font-heading font-bold text-slate-900">
                {formatRupiah(receiptTx.amount)}
              </p>
              <p className="text-xs text-slate-600">{receiptTx.canteenName}</p>
            </div>

            {receiptMethod === "paylater" && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Saldo Utama Terpakai</span>
                  <span className="font-semibold text-slate-800">
                    {formatRupiah(receiptBalanceUsed)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Masuk Tagihan PayLater</span>
                  <span className="font-heading font-bold text-[#0284c7]">
                    +{formatRupiah(receiptPayLaterAdded)}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-slate-400" />
                  Nomor Referensi
                </span>
                <span className="font-heading font-bold text-slate-900">
                  {receiptTx.referenceNumber}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Guru</span>
                <span className="font-semibold text-slate-800">
                  {fullName || "Guru"} ({department})
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Keterangan</span>
                <span className="font-semibold text-slate-800 text-right max-w-[200px] truncate">
                  {receiptTx.description}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Sisa Saldo Anda</span>
                <span className="font-heading font-bold text-[#0284c7]">
                  {formatRupiah(receiptBalance)}
                </span>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <Link href="/teacher" className="flex-1">
                <Button variant="outline" size="sm" className="w-full rounded-2xl h-10 text-xs">
                  Ke Dashboard
                </Button>
              </Link>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setReceiptTx(null)}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Selesai
              </Button>
            </div>
          </div>
        )}
      </Modal>
      {/* Insufficient Balance Choice Modal: PayLater (shortfall only) or Top Up */}
      <Modal
        isOpen={shortfallModalOpen}
        onClose={() => {
          if (!submitting) {
            setShortfallModalOpen(false);
            setShowTopUpGuide(false);
          }
        }}
        title="Saldo Utama Tidak Mencukupi"
        description="Pilih lanjutkan dengan PayLater untuk menutup kekurangan, atau lakukan Top Up saldo terlebih dahulu."
        maxWidth="md"
      >
        <div className="py-2 space-y-4">
          {/* Split Summary */}
          <div className="p-4 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/40 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total Belanja ({selectedCanteen?.name})</span>
              <span className="font-heading font-bold text-slate-900">
                {formatRupiah(numericAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Saldo Utama Terpakai</span>
              <span className="font-heading font-semibold text-slate-800">
                {formatRupiah(balanceToUse)} {balanceToUse > 0 ? "(sisa Rp 0)" : ""}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#5CC0F7]/30">
              <span className="font-heading font-bold text-[#0284c7]">
                Kekurangan via PayLater
              </span>
              <span className="font-heading font-bold text-sm text-[#0284c7]">
                +{formatRupiah(payLaterShortfall)}
              </span>
            </div>
          </div>

          {/* PayLater Eligibility Info */}
          {payLater && (
            <div
              className={`p-3.5 rounded-2xl border text-[11px] leading-relaxed space-y-1 ${
                canCoverWithPayLater
                  ? "bg-slate-50 border-slate-200 text-slate-600"
                  : "bg-rose-50 border-rose-200 text-rose-700"
              }`}
            >
              {!payLater.canUsePayLater ? (
                <p className="font-medium">{payLater.blockReason}</p>
              ) : payLaterShortfall > payLater.remainingLimit ? (
                <p className="font-medium">
                  Kekurangan {formatRupiah(payLaterShortfall)} melebihi sisa limit PayLater Anda ({formatRupiah(payLater.remainingLimit)}). Silakan Top Up terlebih dahulu.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-semibold text-slate-700">
                      Sisa Limit PayLater
                    </span>
                    <span className="font-heading font-bold text-slate-900">
                      {formatRupiah(payLater.remainingLimit)} / {formatRupiah(payLater.maxLimit)}
                    </span>
                  </div>
                  <p>
                    Batas pelunasan:{" "}
                    <strong className="text-slate-800">
                      {payLater.borrowCount === 0
                        ? `${payLaterConfig?.baseDueDays ?? 3} hari`
                        : `${payLaterConfig?.reducedDueDays ?? 2} hari`}
                    </strong>
                    . Total tagihan PayLater Anda akan menjadi{" "}
                    <strong className="text-slate-800">
                      {formatRupiah(payLater.usedAmount + payLaterShortfall)}
                    </strong>
                    .
                  </p>
                </>
              )}
            </div>
          )}

          {/* Top Up Guidance Box */}
          {showTopUpGuide && (
            <div className="p-3.5 rounded-2xl bg-[#D6EFFF]/30 border border-[#5CC0F7]/40 text-xs text-slate-700 space-y-1.5">
              <p className="font-heading font-bold text-[#0284c7]">Cara Top Up Saldo KantinPay</p>
              <p className="text-[11px] leading-relaxed">
                Serahkan uang tunai minimal <strong>{formatRupiah(payLaterShortfall)}</strong> ke{" "}
                <strong>Koordinator {department}</strong> atau langsung ke{" "}
                <strong>Loket Koperasi Sekolah</strong>. Saldo akan masuk instan ke akun Anda.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-1">
            <Button
              type="button"
              variant="primary"
              size="md"
              loading={submitting}
              disabled={!canCoverWithPayLater || submitting}
              onClick={() => executePayment("paylater")}
              className="w-full rounded-2xl h-11 text-xs"
            >
              Lanjutkan dengan PayLater (+{formatRupiah(payLaterShortfall)})
            </Button>
            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitting}
                onClick={() => setShowTopUpGuide((prev) => !prev)}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                {showTopUpGuide ? "Sembunyikan Info Top Up" : "Top Up Saldo Dulu"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitting}
                onClick={() => {
                  setShortfallModalOpen(false);
                  setShowTopUpGuide(false);
                }}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Batal
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
