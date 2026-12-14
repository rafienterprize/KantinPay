import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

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

    const canteens = store.getCanteens();
    const myTransactions = store.getTransactionsByStudent(currentUser.id).slice(0, 15);
    const billing = store.getClassBilling(currentUser.className || "");
    const payLater = store.getStudentPayLater(currentUser.id);
    const payLaterConfig = store.getPayLaterConfig();

    return NextResponse.json(
      {
        balance: currentUser.balance,
        className: currentUser.className || "",
        billing,
        payLater,
        payLaterConfig,
        canteens,
        myTransactions,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Student pay GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data pembayaran kantin." },
      { status: 500 }
    );
  }

  });
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
  try {
    const session = await getSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const currentUser = store.getUserById(session.id);
    if (!currentUser || currentUser.role !== "student") {
      return NextResponse.json(
        { error: "Hanya akun siswa yang dapat melakukan pembayaran kantin." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { canteenId, amount, note, paymentMethod } = body as {
      canteenId?: string;
      amount?: number;
      note?: string;
      paymentMethod?: "balance" | "paylater";
    };

    if (!canteenId) {
      return NextResponse.json(
        { error: "Silakan pilih kantin tujuan terlebih dahulu." },
        { status: 400 }
      );
    }

    const numericAmount = Math.floor(Number(amount));
    if (!numericAmount || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Nominal pembayaran harus lebih besar dari Rp 0." },
        { status: 400 }
      );
    }

    const canteen = store.getCanteenById(canteenId);
    if (!canteen) {
      return NextResponse.json(
        { error: "Kantin tujuan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (canteen.status !== "active") {
      return NextResponse.json(
        { error: `${canteen.name} sedang tutup atau dalam perawatan.` },
        { status: 400 }
      );
    }

    const description = note?.trim()
      ? `Pembayaran ${note.trim()} di ${canteen.name} (Web)`
      : `Pembayaran jajan di ${canteen.name} (Web)`;

    const result =
      paymentMethod === "paylater"
        ? store.borrowPayLater(currentUser.id, canteen.id, numericAmount, description)
        : store.processPayment(currentUser.id, canteen.id, numericAmount, description);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    const finalBalance = result.remainingBalance ?? currentUser.balance;
    const balanceUsed: number =
      "balanceUsed" in result && typeof result.balanceUsed === "number" ? result.balanceUsed : 0;
    const payLaterAmount: number =
      "payLaterAmount" in result && typeof result.payLaterAmount === "number"
        ? result.payLaterAmount
        : 0;
    const refId = result.transaction?.id || "KP-WEB";
    const channelLabel = paymentMethod === "paylater" ? "PayLater Website" : "Website";
    const fmtNominal = `Rp ${numericAmount.toLocaleString("id-ID")}`;
    const fmtSaldo = `Rp ${finalBalance.toLocaleString("id-ID")}`;

    // 2-way in-app notifications (Website Student, Merchant & Admin)
    store.addNotification({
      userId: currentUser.id,
      title: `Pembayaran Berhasil (${channelLabel})`,
      message:
        paymentMethod === "paylater" && balanceUsed > 0
          ? `Pembayaran ${fmtNominal} di ${canteen.name} berhasil (Saldo utama Rp ${balanceUsed.toLocaleString("id-ID")} + PayLater Rp ${payLaterAmount.toLocaleString("id-ID")}). Sisa saldo: ${fmtSaldo}.`
          : `Pembayaran ${fmtNominal} di ${canteen.name} berhasil. Sisa saldo: ${fmtSaldo}.`,
      type: "success",
    });

    if (canteen.merchantUserId) {
      store.addNotification({
        userId: canteen.merchantUserId,
        title: `Pembayaran Masuk (${channelLabel})`,
        message: `${currentUser.fullName} (${currentUser.className || "-"}) membayar ${fmtNominal} di ${canteen.name}.`,
        type: "success",
      });
    }

    store.addNotification({
      userId: "usr-admin-1",
      title: `Transaksi Kantin (${channelLabel})`,
      message: `${currentUser.fullName} (${currentUser.className || "-"}) membayar ${fmtNominal} di ${canteen.name}.`,
      type: "info",
    });

    const latestPayLater =
      paymentMethod === "paylater" ? store.getStudentPayLater(currentUser.id) : null;

    // Commit to Neon Postgres FIRST before dispatching external WhatsApp receipts
    // so if the database save fails, rollback triggers and NO false WA receipt is sent
    await store.persist();

    // 2-way WhatsApp receipts to both Student & Merchant via Websheet Gateway
    await Promise.allSettled([
      currentUser.whatsappNumber
        ? whatsappService.sendPaymentReceiptToStudent({
            fullName: currentUser.fullName,
            whatsappNumber: currentUser.whatsappNumber,
            canteenName: canteen.name,
            amount: numericAmount,
            remainingBalance: finalBalance,
            ref: refId,
            channel: channelLabel,
            balanceUsed,
            payLaterAmount,
            payLaterUsedAmount: latestPayLater?.usedAmount,
            payLaterRemainingLimit: latestPayLater?.remainingLimit,
            payLaterDueAt: latestPayLater?.dueAt,
            payLaterDueDays: latestPayLater?.currentDueDays,
          })
        : Promise.resolve(),
      canteen.whatsappNumber && canteen.whatsappNotifyEnabled !== false
        ? whatsappService.sendPaymentAlertToMerchant({
            ownerName: canteen.ownerName,
            canteenName: canteen.name,
            whatsappNumber: canteen.whatsappNumber,
            studentName: currentUser.fullName,
            studentClass: currentUser.className,
            amount: numericAmount,
            ref: refId,
            channel: channelLabel,
          })
        : Promise.resolve(),
    ]);

    return NextResponse.json({
      success: true,
      message: result.message,
      transaction: result.transaction,
      remainingBalance: finalBalance,
      balanceUsed,
      payLaterAmount,
      payLater: store.getStudentPayLater(currentUser.id),
      paymentMethod: paymentMethod || "balance",
    });
  } catch (error) {
    console.error("Student pay POST error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses pembayaran." },
      { status: 500 }
    );
  }

  });
}
