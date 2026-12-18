"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

interface MerchantNavbarProps {
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  onFilterClick?: () => void;
  showSearch?: boolean;
}

export function MerchantNavbar({
  searchTerm = "",
  onSearchChange,
  onFilterClick,
  showSearch = true,
}: MerchantNavbarProps) {
  const pathname = usePathname();
  const isHomeDashboard = pathname === "/merchant";

  return (
    <header className="sticky top-0 md:static z-30 h-16 shrink-0 bg-white border-b border-[#D1D1D1]/60 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Brand Logo & Brand Name */}
      <div className="flex items-center gap-3 shrink-0">
        <Link href="/merchant" className="flex items-center gap-2.5 group">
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

      {/* Right Controls: Search and Filter (hidden on Home Dashboard) */}
      {showSearch && !isHomeDashboard && (
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Search bar */}
          {onSearchChange && (
            <div className="w-32 sm:w-64 md:w-80">
              <Input
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari transaksi..."
                icon={<Search className="w-4 h-4 text-slate-400" />}
                className="h-10 py-1.5 text-xs rounded-2xl bg-slate-50 border-slate-200"
              />
            </div>
          )}

          {/* Filter Button */}
          {onFilterClick && (
            <Button
              variant="outline"
              size="sm"
              onClick={onFilterClick}
              className="rounded-2xl border-slate-200 text-xs px-3 sm:px-3.5 h-10 gap-1.5 shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Filter</span>
            </Button>
          )}
        </div>
      )}
    </header>
  );
}
