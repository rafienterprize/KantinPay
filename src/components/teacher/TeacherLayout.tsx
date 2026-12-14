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
  Wallet,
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
} from "lucide-react";
import { NotificationItem } from "@/types";
import { cn } from "@/lib/utils";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";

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

export function TeacherLayout({
  children,
  user: propUser,
  searchTerm = "",
  onSearchChange,
}: TeacherLayoutProps) {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<TeacherLayoutUser | null>(propUser || null);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [accountDeletedOpen, setAccountDeletedOpen] = useState(false);

  useEffect(() => {
    if (propUser) setCurrentUser(propUser);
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

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    window.location.replace("/login");
  };

  const navItems = [
    { label: "Beranda", href: "/teacher", icon: LayoutDashboard },
    { label: "Bayar Kantin", href: "/teacher/pay", icon: Wallet },
    {
      label: currentUser?.isDepartmentCoordinator ? "Rekan Guru & Top-Up" : "Rekan Guru",
      href: "/teacher/colleagues",
      icon: Users,
    },
  ];

  return (
    <div className="min-h-screen md:h-dvh md:overflow-hidden bg-[#F8FAFC] flex flex-col selection:bg-[#D6EFFF]">
      {/* Top Navbar */}
      <header className="sticky top-0 md:static z-30 h-16 shrink-0 bg-white/95 backdrop-blur-md border-b border-[#D1D1D1]/60 px-4 sm:px-6 flex items-center justify-between gap-4">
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
          <span className="font-heading font-bold text-lg tracking-tight text-slate-900">
            Kantin<span className="text-[#5CC0F7]">Pay</span>
          </span>
        </Link>

        {onSearchChange && (
          <div className="hidden sm:flex items-center flex-1 max-w-md ml-auto">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari rekan guru atau transaksi..."
                className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs focus:outline-none focus:border-[#5CC0F7] focus:bg-white transition"
              />
            </div>
          </div>
        )}
      </header>

      {/* Main Container */}
      <div className="flex flex-1 md:min-h-0 md:overflow-hidden">
        {/* Desktop & Tablet Locked Sidebar */}
        <aside
          data-lenis-prevent
          className="hidden md:flex w-64 h-full bg-white border-r border-[#D1D1D1]/60 flex-col justify-between shrink-0 py-6 px-4 select-none z-20 overflow-hidden"
        >
          <div className="space-y-6 overflow-y-auto no-scrollbar overscroll-contain flex-1 min-h-0">
            <div>
              <p className="px-3.5 mb-2 text-[10px] font-heading font-bold text-slate-400 uppercase tracking-wider">
                Menu Utama Guru
              </p>
              <nav className="space-y-1">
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
                        "flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-heading font-semibold transition-all duration-150",
                        isActive
                          ? "bg-[#D6EFFF] text-[#0284c7] shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {currentUser?.department && (
              <div className="px-3.5 py-3 rounded-2xl bg-[#D6EFFF]/45 border border-[#5CC0F7]/30">
                <span className="text-[10px] font-heading font-bold text-[#0284c7] uppercase tracking-wider block">
                  Kelompok Guru
                </span>
                <span className="text-xs font-heading font-bold text-slate-900 mt-0.5 block">
                  {currentUser.department}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1 pt-4 border-t border-slate-100 mt-auto shrink-0">
            <p className="px-3.5 mb-2 text-[10px] font-heading font-bold text-slate-400 uppercase tracking-wider">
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
              <span className="text-[10px] text-slate-400 font-normal">
                {currentUser?.isDepartmentCoordinator ? "Koordinator" : "Guru"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-rose-500 hover:bg-rose-50 transition text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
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

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-3 py-2 flex items-center justify-around z-30">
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
                "flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[10px] font-heading font-semibold",
                isActive ? "text-[#0284c7]" : "text-slate-500"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={openNotifications}
          className="relative flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[10px] font-heading font-semibold text-slate-500"
        >
          <Bell className="w-4 h-4" />
          <span>Notif</span>
          {unreadCount > 0 && (
            <span className="absolute top-0 right-1 w-4 h-4 rounded-full bg-[#5CC0F7] text-white text-[9px] flex items-center justify-center font-bold">
              {unreadCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setAccountOpen(true)}
          className="flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[10px] font-heading font-semibold text-slate-500"
        >
          <User className="w-4 h-4" />
          <span>Akun</span>
        </button>
      </nav>

      {/* Notification Modal */}
      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notifikasi Guru"
        description="Pemberitahuan transaksi pembayaran dan top-up saldo"
        maxWidth="lg"
      >
        <div className="space-y-3 py-2 max-h-96 overflow-y-auto no-scrollbar">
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
                <p className="text-xs text-slate-600 leading-relaxed">{notif.message}</p>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Account Modal */}
      <Modal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        title="Informasi Akun Guru"
        description="Profil akun portal KantinPay Anda"
        maxWidth="md"
      >
        <div className="space-y-4 py-2">
          <div className="p-4 rounded-2xl bg-[#D6EFFF]/50 border border-[#5CC0F7]/30 flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center font-heading font-bold text-lg shrink-0">
              {currentUser?.fullName?.charAt(0)?.toUpperCase() || "G"}
            </div>
            <div className="min-w-0">
              <h4 className="font-heading font-bold text-sm text-slate-900 truncate">
                {currentUser?.fullName || "Guru"}
              </h4>
              <p className="text-xs text-[#0284c7] font-heading font-semibold flex items-center gap-1">
                {currentUser?.isDepartmentCoordinator && <Crown className="w-3.5 h-3.5" />}
                {currentUser?.isDepartmentCoordinator ? "Koordinator Guru" : "Guru"} •{" "}
                {currentUser?.department || "-"}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-slate-400" />
              <span className="text-slate-700">{currentUser?.email || "-"}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-slate-400" />
              <span className="text-slate-700">{currentUser?.whatsappNumber || "-"}</span>
            </div>
            {currentUser?.nip && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <span className="text-slate-700">NIP: {currentUser.nip}</span>
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => {
              setAccountOpen(false);
              setLogoutOpen(true);
            }}
            className="w-full rounded-2xl border-rose-200 text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            Keluar Portal
          </Button>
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
