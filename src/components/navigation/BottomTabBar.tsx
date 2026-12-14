"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Briefcase,
  Store,
  Receipt,
  User,
  CreditCard,
  BarChart3,
  Bell,
} from "lucide-react";
import { CurvedMobileNav, CurvedNavItem } from "@/components/navigation/CurvedMobileNav";

interface BottomTabBarProps {
  role?: "student" | "admin" | "merchant";
  onOpenNotification?: () => void;
  onOpenAccount?: () => void;
  notificationCount?: number;
}

export function BottomTabBar({
  role = "admin",
  onOpenNotification,
  onOpenAccount,
  notificationCount = 0,
}: BottomTabBarProps) {
  const pathname = usePathname();

  const allAdminPages: CurvedNavItem[] = [
    { id: "admin-home", label: "Beranda", href: "/admin", icon: LayoutDashboard },
    { id: "admin-students", label: "Siswa", href: "/admin/students", icon: Users },
    { id: "admin-classes", label: "Kelas", href: "/admin/classes", icon: GraduationCap },
    { id: "admin-teachers", label: "Guru", href: "/admin/teachers", icon: Briefcase },
    { id: "admin-paylater", label: "PayLater", href: "/admin/paylater", icon: CreditCard },
    { id: "admin-tenants", label: "Kantin", href: "/admin/tenants", icon: Store },
    { id: "admin-settlement", label: "Rekap", href: "/admin/settlement", icon: Receipt },
  ];

  const currentAdminIdx = Math.max(
    0,
    allAdminPages.findIndex((item) =>
      item.href === "/admin"
        ? pathname === "/admin"
        : Boolean(item.href && (pathname === item.href || pathname.startsWith(`${item.href}/`)))
    )
  );

  // Sliding 4-item window across all 7 admin pages so the active page ALWAYS has the floating bubble
  // and clicking adjacent tabs smoothly reveals the remaining pages, while Akun stays pinned on the right.
  const adminWindowStart = Math.max(
    0,
    Math.min(currentAdminIdx - 1, allAdminPages.length - 4)
  );
  const visibleAdminPages = allAdminPages.slice(adminWindowStart, adminWindowStart + 4);

  const adminAccountTab: CurvedNavItem[] = onOpenAccount
    ? [
        {
          id: "admin-account",
          label: "Akun",
          onClick: onOpenAccount,
          icon: User,
          badgeCount: notificationCount,
        },
      ]
    : [];

  const adminTabs: CurvedNavItem[] = [...visibleAdminPages, ...adminAccountTab];

  const studentTabs: CurvedNavItem[] = [
    { id: "stu-home", label: "Beranda", href: "/student", icon: LayoutDashboard },
    { id: "stu-pay", label: "Bayar", href: "/student/pay", icon: CreditCard },
    { id: "stu-class", label: "Kelas", href: "/student/classmates", icon: Users },
    ...(onOpenNotification
      ? [
          {
            id: "stu-notif",
            label: "Notif",
            onClick: onOpenNotification,
            icon: Bell,
            badgeCount: notificationCount,
          },
        ]
      : []),
    ...(onOpenAccount
      ? [
          {
            id: "stu-account",
            label: "Akun",
            onClick: onOpenAccount,
            icon: User,
          },
        ]
      : []),
  ];

  const merchantTabs: CurvedNavItem[] = [
    { id: "mer-home", label: "Beranda", href: "/merchant", icon: LayoutDashboard },
    { id: "mer-analytics", label: "Analitik", href: "/merchant/analytics", icon: BarChart3 },
    ...(onOpenNotification
      ? [
          {
            id: "mer-notif",
            label: "Notif",
            onClick: onOpenNotification,
            icon: Bell,
            badgeCount: notificationCount,
          },
        ]
      : [{ id: "mer-notif", label: "Notif", href: "/merchant/notifications", icon: Bell }]),
    ...(onOpenAccount
      ? [
          {
            id: "mer-account",
            label: "Akun",
            onClick: onOpenAccount,
            icon: User,
          },
        ]
      : [{ id: "mer-account", label: "Akun", href: "/merchant/account", icon: User }]),
  ];

  const tabs =
    role === "student"
      ? studentTabs
      : role === "merchant"
      ? merchantTabs
      : adminTabs;

  const activeTab = tabs.find((tab) => {
    if (!tab.href) return false;
    if (tab.href === "/admin" || tab.href === "/student" || tab.href === "/merchant") {
      return pathname === tab.href;
    }
    return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
  });

  return (
    <CurvedMobileNav
      items={tabs}
      activeId={activeTab?.id ?? ""}
      zIndexClass="z-40"
    />
  );
}
