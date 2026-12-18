"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  LayoutDashboard,
  CreditCard,
  Users,
  Bell,
  User,
  LogOut,
  AlertTriangle,
  Crown,
  Mail,
  Phone,
  Briefcase,
  Search,
  Wallet,
  Calendar,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { NotificationItem } from "@/types";
import { cn, formatRupiah, formatNotificationDateTime } from "@/lib/utils";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { CurvedMobileNav, CurvedNavItem } from "@/components/navigation/CurvedMobileNav";

interface TeacherLayoutUser {
  id: string;
  fullName: string;
  email: string;
  role: "teacher";
  nip?: string;
  department?: string;
  isDepartmentCoordinator?: boolean;
  whatsappNumber?: string;
  balance?: number;
}

interface TeacherLayoutProps {
  children: React.ReactNode;
  user?: TeacherLayoutUser | null;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
}

// Module-level cache prevents sidebar text/role/department from flickering between routes
let cachedTeacherUser: TeacherLayoutUser | null = null;

export function TeacherLayout({
  children,
  user: propUser,
  searchTerm = "",
  onSearchChange,
}: TeacherLayoutProps) {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<TeacherLayoutUser | null>(
    propUser || cachedTeacherUser
  );
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [clearingNotifications, setClearingNotifications] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [accountDeletedOpen, setAccountDeletedOpen] = useState(false);

  useEffect(() => {
    if (propUser) {
      cachedTeacherUser = propUser;
      setCurrentUser(propUser);
    }
  }, [propUser]);

  const fetchSessionAndNotifs = React.useCallback(async () => {
    try {
      const [meRes, notifRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);

      if (meRes.status === 401) {
        const err = await meRes.json().catch(() => ({}));
        if (err?.accountDeleted) {
          setAccountDeletedOpen(true);
          return;
        }
        window.location.replace("/login");
        return;
      }

      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData.user) {
          cachedTeacherUser = meData.user;
          setCurrentUser(meData.user);
          document.title = meData.user.isDepartmentCoordinator
            ? "Dashboard Koordinator Guru"
            : "Dashboard Guru";
        }
      }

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
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchSessionAndNotifs();
  }, [fetchSessionAndNotifs]);

  useRealtimeSync(fetchSessionAndNotifs);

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
    cachedTeacherUser = null;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    window.location.replace("/login");
  };

  const navItems = [
    { label: "Beranda", href: "/teacher", icon: LayoutDashboard },
    { label: "Bayar Kantin", href: "/teacher/pay", icon: CreditCard },
    {
      label: currentUser?.isDepartmentCoordinator ? "Rekan Guru & Top-Up" : "Rekan Guru",
      href: "/teacher/colleagues",
      icon: Users,
    },
  ];

  const mobileTabs: CurvedNavItem[] = [
    { id: "tch-home", label: "Beranda", href: "/teacher", icon: LayoutDashboard },
    { id: "tch-pay", label: "Bayar", href: "/teacher/pay", icon: CreditCard },
    { id: "tch-colleagues", label: "Rekan", href: "/teacher/colleagues", icon: Users },
    {
      id: "tch-notif",
      label: "Notif",
      onClick: openNotifications,
      icon: Bell,
      badgeCount: unreadCount,
    },
    {
      id: "tch-account",
      label: "Akun",
      onClick: () => setAccountOpen(true),
      icon: User,
    },
  ];

  const activeMobileTab = mobileTabs.find((tab) => {
    if (!tab.href) return false;
    if (tab.href === "/teacher") return pathname === "/teacher";
    return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
  });

  return (
    <div className="min-h-screen md:h-dvh md:overflow-hidden bg-[#F8FAFC] flex flex-col selection:bg-[#D6EFFF]">
      {/* Top Navbar (Identical to StudentLayout & AdminNavbar) */}
      <header className="sticky top-0 md:static z-30 h-16 shrink-0 bg-white border-b border-[#D1D1D1]/60 px-4 sm:px-6 flex items-center justify-between gap-4">
        <Link href="/teacher" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-10 h-10 rounded-xl overflow-hidden shadow-2xs group-hover:scale-105 transition-transform">
            <Image
              src="/logo-kantinpay.png"
              alt="KantinPay Logo"
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-heading font-bold text-xl tracking-tight text-slate-900">
            Kantin<span className="text-[#5CC0F7]">Pay</span>
          </span>
        </Link>

        {pathname !== "/teacher" && onSearchChange && (
          <div className="w-36 sm:w-64 md:w-80">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari..."
                className="w-full h-10 pl-10 pr-4 py-1.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-[#5CC0F7] focus:bg-white transition"
              />
            </div>
          </div>
        )}
      </header>

      {/* Main Container */}
      <div className="flex flex-1 md:min-h-0 md:overflow-hidden">
        {/* Desktop & Tablet Locked Sidebar (Identical to StudentLayout & AdminSidebar) */}
        <aside
          data-lenis-prevent
          className="hidden md:flex w-64 h-full border-r border-[#D1D1D1]/60 bg-white flex-col justify-between shrink-0 p-4 select-none z-20 overflow-hidden"
        >
          <div className="space-y-1.5 overflow-y-auto no-scrollbar overscroll-contain flex-1 min-h-0">
            <p className="px-3 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
              {currentUser?.isDepartmentCoordinator ? "Menu Koordinator Guru" : "Menu Utama Guru"}
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/teacher"
                  ? pathname === "/teacher"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-heading font-semibold transition-all duration-150",
                    isActive
                      ? "bg-[#D6EFFF] text-slate-900 shadow-2xs border border-[#5CC0F7]/40 font-bold"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        isActive ? "text-[#0284c7]" : "text-slate-400"
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}

            {currentUser?.department && (
              <div className="mt-4 mx-1 p-3 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30 space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Kelompok Guru</span>
                </div>
                <p className="text-xs font-heading font-bold text-slate-900">
                  {currentUser.department}
                </p>
                {currentUser.isDepartmentCoordinator && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-heading font-semibold text-[#0284c7] bg-[#D6EFFF] border border-[#5CC0F7]/40 px-2 py-0.5 rounded-full">
                    <Crown className="w-3 h-3" />
                    Koordinator
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-1.5 mt-auto shrink-0">
            <p className="px-3 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
              Pengaturan
            </p>
            <button
              type="button"
              onClick={openNotifications}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-slate-400" />
                Notifikasi
              </span>
              {unreadCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#5CC0F7] text-white text-[10px] flex items-center justify-center font-bold leading-none shrink-0">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <User className="w-4 h-4 text-slate-400" />
                Akun
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">
                {currentUser?.isDepartmentCoordinator ? "Koordinator" : "Guru"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-2xl text-xs font-heading font-semibold text-rose-600 hover:bg-rose-50 transition text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-500" />
              Keluar Portal
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main
          data-lenis-prevent
          className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 md:pb-8 w-full min-w-0 overflow-x-hidden md:h-full md:overflow-y-auto md:overscroll-contain"
        >
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Curved Bottom Navigation (Identical to Student/Admin/Merchant) */}
      <CurvedMobileNav
        items={mobileTabs}
        activeId={activeMobileTab?.id || mobileTabs[0].id}
        zIndexClass="z-40"
      />

      {/* Notification Modal */}
      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notifikasi Guru"
        description="Pemberitahuan transaksi pembayaran dan top-up saldo"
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
          <div className="space-y-2.5 max-h-96 overflow-y-auto no-scrollbar">
            {liveNotifications.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                <p className="text-xs font-heading font-semibold text-slate-600">
                  Belum ada notifikasi baru
                </p>
              </div>
            ) : (
              liveNotifications.map((notif) => (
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
                  <p className="text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Account Modal (Identical to StudentLayout Account Modal) */}
      <Modal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={`Profil ${currentUser?.fullName || "Guru"}`}
        description="Informasi akun guru pada ekosistem KantinPay"
      >
        <div className="py-2 space-y-4">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30">
            <div className="w-12 h-12 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center font-bold text-lg font-heading shrink-0">
              {currentUser?.fullName?.slice(0, 2).toUpperCase() || "GR"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-heading font-bold text-slate-900 text-sm truncate">
                  {currentUser?.fullName || "Guru"}
                </h4>
                {currentUser?.isDepartmentCoordinator && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D6EFFF] text-[#0284c7] text-[10px] font-heading font-semibold border border-[#5CC0F7]/40">
                    <Crown className="w-3 h-3" />
                    Koordinator
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {currentUser?.isDepartmentCoordinator ? "Koordinator" : "Guru"} •{" "}
                {currentUser?.department || "Staf Sekolah"}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Wallet className="w-3.5 h-3.5 text-slate-400" />
                Saldo Pribadi
              </span>
              <span className="font-heading font-bold text-[#0284c7]">
                {formatRupiah(currentUser?.balance ?? 0)}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                Kelompok &amp; NIP
              </span>
              <span className="font-semibold text-slate-800">
                {currentUser?.department || "-"}
                {currentUser?.nip ? ` • ${currentUser.nip}` : ""}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                Email
              </span>
              <span className="font-semibold text-slate-800">
                {currentUser?.email || "-"}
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

            <div className="flex items-center justify-between py-2">
              <span className="text-slate-500 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Status Akun
              </span>
              <span className="font-semibold text-[#0284c7] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aktif &amp; Terverifikasi
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                setLogoutOpen(true);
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
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="Keluar dari Portal Guru"
        description="Apakah Anda yakin ingin keluar dari sesi akun ini?"
        maxWidth="sm"
      >
        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            size="md"
            onClick={() => setLogoutOpen(false)}
            className="flex-1 rounded-2xl"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleLogout}
            className="flex-1 rounded-2xl bg-rose-600 hover:bg-rose-700"
          >
            Ya, Keluar
          </Button>
        </div>
      </Modal>

      {/* Deleted Account Modal */}
      <Modal
        isOpen={accountDeletedOpen}
        onClose={handleLogout}
        title="Akun Telah Dihapus"
        description="Sesi Anda dihentikan secara otomatis"
        maxWidth="sm"
      >
        <div className="space-y-4 py-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Akun Anda telah dihapus oleh Pengurus Koperasi. Silakan hubungi koperasi sekolah untuk informasi lebih lanjut.
          </p>
          <Button
            variant="primary"
            size="md"
            onClick={handleLogout}
            className="w-full rounded-2xl"
          >
            Tutup & Kembali ke Login
          </Button>
        </div>
      </Modal>
    </div>
  );
}
