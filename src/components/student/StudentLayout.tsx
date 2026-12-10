"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  LayoutDashboard,
  Users,
  Bell,
  User as UserIcon,
  LogOut,
  Crown,
  AlertTriangle,
  Search,
  SlidersHorizontal,
  Plus,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Wallet,
  GraduationCap,
  CreditCard,
  EyeOff,
  Eye,
} from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { BottomTabBar } from "@/components/navigation/BottomTabBar";
import { NotificationItem, ClassLeaderTopUpLog } from "@/types";

export interface StudentLayoutUser {
  id: string;
  fullName: string;
  email?: string;
  role?: "student" | "admin" | "merchant";
  studentId?: string;
  className: string;
  isClassLeader: boolean;
  privacyMode?: boolean;
  balance?: number;
  whatsappNumber?: string;
}

interface StudentLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
  user?: StudentLayoutUser | null;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  onFilterClick?: () => void;
  actionButton?: {
    label: string;
    onClick: () => void;
  };
  notifications?: NotificationItem[];
  pendingTopUps?: ClassLeaderTopUpLog[];
}

// Module-level cache prevents sidebar text/role from blinking between route transitions
let cachedStudentUser: StudentLayoutUser | null = null;

export function StudentLayout({
  children,
  pageTitle = "Dashboard Siswa",
  user,
  searchTerm = "",
  onSearchChange,
  onFilterClick,
  actionButton,
  notifications = [],
  pendingTopUps = [],
}: StudentLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [accountDeletedModalOpen, setAccountDeletedModalOpen] = useState(false);
  const [privacyEnabled, setPrivacyEnabled] = useState(Boolean(user?.privacyMode));
  const [privacyLoading, setPrivacyLoading] = useState(false);

  // Detect account deletion in real time (on focus, periodic poll, or page event)
  useEffect(() => {
    const triggerDeleted = () => {
      cachedStudentUser = null;
      setAccountDeletedModalOpen(true);
    };

    const verifyAccountAlive = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.status === 401) {
          const data = await res.json().catch(() => ({}));
          if (data?.accountDeleted) {
            triggerDeleted();
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    window.addEventListener("kantinpay:account-deleted", triggerDeleted);
    window.addEventListener("focus", verifyAccountAlive);
    const interval = setInterval(verifyAccountAlive, 6000);

    return () => {
      window.removeEventListener("kantinpay:account-deleted", triggerDeleted);
      window.removeEventListener("focus", verifyAccountAlive);
      clearInterval(interval);
    };
  }, []);

  const handleCloseDeletedAccount = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    cachedStudentUser = null;
    window.location.href = "/login";
  };

  useEffect(() => {
    if (user && typeof user.privacyMode === "boolean") {
      setPrivacyEnabled(user.privacyMode);
    }
  }, [user?.privacyMode]);

  const handleTogglePrivacyInModal = async () => {
    if (privacyLoading) return;
    const nextVal = !privacyEnabled;
    setPrivacyLoading(true);
    try {
      const res = await fetch("/api/student/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ privacyMode: nextVal }),
      });
      if (res.ok) {
        setPrivacyEnabled(nextVal);
        setStableUser((prev) => {
          const updated = prev ? { ...prev, privacyMode: nextVal } : prev;
          if (updated) cachedStudentUser = updated;
          return updated;
        });
        window.dispatchEvent(new Event("kantinpay:privacy-changed"));
      }
    } finally {
      setPrivacyLoading(false);
    }
  };
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [hasReadNotif, setHasReadNotif] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [seenNotifCount, setSeenNotifCount] = useState(0);
  const [stableUser, setStableUser] = useState<StudentLayoutUser | null>(
    user ?? cachedStudentUser
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = parseInt(sessionStorage.getItem("student_notif_seen") || "0", 10);
      setSeenNotifCount(isNaN(saved) ? 0 : saved);
    }

    const fetchStudentNotifs = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setLiveNotifications(data.notifications || []);
        }
      } catch {
        // ignore
      }
    };

    fetchStudentNotifs();
    window.addEventListener("focus", fetchStudentNotifs);
    const interval = setInterval(fetchStudentNotifs, 10000);
    return () => {
      window.removeEventListener("focus", fetchStudentNotifs);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (user) {
      cachedStudentUser = user;
      setStableUser(user);
    }
  }, [user]);

  const activeUser = user ?? stableUser;

  useEffect(() => {
    if (activeUser) {
      document.title = activeUser.isClassLeader
        ? "Dashboard Ketua Kelas"
        : "Dashboard Siswa";
    }
  }, [activeUser?.isClassLeader]);

  const menuItems = [
    {
      label: "Beranda",
      href: "/student",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      label: "Bayar Kantin",
      href: "/student/pay",
      icon: CreditCard,
      badge: "Bayar",
    },
    {
      label: "Data Siswa",
      href: "/student/classmates",
      icon: Users,
      badge: activeUser?.className ? "Kelas" : "Siswa",
    },
  ];

  // Merge live Neon notifications with any prop notifications (deduplicated by id)
  const mergedNotifications = React.useMemo(() => {
    const map = new Map<string, NotificationItem>();
    liveNotifications.forEach((n) => map.set(n.id, n));
    notifications.forEach((n) => {
      if (!map.has(n.id)) map.set(n.id, n);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [liveNotifications, notifications]);

  const pendingCount = pendingTopUps.filter((l) => l.status === "pending").length;
  const rawNotificationCount =
    mergedNotifications.length + (activeUser?.isClassLeader ? pendingCount : 0);
  const notificationCount = hasReadNotif
    ? Math.max(0, rawNotificationCount - seenNotifCount)
    : Math.max(0, rawNotificationCount - seenNotifCount);

  const openStudentNotifications = () => {
    setNotificationOpen(true);
    setHasReadNotif(true);
    setSeenNotifCount(rawNotificationCount);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("student_notif_seen", String(rawNotificationCount));
    }
  };

  const handleLogout = async () => {
    cachedStudentUser = null;
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col selection:bg-[#D6EFFF]">
      {/* Top Navbar matching AdminNavbar */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#D1D1D1]/60 px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand Logo & Brand Name */}
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/student" className="flex items-center gap-2.5 group">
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
        </div>

        {/* Right Controls: Search, Filter, Action Button (Identical to AdminNavbar) */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Search bar */}
          <div className="w-32 sm:w-64 md:w-80">
            <Input
              value={searchTerm}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Cari..."
              icon={<Search className="w-4 h-4 text-slate-400" />}
              className="h-10 py-1.5 text-xs rounded-2xl bg-slate-50 border-slate-200"
            />
          </div>

          {/* Filter Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={onFilterClick}
            className="rounded-2xl border-slate-200 text-xs px-3.5 h-10 gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Filter</span>
          </Button>

          {/* Optional Action Button (e.g. Top Up Teman for Class Leader) */}
          {actionButton && (
            <Button
              variant="primary"
              size="sm"
              onClick={actionButton.onClick}
              className="rounded-2xl text-xs px-4 h-10 gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{actionButton.label}</span>
            </Button>
          )}
        </div>
      </header>

      {/* Main Container with Sidebar + Content (Identical to AdminLayout) */}
      <div className="flex flex-1">
        {/* Desktop Sidebar Spacer */}
        <div className="hidden md:block w-64 shrink-0" aria-hidden="true" />

        {/* Desktop Fixed Sidebar (Identical to AdminSidebar) */}
        <div className="hidden md:block">
          <aside className="fixed top-16 left-0 bottom-0 w-64 border-r border-[#D1D1D1]/60 bg-white flex flex-col justify-between shrink-0 p-4 select-none z-20">
            {/* Top Navigation Items */}
            <div className="space-y-1.5 overflow-y-auto">
              <p className="px-3 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
                {activeUser?.isClassLeader ? "Menu Ketua Kelas" : "Menu Utama Siswa"}
              </p>

              {menuItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;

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
                          "w-4 h-4",
                          isActive ? "text-[#0284c7]" : "text-slate-400"
                        )}
                      />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={cn(
                          "text-[10px] px-2 py-0.5 rounded-full font-medium",
                          isActive
                            ? "bg-[#5CC0F7] text-white"
                            : "bg-slate-100 text-slate-500"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}

              {/* Class Category Indicator Pill */}
              {activeUser?.className && (
                <div className="mt-4 mx-1 p-3 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-heading font-semibold text-[#0284c7] uppercase tracking-wider">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Kategori Kelas</span>
                  </div>
                  <p className="text-xs font-heading font-bold text-slate-900">
                    {activeUser.className}
                  </p>
                  {activeUser.isClassLeader && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-heading font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      <Crown className="w-3 h-3" />
                      Ketua Kelas
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Items: Notification, Account & Logout (Identical to AdminSidebar) */}
            <div className="pt-4 border-t border-slate-100 space-y-1.5 mt-auto shrink-0">
              <p className="px-3 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
                Pengaturan
              </p>

              <button
                onClick={openStudentNotifications}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-slate-400" />
                  <span>Notifikasi</span>
                </div>
                {notificationCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#5CC0F7] text-white text-[10px] flex items-center justify-center font-bold">
                    {notificationCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setAccountOpen(true)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <UserIcon className="w-4 h-4 text-slate-400" />
                  <span>Akun</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {activeUser?.isClassLeader ? "Ketua" : "Siswa"}
                </span>
              </button>

              <button
                onClick={() => setShowLogoutModal(true)}
                className="w-full flex items-center gap-3 px-3.5 py-2 rounded-2xl text-xs font-heading font-semibold text-rose-600 hover:bg-rose-50 transition text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
                <span>Keluar Portal</span>
              </button>
            </div>
          </aside>
        </div>

        {/* Dynamic Content Area — full fluid width matching AdminLayout */}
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

      {/* Mobile Native Bottom Tab Bar with Smooth Sliding Pill */}
      <BottomTabBar
        role="student"
        notificationCount={notificationCount}
        onOpenNotification={openStudentNotifications}
        onOpenAccount={() => setAccountOpen(true)}
      />

      {/* Notification Modal */}
      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notifikasi Kelas & Saldo"
        description={`Pemberitahuan aktivitas terbaru kelas ${user?.className || ""}`}
        maxWidth="lg"
      >
        <div className="space-y-4 py-2">
          {/* Class Leader Top-Up History */}
          {user?.isClassLeader && pendingTopUps.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500">
                Riwayat Pengajuan Top-Up Ketua Kelas
              </h4>
              {pendingTopUps.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <Badge
                      variant={
                        log.status === "approved"
                          ? "success"
                          : log.status === "rejected"
                          ? "danger"
                          : "warning"
                      }
                      size="sm"
                    >
                      {log.status === "approved"
                        ? "Disetujui Admin"
                        : log.status === "rejected"
                        ? "Ditolak"
                        : "Menunggu Admin"}
                    </Badge>
                    <span className="text-[10px] text-slate-400">
                      {new Date(log.createdAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      WIB
                    </span>
                  </div>
                  <h5 className="font-heading font-semibold text-xs text-slate-900">
                    Top-Up {log.targetStudentName} ({formatRupiah(log.amount)})
                  </h5>
                  <p className="text-xs text-slate-500">
                    Notifikasi telah dikirim ke Admin Koperasi untuk verifikasi.
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Student Notifications */}
          <div className="space-y-2.5">
            <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500">
              Pemberitahuan Akun
            </h4>
            {mergedNotifications.length > 0 ? (
              mergedNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <Badge
                      variant={
                        notif.type === "success"
                          ? "success"
                          : notif.type === "error"
                          ? "danger"
                          : "primary"
                      }
                      size="sm"
                    >
                      {notif.title}
                    </Badge>
                    <span className="text-[10px] text-slate-400">
                      {new Date(notif.createdAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      WIB
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{notif.message}</p>
                </div>
              ))
            ) : (
              <div className="p-6 text-center rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-400">
                Belum ada notifikasi baru untuk akun Anda.
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Account Info Modal (Identical style to AdminLayout Account Modal) */}
      <Modal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={`Profil ${user?.fullName || "Siswa"}`}
        description="Informasi akun siswa pada ekosistem KantinPay"
      >
        <div className="py-2 space-y-4">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#D6EFFF]/40 border border-[#5CC0F7]/30">
            <div className="w-12 h-12 rounded-2xl bg-[#5CC0F7] text-white flex items-center justify-center font-bold text-lg font-heading">
              {user?.fullName?.slice(0, 2).toUpperCase() || "SW"}
            </div>
            <div>
              <h4 className="font-heading font-bold text-slate-900 text-sm flex items-center gap-1.5">
                {user?.fullName || "Siswa"}
                {user?.isClassLeader && (
                  <Crown className="w-4 h-4 text-amber-500" />
                )}
              </h4>
              <p className="text-xs text-slate-500">
                {user?.isClassLeader
                  ? `Ketua Kelas ${user.className}`
                  : `Siswa Kelas ${user?.className || "-"}`}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Wallet className="w-3.5 h-3.5 text-slate-400" />
                Saldo Pribadi
              </span>
              <span className="font-heading font-bold text-emerald-600">
                {formatRupiah(user?.balance || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                Kelas & NIS
              </span>
              <span className="font-semibold text-slate-800">
                {user?.className || "-"} • {user?.studentId || "-"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                Email
              </span>
              <span className="font-semibold text-slate-800">
                {user?.email || "-"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                Nomor WhatsApp
              </span>
              <span className="font-semibold text-slate-800">
                {user?.whatsappNumber || "-"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5CC0F7]" />
                Tingkat Akses
              </span>
              <Badge variant={user?.isClassLeader ? "warning" : "primary"} size="sm">
                {user?.isClassLeader ? "Ketua Kelas (Akses Top-Up)" : "Siswa Reguler"}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-slate-500 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Status Akun
              </span>
              <span className="font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aktif & Terverifikasi
              </span>
            </div>
          </div>

          {/* Mode Privasi Saldo & Transaksi */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#D6EFFF] text-[#0284c7] flex items-center justify-center shrink-0">
                  {privacyEnabled ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-heading font-bold text-slate-900">
                    Privasi Saldo &amp; Transaksi
                  </p>
                  <p className="text-[11px] text-[#0284c7] font-semibold">
                    {privacyEnabled ? "ON • Disembunyikan dari teman" : "OFF • Terlihat di daftar kelas"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={privacyEnabled}
                disabled={privacyLoading}
                onClick={handleTogglePrivacyInModal}
                className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  privacyEnabled ? "bg-[#5CC0F7]" : "bg-slate-300"
                } ${privacyLoading ? "opacity-60" : ""}`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                    privacyEnabled ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Berlaku <strong className="text-slate-800">timbal balik</strong>: jika ON, teman tidak dapat melihat saldo/transaksi Anda dan Anda juga tidak dapat melihat milik teman. <strong className="text-slate-800">Ketua Kelas &amp; Admin Koperasi tetap dapat melihat</strong>.
            </p>
          </div>

          {/* Mobile Logout Button inside Account Modal */}
          <div className="pt-3 border-t border-slate-100 md:hidden">
            <button
              onClick={() => {
                setAccountOpen(false);
                setShowLogoutModal(true);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-heading font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Portal</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Account Deleted by Koperasi Modal */}
      <Modal
        isOpen={accountDeletedModalOpen}
        onClose={handleCloseDeletedAccount}
        title="Akun Anda Telah Dihapus"
        description="Pemberitahuan status akun dari Koperasi Sekolah"
        disableBackdropClick={true}
        showCloseButton={false}
        maxWidth="sm"
      >
        <div className="py-2 space-y-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Akun Anda telah dihapus oleh <strong className="text-slate-900">Koperasi Sekolah</strong>. Klik tombol tutup untuk kembali ke halaman login.
          </p>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleCloseDeletedAccount}
            className="w-full rounded-2xl"
          >
            Tutup
          </Button>
        </div>
      </Modal>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-[90%] max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-center w-12 h-12 mx-auto rounded-full bg-rose-100">
              <AlertTriangle className="w-6 h-6 text-rose-600" />
            </div>

            <h3 className="text-center text-lg font-heading font-bold text-slate-900">
              Konfirmasi Keluar
            </h3>

            <p className="text-center text-sm text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin keluar dari akun siswa?
            </p>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl font-heading font-semibold text-sm text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  setShowLogoutModal(false);
                  handleLogout();
                }}
                className="flex-1 px-4 py-2.5 rounded-xl font-heading font-semibold text-sm text-white bg-rose-600 hover:bg-rose-700 transition cursor-pointer"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
