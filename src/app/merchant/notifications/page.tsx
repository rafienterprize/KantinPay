"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  AlertCircle,
  Info,
  Clock,
} from "lucide-react";
import { MerchantLayout } from "@/components/merchant/MerchantLayout";

// Mock notification data
const notifications = [
  {
    id: 1,
    type: "success",
    title: "Transaksi Berhasil",
    message: "Ahmad Rifai telah melakukan pembayaran Rp 15.000",
    time: "2 menit yang lalu",
    read: false,
  },
  {
    id: 2,
    type: "success",
    title: "Transaksi Berhasil",
    message: "Nurul Hidayah telah melakukan pembayaran Rp 12.000",
    time: "5 menit yang lalu",
    read: false,
  },
  {
    id: 3,
    type: "info",
    title: "Settlement Harian",
    message: "Settlement hari ini akan diproses pukul 16:00 WIB",
    time: "1 jam yang lalu",
    read: true,
  },
  {
    id: 4,
    type: "warning",
    title: "Pengingat",
    message: "Jangan lupa update menu harian Anda",
    time: "3 jam yang lalu",
    read: true,
  },
];

export default function MerchantNotificationsPage() {
  const router = useRouter();

  const getIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case "warning":
        return <AlertCircle className="w-5 h-5 text-amber-500" />;
      case "info":
        return <Info className="w-5 h-5 text-blue-500" />;
      default:
        return <Bell className="w-5 h-5 text-slate-500" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <MerchantLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-xl hover:bg-white/80 transition"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div>
              <h1 className="text-2xl font-heading font-bold text-slate-900">Notifications</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : "Semua notifikasi sudah dibaca"}
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button className="text-xs font-heading font-semibold text-[#5CC0F7] hover:text-[#4ab0e6]">
              Tandai Semua Dibaca
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`bg-white rounded-2xl p-5 border shadow-sm transition hover:shadow-md ${
                notification.read ? "border-slate-200" : "border-[#5CC0F7] bg-[#5CC0F7]/5"
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl bg-slate-50">
                  {getIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <h3 className="font-heading font-bold text-sm text-slate-900">
                      {notification.title}
                    </h3>
                    {!notification.read && (
                      <div className="w-2 h-2 rounded-full bg-[#5CC0F7] flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-2">
                    {notification.message}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{notification.time}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State (if no notifications) */}
        {notifications.length === 0 && (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center">
            <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="font-heading font-bold text-slate-900 mb-2">
              Tidak Ada Notifikasi
            </h3>
            <p className="text-sm text-slate-500">
              Anda akan menerima notifikasi untuk transaksi baru dan update penting
            </p>
          </div>
        )}
      </div>
    </MerchantLayout>
  );
}
