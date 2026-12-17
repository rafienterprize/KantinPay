"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { MerchantNavbar } from "./MerchantNavbar";
import { MerchantSidebar } from "./MerchantSidebar";
import { BottomTabBar } from "@/components/navigation/BottomTabBar";
import { Modal } from "@/components/ui/Modal";
import { Mail, Phone, Calendar, CheckCircle2, ShieldCheck, AlertTriangle, LogOut, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { NotificationItem } from "@/types";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { formatNotificationDateTime } from "@/lib/utils";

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
  const router = useRouter();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [accountDeletedModalOpen, setAccountDeletedModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [clearingNotifications, setClearingNotifications] = useState(false);

  const fetchCurrentUserAndNotifs = React.useCallback(async () => {
    try {
      const [meRes, notifRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);
      if (meRes.status === 401) {
        const errData = await meRes.json().catch(() => ({}));
        if (errData?.accountDeleted) {
          setAccountDeletedModalOpen(true);
          return;
        }
      }
      const data = await meRes.json();
      setCurrentUser(data.user);

      if (notifRes.ok) {
        const notifData = await notifRes.json();
        const list: NotificationItem[] = notifData.notifications || [];
        setLiveNotifications(list);
        setUnreadCount(
          typeof notifData.unreadCount === "number"
            ? notifData.unreadCount
            : list.filter((n) => !n.readAt).length
        );
      }
    } catch (error) {
      console.error("Failed to fetch current user:", error);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUserAndNotifs();
  }, [fetchCurrentUserAndNotifs]);

  useRealtimeSync(fetchCurrentUserAndNotifs);

  const openNotifications = () => {
    setNotificationOpen(true);
    if (unreadCount > 0) {
      setUnreadCount(0);
      setLiveNotifications((prev) =>
        prev.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() }))
      );
      fetch("/api/notifications", { method: "POST" }).catch(() => {});
    }
  };

  const handleClearNotifications = async () => {
    if (clearingNotifications || liveNotifications.length === 0) return;
    setClearingNotifications(true);
    try {
      const res = await fetch("/api/notifications", { method: "DELETE" });
      if (res.ok) {
        setLiveNotifications([]);
        setUnreadCount(0);
      }
    } catch {
      // ignore
    } finally {
      setClearingNotifications(false);
    }
  };

  const handleLogout = async () => {
    setShowLogoutModal(false);
    setAccountOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleCloseDeletedAccount = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen md:h-dvh md:overflow-hidden bg-[#F8FAFC] flex flex-col selection:bg-[#D6EFFF]">
      {/* Top Navbar matching wireframe header */}
      <MerchantNavbar
        searchTerm={searchTerm}
        onSearchChange={onSearchChange}
        onFilterClick={onFilterClick}
        showSearch={showSearch}
      />

      {/* Main Container with Locked Sidebar + Scrollable Content */}
      <div className="flex flex-1 md:min-h-0 md:overflow-hidden">
        {/* Desktop & Tablet Locked Sidebar */}
        <div className="hidden md:flex md:h-full shrink-0">
          <MerchantSidebar
            onOpenNotification={openNotifications}
            onOpenAccount={() => setAccountOpen(true)}
            notificationCount={unreadCount}
          />
        </div>

        {/* Dynamic Content Area — independent scroll container on tablet/desktop */}
        <main
          data-lenis-prevent
          className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 md:pb-8 w-full min-w-0 overflow-x-hidden md:h-full md:overflow-y-auto md:overscroll-contain"
        >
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
      <BottomTabBar
        role="merchant"
        onOpenNotification={openNotifications}
        onOpenAccount={() => setAccountOpen(true)}
        notificationCount={unreadCount}
      />

      {/* Notification Modal */}
      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notifikasi Kantin"
        description="Pemberitahuan transaksi dan aktivitas kantin"
        maxWidth="lg"
      >
        <div className="space-y-3 py-2">
          {liveNotifications.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-heading font-semibold text-slate-500">
                {liveNotifications.length} notifikasi
              </span>
              <button
                type="button"
                onClick={handleClearNotifications}
                disabled={clearingNotifications}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-heading font-semibold text-rose-600 bg-rose-50/70 hover:bg-rose-100/80 border border-rose-200/80 transition cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {clearingNotifications ? "Membersihkan..." : "Bersihkan Notifikasi"}
              </button>
            </div>
          )}
          {liveNotifications.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
              <p className="text-xs font-heading font-semibold text-slate-600">
                Belum ada notifikasi baru
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Pemberitahuan pembayaran siswa dan pencairan kantin akan muncul otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto no-scrollbar">
              {liveNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-heading font-bold text-xs text-slate-900">
                      {notif.title}
                    </h4>
                    <span className="text-[10px] text-slate-400 shrink-0 text-right">
                      {formatNotificationDateTime(notif.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {notif.message}
                  </p>
                </div>
              ))}
            </div>
          )}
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
              <span className="font-semibold text-slate-800">
                {currentUser?.whatsappNumber || "-"}
              </span>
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
              <span className="font-semibold text-[#0284c7] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aktif & Terverifikasi
              </span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                setShowLogoutModal(true);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-heading font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-500" />
              <span>Keluar Portal</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        title="Konfirmasi Keluar Portal"
        description="Anda akan keluar dari sesi Dashboard Kantin"
        maxWidth="sm"
      >
        <div className="py-2 space-y-5">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-100">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 leading-relaxed">
              Apakah Anda yakin ingin keluar dari portal KantinPay? Anda perlu masuk kembali untuk memantau transaksi kantin.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() => setShowLogoutModal(false)}
              className="flex-1 rounded-2xl"
            >
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={handleLogout}
              className="flex-1 rounded-2xl"
            >
              Ya, Keluar
            </Button>
          </div>
        </div>
      </Modal>

      {/* Account Deleted Modal */}
      <Modal
        isOpen={accountDeletedModalOpen}
        onClose={handleCloseDeletedAccount}
        title="Akun Anda Telah Dihapus"
        description="Akses portal KantinPay Anda sudah dinonaktifkan"
        maxWidth="sm"
      >
        <div className="py-2 space-y-5">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-100">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 leading-relaxed">
              Akun kantin Anda telah dihapus oleh Admin Koperasi. Silakan hubungi pengurus koperasi jika Anda merasa ini adalah kekeliruan.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={handleCloseDeletedAccount}
            className="w-full rounded-2xl"
          >
            Tutup
          </Button>
        </div>
      </Modal>
    </div>
  );
}
