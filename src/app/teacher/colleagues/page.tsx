"use client";

import React, { useState, useEffect, useCallback } from "react";
import { TeacherLayout } from "@/components/teacher/TeacherLayout";
import { formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { Crown, Users, Phone, AlertCircle, CheckCircle2, Wallet } from "lucide-react";

interface Colleague {
  id: string;
  fullName: string;
  email: string;
  nip?: string;
  department?: string;
  isDepartmentCoordinator?: boolean;
  whatsappNumber?: string;
  balance: number;
}

export default function TeacherColleaguesPage() {
  const [user, setUser] = useState<any>(null);
  const [department, setDepartment] = useState("");
  const [colleagues, setColleagues] = useState<Colleague[]>([]);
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
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useRealtimeSync(fetchData);

  const isCoordinator = Boolean(user?.isDepartmentCoordinator);

  const filtered = colleagues.filter(
    (c) =>
      c.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.nip || "").includes(searchTerm) ||
      (c.whatsappNumber || "").includes(searchTerm)
  );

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
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5CC0F7] animate-pulse" />
              <span className="text-xs font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                Kelompok {department || "Guru"}
              </span>
            </div>
            <h1 className="text-2xl font-heading font-bold text-slate-900">
              Daftar Rekan {department || "Guru"}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {isCoordinator
                ? "Sebagai Koordinator Guru yang dipercaya, Anda dapat melakukan top-up saldo untuk rekan guru di kelompok ini."
                : "Daftar guru yang terdaftar pada kelompok/jurusan yang sama dengan Anda."}
            </p>
          </div>

          {isCoordinator && (
            <span className="text-xs font-heading px-3 py-1.5 rounded-2xl bg-[#D6EFFF] text-[#0284c7] border border-[#5CC0F7]/40 flex items-center gap-1.5 font-semibold shrink-0 self-start sm:self-center">
              <Crown className="w-3.5 h-3.5" />
              Akses Top-Up Aktif
            </span>
          )}
        </div>

        <div className="rounded-3xl bg-white border border-[#D1D1D1]/60 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Memuat daftar rekan guru...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500">Tidak ada rekan guru ditemukan.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((colleague) => (
                <div
                  key={colleague.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-[#D6EFFF] text-[#0284c7] font-heading font-bold text-sm flex items-center justify-center shrink-0">
                      {colleague.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-heading font-bold text-sm text-slate-900 truncate">
                          {colleague.fullName}
                          {colleague.id === user?.id ? " (Anda)" : ""}
                        </h4>
                        {colleague.isDepartmentCoordinator && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D6EFFF] text-[#0284c7] text-[10px] font-heading font-bold shrink-0">
                            <Crown className="w-3 h-3" />
                            Koordinator
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        {colleague.nip && <span>NIP {colleague.nip}</span>}
                        {colleague.whatsappNumber && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {colleague.whatsappNumber}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    {(isCoordinator || colleague.id === user?.id) && (
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-slate-400 block">Saldo</span>
                        <span className="font-heading font-bold text-sm text-slate-900">
                          {formatRupiah(colleague.balance)}
                        </span>
                      </div>
                    )}

                    {isCoordinator && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setTopUpTarget(colleague);
                          setAmount("");
                          setNotes("");
                          setFeedback(null);
                        }}
                        className="rounded-xl h-9 px-3.5 text-xs"
                      >
                        <Wallet className="w-3.5 h-3.5 mr-1.5" />
                        Top Up
                      </Button>
                    )}
                  </div>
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
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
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
                {formatRupiah(topUpTarget.balance)}
              </span>
            </div>

            <Input
              label="Nominal Top Up"
              type="text"
              inputMode="numeric"
              value={amount ? Number(amount).toLocaleString("id-ID") : ""}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "");
                setAmount(digits ? String(Math.min(Number(digits), 10000000)) : "");
              }}
              placeholder="Masukan Nominal"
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
