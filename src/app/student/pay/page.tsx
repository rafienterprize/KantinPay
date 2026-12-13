"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { StudentLayout, StudentLayoutUser } from "@/components/student/StudentLayout";
import {
  Store,
  Wallet,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Receipt,
  Clock,
  CreditCard,
  Utensils,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { Canteen, Transaction, ClassBilling, StudentPayLaterStatus, PayLaterConfig } from "@/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, SkeletonCard } from "@/components/ui/Skeleton";

export default function StudentPayPage() {
  const [user, setUser] = useState<StudentLayoutUser | null>(null);
  const [balance, setBalance] = useState(0);
  const [canteens, setCanteens] = useState<Canteen[]>([]);
  const [myTransactions, setMyTransactions] = useState<Transaction[]>([]);
  const [billing, setBilling] = useState<ClassBilling | null>(null);
  const [payLater, setPayLater] = useState<StudentPayLaterStatus | null>(null);
  const [payLaterConfig, setPayLaterConfig] = useState<PayLaterConfig | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"balance" | "paylater">("balance");
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "sales" | "transactions">("name");
  const [statusFilter, setStatusFilter] = useState<"all" | "active">("all");

  // Payment form state
  const [selectedCanteen, setSelectedCanteen] = useState<Canteen | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Digital Receipt Modal
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [receiptBalance, setReceiptBalance] = useState<number>(0);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const userRes = await fetch("/api/auth/me", { cache: "no-store" });
      if (userRes.status === 401) {
        const errData = await userRes.json().catch(() => ({}));
        if (errData?.accountDeleted) {
          window.dispatchEvent(new Event("kantinpay:account-deleted"));
          setLoading(false);
          return;
        }
        window.location.href = "/login";
        return;
      }

      if (userRes.ok) {
        const userData = await userRes.json();
        setUser(userData.user);

        if (userData.user?.role === "student") {
          const payRes = await fetch("/api/student/pay", { cache: "no-store" });
          if (payRes.ok) {
            const payData = await payRes.json();
            setBalance(payData.balance || 0);
            setCanteens(payData.canteens || []);
            setMyTransactions(payData.myTransactions || []);
            setBilling(payData.billing || null);
            setPayLater(payData.payLater || null);
            setPayLaterConfig(payData.payLaterConfig || null);
            if (!selectedCanteen && payData.canteens?.length > 0) {
              const firstActive =
                payData.canteens.find(
                  (c: Canteen) => c.status === "active" && c.isOpenNow !== false
                ) || null;
              setSelectedCanteen(firstActive);
            }
          }
        }
      }
    } catch (error) {
      console.error("Failed to fetch payment page data:", error);
    } finally {
      setLoading(false);
    }
  };

  const numericAmount = Math.floor(Number(amount)) || 0;
  const isPayLaterMode = paymentMethod === "paylater";
  const isInsufficient = isPayLaterMode
    ? numericAmount > (payLater?.remainingLimit ?? 0)
    : numericAmount > balance;
  const isClassFrozen = Boolean(billing?.isFrozen);
  const isPayLaterFrozen = Boolean(payLater?.isBalanceFrozen);
  const isFrozen = isClassFrozen || isPayLaterFrozen;
  const payLaterBlocked = isPayLaterMode && Boolean(payLater && !payLater.canUsePayLater);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!selectedCanteen) {
      setErrorMessage("Silakan pilih kantin tujuan terlebih dahulu.");
      return;
    }
    if (numericAmount <= 0) {
      setErrorMessage("Masukkan nominal pembayaran yang valid.");
      return;
    }
    if (isClassFrozen) {
      setErrorMessage(
        "Saldo kelas sedang dibekukan karena tagihan ketua kelas melewati batas 1x24 jam."
      );
      return;
    }
    if (isPayLaterFrozen) {
      setErrorMessage(
        "Saldo Anda sedang dibekukan karena limit PayLater mentok / melewati jatuh tempo. Lunasi tagihan PayLater di Koperasi terlebih dahulu."
      );
      return;
    }
    if (payLaterBlocked) {
      setErrorMessage(payLater?.blockReason || "PayLater sedang tidak tersedia.");
      return;
    }
    if (isInsufficient) {
      setErrorMessage(
        isPayLaterMode
          ? `Nominal melebihi sisa limit PayLater Anda (${formatRupiah(payLater?.remainingLimit ?? 0)}).`
          : "Saldo Anda tidak mencukupi untuk transaksi ini."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/student/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          canteenId: selectedCanteen.id,
          amount: numericAmount,
          note: note.trim() || undefined,
          paymentMethod,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || "Gagal memproses pembayaran.");
        setSubmitting(false);
        return;
      }

      setReceiptTx(data.transaction);
      setReceiptBalance(data.remainingBalance ?? balance);
      if (!isPayLaterMode) {
        setBalance(data.remainingBalance ?? balance - numericAmount);
      }
      if (data.payLater) {
        setPayLater(data.payLater);
      }
      setAmount("");
      setNote("");
      fetchData();
    } catch {
      setErrorMessage("Terjadi gangguan jaringan. Silakan coba kembali.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCanteens = canteens
    .filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.category || "").toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;
      if (statusFilter === "active" && c.status !== "active") {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "sales") return (b.dailyTotal || 0) - (a.dailyTotal || 0);
      if (sortBy === "transactions") return (b.dailyCount || 0) - (a.dailyCount || 0);
      return a.name.localeCompare(b.name);
    });

  // Role guard
  if (!loading && user && user.role !== "student") {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 border border-[#D1D1D1]/60 shadow-sm text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center mx-auto">
            <CreditCard className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-heading font-bold text-slate-900">
            Khusus Akun Siswa
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Silakan login menggunakan akun Siswa untuk melakukan pembayaran kantin melalui website.
          </p>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/login";
            }}
            className="w-full px-4 py-2.5 rounded-2xl bg-[#5CC0F7] hover:bg-[#48b1eb] text-white font-heading font-semibold text-xs transition cursor-pointer"
          >
            Login sebagai Siswa
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <StudentLayout
        pageTitle="Bayar Kantin"
        user={user ? { ...user, balance } : null}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onFilterClick={() => setFilterModalOpen(true)}
      >
        <div className="space-y-6">
          {/* 1. Header Card (Matching Admin & Student Dashboard) */}
          <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                  <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                    Pembayaran Digital Web • {user?.className || "..."}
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

          {/* Freeze Warning Banner 1: Class Billing Overdue > 24h (Ketua Kelas Top-Up) */}
          {isClassFrozen && (
            <div className="rounded-3xl p-5 bg-rose-50 border border-rose-200 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-sm text-rose-900">
                  Pembayaran Kelas Dibekukan (Lewat Tenggat 1x24 Jam)
                </h3>
                <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                  Saldo kelas {user?.className} tidak dapat digunakan sementara karena tagihan top-up Ketua Kelas sebesar{" "}
                  <strong>{formatRupiah(billing?.remainingAmount || 0)}</strong> telah melewati batas 1x24 jam. Pembayaran akan aktif otomatis setelah disetor ke Koperasi Sekolah.
                </p>
              </div>
            </div>
          )}

          {/* Freeze Warning Banner 2: Personal PayLater Freeze (ONLY this student's account) */}
          {isPayLaterFrozen && payLater && (
            <div className="rounded-3xl p-5 bg-rose-50 border border-rose-200 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-sm text-rose-900">
                  {payLater.isOverdue
                    ? "Saldo Akun Anda Dibekukan (PayLater Lewat Jatuh Tempo)"
                    : "Saldo Akun Anda Dibekukan (Limit PayLater Tercapai)"}
                </h3>
                <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                  Saldo akun Anda dibekukan sementara karena tagihan PayLater sebesar{" "}
                  <strong>{formatRupiah(payLater.usedAmount)}</strong>{" "}
                  {payLater.isOverdue
                    ? "telah melewati batas waktu pelunasan"
                    : `telah mencapai limit maksimal ${formatRupiah(payLater.maxLimit)}`}
                  . Lunasi tagihan PayLater di Koperasi Sekolah agar saldo Anda aktif kembali.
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
                className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5 lg:sticky lg:top-24"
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

                {/* Payment Method Selector: Saldo KantinPay vs PayLater */}
                <div className="space-y-2">
                  <label className="block text-xs font-heading font-bold text-slate-600 uppercase tracking-wider">
                    Metode Pembayaran
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod("balance");
                        setErrorMessage("");
                      }}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        paymentMethod === "balance"
                          ? "bg-[#D6EFFF] border-[#5CC0F7] text-[#0284c7]"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-heading font-bold text-xs block">Saldo Asli</span>
                      <span className="text-[11px] font-medium text-slate-600">
                        {formatRupiah(balance)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod("paylater");
                        setErrorMessage("");
                      }}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        paymentMethod === "paylater"
                          ? "bg-[#D6EFFF] border-[#5CC0F7] text-[#0284c7]"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-heading font-bold text-xs block">PayLater</span>
                      <span className="text-[11px] font-medium text-slate-600">
                        {payLater?.isCooldownActive
                          ? `Jeda ${payLater.cooldownRemainingDays} hari`
                          : `Limit ${formatRupiah(payLater?.remainingLimit ?? 200000)}`}
                      </span>
                    </button>
                  </div>

                  {/* PayLater Status Info Box */}
                  {isPayLaterMode && payLater && (
                    <div
                      className={`p-3.5 rounded-2xl border text-[11px] leading-relaxed space-y-1 ${
                        !payLater.canUsePayLater
                          ? "bg-rose-50 border-rose-200 text-rose-700"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      {!payLater.canUsePayLater ? (
                        <p className="font-medium">{payLater.blockReason}</p>
                      ) : (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="font-heading font-semibold text-slate-700">
                              Tagihan Aktif / Limit
                            </span>
                            <span className="font-heading font-bold text-slate-900">
                              {formatRupiah(payLater.usedAmount)} / {formatRupiah(payLater.maxLimit)}
                            </span>
                          </div>
                          <p>
                            Batas bayar:{" "}
                            <strong className="text-slate-800">
                              {payLater.borrowCount === 0
                                ? `${payLaterConfig?.baseDueDays ?? 3} hari`
                                : `${payLaterConfig?.reducedDueDays ?? 2} hari (menurun karena menambah tagihan)`}
                            </strong>
                            . Jika menyentuh limit {formatRupiah(payLater.maxLimit)}, saldo dibekukan hingga lunas &amp; jeda {payLaterConfig?.cooldownDays ?? 7} hari setelah lunas.
                          </p>
                        </>
                      )}
                    </div>
                  )}

                  {isPayLaterFrozen && (
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Saldo Dibekukan:</strong> Tagihan PayLater Anda telah mencapai limit maksimal atau melewati jatuh tempo. Lunasi tagihan di Koperasi untuk membuka kembali saldo Anda.
                      </span>
                    </div>
                  )}
                </div>

                {/* Amount Input */}
                <div className="space-y-2.5">
                  <Input
                    label="Nominal Pembayaran (Rp)"
                    type="number"
                    min={500}
                    step={500}
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setErrorMessage("");
                    }}
                    placeholder="Contoh: 12000"
                    disabled={submitting || isFrozen}
                  />

                  {/* Quick Nominal Pills */}
                  <div className="grid grid-cols-3 gap-2">
                    {[5000, 10000, 12000, 15000, 20000, 25000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        disabled={submitting || isFrozen}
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
                  placeholder="Contoh: Nasi Rames + Es Teh"
                  disabled={submitting || isFrozen}
                />

                {/* Balance / PayLater Preview */}
                {numericAmount > 0 && (
                  <div
                    className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
                      isInsufficient
                        ? "bg-rose-50 border-rose-200 text-rose-700"
                        : "bg-slate-50 border-slate-200 text-slate-700"
                    }`}
                  >
                    <span className="font-heading font-semibold">
                      {isPayLaterMode
                        ? isInsufficient
                          ? "Melebihi Sisa Limit PayLater"
                          : "Total Tagihan PayLater Nanti"
                        : isInsufficient
                        ? "Saldo Tidak Mencukupi"
                        : "Sisa Saldo Setelah Bayar"}
                    </span>
                    <span className="font-heading font-bold text-sm">
                      {isPayLaterMode
                        ? isInsufficient
                          ? `Sisa ${formatRupiah(payLater?.remainingLimit ?? 0)}`
                          : formatRupiah((payLater?.usedAmount ?? 0) + numericAmount)
                        : isInsufficient
                        ? `Kurang ${formatRupiah(numericAmount - balance)}`
                        : formatRupiah(balance - numericAmount)}
                    </span>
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
                  disabled={
                    !selectedCanteen ||
                    numericAmount <= 0 ||
                    isInsufficient ||
                    isFrozen ||
                    payLaterBlocked
                  }
                  className="w-full rounded-2xl"
                >
                  <span>
                    {numericAmount > 0
                      ? isPayLaterMode
                        ? `Bayar PayLater ${formatRupiah(numericAmount)}`
                        : `Bayar ${formatRupiah(numericAmount)}`
                      : isPayLaterMode
                      ? "Bayar dengan PayLater"
                      : "Bayar Sekarang"}
                  </span>
                </Button>
              </form>
            </div>
          </div>

          {/* 3. Personal Transaction History */}
          <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Riwayat Transaksi Saya
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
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
      </StudentLayout>

      {/* Digital Payment Receipt Modal */}
      <Modal
        isOpen={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        title="Pembayaran Berhasil!"
        description="Tunjukkan struk digital ini kepada pedagang kantin"
      >
        {receiptTx && (
          <div className="space-y-5 py-2">
            <div className="p-5 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/40 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider block">
                Nominal Dibayar
              </span>
              <h3 className="text-3xl font-heading font-bold text-slate-900">
                {formatRupiah(receiptTx.amount)}
              </h3>
              <p className="text-xs text-slate-600 font-heading">
                {receiptTx.canteenName}
              </p>
            </div>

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
                <span className="text-slate-500">Siswa</span>
                <span className="font-semibold text-slate-800">
                  {user?.fullName} ({user?.className})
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
                <span className="font-heading font-bold text-emerald-600">
                  {formatRupiah(receiptBalance)}
                </span>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <Link href="/student" className="flex-1">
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

      {/* Filter Kantin Modal */}
      <Modal
        isOpen={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title="Filter Daftar Kantin"
        description="Urutkan berdasarkan penjualan terbanyak serta saring status buka kantin"
      >
        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Urutkan Penjualan
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { value: "name" as const, label: "Nama (A-Z)" },
                { value: "sales" as const, label: "Penjualan Tertinggi" },
                { value: "transactions" as const, label: "Transaksi Terbanyak" },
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

          <div className="space-y-2">
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block">
              Status Kantin
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "all" as const, label: "Semua Kantin" },
                { value: "active" as const, label: "Sedang Buka Saja" },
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

          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSortBy("name");
                setStatusFilter("all");
              }}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Reset Filter
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setFilterModalOpen(false)}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Terapkan
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
