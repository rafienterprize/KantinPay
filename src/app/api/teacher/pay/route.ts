import { NextRequest, NextResponse } from "next/server";
import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "teacher") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const teacher = store.getUserById(session.id);
    if (!teacher) {
      return NextResponse.json({ error: "Akun guru tidak ditemukan." }, { status: 404 });
    }

    const canteens = store.getCanteens();
    const myTransactions = store.getTransactionsByStudent(teacher.id).slice(0, 15);
    const freezeStatus = store.getUserBalanceFreezeStatus(teacher.id);
    const payLater = store.getStudentPayLater(teacher.id);
    const payLaterConfig = store.getPayLaterConfig();

    return NextResponse.json(
      {
        balance: teacher.balance,
        department: teacher.department || "Guru",
        fullName: teacher.fullName,
        isBalanceFrozen: freezeStatus.isFrozen,
        balanceFreezeReason: freezeStatus.reason,
        payLater,
        payLaterConfig,
        canteens,
        myTransactions,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  });
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "teacher") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const teacher = store.getUserById(session.id);
    if (!teacher || teacher.role !== "teacher") {
      return NextResponse.json({ error: "Akun guru tidak ditemukan." }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const canteenId = String(body.canteenId || "");
    const amount = Number(body.amount);
    const note = String(body.note || "").trim();
    const method: "balance" | "paylater" =
      body.method === "paylater" ? "paylater" : "balance";

    if (!canteenId || !Number.isFinite(amount) || amount < 1000 || amount > 10000000) {
      return NextResponse.json(
        { error: "Pilih kantin dan masukkan nominal minimal Rp 1.000." },
        { status: 400 }
      );
    }

    const canteen = store.getCanteenById(canteenId);
    if (!canteen || canteen.status !== "active") {
      return NextResponse.json(
        { error: "Kantin tidak ditemukan atau sedang tutup." },
        { status: 400 }
      );
    }

    const description = note
      ? `Pembayaran ${method === "paylater" ? "PayLater " : ""}${note} di ${canteen.name} (Web Guru)`
      : `Pembayaran ${method === "paylater" ? "PayLater " : ""}di ${canteen.name} (Web Guru)`;

    const result =
      method === "paylater"
        ? store.borrowPayLater(teacher.id, canteen.id, amount, description)
        : store.processPayment(teacher.id, canteen.id, amount, description);
    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    const finalBalance = result.remainingBalance ?? teacher.balance;
    const balanceUsed =
      method === "paylater" && "balanceUsed" in result && typeof result.balanceUsed === "number"
        ? result.balanceUsed
        : amount;
    const payLaterAdded =
      method === "paylater" && "payLaterAmount" in result && typeof result.payLaterAmount === "number"
        ? result.payLaterAmount
        : 0;
    const latestPayLater = store.getStudentPayLater(teacher.id);
    const refId = result.transaction?.id || "KP-GURU";
    const fmtNominal = `Rp ${amount.toLocaleString("id-ID")}`;
    const fmtSaldo = `Rp ${finalBalance.toLocaleString("id-ID")}`;

    store.addNotification({
      userId: teacher.id,
      title: method === "paylater" ? "Pembayaran PayLater Berhasil" : "Pembayaran Berhasil",
      message:
        method === "paylater"
          ? `Pembayaran ${fmtNominal} di ${canteen.name} berhasil (${balanceUsed > 0 ? `Saldo Rp ${balanceUsed.toLocaleString("id-ID")} + ` : ""}PayLater Rp ${payLaterAdded.toLocaleString("id-ID")}).`
          : `Pembayaran ${fmtNominal} di ${canteen.name} berhasil. Sisa saldo: ${fmtSaldo}.`,
      type: "success",
    });

    if (canteen.merchantUserId) {
      store.addNotification({
        userId: canteen.merchantUserId,
        title:
          method === "paylater"
            ? "Pembayaran Masuk PayLater (Guru)"
            : "Pembayaran Masuk (Guru)",
        message: `${teacher.fullName} (${teacher.department || "Guru"}) membayar ${fmtNominal} di ${canteen.name}.`,
        type: "success",
      });
    }

    store.addNotification({
      userId: "usr-admin-1",
      title:
        method === "paylater"
          ? "Transaksi PayLater (Guru)"
          : "Transaksi Kantin (Guru)",
      message: `${teacher.fullName} (${teacher.department || "Guru"}) membayar ${fmtNominal} di ${canteen.name}.`,
      type: "info",
    });

    // Commit to Neon Postgres FIRST before dispatching external WhatsApp receipts
    await store.persist();

    await Promise.allSettled([
      teacher.whatsappNumber
        ? whatsappService.sendPaymentReceiptToStudent({
            fullName: teacher.fullName,
            whatsappNumber: teacher.whatsappNumber,
            canteenName: canteen.name,
            amount,
            remainingBalance: finalBalance,
            ref: refId,
            channel: method === "paylater" ? "PayLater Website" : "Website",
            ...(method === "paylater"
              ? {
                  balanceUsed,
                  payLaterAmount: payLaterAdded,
                  payLaterUsedAmount: latestPayLater.usedAmount,
                  payLaterRemainingLimit: latestPayLater.remainingLimit,
                  payLaterDueAt: latestPayLater.dueAt,
                  payLaterDueDays: latestPayLater.currentDueDays,
                }
              : {}),
          })
        : Promise.resolve(),
      canteen.whatsappNumber && canteen.whatsappNotifyEnabled !== false
        ? whatsappService.sendPaymentAlertToMerchant({
            ownerName: canteen.ownerName,
            canteenName: canteen.name,
            whatsappNumber: canteen.whatsappNumber,
            studentName: teacher.fullName,
            studentClass: teacher.department || "Guru",
            amount,
            ref: refId,
            channel: method === "paylater" ? "PayLater Website" : "Website",
          })
        : Promise.resolve(),
    ]);

    return NextResponse.json({
      success: true,
      method,
      balanceUsed,
      payLaterAmount: payLaterAdded,
      message: `Pembayaran ${fmtNominal} ke ${canteen.name} berhasil!`,
      remainingBalance: finalBalance,
      payLater: latestPayLater,
      transaction: result.transaction,
    });
  });
}
