"use client";

import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { AdminNavbar } from "./AdminNavbar";
import { AdminSidebar } from "./AdminSidebar";
import { BottomTabBar } from "@/components/navigation/BottomTabBar";
import { Modal } from "@/components/ui/Modal";
import { Bell, User, CheckCircle2, ShieldCheck, Mail, Phone, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ClassLeaderTopUpNotifications } from "./ClassLeaderTopUpNotifications";
import { NotificationItem } from "@/types";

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

// Module-level cache prevents the notification badge from flashing during route transitions
let cachedNotifRead: boolean | null = null;
let cachedSeenPending = 0;

export function AdminLayout({
  children,
  pageTitle = "Panel Koperasi",
  searchTerm,
  onSearchChange,
  onFilterClick,
  actionButton,
}: AdminLayoutProps) {
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [pendingTopUpCount, setPendingTopUpCount] = useState(0);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [seenNotifCount, setSeenNotifCount] = useState(0);
  const [notifReady, setNotifReady] = useState(cachedNotifRead !== null);
  const [hasReadNotifications, setHasReadNotifications] = useState(
    cachedNotifRead ?? true
  );
  const [seenPendingCount, setSeenPendingCount] = useState(cachedSeenPending);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedRead = sessionStorage.getItem("admin_notif_read") === "true";
      const savedPending = parseInt(
        sessionStorage.getItem("admin_notif_seen_pending") || "0",
        10
      );
      const savedNotif = parseInt(
        sessionStorage.getItem("admin_notif_seen_general") || "0",
        10
      );
      const parsedPending = isNaN(savedPending) ? 0 : savedPending;
      cachedNotifRead = savedRead;
      cachedSeenPending = parsedPending;
      setHasReadNotifications(savedRead);
      setSeenPendingCount(parsedPending);
      setSeenNotifCount(isNaN(savedNotif) ? 0 : savedNotif);
      setNotifReady(true);
    }
    fetchCurrentUser();
    fetchNotificationCount();
    const interval = setInterval(fetchNotificationCount, 10000);
    window.addEventListener("focus", fetchNotificationCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", fetchNotificationCount);
    };
  }, []);

  const fetchNotificationCount = async () => {
    try {
      const [topUpRes, notifRes] = await Promise.all([
        fetch("/api/admin/class-leader-topups", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);
      if (topUpRes.ok) {
        const data = await topUpRes.json();
        const count = (data.logs || []).length;
        setPendingTopUpCount(count);
        if (typeof window !== "undefined") {
          const savedPending = parseInt(
            sessionStorage.getItem("admin_notif_seen_pending") || "0",
            10
          );
          if (count > (isNaN(savedPending) ? 0 : savedPending)) {
            cachedNotifRead = false;
            setHasReadNotifications(false);
            sessionStorage.setItem("admin_notif_read", "false");
          }
        }
      }
      if (notifRes.ok) {
        const notifData = await notifRes.json();
        const list: NotificationItem[] = notifData.notifications || [];
        setLiveNotifications(list);
        if (typeof window !== "undefined") {
          const savedGeneral = parseInt(
            sessionStorage.getItem("admin_notif_seen_general") || "0",
            10
          );
          if (list.length > (isNaN(savedGeneral) ? 0 : savedGeneral)) {
            cachedNotifRead = false;
            setHasReadNotifications(false);
            sessionStorage.setItem("admin_notif_read", "false");
          }
        }
      }
    } catch {
      // ignore
    }
  };

  const unreadNotificationCount = !notifReady
    ? 0
    : hasReadNotifications
    ? Math.max(0, pendingTopUpCount - seenPendingCount) +
      Math.max(0, liveNotifications.length - seenNotifCount)
    : pendingTopUpCount + Math.max(0, liveNotifications.length - seenNotifCount);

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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col selection:bg-[#D6EFFF]">
      {/* Top Navbar matching wireframe header */}
      <AdminNavbar
        pageTitle={pageTitle}
        searchTerm={searchTerm}
        onSearchChange={onSearchChange}
        onFilterClick={onFilterClick}
        actionButton={actionButton}
      />

      {/* Main Container with Sidebar + Content */}
      <div className="flex flex-1">
        {/* Desktop Sidebar Spacer (reserves 16rem space for the fixed sidebar) */}
        <div className="hidden md:block w-64 shrink-0" aria-hidden="true" />
        
        {/* Desktop Fixed Sidebar */}
        <div className="hidden md:block">
          <AdminSidebar
            onOpenNotification={() => {
              setNotificationOpen(true);
              cachedNotifRead = true;
              cachedSeenPending = pendingTopUpCount;
              setHasReadNotifications(true);
              setSeenPendingCount(pendingTopUpCount);
              setSeenNotifCount(liveNotifications.length);
              if (typeof window !== "undefined") {
                sessionStorage.setItem("admin_notif_read", "true");
                sessionStorage.setItem("admin_notif_seen_pending", String(pendingTopUpCount));
                sessionStorage.setItem("admin_notif_seen_general", String(liveNotifications.length));
              }
              fetchNotificationCount();
            }}
            onOpenAccount={() => setAccountOpen(true)}
            notificationCount={unreadNotificationCount}
          />
        </div>

        {/* Dynamic Content Area — full fluid width filling the workspace */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 md:pb-8 w-full min-w-0 overflow-x-hidden min-h-[calc(100vh-4rem)]">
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
      <BottomTabBar role="admin" />

      {/* Notification Modal */}
      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notifikasi Koperasi"
        description="Pemberitahuan aktivitas transaksi dan sistem KantinPay"
        maxWidth="lg"
      >
        <div className="space-y-4 py-2">
          {/* Class Leader Top-Up Notifications */}
          <ClassLeaderTopUpNotifications onRefresh={fetchNotificationCount} />

          {/* Divider */}
          <div className="border-t border-slate-200 my-4"></div>

          {/* General Notifications */}
          <div className="px-4">
            <h3 className="font-heading font-bold text-sm text-slate-900 mb-3">
              Notifikasi Umum
            </h3>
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
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {liveNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3.5 rounded-2xl border space-y-1 ${
                      notif.type === "success"
                        ? "bg-emerald-50/60 border-emerald-200/70"
                        : notif.type === "warning"
                        ? "bg-rose-50/60 border-rose-200/70"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant={
                          notif.type === "success"
                            ? "success"
                            : notif.type === "warning"
                            ? "warning"
                            : "primary"
                        }
                        size="sm"
                      >
                        {notif.title}
                      </Badge>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(notif.createdAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        WIB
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
