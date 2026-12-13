"use client";

import React, { useState, useEffect, useCallback } from "react";
import { TeacherLayout } from "@/components/teacher/TeacherLayout";
import { Canteen } from "@/types";
import { formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Store, Wallet, CheckCircle2, AlertCircle } from "lucide-react";

export default function TeacherPayPage() {
  const [balance, setBalance] = useState(0);
  const [canteens, setCanteens] = useState<Canteen[]>([]);
  const [selectedCanteenId, setSelectedCanteenId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchPayData = useCallback(async () => {
    try {
      const res = await fetch("/api/teacher/pay", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setBalance(data.balance || 0);
      setCanteens(data.canteens || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayData();
  }, [fetchPayData]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const num = Number(amount);
    if (!selectedCanteenId) {
      setFeedback({ type: "error", text: "Silakan pilih kantin tujuan terlebih dahulu." });
      return;
    }
    if (!Number.isFinite(num) || num < 1000) {
      setFeedback({ type: "error", text: "Nominal pembayaran minimal Rp 1.000." });
      return;
    }
    if (num > balance) {
      setFeedback({ type: "error", text: "Saldo Anda tidak mencukupi untuk pembayaran ini." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/teacher/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ canteenId: selectedCanteenId, amount: num, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Pembayaran gagal." });
        return;
      }
      setBalance(data.remainingBalance ?? balance - num);
      setAmount("");
      setNote("");
      setFeedback({ type: "success", text: data.message || "Pembayaran berhasil!" });
    } catch {
      setFeedback({ type: "error", text: "Terjadi gangguan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TeacherLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-slate-900">Bayar Kantin</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih kantin dan selesaikan pembayaran non-tunai secara instan
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[#D6EFFF]/60 border border-[#5CC0F7]/40 text-right">
            <span className="text-[10px] font-heading font-bold text-[#0284c7] uppercase block">
              Saldo Anda
            </span>
            <span className="text-base font-heading font-bold text-slate-900">
              {formatRupiah(balance)}
            </span>
          </div>
        </div>

        <form
          onSubmit={handlePay}
          className="rounded-3xl bg-white p-6 border border-[#D1D1D1]/60 shadow-xs space-y-5"
        >
          {feedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-center gap-2 border ${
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

          <div>
            <label className="text-xs font-heading font-bold text-slate-600 uppercase tracking-wider block mb-2.5">
              Pilih Kantin Tujuan
            </label>
            {loading ? (
              <p className="text-xs text-slate-400">Memuat daftar kantin...</p>
            ) : canteens.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada kantin aktif saat ini.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {canteens.map((c) => {
                  const isClosed = c.status !== "active" || c.isOpenNow === false;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isClosed}
                      onClick={() => setSelectedCanteenId(c.id)}
                      className={`p-4 rounded-2xl border text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between gap-3 ${
                        selectedCanteenId === c.id && !isClosed
                          ? "bg-[#D6EFFF]/60 border-[#5CC0F7] shadow-2xs"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center shrink-0">
                          <Store className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-heading font-bold text-slate-900 truncate">
                            {c.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{c.ownerName}</p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-heading font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                          isClosed
                            ? "bg-rose-50 text-rose-600 border border-rose-200"
                            : "bg-[#D6EFFF] text-[#0284c7]"
                        }`}
                      >
                        {isClosed ? "Tutup" : "Buka"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Input
            label="Nominal Pembayaran"
            type="text"
            inputMode="numeric"
            value={amount ? Number(amount).toLocaleString("id-ID") : ""}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "");
              setAmount(digits ? String(Math.min(Number(digits), 10000000)) : "");
            }}
            placeholder="Masukan Nominal"
            icon={<Wallet className="w-4 h-4" />}
          />

          <div className="grid grid-cols-4 gap-2">
            {[5000, 10000, 15000, 20000].map((preset) => (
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
            label="Catatan Pesanan (Opsional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Misal: Nasi Goreng + Es Teh"
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full rounded-2xl"
          >
            Bayar Sekarang
          </Button>
        </form>
      </div>
    </TeacherLayout>
  );
}
