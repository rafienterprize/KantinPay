"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import {
  CreditCard,
  Clock,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  Minus,
  Plus,
  Users,
  Briefcase,
  Wallet,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SkeletonCard, SkeletonTable } from "@/components/ui/Skeleton";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { formatRupiah, formatNominalInput, parseNominalInput } from "@/lib/utils";
import { PayLaterConfig, StudentPayLaterStatus, PayLaterLog, User } from "@/types";

interface AdminPayLaterRow {
  student: Omit<User, "passwordHash">;
  payLater: StudentPayLaterStatus;
}

export default function AdminPayLaterPage() {
  const [items, setItems] = useState<AdminPayLaterRow[]>([]);
  const [logs, setLogs] = useState<PayLaterLog[]>([]);
  const [summary, setSummary] = useState({
    totalActiveDebt: 0,
    activeBorrowersCount: 0,
    frozenCount: 0,
    cooldownCount: 0,
  });
  const [config, setConfig] = useState<PayLaterConfig>({
    maxLimit: 200000,
    baseDueDays: 3,
    reducedDueDays: 2,
    minDueDays: 1,
    cooldownDays: 7,
  });
  const [configForm, setConfigForm] = useState({
    maxLimit: "200000",
    cooldownDays: "7",
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "frozen" | "cooldown" | "clear"
  >("all");
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Config saving
  const [savingConfig, setSavingConfig] = useState(false);
  const [clearingCooldownId, setClearingCooldownId] = useState<string | null>(null);

  const handleClearCooldown = async (studentId: string) => {
    setClearingCooldownId(studentId);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/paylater", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_cooldown", studentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Gagal menghapus masa jeda." });
      } else {
        setFeedback({ type: "success", text: data.message || "Masa jeda berhasil dihapus." });
        await fetchData();
      }
    } catch {
      setFeedback({ type: "error", text: "Terjadi gangguan jaringan." });
    } finally {
      setClearingCooldownId(null);
    }
  };
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Repay Modal
  const [repayTarget, setRepayTarget] = useState<AdminPayLaterRow | null>(null);
  const [repayAmount, setRepayAmount] = useState("");
  const [repayLoading, setRepayLoading] = useState(false);
  const [repayError, setRepayError] = useState("");

  // Per-Student Days Modal (string state so Backspace clears cleanly without leaving a stuck "0")
  const [daysTarget, setDaysTarget] = useState<AdminPayLaterRow | null>(null);
  const [studentDaysForm, setStudentDaysForm] = useState({
    baseDueDays: "3",
    reducedDueDays: "2",
    minDueDays: "1",
    activeDueDays: 3,
  });
  const [daysLoading, setDaysLoading] = useState(false);
  const [daysError, setDaysError] = useState("");

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/admin/paylater", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setLogs(data.logs || []);
        if (data.summary) setSummary(data.summary);
        if (data.config) {
          setConfig(data.config);
          setConfigForm({
            maxLimit: String(data.config.maxLimit),
            cooldownDays: String(data.config.cooldownDays),
          });
        }
      }
    } catch (error) {
      console.error("Failed to fetch PayLater data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(false);
  }, [fetchData]);

  useRealtimeSync(() => {
    fetchData(true);
  });

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const maxLimitNum = Number(configForm.maxLimit);
    const cooldownDaysNum = Number(configForm.cooldownDays);
    if (!maxLimitNum || maxLimitNum < 10000 || !cooldownDaysNum || cooldownDaysNum < 1) {
      setFeedback({
        type: "error",
        text: "Limit maksimal minimal Rp 10.000 dan jeda cooldown minimal 1 hari.",
      });
      return;
    }

    setSavingConfig(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/paylater", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_config",
          ...config,
          maxLimit: maxLimitNum,
          cooldownDays: cooldownDaysNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Gagal menyimpan aturan PayLater." });
      } else {
        setFeedback({ type: "success", text: data.message });
        fetchData();
      }
    } catch {
      setFeedback({ type: "error", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleOpenDaysModal = (row: AdminPayLaterRow) => {
    setDaysTarget(row);
    setStudentDaysForm({
      baseDueDays: String(row.payLater.customBaseDueDays ?? config.baseDueDays),
      reducedDueDays: String(row.payLater.customReducedDueDays ?? config.reducedDueDays),
      minDueDays: String(row.payLater.customMinDueDays ?? config.minDueDays),
      activeDueDays: row.payLater.currentDueDays,
    });
    setDaysError("");
  };

  const handleSaveStudentDays = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!daysTarget) return;
    const baseNum = Number(studentDaysForm.baseDueDays);
    const reducedNum = Number(studentDaysForm.reducedDueDays);
    const minNum = Number(studentDaysForm.minDueDays);
    if (!baseNum || baseNum < 1 || !reducedNum || reducedNum < 1 || !minNum || minNum < 1) {
      setDaysError("Semua kolom batas hari wajib diisi (minimal 1 hari).");
      return;
    }

    setDaysLoading(true);
    setDaysError("");
    try {
      const res = await fetch("/api/admin/paylater", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_student_days",
          studentId: daysTarget.student.id,
          baseDueDays: baseNum,
          reducedDueDays: reducedNum,
          minDueDays: minNum,
          activeDueDays:
            daysTarget.payLater.usedAmount > 0 ? studentDaysForm.activeDueDays : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDaysError(data.error || "Gagal menyimpan batas hari siswa.");
        setDaysLoading(false);
        return;
      }
      setFeedback({ type: "success", text: data.message });
      setDaysTarget(null);
      fetchData();
    } catch {
      setDaysError("Terjadi kesalahan jaringan.");
    } finally {
      setDaysLoading(false);
    }
  };

  const handleExecuteRepay = async (fullAmount?: number) => {
    if (!repayTarget) return;
    const numeric = fullAmount ?? Math.floor(Number(repayAmount));
    if (!numeric || numeric <= 0) {
      setRepayError("Masukkan nominal pembayaran yang valid.");
      return;
    }

    setRepayLoading(true);
    setRepayError("");
    try {
      const res = await fetch("/api/admin/paylater", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "repay",
          studentId: repayTarget.student.id,
          amount: numeric,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRepayError(data.error || "Gagal memproses pembayaran PayLater.");
        setRepayLoading(false);
        return;
      }

      setFeedback({ type: "success", text: data.message });
      setRepayTarget(null);
      setRepayAmount("");
      fetchData();
    } catch {
      setRepayError("Terjadi kesalahan jaringan.");
    } finally {
      setRepayLoading(false);
    }
  };

  const filteredItems = items.filter(({ student, payLater }) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      student.fullName.toLowerCase().includes(q) ||
      (student.studentId || "").toLowerCase().includes(q) ||
      (student.nip || "").toLowerCase().includes(q) ||
      (student.className || "").toLowerCase().includes(q) ||
      (student.department || "").toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (statusFilter === "active") return payLater.usedAmount > 0;
    if (statusFilter === "frozen") return payLater.isBalanceFrozen;
    if (statusFilter === "cooldown") return payLater.isCooldownActive;
    if (statusFilter === "clear") return payLater.usedAmount === 0 && !payLater.isCooldownActive;
    return true;
  });

  const teacherItems = filteredItems.filter((row) => row.student.role === "teacher");
  const studentItems = filteredItems.filter((row) => row.student.role !== "teacher");

  const renderPayLaterRow = (row: AdminPayLaterRow) => {
    const { student, payLater } = row;
    const isTeacher = student.role === "teacher";
    return (
      <div
        key={student.id}
        onClick={() => handleOpenDaysModal(row)}
        className={`px-6 py-4 grid grid-cols-12 items-center gap-2 transition cursor-pointer ${
          payLater.isBalanceFrozen
            ? "bg-rose-50/40 hover:bg-rose-50/70"
            : "hover:bg-slate-50/90"
        }`}
      >
        {/* User Identity */}
        <div className="col-span-4 min-w-0">
          <p className="font-heading font-bold text-sm text-slate-900 truncate">
            {student.fullName}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {isTeacher
              ? `${student.department || "Guru"} • NIP: ${student.nip || "-"}`
              : `${student.className || "-"} • NIS: ${student.studentId || "-"}`}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Saldo Asli: <strong className="text-slate-700">{formatRupiah(student.balance)}</strong>
          </p>
        </div>

        {/* Debt & Status */}
        <div className="col-span-3">
          <p
            className={`font-heading font-bold text-sm ${
              payLater.usedAmount > 0 ? "text-rose-600" : "text-slate-900"
            }`}
          >
            {formatRupiah(payLater.usedAmount)}
          </p>
          <p className="text-[10px] text-slate-500">
            Maks. {formatRupiah(payLater.maxLimit)}
          </p>
          {(payLater.isBalanceFrozen ||
            payLater.isCooldownActive ||
            payLater.usedAmount > 0) && (
            <span
              className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full font-heading font-bold ${
                payLater.isBalanceFrozen
                  ? "bg-rose-100 text-rose-700"
                  : payLater.isCooldownActive
                  ? "bg-slate-100 text-slate-600"
                  : "bg-[#D6EFFF] text-[#0284c7]"
              }`}
            >
              {payLater.isBalanceFrozen
                ? "Limit Mentok • Saldo Beku"
                : payLater.isCooldownActive
                ? `Cooldown ${payLater.cooldownRemainingDays} Hari`
                : "Tagihan Aktif"}
            </span>
          )}
        </div>

        {/* Due Days Info */}
        <div className="col-span-2 hidden sm:block">
          <span className="font-heading font-bold text-xs text-slate-800 block">
            {payLater.usedAmount > 0
              ? `${payLater.currentDueDays} Hari`
              : `${payLater.customBaseDueDays ?? config.baseDueDays} Hari`}
          </span>
        </div>

        {/* Actions */}
        <div
          className="col-span-5 sm:col-span-3 flex items-center justify-end gap-1.5 flex-wrap"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenDaysModal(row)}
            className="rounded-2xl px-3 h-8 text-xs"
          >
            Atur Hari
          </Button>
          {payLater.isCooldownActive && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={clearingCooldownId === row.student.id}
              onClick={() => handleClearCooldown(row.student.id)}
              className="rounded-2xl px-3 h-8 text-xs"
            >
              Hapus Jeda
            </Button>
          )}
          {payLater.usedAmount > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                setRepayTarget(row);
                setRepayAmount(String(payLater.usedAmount));
                setRepayError("");
              }}
              className="rounded-2xl px-3.5 h-8 text-xs"
            >
              Bayar
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <AdminLayout
      pageTitle="PayLater"
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onFilterClick={() => setShowFilterModal(true)}
    >
      <div className="space-y-6">
        {/* Header Card */}
        <div className="p-6 rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs">
          <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
            Manajemen Kredit &amp; Tagihan Sekolah
          </span>
          <h1 className="text-2xl font-heading font-bold text-slate-900 mt-0.5">
            Kelola PayLater
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur limit, batas hari, dan pelunasan PayLater untuk guru maupun siswa.
          </p>
        </div>

        {/* Feedback Banner */}
        {feedback && feedback.type === "error" && (
          <div className="p-4 rounded-2xl border text-xs font-heading font-semibold flex items-center justify-between gap-3 bg-rose-50 border-rose-200 text-rose-700">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[11px] underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          ) : (
            <>
              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Total Tagihan Aktif
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {formatRupiah(summary.totalActiveDebt)}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">Total PayLater belum lunas</p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Siswa Pakai PayLater
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {summary.activeBorrowersCount} Siswa
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">Memiliki tagihan berjalan</p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Saldo Dibekukan
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-rose-600">
                  {summary.frozenCount} Siswa
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">Mentok limit atau jatuh tempo</p>
              </div>

              <div className="rounded-3xl bg-white p-5 border border-[#D1D1D1]/60 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-heading font-medium text-slate-500">
                    Masa Jeda (Cooldown)
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-2xl font-heading font-bold text-slate-900">
                  {summary.cooldownCount} Siswa
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Jeda {config.cooldownDays} hari pasca lunas
                </p>
              </div>
            </>
          )}
        </div>

        {/* Admin PayLater Rules Config Card */}
        <form
          onSubmit={handleSaveConfig}
          className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-base text-slate-900">
                  Pengaturan Aturan PayLater Koperasi
                </h2>
                <p className="text-xs text-slate-500">
                  Atur limit maksimal PayLater dan masa jeda cooldown setelah pelunasan. Batas hari diatur terpisah per siswa.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 text-xs font-heading">
                <CreditCard className="w-4 h-4 text-[#0284c7]" />
                <span className="text-slate-700 font-semibold">Limit Maks:</span>
                <span className="text-[#0284c7] font-bold">{formatRupiah(config.maxLimit)}</span>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={savingConfig}
                className="rounded-2xl px-5"
              >
                Simpan Pengaturan
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Limit Maksimal PayLater (Rp)"
              type="text"
              inputMode="numeric"
              value={formatNominalInput(configForm.maxLimit)}
              onChange={(e) => {
                const digits = parseNominalInput(e.target.value);
                if (digits && Number(digits) > 10000000) return;
                setConfigForm({
                  ...configForm,
                  maxLimit: digits,
                });
              }}
              placeholder="200.000"
            />
            <Input
              label="Jeda Cooldown Setelah Lunas (Hari)"
              type="number"
              min={1}
              max={30}
              value={configForm.cooldownDays}
              onChange={(e) =>
                setConfigForm({
                  ...configForm,
                  cooldownDays: e.target.value.replace(/^0+(?=\d)/, ""),
                })
              }
              placeholder="7"
            />
          </div>
        </form>

        {/* Grouped PayLater Tables: Guru (top) & Siswa (bottom) */}
        <div className="space-y-5">
          {/* Group 1: PayLater Guru */}
          <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-sm text-slate-900">
                    PayLater Guru
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Daftar akun guru dan status tagihan PayLater
                  </p>
                </div>
              </div>
              <span className="text-xs font-heading font-semibold text-[#0284c7]">
                {teacherItems.length} Guru
              </span>
            </div>

            <div className="bg-[#D6EFFF]/50 border-b border-slate-200/80 px-6 py-3.5 grid grid-cols-12 text-xs font-heading font-bold text-slate-700 uppercase tracking-wider">
              <div className="col-span-4">Guru &amp; Jurusan</div>
              <div className="col-span-3">Tagihan / Limit</div>
              <div className="col-span-2 hidden sm:block">Batas Hari</div>
              <div className="col-span-5 sm:col-span-3 text-right">Aksi Pembayaran</div>
            </div>

            {loading ? (
              <div className="p-6">
                <SkeletonTable rows={3} />
              </div>
            ) : teacherItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Tidak ada data guru yang cocok dengan filter saat ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {teacherItems.map(renderPayLaterRow)}
              </div>
            )}
          </div>

          {/* Group 2: PayLater Siswa */}
          <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-sm text-slate-900">
                    PayLater Siswa
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Daftar akun siswa dan status tagihan PayLater
                  </p>
                </div>
              </div>
              <span className="text-xs font-heading font-semibold text-[#0284c7]">
                {studentItems.length} Siswa
              </span>
            </div>

            <div className="bg-[#D6EFFF]/50 border-b border-slate-200/80 px-6 py-3.5 grid grid-cols-12 text-xs font-heading font-bold text-slate-700 uppercase tracking-wider">
              <div className="col-span-4">Siswa &amp; Kelas</div>
              <div className="col-span-3">Tagihan / Limit</div>
              <div className="col-span-2 hidden sm:block">Batas Hari</div>
              <div className="col-span-5 sm:col-span-3 text-right">Aksi Pembayaran</div>
            </div>

            {loading ? (
              <div className="p-6">
                <SkeletonTable rows={5} />
              </div>
            ) : studentItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Tidak ada data siswa yang cocok dengan filter saat ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {studentItems.map(renderPayLaterRow)}
              </div>
            )}
          </div>
        </div>

        {/* Recent PayLater Logs */}
        {logs.length > 0 && (
          <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Riwayat Aktivitas PayLater
                </h3>
                <p className="text-xs text-slate-500">
                  Catatan pemakaian, cicilan, pelunasan, dan perubahan batas hari PayLater
                </p>
              </div>
            </div>
            <div className="space-y-2">
              {logs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-heading font-bold text-slate-900">
                      {log.studentName}{" "}
                      <span className="font-normal text-slate-500">({log.className})</span>
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    {log.amount > 0 && (
                      <span
                        className={`font-heading font-bold block ${
                          log.action === "repay" ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {log.action === "repay" ? "+" : "-"}
                        {formatRupiah(log.amount)}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">
                      Sisa: {formatRupiah(log.remainingAfter)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Repay / Partial Payment Modal */}
      <Modal
        isOpen={Boolean(repayTarget)}
        onClose={() => {
          setRepayTarget(null);
          setRepayAmount("");
          setRepayError("");
        }}
        title={`Pembayaran PayLater ${repayTarget?.student.fullName || ""}`.trim()}
        description="Input nominal cicilan (sebagian) atau lunasi penuh tagihan PayLater siswa"
        hasUnsavedChanges={Boolean(
          repayTarget &&
            repayAmount.trim() !== "" &&
            Number(repayAmount) !== repayTarget.payLater.usedAmount
        )}
      >
        {repayTarget && (
          <div className="space-y-4 py-2">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500 block">Sisa Tagihan Saat Ini</span>
                <span className="font-heading font-bold text-lg text-rose-600">
                  {formatRupiah(repayTarget.payLater.usedAmount)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block">Kelas</span>
                <span className="font-heading font-bold text-slate-800">
                  {repayTarget.student.className}
                </span>
              </div>
            </div>

            {repayError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {repayError}
              </div>
            )}

            <Input
              label="Nominal Pembayaran Diterima (Rp)"
              type="text"
              inputMode="numeric"
              value={formatNominalInput(repayAmount)}
              onChange={(e) => {
                const digits = parseNominalInput(e.target.value);
                if (digits && Number(digits) > repayTarget.payLater.usedAmount) return;
                setRepayAmount(digits);
                setRepayError("");
              }}
              placeholder="Contoh: 100.000"
            />

            {/* Quick Partial Presets */}
            <div className="grid grid-cols-3 gap-2">
              {[50000, 100000, repayTarget.payLater.usedAmount].map((val, idx) => (
                <button
                  key={`${val}-${idx}`}
                  type="button"
                  onClick={() => setRepayAmount(String(Math.min(val, repayTarget.payLater.usedAmount)))}
                  className="py-2 px-2 rounded-xl text-xs font-heading font-semibold bg-slate-50 hover:bg-[#D6EFFF] text-slate-700 hover:text-[#0284c7] border border-slate-200 transition cursor-pointer"
                >
                  {idx === 2 ? "Lunasi Semua" : formatRupiah(Math.min(val, repayTarget.payLater.usedAmount))}
                </button>
              ))}
            </div>

            {repayAmount && Number(repayAmount) > 0 && (
              <div className="p-3 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30 flex items-center justify-between text-xs">
                <span className="text-slate-600">Sisa Tagihan Setelah Dibayar</span>
                <span className="font-heading font-bold text-slate-900">
                  {formatRupiah(
                    Math.max(0, repayTarget.payLater.usedAmount - Number(repayAmount))
                  )}
                </span>
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Saat tagihan mencapai <strong>Rp 0 (Lunas)</strong>, saldo asli siswa otomatis aktif kembali dan fitur PayLater masuk masa jeda <strong>{config.cooldownDays} hari</strong>.
            </p>

            <div className="flex gap-2.5 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRepayTarget(null)}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={repayLoading}
                onClick={() => handleExecuteRepay()}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Simpan Pembayaran
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Per-Student Due Days Pop-up Modal */}
      <Modal
        isOpen={Boolean(daysTarget)}
        onClose={() => {
          setDaysTarget(null);
          setDaysError("");
        }}
        title={`Atur Batas Hari ${daysTarget?.student.fullName || ""}`.trim()}
        description="Sesuaikan batas hari pembayaran PayLater khusus untuk siswa ini"
        hasUnsavedChanges={Boolean(
          daysTarget &&
            (studentDaysForm.baseDueDays !==
              String(daysTarget.payLater.customBaseDueDays ?? config.baseDueDays) ||
              studentDaysForm.reducedDueDays !==
                String(daysTarget.payLater.customReducedDueDays ?? config.reducedDueDays) ||
              studentDaysForm.minDueDays !==
                String(daysTarget.payLater.customMinDueDays ?? config.minDueDays) ||
              (daysTarget.payLater.usedAmount > 0 &&
                studentDaysForm.activeDueDays !== daysTarget.payLater.currentDueDays))
        )}
      >
        {daysTarget && (
          <form onSubmit={handleSaveStudentDays} className="space-y-4 py-2">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500 block">Siswa</span>
                <span className="font-heading font-bold text-slate-900">
                  {daysTarget.student.fullName} ({daysTarget.student.className})
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block">Tagihan Aktif</span>
                <span className="font-heading font-bold text-slate-900">
                  {formatRupiah(daysTarget.payLater.usedAmount)}
                </span>
              </div>
            </div>

            {daysError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {daysError}
              </div>
            )}

            <Input
              label="Batas Hari Awal (Hari)"
              type="number"
              min={1}
              max={30}
              value={studentDaysForm.baseDueDays}
              onChange={(e) =>
                setStudentDaysForm({
                  ...studentDaysForm,
                  baseDueDays: e.target.value.replace(/^0+(?=\d)/, ""),
                })
              }
              placeholder="3"
            />

            <Input
              label="Penurunan Hari Saat Nambah Tagihan (Hari)"
              type="number"
              min={1}
              max={30}
              value={studentDaysForm.reducedDueDays}
              onChange={(e) =>
                setStudentDaysForm({
                  ...studentDaysForm,
                  reducedDueDays: e.target.value.replace(/^0+(?=\d)/, ""),
                })
              }
              placeholder="2"
            />

            <Input
              label="Batas Hari Minimal (Hari)"
              type="number"
              min={1}
              max={30}
              value={studentDaysForm.minDueDays}
              onChange={(e) =>
                setStudentDaysForm({
                  ...studentDaysForm,
                  minDueDays: e.target.value.replace(/^0+(?=\d)/, ""),
                })
              }
              placeholder="1"
            />

            {daysTarget.payLater.usedAmount > 0 && (
              <div className="p-3.5 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30 space-y-2">
                <span className="text-xs font-heading font-bold text-slate-800 block">
                  Batas Hari Tagihan Sedang Berjalan
                </span>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setStudentDaysForm((prev) => ({
                        ...prev,
                        activeDueDays: Math.max(1, prev.activeDueDays - 1),
                      }))
                    }
                    className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4 text-slate-700" />
                  </button>
                  <span className="font-heading font-bold text-base text-[#0284c7]">
                    {studentDaysForm.activeDueDays} Hari
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setStudentDaysForm((prev) => ({
                        ...prev,
                        activeDueDays: Math.min(30, prev.activeDueDays + 1),
                      }))
                    }
                    className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-slate-700" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-2.5 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDaysTarget(null)}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={daysLoading}
                className="flex-1 rounded-2xl h-10 text-xs"
              >
                Simpan Batas Hari
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Filter Modal */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filter PayLater"
        description="Saring daftar siswa berdasarkan status tagihan PayLater"
      >
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-2">
            {[
              { value: "all" as const, label: "Semua Siswa" },
              { value: "active" as const, label: "Tagihan Aktif" },
              { value: "frozen" as const, label: "Saldo Dibekukan" },
              { value: "cooldown" as const, label: "Masa Jeda Cooldown" },
              { value: "clear" as const, label: "Lunas / Tanpa Tagihan" },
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
          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStatusFilter("all")}
              className="flex-1 rounded-2xl h-10 text-xs"
            >
              Reset Filter
            </Button>
            <Button
              type="button"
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
    </AdminLayout>
  );
}
