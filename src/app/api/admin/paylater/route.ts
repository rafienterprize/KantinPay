import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
  const session = await getSession(req);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const items = store.getAllStudentPayLaters();
  const config = store.getPayLaterConfig();
  const logs = store.getPayLaterLogs().slice(0, 30);

  const summary = {
    totalActiveDebt: items.reduce((sum, i) => sum + i.payLater.usedAmount, 0),
    activeBorrowersCount: items.filter((i) => i.payLater.usedAmount > 0).length,
    frozenCount: items.filter((i) => i.payLater.isBalanceFrozen).length,
    cooldownCount: items.filter((i) => i.payLater.isCooldownActive).length,
  };

  return NextResponse.json({
    config,
    summary,
    items,
    logs,
  });

  });
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
  const session = await getSession(req);
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action } = body;

    if (action === "update_config") {
      const updated = store.updatePayLaterConfig({
        maxLimit: body.maxLimit !== undefined ? Number(body.maxLimit) : undefined,
        baseDueDays: body.baseDueDays !== undefined ? Number(body.baseDueDays) : undefined,
        reducedDueDays: body.reducedDueDays !== undefined ? Number(body.reducedDueDays) : undefined,
        minDueDays: body.minDueDays !== undefined ? Number(body.minDueDays) : undefined,
        cooldownDays: body.cooldownDays !== undefined ? Number(body.cooldownDays) : undefined,
      });

      return NextResponse.json({
        success: true,
        message: "Pengaturan aturan PayLater berhasil diperbarui!",
        config: updated,
      });
    }

    if (action === "repay") {
      const { studentId, amount } = body;
      if (!studentId || !amount || Number(amount) <= 0) {
        return NextResponse.json(
          { error: "Pilih siswa dan masukkan nominal pembayaran yang valid." },
          { status: 400 }
        );
      }

      const result = store.repayPayLater(String(studentId), Number(amount));
      if (!result.success) {
        return NextResponse.json({ error: result.message }, { status: 400 });
      }

      const student = store.getUserById(String(studentId));
      const pl = store.getStudentPayLater(String(studentId));
      const cfg = store.getPayLaterConfig();
      if (student?.whatsappNumber) {
        await whatsappService
          .sendPayLaterRepaymentNotice({
            fullName: student.fullName,
            whatsappNumber: student.whatsappNumber,
            amountPaid: Number(amount),
            remainingBill: pl.usedAmount,
            remainingLimit: pl.remainingLimit,
            dueAt: pl.dueAt,
            cooldownActive: pl.isCooldownActive,
            cooldownDays: cfg.cooldownDays,
            receivedBy: "Pengurus Koperasi Sekolah",
          })
          .catch(() => {});
      }

      return NextResponse.json(result);
    }

    if (action === "adjust_days") {
      const { studentId, deltaDays } = body;
      if (!studentId || !deltaDays) {
        return NextResponse.json(
          { error: "Parameter siswa dan perubahan hari wajib diisi." },
          { status: 400 }
        );
      }

      const result = store.adjustStudentPayLaterDays(String(studentId), Number(deltaDays));
      if (!result.success) {
        return NextResponse.json({ error: result.message }, { status: 400 });
      }

      return NextResponse.json(result);
    }

    if (action === "update_student_days") {
      const { studentId, baseDueDays, reducedDueDays, minDueDays, activeDueDays } = body;
      if (!studentId || !baseDueDays || !reducedDueDays || !minDueDays) {
        return NextResponse.json(
          { error: "Data siswa dan batas hari wajib diisi." },
          { status: 400 }
        );
      }

      const result = store.updateStudentPayLaterDays(String(studentId), {
        baseDueDays: Number(baseDueDays),
        reducedDueDays: Number(reducedDueDays),
        minDueDays: Number(minDueDays),
        activeDueDays: activeDueDays !== undefined ? Number(activeDueDays) : undefined,
      });

      if (!result.success) {
        return NextResponse.json({ error: result.message }, { status: 400 });
      }

      return NextResponse.json(result);
    }

    if (action === "clear_cooldown") {
      const { studentId } = body;
      if (!studentId) {
        return NextResponse.json(
          { error: "ID siswa wajib diisi." },
          { status: 400 }
        );
      }

      const result = store.clearStudentPayLaterCooldown(String(studentId));
      if (!result.success) {
        return NextResponse.json({ error: result.message }, { status: 400 });
      }

      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error) {
    console.error("Admin PayLater POST error:", error);
    return NextResponse.json(
      { error: "Gagal memproses permintaan PayLater." },
      { status: 500 }
    );
  }

  });
}
