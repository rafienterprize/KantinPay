import { withNeonWrite } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { topupService } from "@/services/topup.service";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export async function POST(request: Request) {
  return withNeonWrite(async () => {
  const session = await getSession(request);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Hanya pengurus koperasi yang berhak melakukan top up saldo." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { studentId, amount } = body;

    const MAX_TOPUP_AMOUNT = 10000000;
    const parsedAmount = parseInt(amount, 10);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Nominal top up tidak valid. Masukkan jumlah di atas 0." }, { status: 400 });
    }
    if (parsedAmount > MAX_TOPUP_AMOUNT) {
      return NextResponse.json(
        { error: "Nominal top up maksimal Rp 10.000.000 per transaksi." },
        { status: 400 }
      );
    }

    const result = topupService.performTopUp(studentId, parsedAmount, session.id);
    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    // 2-way notification to student (In-App + WhatsApp)
    const student = store.getUserById(studentId);
    if (student) {
      const fmtAmount = `Rp ${parsedAmount.toLocaleString("id-ID")}`;
      const fmtBalance = `Rp ${student.balance.toLocaleString("id-ID")}`;
      store.addNotification({
        userId: student.id,
        title: "Top-Up Saldo Berhasil",
        message: `Saldo KantinPay kamu ditambah ${fmtAmount} oleh Admin Koperasi. Saldo sekarang: ${fmtBalance}.`,
        type: "success",
      });

      if (student.whatsappNumber) {
        await whatsappService
          .sendTopUpNotification({
            fullName: student.fullName,
            whatsappNumber: student.whatsappNumber,
            amount: parsedAmount,
            newBalance: student.balance,
            sourceLabel: "Kasir Koperasi Sekolah",
          })
          .catch(() => {});
      }
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("Top up error:", err);
    return NextResponse.json({ error: "Gagal memproses top up saldo." }, { status: 500 });
  }

  });
}
