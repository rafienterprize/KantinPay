"use client";

import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { MerchantNavbar } from "./MerchantNavbar";
import { MerchantSidebar } from "./MerchantSidebar";
import { BottomTabBar } from "@/components/navigation/BottomTabBar";
import { Modal } from "@/components/ui/Modal";
import { Mail, Phone, Calendar, CheckCircle2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface MerchantLayoutProps {
  children: React.ReactNode;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  onFilterClick?: () => void;
  showSearch?: boolean;
}

export function MerchantLayout({ 
  children,
  searchTerm = "",
  onSearchChange,
  onFilterClick,
  showSearch = true,
}: MerchantLayoutProps) {
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setCurrentUser(data.user);
    } catch (error) {
      console.error("Failed to fetch current user:", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col selection:bg-[#D6EFFF]">
      {/* Top Navbar matching wireframe header */}
      <MerchantNavbar
        searchTerm={searchTerm}
        onSearchChange={onSearchChange}
        onFilterClick={onFilterClick}
        showSearch={showSearch}
      />

      {/* Main Container with Sidebar + Content */}
      <div className="flex flex-1">
        {/* Desktop Sidebar Spacer (reserves 16rem space for the fixed sidebar) */}
        <div className="hidden md:block w-64 shrink-0" aria-hidden="true" />
        
        {/* Desktop Fixed Sidebar */}
        <div className="hidden md:block">
          <MerchantSidebar
            onOpenNotification={() => setNotificationOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            notificationCount={0}
          />
        </div>

        {/* Dynamic Content Area — full fluid width filling the workspace */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 md:pb-8 w-full min-w-0 overflow-x-hidden min-h-[calc(100vh-4rem)]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.32,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Native Bottom Tab Bar */}
      <BottomTabBar role="merchant" />

      {/* Notification Modal */}
      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notifikasi Kantin"
        description="Pemberitahuan transaksi dan aktivitas kantin"
        maxWidth="lg"
      >
        <div className="space-y-4 py-2">
          <div className="px-4">
            <h3 className="font-heading font-bold text-sm text-slate-900 mb-3">
              Notifikasi Terbaru
            </h3>
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex items-center justify-between">
                  <Badge variant="primary" size="sm">
                    Transaksi
                  </Badge>
                  <span className="text-[10px] text-slate-400">12:30 WIB</span>
                </div>
                <h4 className="font-heading font-semibold text-xs text-slate-800">
                  Transaksi Berhasil
                </h4>
                <p className="text-xs text-slate-500">
                  Pembayaran Rp15.000 dari Ahmad Fauzi (XII SIJA 1) berhasil.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 space-y-1">
                <div className="flex items-center justify-between">
                  <Badge variant="success" size="sm">
                    Sistem
                  </Badge>
                  <span className="text-[10px] text-slate-400">08:30 WIB</span>
                </div>
                <h4 className="font-heading font-semibold text-xs text-slate-800">
                  Sistem Aktif
                </h4>
                <p className="text-xs text-slate-500">
                  Portal kantin siap menerima transaksi hari ini.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Account Info Modal */}
      <Modal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={`Profil ${currentUser?.fullName || "Kantin"}`}
        description="Informasi akun pengelola kantin"
      >
        <div className="py-2 space-y-4">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30">
            <div className="w-12 h-12 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center font-bold text-lg font-heading">
              {currentUser?.fullName?.slice(0, 2).toUpperCase() || "KT"}
            </div>
            <div>
              <h4 className="font-heading font-bold text-slate-900 text-sm">
                {currentUser?.fullName || "Kantin"}
              </h4>
              <p className="text-xs text-slate-500">Pengelola Kantin Sekolah</p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                Email
              </span>
              <span className="font-semibold text-slate-800">
                {currentUser?.email || "kantin@kantinpay.sch.id"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                Nomor WhatsApp
              </span>
              <span className="font-semibold text-slate-800">081234567890</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5CC0F7]" />
                Tingkat Akses
              </span>
              <Badge variant="primary" size="sm">
                Pengelola Kantin
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-slate-500 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Status Sistem
              </span>
              <span className="font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aktif & Terverifikasi
              </span>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
