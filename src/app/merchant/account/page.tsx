"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Store,
  Volume2,
  VolumeX,
  Lock,
  LogOut,
  Moon,
  Sun,
  Camera,
  Edit2,
} from "lucide-react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";

export default function MerchantAccountPage() {
  const router = useRouter();
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);

  // Mock merchant data
  const merchantData = {
    ownerName: "Bu Nurhasanah",
    phoneNumber: "081234567890",
    canteenName: "Kantin 1",
    tenantCode: "KTN001",
    description: "Menyediakan makanan berat seperti nasi rames, ayam goreng, dan berbagai lauk pauk",
    registeredDate: "15 Januari 2024",
  };

  const handleLogout = () => {
    if (confirm("Apakah Anda yakin ingin keluar?")) {
      router.push("/login");
    }
  };

  const handleTestAudio = () => {
    alert("Audio chime akan berbunyi saat ada transaksi baru masuk");
  };

  return (
    <MerchantLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-xl hover:bg-slate-100 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-heading font-bold text-slate-900">Account</h1>
            <p className="text-sm text-slate-500 mt-0.5">Pengaturan akun merchant</p>
          </div>
        </div>

        {/* Profile Section */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          {/* Profile Picture & Name */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#5CC0F7] to-[#38bdf8] flex items-center justify-center text-white">
                <User className="w-10 h-10" />
              </div>
              <button className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-white border-2 border-white shadow-md hover:bg-slate-50 transition">
                <Camera className="w-3.5 h-3.5 text-slate-600" />
              </button>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-heading font-bold text-slate-900">
                {merchantData.ownerName}
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">{merchantData.phoneNumber}</p>
            </div>
            <button className="p-2 rounded-xl hover:bg-slate-100 transition">
              <Edit2 className="w-4 h-4 text-slate-600" />
            </button>
          </div>

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs text-slate-500 mb-1">Terdaftar Sejak</div>
              <div className="text-sm font-heading font-semibold text-slate-900">
                {merchantData.registeredDate}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs text-slate-500 mb-1">Status Verifikasi</div>
              <div className="text-sm font-heading font-semibold text-emerald-600">
                Terverifikasi ✓
              </div>
            </div>
          </div>
        </div>

        {/* Canteen Info */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Store className="w-5 h-5" />
            <h3 className="font-heading font-bold">Informasi Kantin</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-500 block mb-1">Nama Kantin</label>
              <input
                type="text"
                value={merchantData.canteenName}
                readOnly
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-heading font-semibold"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Kode Tenant</label>
              <input
                type="text"
                value={merchantData.tenantCode}
                readOnly
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-heading font-semibold"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 block mb-1">Deskripsi</label>
              <textarea
                value={merchantData.description}
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#5CC0F7]/20 focus:border-[#5CC0F7]"
              />
            </div>
          </div>
        </div>

        {/* Audio Chime Settings */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading font-bold text-slate-900">Audio Chime</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Notifikasi suara saat ada transaksi baru
              </p>
            </div>
            <button
              onClick={() => setAudioEnabled(!audioEnabled)}
              className={`relative w-14 h-7 rounded-full transition ${
                audioEnabled ? "bg-emerald-500" : "bg-slate-300"
              }`}
            >
              <div
                className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${
                  audioEnabled ? "translate-x-7" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <p className="text-xs text-slate-600 leading-relaxed mb-3">
              Sistem akan memutar audio chime setiap kali ada pembayaran baru masuk dari siswa. 
              Anda bisa mengaktifkan atau menonaktifkan fitur ini sesuai kebutuhan.
            </p>
            <button
              onClick={handleTestAudio}
              className="w-full px-4 py-2.5 rounded-xl bg-[#5CC0F7] text-white font-heading font-semibold text-sm hover:bg-[#4ab0e6] transition flex items-center justify-center gap-2"
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              Test Audio Button
            </button>
          </div>
        </div>

        {/* Theme Toggle */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading font-bold text-slate-900">Theme Toggle</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ubah tampilan interface
              </p>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 transition"
            >
              {darkMode ? (
                <Sun className="w-5 h-5 text-amber-500" />
              ) : (
                <Moon className="w-5 h-5 text-slate-600" />
              )}
            </button>
          </div>
        </div>

        {/* Security Settings */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Lock className="w-5 h-5" />
            <h3 className="font-heading font-bold">PIN / Password</h3>
          </div>

          <button
            onClick={() => setShowPinModal(true)}
            className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 hover:border-[#5CC0F7] hover:bg-[#5CC0F7]/5 transition text-left"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-heading font-semibold text-slate-900">
                  Ubah PIN / Password
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Terakhir diubah 7 hari yang lalu
                </div>
              </div>
              <div className="text-[#5CC0F7]">→</div>
            </div>
          </button>
        </div>

        {/* Logout Button */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 transition flex items-center justify-center gap-2 text-red-600 font-heading font-semibold"
          >
            <LogOut className="w-5 h-5" />
            Log out Button
          </button>
        </div>

        {/* App Version */}
        <div className="text-center py-4">
          <div className="inline-block px-4 py-2 rounded-full bg-slate-100">
            <span className="text-xs text-slate-500">App Version 1.0.0</span>
          </div>
        </div>
      </div>

      {/* PIN Modal (Simple placeholder) */}
      {showPinModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full">
            <h3 className="text-xl font-heading font-bold mb-4">Ubah PIN</h3>
            <p className="text-sm text-slate-600 mb-4">
              Fitur ubah PIN akan segera tersedia
            </p>
            <button
              onClick={() => setShowPinModal(false)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 text-white font-heading font-semibold"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </MerchantLayout>
  );
}
