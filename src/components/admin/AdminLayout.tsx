"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { AdminNavbar } from "./AdminNavbar";
import { AdminSidebar } from "./AdminSidebar";
import { BottomTabBar } from "@/components/navigation/BottomTabBar";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  Bell,
  User,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Phone,
  Calendar,
  LogOut,
  AlertTriangle,
  X,
  LayoutDashboard,
  Users,
  GraduationCap,
  Briefcase,
  CreditCard,
  Store,
  Receipt,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { NotificationItem } from "@/types";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";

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
  const pathname = usePathname();
  const router = useRouter();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const mobileNavItems = [
    { label: "Beranda", href: "/admin", icon: LayoutDashboard },
    { label: "Data Siswa", href: "/admin/students", icon: Users },
    { label: "Data Per Kelas", href: "/admin/classes", icon: GraduationCap },
    { label: "Data Guru", href: "/admin/teachers", icon: Briefcase },
    { label: "PayLater Siswa", href: "/admin/paylater", icon: CreditCard },
    { label: "Data Kantin", href: "/admin/tenants", icon: Store },
    { label: "Rekap Pencairan", href: "/admin/settlement", icon: Receipt },
  ];

  const handleLogout = async () => {
    setShowLogoutModal(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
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
        onOpenAccount={() => setMobileMenuOpen(true)}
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
        <div className="py-2">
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
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-heading font-bold text-xs text-slate-900">
                      {notif.title}
                    </h4>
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

      {/* Mobile Bottom Sheet Menu (opened from BottomTabBar Akun tab — no hamburger needed) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative w-full max-w-md bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl p-5 pb-7 z-10 max-h-[82dvh] overflow-y-auto no-scrollbar"
            >
              <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-4" />

              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-heading font-bold text-sm text-slate-900">
                    {currentUser?.fullName || "Admin Koperasi"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Menu Lainnya &amp; Pengaturan Akun
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 mb-4">
                <p className="px-2 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
                  Menu Koperasi Lainnya
                </p>
                {mobileNavItems
                  .filter((item) =>
                    ["/admin/classes", "/admin/teachers", "/admin/paylater"].includes(item.href)
                  )
                  .map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-heading font-semibold transition-all duration-150",
                          isActive
                            ? "bg-[#D6EFFF] text-slate-900 border border-[#5CC0F7]/40 font-bold"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        )}
                      >
                        <Icon
                          className={cn(
                            "w-4 h-4",
                            isActive ? "text-[#0284c7]" : "text-slate-400"
                          )}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <p className="px-2 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
                  Pengaturan &amp; Akun
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAdminNotifications();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Bell className="w-4 h-4 text-slate-400" />
                    Notifikasi
                  </span>
                  {unreadNotificationCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-[#5CC0F7] text-white text-[10px] flex items-center justify-center font-bold">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAccountOpen(true);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <User className="w-4 h-4 text-slate-400" />
                    Profil Admin
                  </span>
                  <span className="text-[10px] text-slate-400">Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowLogoutModal(true);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-rose-600 bg-rose-50/70 hover:bg-rose-100/70 transition text-left cursor-pointer mt-2"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Keluar Portal</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
