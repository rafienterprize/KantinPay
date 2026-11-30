"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Store,
  Home,
  BarChart3,
  User,
  Bell,
  Search,
  Filter,
  Menu,
  X,
} from "lucide-react";

interface MerchantLayoutProps {
  children: React.ReactNode;
}

export function MerchantLayout({ children }: MerchantLayoutProps) {
  const pathname = usePathname();
  const [showSidebar, setShowSidebar] = useState(false);

  const navItems = [
    { href: "/merchant", icon: Home, label: "Beranda", badge: null },
    { href: "/merchant/analytics", icon: BarChart3, label: "Data Siswa", badge: "Aktive" },
    { href: "/merchant/transactions", icon: Store, label: "Data Per Kelas", badge: "Waktu" },
    { href: "/merchant/orders", icon: Bell, label: "Data Kantin", badge: "Berdiri" },
    { href: "/merchant/settlements", icon: User, label: "Rekap Pencairan", badge: "Harinya" },
  ];

  const getCurrentLabel = () => {
    const current = navItems.find((item) => item.href === pathname);
    return current ? current.label : "MENU | UTAMA KOPERASI";
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200 fixed left-0 top-0 h-full">
        {/* Logo Section */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg border-2 border-[#5CC0F7] flex items-center justify-center">
              <span className="font-heading font-bold text-sm text-[#5CC0F7]">K</span>
            </div>
            <span className="font-heading font-bold text-base text-slate-900">
              Kantin<span className="text-[#5CC0F7]">Pay</span>
            </span>
          </div>
        </div>

        {/* Menu Label */}
        <div className="px-6 py-4">
          <span className="text-xs font-heading font-semibold text-slate-400 uppercase tracking-wider">
            Menu | Utama Koperasi
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-4 py-3 rounded-xl font-heading font-medium text-sm transition ${
                  isActive
                    ? "bg-[#D6EFFF] text-[#5CC0F7]"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-xs text-slate-400">{item.badge}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section - Notifications & Account */}
        <div className="p-4 border-t border-slate-200 space-y-1">
          <Link
            href="/merchant/notifications"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition"
          >
            <Bell className="w-4 h-4" />
            <span className="font-heading font-medium text-sm">Notifikasi</span>
            <span className="ml-auto w-5 h-5 rounded-full bg-[#5CC0F7] text-white text-xs font-bold flex items-center justify-center">
              3
            </span>
          </Link>
          <Link
            href="/merchant/account"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition"
          >
            <User className="w-4 h-4" />
            <span className="font-heading font-medium text-sm">Akses</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full w-72 bg-white border-r border-slate-200 z-50 transform transition-transform duration-300 lg:hidden ${
          showSidebar ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg border-2 border-[#5CC0F7] flex items-center justify-center">
                <span className="font-heading font-bold text-sm text-[#5CC0F7]">K</span>
              </div>
              <span className="font-heading font-bold text-base text-slate-900">
                Kantin<span className="text-[#5CC0F7]">Pay</span>
              </span>
            </div>
            <button
              onClick={() => setShowSidebar(false)}
              className="p-2 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>
          </div>

          {/* Menu Label */}
          <div className="px-6 py-4">
            <span className="text-xs font-heading font-semibold text-slate-400 uppercase tracking-wider">
              Menu | Utama Koperasi
            </span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setShowSidebar(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl font-heading font-medium text-sm transition ${
                    isActive
                      ? "bg-[#D6EFFF] text-[#5CC0F7]"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-xs text-slate-400">{item.badge}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Bottom Section */}
          <div className="p-4 border-t border-slate-200 space-y-1">
            <Link
              href="/merchant/notifications"
              onClick={() => setShowSidebar(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition"
            >
              <Bell className="w-4 h-4" />
              <span className="font-heading font-medium text-sm">Notifikasi</span>
              <span className="ml-auto w-5 h-5 rounded-full bg-[#5CC0F7] text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
            </Link>
            <Link
              href="/merchant/account"
              onClick={() => setShowSidebar(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition"
            >
              <User className="w-4 h-4" />
              <span className="font-heading font-medium text-sm">Akses</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:ml-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between gap-4">
              {/* Menu Button (Mobile) */}
              <button
                onClick={() => setShowSidebar(true)}
                className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
              >
                <Menu className="w-5 h-5 text-slate-600" />
              </button>

              {/* Page Title (Mobile) */}
              <span className="lg:hidden text-sm font-heading font-semibold text-slate-700">
                {getCurrentLabel()}
              </span>

              {/* Search Bar (Desktop) */}
              <div className="hidden lg:flex flex-1 max-w-md">
                <div className="relative w-full">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari..."
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5CC0F7]/20 focus:border-[#5CC0F7]"
                  />
                </div>
              </div>

              {/* Filter Button */}
              <button className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition">
                <Filter className="w-4 h-4 text-slate-600" />
                <span className="text-sm font-heading font-medium text-slate-700">Filter</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
