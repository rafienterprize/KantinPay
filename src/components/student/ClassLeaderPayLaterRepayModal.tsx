"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatRupiah } from "@/lib/utils";
import { CreditCard, CheckCircle2, AlertCircle, Info } from "lucide-react";

export interface ClassLeaderPayLaterTarget {
  studentId: string;
  fullName: string;
  nis?: string;
  className?: string;
  usedAmount: number;
  currentDueDays?: number;
}

interface ClassLeaderPayLaterRepayModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: ClassLeaderPayLaterTarget | null;
  onSuccess?: () => void;
}

export function ClassLeaderPayLaterRepayModal({
  isOpen,
  onClose,
  target,
  onSuccess,
}: ClassLeaderPayLaterRepayModalProps) {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAmount("");
      setFeedback(null);
      setLoading(false);
    }
  }, [isOpen, target?.studentId]);

  if (!target) return null;

  const numericAmount = Math.floor(Number(amount)) || 0;
  const maxAllowed = target.usedAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) {
      setFeedback({ type: "error", text: "Masukkan nominal pembayaran yang valid." });
      return;
    }

    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/class-leader/paylater-repay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetStudentId: target.studentId,
          amount: numericAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Gagal memproses pembayaran PayLater.",
        });
        setLoading(false);
        return;
      }

      setFeedback({ type: "success", text: data.message });
      onSuccess?.();
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch {
      setFeedback({ type: "error", text: "Terjadi gangguan jaringan." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Terima Pembayaran PayLater ${target.fullName}`}
      description="Catat cicilan atau pelunasan PayLater teman sekelas"
      hasUnsavedChanges={Boolean(amount.trim() !== "" && !loading && feedback?.type !== "success")}
    >
      <form onSubmit={handleSubmit} className="space-y-4 py-2">
        {/* Target Summary */}
        <div className="p-4 rounded-2xl bg-[#D6EFFF]/45 border border-[#5CC0F7]/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#5CC0F7] text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-heading font-bold text-sm text-slate-900 truncate">
                {target.fullName}
              </p>
              <p className="text-[11px] text-slate-600 truncate">
                NIS: {target.nis || "-"}
                {target.className ? ` • ${target.className}` : ""}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] font-heading font-semibold text-slate-500 uppercase block">
              Tagihan Aktif
            </span>
            <span className="font-heading font-bold text-base text-rose-600">
              {formatRupiah(target.usedAmount)}
            </span>
          </div>
        </div>

        {/* Amount Input */}
        <Input
          label="Nominal Diterima (Rp)"
          type="number"
          min={1000}
          max={maxAllowed}
          step={1000}
          value={amount}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
            if (digits === "") {
              setAmount("");
              return;
            }
            if (Number(digits) > maxAllowed) return;
            setAmount(digits);
            setFeedback(null);
          }}
          placeholder="Masukkan Nominal"
        />

        {/* Quick Presets */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: formatRupiah(Math.min(20000, maxAllowed)), val: Math.min(20000, maxAllowed) },
            { label: formatRupiah(Math.min(50000, maxAllowed)), val: Math.min(50000, maxAllowed) },
            { label: "Lunasi Semua", val: maxAllowed },
          ].map((preset, idx) => (
            <button
              key={`${preset.label}-${idx}`}
              type="button"
              onClick={() => {
                setAmount(String(preset.val));
                setFeedback(null);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-heading font-semibold border transition cursor-pointer ${
                numericAmount === preset.val
                  ? "bg-[#5CC0F7] text-white border-[#5CC0F7]"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Preview Remaining */}
        {numericAmount > 0 && (
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
            <span className="text-slate-600 font-heading font-semibold">
              Sisa Tagihan Teman Setelah Bayar
            </span>
            <span className="font-heading font-bold text-sm text-emerald-600">
              {formatRupiah(Math.max(0, maxAllowed - numericAmount))}
            </span>
          </div>
        )}

        {/* Info Note */}
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-[11px] text-slate-600 leading-relaxed">
          <Info className="w-4 h-4 text-[#0284c7] shrink-0 mt-0.5" />
          <span>
            Tagihan PayLater teman langsung berkurang (atau lunas &amp; saldo aktif kembali), dan uang tunai yang Anda terima otomatis masuk ke <strong>Tagihan Kelas ke Koperasi</strong> sama seperti alur Top-Up Ketua Kelas.
          </span>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`p-3 rounded-2xl text-xs flex items-center gap-2 ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-rose-50 text-rose-700 border border-rose-200"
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

        {/* Actions */}
        <div className="flex gap-2.5 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-2xl h-10 text-xs"
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={loading}
            disabled={numericAmount <= 0}
            className="flex-1 rounded-2xl h-10 text-xs"
          >
            Konfirmasi Pembayaran
          </Button>
        </div>
      </form>
    </Modal>
  );
}
