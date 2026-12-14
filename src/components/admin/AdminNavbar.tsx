"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, SlidersHorizontal, Plus, Menu } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

interface AdminNavbarProps {
  pageTitle?: string;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  onFilterClick?: () => void;
  onOpenMobileMenu?: () => void;
  notificationCount?: number;
  actionButton?: {
    label: string;
    onClick: () => void;
  };
}

export function AdminNavbar({
  pageTitle = "Panel Koperasi",
  searchTerm = "",
  onSearchChange,
  onFilterClick,
  onOpenMobileMenu,
  notificationCount = 0,
  actionButton,
}: AdminNavbarProps) {
  return (
    <header className="sticky top-0 md:static z-30 h-16 shrink-0 bg-white border-b border-[#D1D1D1]/60 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Mobile Menu Button + Brand Logo & Brand Name */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="md:hidden relative w-10 h-10 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#5CC0F7] text-white text-[9px] font-bold flex items-center justify-center">
                {notificationCount > 9 ? "9+" : notificationCount}
              </span>
            )}
          </button>
        )}
        <Link href="/admin" className="flex items-center gap-2.5 group">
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

      {/* Right Controls: Search, Filter, and Action Button */}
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
          className="rounded-2xl border-slate-200 text-xs px-3 sm:px-3.5 h-10 gap-1.5 shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden sm:inline">Filter</span>
        </Button>

        {/* Action Button (e.g. Add Student / Add Tenant) */}
        {actionButton && (
          <Button
            variant="primary"
            size="sm"
            onClick={actionButton.onClick}
            className="rounded-2xl text-xs px-3 sm:px-4 h-10 gap-1.5 shadow-2xs shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{actionButton.label}</span>
          </Button>
        )}
      </div>
    </header>
  );
}
