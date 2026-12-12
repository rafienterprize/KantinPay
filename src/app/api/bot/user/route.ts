import { withNeonRead } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import {
  verifyBotBridgeRequest,
  findStudentByWhatsAppPhone,
} from "@/lib/security/bot-auth";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";
import { store } from "@/lib/db/store";

export const dynamic = "force-dynamic";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
    const auth = verifyBotBridgeRequest(req);
    if (!auth.authorized) {
      return NextResponse.json(
        { ok: false, error: auth.error || "Unauthorized" },
        { status: 401 }
      );
    }

    const rawPhone = req.nextUrl.searchParams.get("phone") || "";
    const phone = normalizeIndonesianPhone(rawPhone);
    if (!phone) {
      return NextResponse.json(
        { ok: false, error: "Parameter phone wajib diisi." },
        { status: 400 }
      );
    }

    // 1. Check registered student or teacher
    const student = findStudentByWhatsAppPhone(phone);
    if (student) {
      const pl =
        student.role === "student" ? store.getStudentPayLater(student.id) : null;
      const dueDateLabel = pl?.dueAt
        ? new Date(new Date(pl.dueAt).getTime() + WIB_OFFSET_MS).toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })
        : null;

      return NextResponse.json(
        {
          ok: true,
          user: {
            id: student.id,
            role: student.role,
            phone,
            nama: student.fullName,
            kelas: student.className || student.department || "-",
            nis: student.studentId || student.nip || "-",
            saldo: student.balance,
            status: student.status,
            payLater: pl
              ? {
                  usedAmount: pl.usedAmount,
                  remainingLimit: pl.remainingLimit,
                  maxLimit: pl.maxLimit,
                  dueDateLabel,
                  dueDays: pl.currentDueDays,
                  isCooldownActive: pl.isCooldownActive,
                  cooldownRemainingDays: pl.cooldownRemainingDays,
                  isBalanceFrozen: pl.isBalanceFrozen,
                }
              : null,
          },
        },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    // 2. Check registered merchant / canteen partner
    const merchantUser = store
      .getUsers()
      .find(
        (u) =>
          u.role === "merchant" &&
          normalizeIndonesianPhone(u.whatsappNumber || "") === phone
      );
    const canteen =
      store
        .getCanteens()
        .find((c) => normalizeIndonesianPhone(c.whatsappNumber || "") === phone) ||
      (merchantUser
        ? store.getCanteens().find((c) => c.merchantUserId === merchantUser.id)
        : undefined);

    if (canteen || merchantUser) {
      const nowWib = new Date(Date.now() + WIB_OFFSET_MS);
      const todayKey = nowWib.toISOString().slice(0, 10);
      const canteenTxs = canteen
        ? store
            .getTransactionsByCanteen(canteen.id)
            .filter((t) => {
              if (t.type !== "payment" || t.status !== "success") return false;
              const d = new Date(t.createdAt);
              if (Number.isNaN(d.getTime())) return false;
              const w = new Date(d.getTime() + WIB_OFFSET_MS);
              return w.toISOString().slice(0, 10) === todayKey;
            })
        : [];
      const dailyTotal = canteenTxs.reduce((sum, t) => sum + t.amount, 0);
      const dailyCount = canteenTxs.length;

      return NextResponse.json(
        {
          ok: true,
          user: {
            id: merchantUser?.id || canteen!.id,
            role: "merchant",
            phone,
            nama: canteen?.ownerName || merchantUser?.fullName || "Mitra Kantin",
            canteenName: canteen?.name || merchantUser?.fullName || "Kantin",
            kelas: canteen?.name || "Mitra Kantin",
            saldo: dailyTotal,
            dailyTotal,
            dailyCount,
            whatsappNotifyEnabled: canteen?.whatsappNotifyEnabled !== false,
            status: canteen?.status || merchantUser?.status || "active",
          },
        },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    return NextResponse.json(
      { ok: false, error: "Nomor WhatsApp belum terdaftar di KantinPay." },
      { status: 404 }
    );
  });
}
