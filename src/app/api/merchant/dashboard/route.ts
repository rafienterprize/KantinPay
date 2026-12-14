import { NextResponse } from "next/server";
import { withNeonRead } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { Transaction } from "@/types";
import { evaluateCanteenOperatingStatus } from "@/lib/canteen-hours";

export const dynamic = "force-dynamic";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function toWib(date: Date): Date {
  return new Date(date.getTime() + WIB_OFFSET_MS);
}

function formatWibDateKey(wib: Date): string {
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatWibTime(wib: Date): string {
  const h = String(wib.getUTCHours()).padStart(2, "0");
  const m = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

type TimeSlotKey = "istirahat1" | "istirahat2" | "lainnya";

function classifyTimeSlot(wib: Date): TimeSlotKey {
  const mins = wib.getUTCHours() * 60 + wib.getUTCMinutes();
  // Istirahat I: 09:30 - 10:15
  if (mins >= 9 * 60 + 30 && mins <= 10 * 60 + 15) return "istirahat1";
  // Istirahat II: 11:15 - 12:55
  if (mins >= 11 * 60 + 15 && mins <= 12 * 60 + 55) return "istirahat2";
  return "lainnya";
}

const CHART_BUCKETS: Array<{ time: string; label: string; slot: TimeSlotKey }> = [
  { time: "09:40", label: "09:40 WIB", slot: "istirahat1" },
  { time: "09:45", label: "09:45 WIB", slot: "istirahat1" },
  { time: "09:50", label: "09:50 WIB", slot: "istirahat1" },
  { time: "09:55", label: "09:55 WIB", slot: "istirahat1" },
  { time: "10:00", label: "10:00 WIB", slot: "istirahat1" },
  { time: "11:20", label: "11:20 WIB", slot: "istirahat2" },
  { time: "11:40", label: "11:40 WIB", slot: "istirahat2" },
  { time: "12:00", label: "12:00 WIB", slot: "istirahat2" },
  { time: "12:30", label: "12:30 WIB", slot: "istirahat2" },
  { time: "12:50", label: "12:50 WIB", slot: "istirahat2" },
  { time: "08:30", label: "08:30 WIB", slot: "lainnya" },
  { time: "13:00", label: "13:00 WIB", slot: "lainnya" },
  { time: "14:30", label: "14:30 WIB", slot: "lainnya" },
];

function getChartBucketTime(wib: Date): string {
  const mins = wib.getUTCHours() * 60 + wib.getUTCMinutes();
  const slot = classifyTimeSlot(wib);
  if (slot === "istirahat1") {
    if (mins < 9 * 60 + 45) return "09:40";
    if (mins < 9 * 60 + 50) return "09:45";
    if (mins < 9 * 60 + 55) return "09:50";
    if (mins < 10 * 60) return "09:55";
    return "10:00";
  }
  if (slot === "istirahat2") {
    if (mins < 11 * 60 + 40) return "11:20";
    if (mins < 12 * 60) return "11:40";
    if (mins < 12 * 60 + 30) return "12:00";
    if (mins < 12 * 60 + 50) return "12:30";
    return "12:50";
  }
  if (mins < 11 * 60 + 15) return "08:30";
  if (mins < 14 * 60) return "13:00";
  return "14:30";
}

function buildChartSeries(txs: Transaction[]) {
  const map = new Map<string, { time: string; label: string; slot: TimeSlotKey; amount: number; count: number }>();
  for (const b of CHART_BUCKETS) {
    map.set(b.time, { ...b, amount: 0, count: 0 });
  }
  for (const tx of txs) {
    const d = new Date(tx.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = getChartBucketTime(toWib(d));
    const bucket = map.get(key);
    if (bucket) {
      bucket.amount += tx.amount;
      bucket.count += 1;
    }
  }
  return CHART_BUCKETS.map((b) => map.get(b.time)!);
}

const DAY_NAMES_ID = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export async function GET(req: Request) {
  return withNeonRead(async () => {
    const session = await getSession(req);
    if (!session) {
      return NextResponse.json({ error: "Belum login." }, { status: 401 });
    }
    if (session.role !== "merchant") {
      return NextResponse.json({ error: "Akses ditolak. Khusus akun kantin." }, { status: 403 });
    }

    const user = store.getUserById(session.id);
    if (!user) {
      return NextResponse.json({ error: "Akun kantin tidak ditemukan." }, { status: 404 });
    }

    const canteen =
      store.getCanteens().find((c) => c.merchantUserId === user.id) ||
      store.getCanteens().find((c) => c.whatsappNumber === user.whatsappNumber) ||
      null;

    const rawTxs = canteen
      ? store
          .getTransactionsByCanteen(canteen.id)
          .filter((t) => t.type === "payment")
      : [];

    const now = new Date();
    const nowWib = toWib(now);
    const todayKey = formatWibDateKey(nowWib);
    const currentMonth = nowWib.getUTCMonth();
    const currentYear = nowWib.getUTCFullYear();
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const fourteenDaysAgoMs = now.getTime() - 14 * 24 * 60 * 60 * 1000;

    const successTxs = rawTxs.filter((t) => t.status === "success");

    const todaySuccess = successTxs.filter((t) => {
      const d = new Date(t.createdAt);
      return !Number.isNaN(d.getTime()) && formatWibDateKey(toWib(d)) === todayKey;
    });

    const weekSuccess = successTxs.filter((t) => {
      const d = new Date(t.createdAt);
      return !Number.isNaN(d.getTime()) && d.getTime() >= sevenDaysAgoMs;
    });

    const prevWeekSuccess = successTxs.filter((t) => {
      const d = new Date(t.createdAt);
      return (
        !Number.isNaN(d.getTime()) &&
        d.getTime() >= fourteenDaysAgoMs &&
        d.getTime() < sevenDaysAgoMs
      );
    });

    const monthSuccess = successTxs.filter((t) => {
      const d = new Date(t.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      const w = toWib(d);
      return w.getUTCFullYear() === currentYear && w.getUTCMonth() === currentMonth;
    });

    const dailyTotal = todaySuccess.reduce((sum, t) => sum + t.amount, 0);
    const dailyCount = todaySuccess.length;
    const weeklyTotal = weekSuccess.reduce((sum, t) => sum + t.amount, 0);
    const weeklyCount = weekSuccess.length;
    const prevWeeklyTotal = prevWeekSuccess.reduce((sum, t) => sum + t.amount, 0);
    const prevWeeklyCount = prevWeekSuccess.length;
    const monthlyTotal = monthSuccess.reduce((sum, t) => sum + t.amount, 0);

    // Build Senin - Sabtu breakdown for the current WIB week
    const dow = nowWib.getUTCDay(); // 0=Sun..6=Sat
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const mondayWib = new Date(
      Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate() + mondayOffset)
    );

    const weeklyData = DAY_NAMES_ID.map((dayName, idx) => {
      const targetDate = new Date(mondayWib.getTime() + idx * 24 * 60 * 60 * 1000);
      const targetKey = formatWibDateKey(targetDate);
      const prevTargetDate = new Date(targetDate.getTime() - 7 * 24 * 60 * 60 * 1000);
      const prevTargetKey = formatWibDateKey(prevTargetDate);

      const dayTxs = successTxs.filter((t) => {
        const d = new Date(t.createdAt);
        return !Number.isNaN(d.getTime()) && formatWibDateKey(toWib(d)) === targetKey;
      });
      const prevDayTxs = successTxs.filter((t) => {
        const d = new Date(t.createdAt);
        return !Number.isNaN(d.getTime()) && formatWibDateKey(toWib(d)) === prevTargetKey;
      });

      const sales = dayTxs.reduce((s, t) => s + t.amount, 0);
      const prevSales = prevDayTxs.reduce((s, t) => s + t.amount, 0);
      const growth =
        prevSales > 0 ? Math.round(((sales - prevSales) / prevSales) * 100) : sales > 0 ? 100 : 0;

      return {
        day: dayName,
        sales,
        transactions: dayTxs.length,
        growth,
      };
    });

    const pctChange = (curr: number, prev: number) =>
      prev > 0 ? Math.round(((curr - prev) / prev) * 100) : null;

    // Enrich transactions with student/teacher name & class/department from Neon store
    const payLaterLogs = store.getPayLaterLogs();
    const transactions = rawTxs.map((tx) => {
      const buyer = tx.studentId ? store.getUserById(tx.studentId) : undefined;
      const plLog =
        !buyer && tx.studentId
          ? payLaterLogs.find((l) => l.studentId === tx.studentId)
          : undefined;
      const d = new Date(tx.createdAt);
      const w = Number.isNaN(d.getTime()) ? nowWib : toWib(d);
      return {
        id: tx.id,
        date: formatWibDateKey(w),
        time: formatWibTime(w),
        createdAt: tx.createdAt,
        studentName: buyer?.fullName || tx.studentName || plLog?.studentName || "Pengguna",
        studentClass:
          buyer?.className ||
          buyer?.department ||
          tx.studentClass ||
          plLog?.className ||
          "-",
        amount: tx.amount,
        status: tx.status,
        timeSlot: classifyTimeSlot(w),
      };
    });

    const registeredSource = canteen?.createdAt || user.createdAt;
    const registeredDate = registeredSource
      ? new Date(registeredSource).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "-";

    const operatingStatus = canteen
      ? evaluateCanteenOperatingStatus(canteen)
      : null;

    return NextResponse.json({
      merchant: {
        id: canteen?.id || user.id,
        canteenName: canteen?.name || user.fullName,
        ownerName: canteen?.ownerName || user.fullName,
        tenantCode: (canteen?.id || user.id).toUpperCase().slice(0, 10),
        description:
          canteen?.description ||
          "Kantin mitra resmi KantinPay sekolah.",
        phoneNumber: canteen?.whatsappNumber || user.whatsappNumber || "-",
        email: user.email,
        status: canteen?.status || "active",
        whatsappNotifyEnabled: canteen?.whatsappNotifyEnabled !== false,
        openTime: operatingStatus?.openTime || "06:30",
        closeTime: operatingStatus?.closeTime || "15:30",
        manualOverride: operatingStatus?.effectiveMode || "auto",
        isOpenNow: operatingStatus ? operatingStatus.isOpen : true,
        operatingReason: operatingStatus?.reason || "Buka sesuai jadwal (06:30–15:30 WIB)",
        registeredDate,
        dailyTotal,
        dailyCount,
        weeklyTotal,
        weeklyCount,
        monthlyTotal,
        salesGrowthPct: pctChange(weeklyTotal, prevWeeklyTotal),
        txGrowthPct: pctChange(weeklyCount, prevWeeklyCount),
      },
      transactions,
      settlements: canteen ? store.getSettlementsByCanteen(canteen.id) : [],
      weeklyData,
      chartToday: buildChartSeries(todaySuccess),
      chartWeek: buildChartSeries(weekSuccess),
    });
  });
}
