"use client";

import React, { useState, useEffect, useCallback } from "react";
import { TeacherLayout } from "@/components/teacher/TeacherLayout";
import { formatRupiah, formatNominalInput, parseNominalInput } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import {
  Crown,
  Users,
  Phone,
  AlertCircle,
  CheckCircle2,
  Wallet,
  User as UserIcon,
  EyeOff,
} from "lucide-react";

interface Colleague {
  id: string;
  fullName: string;
  email: string;
  nip?: string;
  department?: string;
  isDepartmentCoordinator?: boolean;
  privacyMode?: boolean;
  isPrivateMasked?: boolean;
  whatsappNumber?: string;
  balance: number | null;
}

export default function TeacherColleaguesPage() {
  const [user, setUser] = useState<any>(null);
  const [department, setDepartment] = useState("");
  const [colleagues, setColleagues] = useState<Colleague[]>([]);
  const [totalDepartmentBalance, setTotalDepartmentBalance] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  // Coordinator Top-Up Modal
  const [topUpTarget, setTopUpTarget] = useState<Colleague | null>(null);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/teacher/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setUser(json.user);
      setDepartment(json.department || "");
      setColleagues(json.colleagues || []);
      setTotalDepartmentBalance(json.stats?.totalDepartmentBalance || 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useRealtimeSync(fetchData);

  const isCoordinator = Boolean(user?.isDepartmentCoordinator);

  const coordinator = colleagues.find((c) => c.isDepartmentCoordinator) || null;

  const filtered = colleagues
    .filter(
      (c) =>
        c.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.nip || "").includes(searchTerm) ||
        (c.whatsappNumber || "").includes(searchTerm)
    )
    .sort((a, b) => {
      if (a.isDepartmentCoordinator && !b.isDepartmentCoordinator) return -1;
      if (!a.isDepartmentCoordinator && b.isDepartmentCoordinator) return 1;
      return a.fullName.localeCompare(b.fullName);
    });

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpTarget) return;
    setFeedback(null);
    const num = Number(amount);
    if (!Number.isFinite(num) || num < 1000 || num > 10000000) {
      setFeedback({ type: "error", text: "Masukkan nominal antara Rp 1.000 hingga Rp 10.000.000." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/teacher/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetTeacherId: topUpTarget.id,
          amount: num,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Gagal memproses top-up." });
        return;
      }
      setFeedback({ type: "success", text: data.message || "Top-up berhasil!" });
      setAmount("");
      setNotes("");
      fetchData();
      setTimeout(() => {
        setTopUpTarget(null);
        setFeedback(null);
      }, 1200);
    } catch {
      setFeedback({ type: "error", text: "Terjadi gangguan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TeacherLayout user={user} searchTerm={searchTerm} onSearchChange={setSearchTerm}>
      <div className="space-y-6">
        {/* 1. Header Card (Matching Student Classmates) */}
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
                <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                  Kelompok {department || "Guru"}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900">
                Daftar Rekan {department || "Guru"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isCoordinator
                  ? "Sebagai Koordinator Guru yang dipercaya, Anda dapat melakukan top-up saldo untuk rekan guru di kelompok ini."
                  : "Daftar guru, kontak, dan saldo aktif pada kelompok/jurusan yang sama dengan Anda."}
              </p>
            </div>
          </div>
        </div>

        {/* 2. KPI Summary Cards (Matching Student Classmates 3-Column Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-heading font-semibold text-slate-500">
                Total Anggota
              </span>
              <div className="w-9 h-9 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-heading font-bold text-slate-900">
              {loading ? "..." : `${colleagues.length} Guru`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Terdaftar di {department || "Kelompok Guru"}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-heading font-semibold text-slate-500">
                Koordinator Kelompok
              </span>
              <div className="w-9 h-9 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                <Crown className="w-4 h-4" />
              </div>
            </div>
            <p className="text-lg font-heading font-bold text-slate-900 truncate">
              {loading ? "..." : coordinator ? coordinator.fullName : "Belum Ditentukan"}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {coordinator ? "Penanggung jawab top-up kelompok" : "Top-up melalui Loket Koperasi"}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-heading font-semibold text-slate-500">
                Total Saldo Kelompok
              </span>
              <div className="w-9 h-9 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-heading font-bold text-slate-900">
              {loading ? "..." : formatRupiah(totalDepartmentBalance)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Saldo gabungan aktif kelompok
            </p>
          </div>
        </div>

        {/* 3. Colleagues Table (Matching Student Classmates Sky-Blue Header Table) */}
        <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs overflow-hidden">
          {!isCoordinator && user?.privacyMode && (
            <div className="px-6 py-3 bg-[#D6EFFF]/50 border-b border-[#5CC0F7]/30 flex items-center gap-2 text-xs text-slate-700">
              <EyeOff className="w-4 h-4 text-[#0284c7] shrink-0" />
              <span>
                <strong>Mode Privasi Anda sedang AKTIF:</strong> Karena bersifat timbal balik, saldo rekan guru lainnya disembunyikan sampai Anda menonaktifkan Mode Privasi di Beranda.
              </span>
            </div>
          )}
          {/* Table Header */}
          <div className="bg-[#D6EFFF] border-b border-[#5CC0F7]/30 px-6 py-3.5 grid grid-cols-12 text-xs font-heading font-bold text-slate-700 uppercase tracking-wider">
            <div className={isCoordinator ? "col-span-5" : "col-span-6"}>
              Nama Guru
            </div>
            <div className={isCoordinator ? "col-span-3 hidden sm:block" : "col-span-3 hidden sm:block"}>
              Kontak WA
            </div>
            <div className={isCoordinator ? "col-span-3 sm:col-span-2" : "col-span-6 sm:col-span-3 text-right"}>
              Saldo
            </div>
            {isCoordinator && (
              <div className="col-span-4 sm:col-span-2 text-right">Aksi</div>
            )}
          </div>

          {/* Table Body */}
          {loading ? (
            <div className="p-6">
              <SkeletonTable rows={5} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              Tidak ada rekan guru ditemukan di kelompok ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((colleague) => (
                <div
                  key={colleague.id}
                  className="px-6 py-4 grid grid-cols-12 items-center hover:bg-slate-50/70 transition"
                >
                  {/* Teacher Info */}
                  <div
                    className={`${
                      isCoordinator ? "col-span-5" : "col-span-6"
                    } flex items-center gap-3 min-w-0`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center shrink-0">
                      {colleague.isDepartmentCoordinator ? (
                        <Crown className="w-5 h-5" />
                      ) : (
                        <UserIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-heading font-bold text-sm text-slate-900 truncate">
                          {colleague.fullName}
                        </h4>
                        {colleague.isDepartmentCoordinator && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D6EFFF] text-[#0284c7] font-semibold">
                            KOORDINATOR
                          </span>
                        )}
                        {user && colleague.id === user.id && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D6EFFF] text-[#0284c7] font-semibold">
                            ANDA
                          </span>
                        )}
                        {colleague.privacyMode && (
                          <span
                            title="Guru ini mengaktifkan Mode Privasi"
                            className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold"
                          >
                            <EyeOff className="w-3 h-3 text-[#0284c7]" />
                            Privasi
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {colleague.nip ? `NIP: ${colleague.nip}` : colleague.email}
                      </p>
                    </div>
                  </div>

                  {/* WhatsApp Contact */}
                  <div className="col-span-3 hidden sm:block text-xs text-slate-600">
                    {colleague.whatsappNumber ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {colleague.whatsappNumber}
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </div>

                  {/* Balance */}
                  <div
                    className={
                      isCoordinator
                        ? "col-span-3 sm:col-span-2"
                        : "col-span-6 sm:col-span-3 text-right"
                    }
                  >
                    {colleague.isPrivateMasked || colleague.balance === null ? (
                      <>
                        <span className="font-heading font-bold text-sm text-slate-400 tracking-wider block">
                          Rp ••••••
                        </span>
                        <span className="text-[10px] text-[#0284c7] font-medium">
                          Disembunyikan
                        </span>
                      </>
                    ) : (
                      <span className="font-heading font-bold text-sm text-slate-900">
                        {formatRupiah(colleague.balance)}
                      </span>
                    )}
                  </div>

                  {/* Coordinator Action */}
                  {isCoordinator && (
                    <div className="col-span-4 sm:col-span-2 flex items-center justify-end">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setTopUpTarget(colleague);
                          setAmount("");
                          setNotes("");
                          setFeedback(null);
                        }}
                        className="rounded-2xl px-3.5 py-1.5 h-8 text-xs bg-[#5CC0F7] hover:bg-[#48b1eb]"
                      >
                        Top Up
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Coordinator Top-Up Modal */}
      <Modal
        isOpen={Boolean(topUpTarget)}
        onClose={() => !submitting && setTopUpTarget(null)}
        title="Top Up Saldo Rekan Guru"
        description={topUpTarget ? `${topUpTarget.fullName} • ${department}` : ""}
        maxWidth="sm"
      >
        {topUpTarget && (
          <form onSubmit={handleTopUp} className="space-y-4 py-2">
            {feedback && (
              <div
                className={`p-3 rounded-2xl text-xs flex items-center gap-2 border ${
                  feedback.type === "success"
                    ? "bg-[#D6EFFF]/60 border-[#5CC0F7]/40 text-[#0284c7]"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex justify-between items-center text-xs">
              <span className="text-slate-500">Saldo Saat Ini</span>
              <span className="font-heading font-bold text-slate-900">
                {formatRupiah(topUpTarget.balance ?? 0)}
              </span>
            </div>

            <Input
              label="Nominal Top Up (Rp)"
              type="text"
              inputMode="numeric"
              value={formatNominalInput(amount)}
              onChange={(e) => {
                const digits = parseNominalInput(e.target.value);
                if (digits && Number(digits) > 10000000) return;
                setAmount(digits);
              }}
              placeholder="Contoh: 50.000"
            />

            <div className="grid grid-cols-3 gap-2">
              {[20000, 50000, 100000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="py-2 rounded-xl text-xs font-heading font-semibold bg-slate-50 hover:bg-[#D6EFFF] hover:text-[#0284c7] border border-slate-200 transition cursor-pointer"
                >
                  {formatRupiah(preset)}
                </button>
              ))}
            </div>

            <Input
              label="Catatan (Opsional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Titip setoran tunai"
            />

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setTopUpTarget(null)}
                className="flex-1 rounded-2xl h-11"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={submitting}
                className="flex-1 rounded-2xl h-11"
              >
                Konfirmasi Top Up
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </TeacherLayout>
  );
}
