import { withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import {
  verifyBotBridgeRequest,
  findStudentByWhatsAppPhone,
} from "@/lib/security/bot-auth";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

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
    };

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

    const description = body.note?.trim()
      ? `Pembayaran ${body.note.trim()} di ${canteen.name} (WhatsApp Bot)`
      : `Pembayaran jajan di ${canteen.name} (WhatsApp Bot)`;

    const result = store.processPayment(
      student.id,
      canteen.id,
      numericAmount,
      description
    );

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: result.message },
        { status: 400 }
      );
    }

    const finalBalance = result.remainingBalance ?? student.balance;
    const refId = result.transaction?.id || "KP-WA";
    const fmtNominal = `Rp ${numericAmount.toLocaleString("id-ID")}`;
    const fmtSaldo = `Rp ${finalBalance.toLocaleString("id-ID")}`;

    // 2-way in-app notifications (stored in Neon Postgres for Website Student, Merchant & Admin)
    store.addNotification({
      userId: student.id,
      title: "Pembayaran Berhasil (WhatsApp)",
      message: `Pembayaran ${fmtNominal} di ${canteen.name} berhasil. Sisa saldo: ${fmtSaldo}.`,
      type: "success",
    });

    if (canteen.merchantUserId) {
      store.addNotification({
        userId: canteen.merchantUserId,
        title: "Pembayaran Masuk (WhatsApp)",
        message: `${student.fullName} (${student.className || "-"}) membayar ${fmtNominal} di ${canteen.name}.`,
        type: "success",
      });
    }

    store.addNotification({
      userId: "usr-admin-1",
      title: "Transaksi Kantin (WhatsApp)",
      message: `${student.fullName} (${student.className || "-"}) membayar ${fmtNominal} di ${canteen.name}.`,
      type: "info",
    });

    // Notify merchant on WhatsApp only if enabled for this canteen (non-blocking if gateway fails)
    if (canteen.whatsappNumber && canteen.whatsappNotifyEnabled !== false) {
      await whatsappService
        .sendPaymentAlertToMerchant({
          ownerName: canteen.ownerName,
          canteenName: canteen.name,
          whatsappNumber: canteen.whatsappNumber,
          studentName: student.fullName,
          studentClass: student.className,
          amount: numericAmount,
          ref: refId,
          channel: "WhatsApp",
        })
        .catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      saldoAkhir: finalBalance,
      ref: refId,
      canteenName: canteen.name,
      nominal: numericAmount,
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
