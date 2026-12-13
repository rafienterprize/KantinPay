"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Store,
  LogOut,
  CheckCircle2,
  Bell,
  BellOff,
} from "lucide-react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

interface MerchantAccountInfo {
  ownerName: string;
  phoneNumber: string;
  email: string;
  canteenName: string;
  tenantCode: string;
  description: string;
  registeredDate: string;
  whatsappNotifyEnabled?: boolean;
}

export default function MerchantAccountPage() {
  const router = useRouter();
  const [merchantData, setMerchantData] = useState<MerchantAccountInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [togglingNotif, setTogglingNotif] = useState(false);

  const handleToggleWhatsappNotif = async () => {
    if (!merchantData || togglingNotif) return;
    const nextEnabled = merchantData.whatsappNotifyEnabled === false;
    setTogglingNotif(true);
    setMerchantData({ ...merchantData, whatsappNotifyEnabled: nextEnabled });
    try {
      const res = await fetch("/api/merchant/whatsapp-notif", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      if (!res.ok) {
        setMerchantData({ ...merchantData, whatsappNotifyEnabled: !nextEnabled });
      }
    } catch {
      setMerchantData({ ...merchantData, whatsappNotifyEnabled: !nextEnabled });
    } finally {
      setTogglingNotif(false);
    }
  };

  useEffect(() => {
    fetch("/api/merchant/dashboard", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.merchant) setMerchantData(data.merchant);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleConfirmLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    window.location.replace("/login");
  };

  return (
    <MerchantLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-heading font-bold text-slate-900">Akun Kantin</h1>
            <p className="text-sm text-slate-500 mt-0.5">Informasi dan pengaturan akun mitra kantin</p>
          </div>
        </div>

        {/* Profile Section */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#5CC0F7] to-[#38bdf8] flex items-center justify-center text-white shrink-0">
              <User className="w-10 h-10" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-heading font-bold text-slate-900 truncate">
                {loading ? "Memuat..." : merchantData?.ownerName || "-"}
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">{merchantData?.email || "-"}</p>
              <p className="text-xs text-slate-500 mt-0.5">{merchantData?.phoneNumber || "-"}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs text-slate-500 mb-1">Terdaftar Sejak</div>
              <div className="text-sm font-heading font-semibold text-slate-900">
                {merchantData?.registeredDate || "-"}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs text-slate-500 mb-1">Status Verifikasi</div>
              <div className="text-sm font-heading font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Terverifikasi
              </div>
            </div>
          </div>
        </div>

        {/* Canteen Info */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Store className="w-5 h-5 text-[#0284c7]" />
            <h3 className="font-heading font-bold">Informasi Kantin</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-500 block mb-1">Nama Kantin</label>
              <input
                type="text"
                value={merchantData?.canteenName || ""}
                readOnly
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-heading font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Kode Tenant</label>
              <input
                type="text"
                value={merchantData?.tenantCode || ""}
                readOnly
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-heading font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Deskripsi</label>
              <textarea
                value={merchantData?.description || ""}
                readOnly
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 resize-none"
              />
            </div>
          </div>
        </div>

        {/* WhatsApp Notification Toggle */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center shrink-0">
                {merchantData?.whatsappNotifyEnabled !== false ? (
                  <Bell className="w-5 h-5" />
                ) : (
                  <BellOff className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div>
                <h3 className="font-heading font-bold text-slate-900 text-sm">
                  Notifikasi Pembayaran WhatsApp
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  {merchantData?.whatsappNotifyEnabled !== false
                    ? "ON — Setiap siswa membayar, bot otomatis mengirim notifikasi ke WhatsApp Anda."
                    : "OFF — Hanya notifikasi pembayaran masuk per transaksi yang dimatikan agar tidak spam saat ramai. Notifikasi penting seperti pencairan dana koperasi tetap dikirim ke WhatsApp Anda."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleWhatsappNotif}
              disabled={loading || togglingNotif}
              className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                merchantData?.whatsappNotifyEnabled !== false
                  ? "bg-[#5CC0F7]"
                  : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  merchantData?.whatsappNotifyEnabled !== false
                    ? "translate-x-7"
                    : "translate-x-1"
                }`}
              />
            </button>
          </div>
          <p className="text-[11px] text-slate-500 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-100">
            Tip: Anda juga bisa mengubahnya langsung lewat WhatsApp Bot dengan mengetik{" "}
            <strong className="text-slate-700">NOTIF ON</strong> atau{" "}
            <strong className="text-slate-700">NOTIF OFF</strong>.
          </p>
        </div>

        {/* Logout Button */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <button
            onClick={() => setLogoutModalOpen(true)}
            className="w-full px-4 py-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 transition flex items-center justify-center gap-2 text-rose-600 font-heading font-semibold cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            Keluar Portal
          </button>
        </div>
      </div>

      <Modal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Keluar dari Portal Kantin"
        description="Apakah Anda yakin ingin keluar dari sesi akun kantin?"
      >
        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLogoutModalOpen(false)}
            className="flex-1 rounded-2xl h-10 text-xs"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleConfirmLogout}
            className="flex-1 rounded-2xl h-10 text-xs bg-rose-600 hover:bg-rose-700"
          >
            Ya, Keluar
          </Button>
        </div>
      </Modal>
    </MerchantLayout>
  );
}
