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
    { href: "/merchant", icon: Home, label: "Dashboard", active: pathname === "/merchant" },
    { href: "/merchant/analytics", icon: BarChart3, label: "Analytic Page", active: pathname === "/merchant/analytics" },
    { href: "/merchant/notifications", icon: Bell, label: "Notification", active: pathname === "/merchant/notifications" },
    { href: "/merchant/account", icon: User, label: "Account", active: pathname === "/merchant/account" },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo & Brand */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="lg:hidden p-2 rounded-xl hover:bg-slate-100 transition"
              >
                {showSidebar ? (
                  <X className="w-5 h-5 text-slate-600" />
                ) : (
                  <Menu className="w-5 h-5 text-slate-600" />
                )}
              </button>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-[#5CC0F7] flex items-center justify-center">
                  <Store className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="font-heading font-bold text-lg text-slate-900 block">
                    Kantin<span className="text-[#5CC0F7]">Pay</span>
                  </span>
                  <span className="text-xs text-slate-500">Merchant Portal</span>
                </div>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl font-heading font-semibold text-sm transition ${
                      item.active
                        ? "bg-[#5CC0F7] text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Current Page Badge (Mobile) */}
            <div className="lg:hidden px-3 py-1.5 rounded-full bg-slate-100">
              <span className="text-xs font-heading font-semibold text-slate-700">
                {navItems.find((item) => item.active)?.label || "Dashboard"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full w-72 bg-white border-r border-slate-200 z-40 transform transition-transform duration-300 lg:hidden ${
          showSidebar ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 space-y-6">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-[#5CC0F7] flex items-center justify-center">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-heading font-bold text-lg text-slate-900 block">
                Kantin<span className="text-[#5CC0F7]">Pay</span>
              </span>
              <span className="text-xs text-slate-500">Merchant Portal</span>
            </div>
          </div>

          {/* Mobile Navigation */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setShowSidebar(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-heading font-semibold text-sm transition ${
                    item.active
                      ? "bg-[#5CC0F7] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 lg:hidden z-30">
        <div className="grid grid-cols-4 gap-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 px-3 rounded-xl transition ${
                  item.active
                    ? "bg-[#5CC0F7]/10 text-[#5CC0F7]"
                    : "text-slate-600"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-heading font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Bottom Padding for Mobile Nav */}
      <div className="h-20 lg:hidden" />
    </div>
  );
}
