import { withNeonRead } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { store } from "@/lib/db/store";
import { Transaction } from "@/types";

const TIME_SLOTS = ["07:00", "08:00", "09:30", "11:00", "12:00", "13:30", "15:00"] as const;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function toWib(date: Date): Date {
  return new Date(date.getTime() + WIB_OFFSET_MS);
}

function getTimeSlot(wibDate: Date): (typeof TIME_SLOTS)[number] {
  const mins = wibDate.getUTCHours() * 60 + wibDate.getUTCMinutes();
  if (mins < 8 * 60) return "07:00";
  if (mins < 9 * 60 + 30) return "08:00";
  if (mins < 11 * 60) return "09:30";
  if (mins < 12 * 60) return "11:00";
  if (mins < 13 * 60 + 30) return "12:00";
  if (mins < 15 * 60) return "13:30";
  return "15:00";
}

function aggregateByTimeSlot(transactions: Transaction[]) {
  const buckets = new Map<string, { time: string; amount: number; count: number }>();
  for (const slot of TIME_SLOTS) {
    buckets.set(slot, { time: slot, amount: 0, count: 0 });
  }
  for (const tx of transactions) {
    const parsed = new Date(tx.createdAt);
    if (Number.isNaN(parsed.getTime())) continue;
    const slot = getTimeSlot(toWib(parsed));
    const entry = buckets.get(slot);
    if (entry) {
      entry.amount += tx.amount;
      entry.count += 1;
    }
  }
  return TIME_SLOTS.map((slot) => buckets.get(slot)!);
}

export async function GET() {
  return withNeonRead(async () => {
    const kpis = store.getKPIs();

    const now = new Date();
    const nowWib = toWib(now);
    const todayYear = nowWib.getUTCFullYear();
    const todayMonth = nowWib.getUTCMonth();
    const todayDate = nowWib.getUTCDate();
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    const successfulPayments = store
      .getTransactions()
      .filter((t) => t.type === "payment" && t.status === "success");

    const todayPayments = successfulPayments.filter((t) => {
      const d = new Date(t.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      const w = toWib(d);
      return (
        w.getUTCFullYear() === todayYear &&
        w.getUTCMonth() === todayMonth &&
        w.getUTCDate() === todayDate
      );
    });

    const weekPayments = successfulPayments.filter((t) => {
      const d = new Date(t.createdAt);
      return !Number.isNaN(d.getTime()) && d.getTime() >= sevenDaysAgoMs;
    });

    const chartToday = aggregateByTimeSlot(todayPayments);
    const chartWeek = aggregateByTimeSlot(weekPayments);

    const allBillings = store.getAllClassBillings();
    const unpaidBillings = allBillings.filter((b) => b.remainingAmount > 0);
    const unpaidSummary = {
      unpaidClassesCount: unpaidBillings.length,
      totalUnpaidAmount: unpaidBillings.reduce((sum, b) => sum + b.remainingAmount, 0),
      frozenClassesCount: unpaidBillings.filter((b) => b.isFrozen).length,
      classes: unpaidBillings,
    };

    return NextResponse.json({
      kpis,
      chart: chartToday,
      chartWeek,
      unpaidSummary,
    });
  });
}
