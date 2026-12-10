import { withNeonRead } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { User, Transaction } from "@/types";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
  try {
    const session = await getSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const currentUser = store.getUserById(session.id);
    if (!currentUser || currentUser.role !== "student") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const userClassName = currentUser.className || "";

    // Get all students strictly from the same class
    const classmates = store
      .getStudents()
      .filter((u: User) => u.className === userClassName);

    const classmateIds = new Set(classmates.map((s) => s.id));
    const classLeader = classmates.find((s) => s.isClassLeader) || null;

    // Calculate class balance & student count
    const totalBalance = classmates.reduce((sum, s) => sum + s.balance, 0);
    const totalStudents = classmates.length;

    // Get all transactions belonging to students in this class
    const allTransactions = store.getTransactions();
    const classTransactions = allTransactions.filter(
      (t: Transaction) => t.studentId && classmateIds.has(t.studentId)
    );

    const classPayments = classTransactions.filter(
      (t: Transaction) => t.type === "payment" && t.status === "success"
    );

    const totalTransactions = classPayments.length;
    const totalSpending = classPayments.reduce((sum, t) => sum + t.amount, 0);

    // Compute spending per student in this class (Leaderboard: Siapa paling banyak jajan)
    const spendingByStudent = new Map<
      string,
      { id: string; name: string; nis: string; amount: number; count: number; isClassLeader: boolean }
    >();

    for (const s of classmates) {
      spendingByStudent.set(s.id, {
        id: s.id,
        name: s.fullName,
        nis: s.studentId || "-",
        amount: 0,
        count: 0,
        isClassLeader: Boolean(s.isClassLeader),
      });
    }

    for (const tx of classPayments) {
      if (tx.studentId && spendingByStudent.has(tx.studentId)) {
        const entry = spendingByStudent.get(tx.studentId)!;
        entry.amount += tx.amount;
        entry.count += 1;
      }
    }

    const viewerIsLeader = Boolean(currentUser.isClassLeader);
    const viewerHasPrivacy = Boolean(currentUser.privacyMode);
    const privacyMap = new Map<string, boolean>();
    for (const s of classmates) {
      privacyMap.set(s.id, Boolean(s.privacyMode));
    }

    // Reciprocal WhatsApp-style privacy:
    // Class Leader & own data are never masked; otherwise masked if target OR viewer has privacy ON.
    const shouldMaskStudent = (targetStudentId?: string) => {
      if (!targetStudentId) return false;
      if (viewerIsLeader || targetStudentId === currentUser.id) return false;
      return viewerHasPrivacy || Boolean(privacyMap.get(targetStudentId));
    };

    const topSpenders = Array.from(spendingByStudent.values())
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map((item) => {
        const masked = shouldMaskStudent(item.id);
        return {
          ...item,
          privacyMode: Boolean(privacyMap.get(item.id)),
          isPrivateMasked: masked,
          amount: masked ? null : item.amount,
          count: masked ? null : item.count,
        };
      });

    const topSpender = topSpenders.length > 0 ? topSpenders[0] : null;

    // Recent class transactions (payments & topups)
    const recentTransactions = classTransactions.slice(0, 6).map((t) => {
      const masked = shouldMaskStudent(t.studentId);
      return {
        id: t.id,
        studentId: t.studentId,
        studentName: t.studentName || "Siswa",
        canteenName: masked
          ? "Transaksi Privat"
          : t.canteenName || (t.type === "topup" ? "Koperasi Sekolah" : "Kantin"),
        type: t.type,
        amount: masked ? null : t.amount,
        description: masked ? "Disembunyikan oleh Mode Privasi" : t.description,
        timestamp: t.createdAt,
        privacyMode: Boolean(t.studentId && privacyMap.get(t.studentId)),
        isPrivateMasked: masked,
      };
    });

    // Hourly activity chart aggregated strictly from real Neon class transactions (WIB)
    const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
    const toWib = (d: Date) => new Date(d.getTime() + WIB_OFFSET_MS);
    const TIME_SLOTS = ["07:00", "08:00", "09:30", "11:00", "12:00", "13:30", "15:00"] as const;
    const getTimeSlot = (wibDate: Date): (typeof TIME_SLOTS)[number] => {
      const mins = wibDate.getUTCHours() * 60 + wibDate.getUTCMinutes();
      if (mins < 8 * 60) return "07:00";
      if (mins < 9 * 60 + 30) return "08:00";
      if (mins < 11 * 60) return "09:30";
      if (mins < 12 * 60) return "11:00";
      if (mins < 13 * 60 + 30) return "12:00";
      if (mins < 15 * 60) return "13:30";
      return "15:00";
    };
    const aggregateSlots = (txs: Transaction[]) => {
      const map = new Map<string, { time: string; amount: number; count: number }>();
      for (const s of TIME_SLOTS) map.set(s, { time: s, amount: 0, count: 0 });
      for (const tx of txs) {
        const d = new Date(tx.createdAt);
        if (Number.isNaN(d.getTime())) continue;
        const entry = map.get(getTimeSlot(toWib(d)));
        if (entry) {
          entry.amount += tx.amount;
          entry.count += 1;
        }
      }
      return TIME_SLOTS.map((s) => map.get(s)!);
    };

    const now = new Date();
    const nowWib = toWib(now);
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    const todayClassPayments = classPayments.filter((tx) => {
      const d = new Date(tx.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      const w = toWib(d);
      return (
        w.getUTCFullYear() === nowWib.getUTCFullYear() &&
        w.getUTCMonth() === nowWib.getUTCMonth() &&
        w.getUTCDate() === nowWib.getUTCDate()
      );
    });

    const weekClassPayments = classPayments.filter((tx) => {
      const d = new Date(tx.createdAt);
      return !Number.isNaN(d.getTime()) && d.getTime() >= sevenDaysAgoMs;
    });

    const chart = aggregateSlots(todayClassPayments);
    const chartWeek = aggregateSlots(weekClassPayments);

    // Pending class leader top-up requests & class billing (1x24h deadline)
    const pendingTopUps = store
      .getClassLeaderTopUpLogs()
      .filter((log) => log.className === userClassName);
    const billing = store.getClassBilling(userClassName);

    // Notifications for this student
    const notifications = store
      .getNotifications()
      .filter((n) => n.userId === currentUser.id)
      .slice(0, 10);

    // Personal PayLater status
    const payLater = store.getStudentPayLater(currentUser.id);
    const payLaterConfig = store.getPayLaterConfig();

    // Classmates PayLater monitoring (ONLY exposed to Ketua Kelas)
    const classPayLaters = viewerIsLeader
      ? classmates
          .map((s) => {
            const pl = store.getStudentPayLater(s.id);
            return {
              studentId: s.id,
              fullName: s.fullName,
              nis: s.studentId || "-",
              usedAmount: pl.usedAmount,
              maxLimit: pl.maxLimit,
              currentDueDays: pl.currentDueDays,
              dueAt: pl.dueAt,
              isBalanceFrozen: pl.isBalanceFrozen,
              isCooldownActive: pl.isCooldownActive,
              cooldownRemainingDays: pl.cooldownRemainingDays,
            };
          })
          .filter((item) => item.usedAmount > 0 || item.isCooldownActive)
          .sort((a, b) => b.usedAmount - a.usedAmount)
      : [];

    return NextResponse.json({
      className: userClassName,
      myBalance: currentUser.balance,
      payLater,
      payLaterConfig,
      classPayLaters,
      totalBalance,
      totalStudents,
      totalTransactions,
      totalSpending,
      billing,
      classLeader: classLeader
        ? {
            id: classLeader.id,
            fullName: classLeader.fullName,
            studentId: classLeader.studentId,
            whatsappNumber: classLeader.whatsappNumber,
          }
        : null,
      topSpender,
      topSpenders,
      recentTransactions,
      chart,
      chartWeek,
      pendingTopUps,
      notifications,
    });
  } catch (error) {
    console.error("Class stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch class stats" },
      { status: 500 }
    );
  }

  });
}
