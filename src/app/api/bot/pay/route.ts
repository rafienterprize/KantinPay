import { withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import {
  verifyBotBridgeRequest,
  findStudentByWhatsAppPhone,
} from "@/lib/security/bot-auth";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function formatWibDueDate(iso?: string | null): string | null {
  if (!iso) return null;
  return new Date(new Date(iso).getTime() + WIB_OFFSET_MS).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
  const auth = verifyBotBridgeRequest(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error || "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      phone?: string;
      canteenId?: string;
      canteenNo?: number;
      nominal?: number;
      note?: string;
      paymentMethod?: "balance" | "paylater";
    };

    const isPayLater = body.paymentMethod === "paylater";

    const student = findStudentByWhatsAppPhone(String(body.phone || ""));
    if (!student) {
      return NextResponse.json(
        { ok: false, error: "Nomor WhatsApp belum terdaftar di KantinPay." },
        { status: 404 }
      );
    }

    if (student.status !== "active") {
      return NextResponse.json(
        { ok: false, error: "Akun siswa tidak aktif. Hubungi koperasi sekolah." },
        { status: 403 }
      );
    }

    const numericAmount = Math.floor(Number(body.nominal));
    if (!numericAmount || numericAmount < 1000 || numericAmount > 500000) {
      return NextResponse.json(
        {
          ok: false,
          error: "Nominal pembayaran harus antara Rp 1.000 sampai Rp 500.000.",
        },
        { status: 400 }
      );
    }

    const activeCanteens = store
      .getCanteens()
      .filter((c) => c.status === "active");

    const canteen = body.canteenId
      ? activeCanteens.find((c) => c.id === body.canteenId)
      : activeCanteens[(Number(body.canteenNo) || 0) - 1];

    if (!canteen) {
      return NextResponse.json(
        { ok: false, error: "Kantin tujuan tidak ditemukan atau sedang tutup." },
        { status: 404 }
      );
    }

    if (isPayLater && student.role !== "student") {
      return NextResponse.json(
        { ok: false, error: "Fitur PayLater hanya tersedia untuk akun siswa." },
        { status: 403 }
      );
    }

    const description = body.note?.trim()
      ? `Pembayaran ${isPayLater ? "PayLater " : ""}${body.note.trim()} di ${canteen.name} (WhatsApp Bot)`
      : `Pembayaran ${isPayLater ? "PayLater " : ""}jajan di ${canteen.name} (WhatsApp Bot)`;

    const result = isPayLater
      ? store.borrowPayLater(student.id, canteen.id, numericAmount, description)
      : store.processPayment(student.id, canteen.id, numericAmount, description);

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: result.message },
        { status: 400 }
      );
    }

    const finalBalance = result.remainingBalance ?? student.balance;
    const balanceUsed: number =
      "balanceUsed" in result && typeof result.balanceUsed === "number" ? result.balanceUsed : 0;
    const payLaterAmount: number =
      "payLaterAmount" in result && typeof result.payLaterAmount === "number"
        ? result.payLaterAmount
        : 0;
    const refId = result.transaction?.id || "KP-WA";
    const channelLabel = isPayLater ? "PayLater WhatsApp" : "WhatsApp";
    const fmtNominal = `Rp ${numericAmount.toLocaleString("id-ID")}`;
    const fmtSaldo = `Rp ${finalBalance.toLocaleString("id-ID")}`;
    const latestPayLater = isPayLater ? store.getStudentPayLater(student.id) : null;
    const dueDateLabel = formatWibDueDate(latestPayLater?.dueAt);

    // 2-way in-app notifications (stored in Neon Postgres for Website Student, Merchant & Admin)
    store.addNotification({
      userId: student.id,
      title: `Pembayaran Berhasil (${channelLabel})`,
      message: isPayLater
        ? balanceUsed > 0
          ? `Pembayaran ${fmtNominal} di ${canteen.name} berhasil (Saldo utama Rp ${balanceUsed.toLocaleString("id-ID")} + PayLater Rp ${payLaterAmount.toLocaleString("id-ID")}). Total tagihan PayLater: Rp ${(latestPayLater?.usedAmount ?? payLaterAmount).toLocaleString("id-ID")}.`
          : `Pembayaran PayLater ${fmtNominal} di ${canteen.name} berhasil. Total tagihan PayLater: Rp ${(latestPayLater?.usedAmount ?? numericAmount).toLocaleString("id-ID")}.`
        : `Pembayaran ${fmtNominal} di ${canteen.name} berhasil. Sisa saldo: ${fmtSaldo}.`,
      type: "success",
    });

    if (canteen.merchantUserId) {
      store.addNotification({
        userId: canteen.merchantUserId,
        title: `Pembayaran Masuk (${channelLabel})`,
        message: `${student.fullName} (${student.className || student.department || "-"}) membayar ${fmtNominal} di ${canteen.name}.`,
        type: "success",
      });
    }

    store.addNotification({
      userId: "usr-admin-1",
      title: `Transaksi Kantin (${channelLabel})`,
      message: `${student.fullName} (${student.className || student.department || "-"}) membayar ${fmtNominal} di ${canteen.name}${isPayLater ? " via PayLater" : ""}.`,
      type: "info",
    });

    // Commit to Neon Postgres FIRST before notifying merchant on WhatsApp
    // so if DB fails, withNeonWrite rolls back and NO false alert is sent
    await store.persist();

    // Notify merchant on WhatsApp only if enabled for this canteen (non-blocking if gateway fails)
    if (canteen.whatsappNumber && canteen.whatsappNotifyEnabled !== false) {
      await whatsappService
        .sendPaymentAlertToMerchant({
          ownerName: canteen.ownerName,
          canteenName: canteen.name,
          whatsappNumber: canteen.whatsappNumber,
          studentName: student.fullName,
          studentClass: student.className || student.department,
          amount: numericAmount,
          ref: refId,
          channel: "WhatsApp",
        })
        .catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      paymentMethod: isPayLater ? "paylater" : "balance",
      saldoAkhir: finalBalance,
      ref: refId,
      canteenName: canteen.name,
      nominal: numericAmount,
      payLater: latestPayLater
        ? {
            usedAmount: latestPayLater.usedAmount,
            remainingLimit: latestPayLater.remainingLimit,
            maxLimit: latestPayLater.maxLimit,
            balanceUsed,
            payLaterAmount,
            dueDateLabel,
            dueDays: latestPayLater.currentDueDays,
            isBalanceFrozen: latestPayLater.isBalanceFrozen,
          }
        : null,
    });
  } catch (err) {
    console.error("[BotPay] error:", err);
    return NextResponse.json(
      { ok: false, error: "Gagal memproses pembayaran di server KantinPay." },
      { status: 500 }
    );
  }

  });
}
