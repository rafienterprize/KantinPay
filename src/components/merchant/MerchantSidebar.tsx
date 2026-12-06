"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  Bell,
  User,
  LogOut,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

interface MerchantSidebarProps {
  onOpenNotification?: () => void;
  onOpenAccount?: () => void;
  notificationCount?: number;
}

export function MerchantSidebar({
  onOpenNotification,
  onOpenAccount,
  notificationCount = 0,
}: MerchantSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const primaryNavItems = [
    {
      label: "Beranda",
      href: "/merchant",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      label: "Analitik Penjualan",
      href: "/merchant/analytics",
      icon: BarChart3,
      badge: "Analitik",
    },
  ];

  const handleLogout = async () => {
    setShowLogoutModal(false);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <>
      <aside className="fixed top-16 left-0 bottom-0 w-64 border-r border-[#D1D1D1]/60 bg-white flex flex-col justify-between shrink-0 p-4 select-none z-20">
        {/* Top Navigation Items */}
        <div className="space-y-1.5 overflow-y-auto">
          <p className="px-3 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
            Menu Utama Kantin
          </p>
          {primaryNavItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/merchant" && pathname.startsWith(item.href));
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
        </div>

        {/* Bottom Items: Pengaturan */}
        <div className="pt-4 border-t border-slate-100 space-y-1.5 mt-auto shrink-0">
          <p className="px-3 py-1 text-[10px] font-heading font-semibold text-slate-400 uppercase tracking-wider">
            Pengaturan
          </p>
          <button
            onClick={onOpenNotification}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-slate-400" />
              <span>Notifikasi</span>
            </div>
            {notificationCount > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#5CC0F7] text-white font-bold">
                {notificationCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenAccount}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-slate-400" />
              <span>Akun</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">
              Kantin
            </span>
          </button>

          <button
            onClick={() => setShowLogoutModal(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-heading font-semibold text-rose-500 hover:bg-rose-50 transition text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Portal</span>
          </button>
        </div>
      </aside>

      {/* Unified Logout Confirmation Modal */}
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
    </>
  );
}
