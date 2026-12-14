"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { User } from "@/types";
import { formatRupiah, formatNominalInput, parseNominalInput } from "@/lib/utils";
import {
  Wallet,
  ArrowUpCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface ClassLeaderTopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetStudent: User | null;
  classLeader?: User | null;
  mode?: "admin" | "class-leader";
  onSuccess?: () => void;
}

export function ClassLeaderTopUpModal({
  isOpen,
  onClose,
  targetStudent,
  classLeader,
  mode = "class-leader",
  onSuccess,
}: ClassLeaderTopUpModalProps) {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setAmount("");
      setMessage(null);
    }
  }, [isOpen]);

  const isAdminTopUp = mode === "admin" || classLeader?.role === "admin";
  if (!targetStudent || (!isAdminTopUp && !classLeader)) return null;

  const handleQuickAmount = (value: number) => {
    setAmount(value.toString());
  };

  const handleSubmit = async () => {
    const numAmount = parseInt(amount);

    if (!numAmount || numAmount <= 0) {
      setMessage({ type: "error", text: "Masukkan nominal yang valid" });
      return;
    }

    if (!isAdminTopUp && numAmount < 5000) {
      setMessage({ type: "error", text: "Nominal minimum Rp5.000" });
      return;
    }

    if (isAdminTopUp && numAmount < 1000) {
      setMessage({ type: "error", text: "Nominal minimum Rp1.000" });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const endpoint = isAdminTopUp ? "/api/admin/topup" : "/api/class-leader/topup";
      const payload = isAdminTopUp
        ? { studentId: targetStudent.id, amount: numAmount }
        : { targetStudentId: targetStudent.id, amount: numAmount };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Gagal memproses top-up" });
        setLoading(false);
        return;
      }

      setMessage({
        type: "success",
        text: isAdminTopUp
          ? `Top-up ${formatRupiah(numAmount)} untuk ${targetStudent.fullName} berhasil! Saldo langsung bertambah.`
          : `Top-up ${formatRupiah(numAmount)} untuk ${targetStudent.fullName} berhasil! Saldo langsung bertambah & tercatat sebagai tagihan 1x24 jam ke Koperasi.`,
      });

      setTimeout(() => {
        setLoading(false);
        onClose();
        if (onSuccess) onSuccess();
      }, 1200);
    } catch (error) {
      console.error("Top-up error:", error);
      setMessage({ type: "error", text: "Terjadi gangguan jaringan." });
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Top Up Saldo Siswa"
      description={
        isAdminTopUp
          ? "Terima setoran tunai siswa di loket koperasi sekolah"
          : "Top-up saldo teman sekelas (wajib setor ke koperasi maks. 1x24 jam)"
      }
      maxWidth="md"
      showCloseButton={true}
    >
      <div className="space-y-4">
        {/* Target Student Info - Single card with balance */}
        <div className="p-4 rounded-2xl bg-[#D6EFFF]/30 border border-[#5CC0F7]/20">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="font-heading font-bold text-base text-slate-900 mb-0.5">
                {targetStudent.fullName}
              </h4>
              <p className="text-xs text-slate-600">
                NIS: {targetStudent.studentId} • Kelas: {targetStudent.className}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 font-medium block mb-0.5">
                Saldo Sekarang
              </span>
              <span className="font-heading font-bold text-base text-slate-900">
                {formatRupiah(targetStudent.balance)}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Amount Buttons */}
        <div>
          <label className="text-xs text-slate-700 font-bold mb-2.5 block uppercase tracking-wide">
            Pilih Nominal Cepat
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[10000, 20000, 50000, 100000].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => handleQuickAmount(val)}
                disabled={loading}
                className="px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-slate-700 bg-white hover:bg-[#D6EFFF] hover:text-[#0284c7] border border-slate-200 transition disabled:opacity-50"
              >
                {formatRupiah(val)}
              </button>
            ))}
          </div>
        </div>

        {/* Amount Input */}
        <div>
          <label className="text-xs text-slate-700 font-bold mb-2 block uppercase tracking-wide">
            Nominal Top Up (Rp)
          </label>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
              <Wallet className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={formatNominalInput(amount)}
              onChange={(e) => {
                const digits = parseNominalInput(e.target.value);
                if (digits === "") {
                  setAmount("");
                  return;
                }
                if (Number(digits) > 10000000) return;
                setAmount(digits);
              }}
              placeholder="Contoh: 50.000"
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 text-sm font-heading text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5CC0F7] focus:border-transparent transition"
            />
          </div>
        </div>

        {/* Preview Total Balance - Always shown */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600 font-medium">
              Total Saldo Setelah Top-Up:
            </span>
            <span className="font-heading font-bold text-base text-teal-600">
              {formatRupiah(targetStudent.balance + (parseInt(amount) || 0))}
            </span>
          </div>
        </div>

        {/* Info Notice (only for Class Leader top-up, not Admin Koperasi) */}
        {!isAdminTopUp && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#0284c7] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-slate-900 font-semibold mb-1">
                  Alur Top-Up Ketua Kelas (Tenggat 1x24 Jam)
                </p>
                <ul className="text-xs text-slate-600 space-y-0.5 ml-3 list-disc">
                  <li>Saldo teman langsung bertambah &amp; log masuk ke Admin Koperasi</li>
                  <li>Nominal otomatis masuk ke Tagihan Bayar ke Koperasi</li>
                  <li>Ketua kelas wajib menyetor uang ke Koperasi maksimal <strong>1x24 jam</strong></li>
                  <li>Jika lewat 1x24 jam, saldo kelas dibekukan sementara</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Feedback message */}
        {message && (
          <div
            className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
              message.type === "success"
                ? "bg-[#D6EFFF]/60 text-[#0284c7] border border-[#5CC0F7]/40"
                : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={loading}
            className="px-6 rounded-full h-11 font-heading font-semibold"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            size="md"
            loading={loading}
            onClick={handleSubmit}
            disabled={!amount || parseInt(amount) <= 0}
            className="flex-1 rounded-full h-11 font-heading font-semibold"
          >
            <ArrowUpCircle className="w-4 h-4 mr-2" />
            Konfirmasi & Tambah Saldo
          </Button>
        </div>
      </div>
    </Modal>
  );
}
