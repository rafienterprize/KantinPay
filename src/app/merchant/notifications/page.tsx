"use client";

import React, { useState, useEffect } from "react";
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
import { NotificationItem } from "@/types";

export default function MerchantNotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/notifications", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.notifications)) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case "warning":
        return <AlertCircle className="w-5 h-5 text-amber-500" />;
      case "info":
        return <Info className="w-5 h-5 text-[#0284c7]" />;
      default:
        return <Bell className="w-5 h-5 text-slate-500" />;
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <MerchantLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-xl hover:bg-white/80 transition cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-heading font-bold text-slate-900">Notifikasi Kantin</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Pemberitahuan transaksi masuk dan pencairan dana secara realtime
            </p>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm transition hover:border-[#5CC0F7]/50"
            >
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl bg-slate-50 shrink-0">
                  {getIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-heading font-bold text-sm text-slate-900 mb-1">
                    {notification.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-2">
                    {notification.message}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{formatTime(notification.createdAt)} WIB</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {!loading && notifications.length === 0 && (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center">
            <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="font-heading font-bold text-slate-900 mb-2">
              Belum Ada Notifikasi
            </h3>
            <p className="text-sm text-slate-500">
              Notifikasi otomatis akan muncul di sini setiap kali ada transaksi pembayaran siswa masuk.
            </p>
          </div>
        )}
      </div>
    </MerchantLayout>
  );
}
