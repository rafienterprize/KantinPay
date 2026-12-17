"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { AdminNavbar } from "./AdminNavbar";
import { AdminSidebar } from "./AdminSidebar";
import { BottomTabBar } from "@/components/navigation/BottomTabBar";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  CheckCircle2,
  ShieldCheck,
  Mail,
  Phone,
  Calendar,
  LogOut,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { NotificationItem } from "@/types";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { formatNotificationDateTime } from "@/lib/utils";

interface AdminLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  onFilterClick?: () => void;
  actionButton?: {
    label: string;
    onClick: () => void;
  };
}

export function AdminLayout({
  children,
  pageTitle = "Panel Koperasi",
  searchTerm,
  onSearchChange,
  onFilterClick,
  actionButton,
}: AdminLayoutProps) {
  const router = useRouter();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [clearingNotifications, setClearingNotifications] = useState(false);

  const handleLogout = async () => {
    setShowLogoutModal(false);
    setAccountOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const fetchNotificationCount = React.useCallback(async () => {
    try {
      const notifRes = await fetch("/api/notifications", { cache: "no-store" });
      if (notifRes.ok) {
        const notifData = await notifRes.json();
        const list: NotificationItem[] = notifData.notifications || [];
        setLiveNotifications(list);
        setUnreadNotificationCount(
          typeof notifData.unreadCount === "number"
            ? notifData.unreadCount
            : list.filter((n) => !n.readAt).length
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
    fetchNotificationCount();
  }, [fetchNotificationCount]);

  useRealtimeSync(fetchNotificationCount);

  const openAdminNotifications = () => {
    setNotificationOpen(true);
    if (unreadNotificationCount > 0) {
      setUnreadNotificationCount(0);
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
        setUnreadNotificationCount(0);
      }
    } catch {
      // ignore
    } finally {
      setClearingNotifications(false);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        window.location.replace("/login");
        return;
      }
      const data = await res.json();
      if (!data.user || data.user.role !== "admin") {
        window.location.replace("/login");
        return;
      }
      setCurrentUser(data.user);
    } catch (error) {
      console.error("Failed to fetch current user:", error);
    }
  };

  return (
    <div className="min-h-screen md:h-dvh md:overflow-hidden bg-[#F8FAFC] flex flex-col selection:bg-[#D6EFFF]">
      {/* Top Navbar matching wireframe header */}
      <AdminNavbar
        pageTitle={pageTitle}
        searchTerm={searchTerm}
        onSearchChange={onSearchChange}
        onFilterClick={onFilterClick}
        actionButton={actionButton}
      />

      {/* Main Container with Locked Sidebar + Scrollable Content */}
      <div className="flex flex-1 md:min-h-0 md:overflow-hidden">
        {/* Desktop & Tablet Locked Sidebar */}
        <div className="hidden md:flex md:h-full shrink-0">
          <AdminSidebar
            onOpenNotification={openAdminNotifications}
            onOpenAccount={() => setAccountOpen(true)}
            notificationCount={unreadNotificationCount}
          />
        </div>

        {/* Dynamic Content Area — independent scroll container on tablet/desktop */}
        <main
          data-lenis-prevent
          className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 md:pb-8 w-full min-w-0 overflow-x-hidden md:h-full md:overflow-y-auto md:overscroll-contain"
        >
          <motion.div
            key={pageTitle}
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
        role="admin"
        onOpenAccount={() => setAccountOpen(true)}
        notificationCount={unreadNotificationCount}
      />

      {/* Notification Modal */}
      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notifikasi Koperasi"
        description="Pemberitahuan aktivitas transaksi dan sistem KantinPay"
        maxWidth="lg"
      >
        <div className="py-2 space-y-3">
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
                Aktivitas transaksi, top-up, dan rekap harian akan muncul otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto no-scrollbar">
              {liveNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-3.5 rounded-2xl border space-y-1 ${
                    notif.type === "warning"
                      ? "bg-rose-50/60 border-rose-200/70"
                      : "bg-slate-50 border-slate-200"
                  }`}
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
        title={`Profil ${currentUser?.fullName || "Admin"}`}
        description="Informasi akun pengelola sistem KantinPay"
      >
        <div className="py-2 space-y-4">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30">
            <div className="w-12 h-12 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center font-bold text-lg font-heading">
              {currentUser?.fullName?.slice(0, 2).toUpperCase() || "AD"}
            </div>
            <div>
              <h4 className="font-heading font-bold text-slate-900 text-sm">
                {currentUser?.fullName || "Admin"}
              </h4>
              <p className="text-xs text-slate-500">Administrator Utama Kasir & Keuangan</p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                Email
              </span>
              <span className="font-semibold text-slate-800">
                {currentUser?.email || "admin@kantinpay.sch.id"}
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
                Super Admin Koperasi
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
        title="Konfirmasi Keluar"
        description="Anda akan keluar dari sesi Admin Koperasi"
        maxWidth="sm"
      >
        <div className="py-2 space-y-5">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-100">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 leading-relaxed">
              Apakah Anda yakin ingin keluar dari akun admin koperasi?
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
    </div>
  );
}
