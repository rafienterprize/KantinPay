import { withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export async function POST(request: NextRequest) {
  return withNeonWrite(async () => {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    // Always read fresh user from store so Ketua Kelas status is always up to date
    const leader = store.getUserById(session.id);
    if (!leader || leader.role !== "student" || !leader.isClassLeader) {
      return NextResponse.json(
        { error: "Hanya Ketua Kelas yang dapat menerima pembayaran PayLater teman sekelas." },
        { status: 403 }
      );
    }

    const { targetStudentId, amount } = await request.json();
    const numericAmount = Math.floor(Number(amount));

    if (!targetStudentId || !numericAmount || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Pilih siswa dan masukkan nominal pembayaran yang valid." },
        { status: 400 }
      );
    }

    const result = store.repayPayLaterByClassLeader(
      leader.id,
      String(targetStudentId),
      numericAmount
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    const student = store.getUserById(String(targetStudentId));
    const pl = store.getStudentPayLater(String(targetStudentId));
    const cfg = store.getPayLaterConfig();
    if (student?.whatsappNumber) {
      await whatsappService
        .sendPayLaterRepaymentNotice({
          fullName: student.fullName,
          whatsappNumber: student.whatsappNumber,
          amountPaid: numericAmount,
          remainingBill: pl.usedAmount,
          remainingLimit: pl.remainingLimit,
          dueAt: pl.dueAt,
          cooldownActive: pl.isCooldownActive,
          cooldownDays: cfg.cooldownDays,
          receivedBy: `Ketua Kelas ${leader.className || ""} (${leader.fullName})`.trim(),
        })
        .catch(() => {});
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Class leader PayLater repay error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses pembayaran PayLater." },
      { status: 500 }
    );
  }

  });
}
