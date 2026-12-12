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
      return NextResponse.json({ error: "Sesi tidak valid. Silakan login kembali." }, { status: 401 });
    }

    // Always read fresh user from store so role/Ketua Kelas changes take effect immediately
    const user = store.getUserById(session.id);
    if (!user || user.role !== "student" || !user.isClassLeader) {
      return NextResponse.json(
        { error: "Hanya Ketua Kelas yang dapat melakukan top-up teman sekelas." },
        { status: 403 }
      );
    }

    const { targetStudentId, amount } = await request.json();

    // Validation
    if (!targetStudentId || !amount) {
      return NextResponse.json({ error: "Siswa tujuan dan nominal wajib diisi." }, { status: 400 });
    }

    const MAX_TOPUP_AMOUNT = 10000000;
    const numericAmount = Math.floor(Number(amount));
    if (!numericAmount || numericAmount <= 0) {
      return NextResponse.json({ error: "Nominal top-up harus lebih besar dari Rp 0." }, { status: 400 });
    }
    if (numericAmount > MAX_TOPUP_AMOUNT) {
      return NextResponse.json(
        { error: "Nominal top-up maksimal Rp 10.000.000 per transaksi." },
        { status: 400 }
      );
    }

    // Get target student
    const targetStudent = store.getUserById(targetStudentId);
    if (!targetStudent || targetStudent.role !== "student") {
      return NextResponse.json({ error: "Siswa tujuan tidak ditemukan." }, { status: 404 });
    }

    // Check if target student is in the same class
    if (targetStudent.className !== user.className) {
      return NextResponse.json(
        { error: "Anda hanya dapat melakukan top-up untuk siswa di kelas Anda sendiri." },
        { status: 403 }
      );
    }

    // Create class leader top-up log (credits balance immediately & adds to class billing)
    const log = store.createClassLeaderTopUpLog({
      classLeaderId: user.id,
      classLeaderName: user.fullName,
      className: user.className || "",
      targetStudentId: targetStudent.id,
      targetStudentName: targetStudent.fullName,
      targetStudentNis: targetStudent.studentId || "",
      amount: numericAmount,
      previousBalance: targetStudent.balance,
      newBalance: targetStudent.balance + numericAmount,
      status: "pending",
    });

    const billing = store.getClassBilling(user.className || "");

    // Commit to Neon Postgres FIRST before sending WhatsApp notification
    await store.persist();

    if (targetStudent.whatsappNumber) {
      const isSelf = targetStudent.id === user.id;
      const sourceLabel = isSelf
        ? `Diri Sendiri (Ketua Kelas ${user.className || ""})`.trim()
        : `Ketua Kelas ${user.className || ""} (${user.fullName})`.trim();

      await whatsappService
        .sendTopUpNotification({
          fullName: targetStudent.fullName,
          whatsappNumber: targetStudent.whatsappNumber,
          amount: numericAmount,
          newBalance: log.newBalance,
          sourceLabel,
        })
        .catch(() => {});
    }

    return NextResponse.json({
      success: true,
      message: `Top-up berhasil! Saldo langsung bertambah & masuk tagihan ke Koperasi (tenggat ${billing.dueDays ?? 2} hari).`,
      log,
      billing,
    });
  } catch (error) {
    console.error("Class leader top-up error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat memproses top-up." }, { status: 500 });
  }

  });
}
