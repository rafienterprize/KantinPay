import { NextRequest, NextResponse } from "next/server";
import { withNeonWrite } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const teacherId = String(body.teacherId || "");
    const amount = Number(body.amount);
    const notes = String(body.notes || "").trim();

    if (!teacherId || !Number.isFinite(amount) || amount < 1000 || amount > 10000000) {
      return NextResponse.json(
        { error: "Nominal top-up harus antara Rp 1.000 hingga Rp 10.000.000." },
        { status: 400 }
      );
    }

    const teacher = store.getUserById(teacherId);
    if (!teacher || teacher.role !== "teacher") {
      return NextResponse.json({ error: "Guru tidak ditemukan." }, { status: 404 });
    }

    const result = store.topUp(teacher.id, amount, session.id);

    if (!result.success) {
      return NextResponse.json({ error: result.message || "Gagal memproses top-up." }, { status: 400 });
    }

    const newBalance = result.user?.balance ?? teacher.balance;

    store.addNotification({
      userId: teacher.id,
      title: "Top-Up Saldo Berhasil",
      message: `Saldo Anda ditambah Rp ${amount.toLocaleString("id-ID")} oleh Pengurus Koperasi. Saldo sekarang: Rp ${newBalance.toLocaleString("id-ID")}.`,
      type: "success",
    });

    if (teacher.whatsappNumber) {
      await whatsappService
        .sendTopUpNotification({
          fullName: teacher.fullName,
          whatsappNumber: teacher.whatsappNumber,
          amount,
          newBalance,
          sourceLabel: "Loket Koperasi Sekolah",
        })
        .catch(() => {});
    }

    return NextResponse.json({
      success: true,
      newBalance,
      message: `Top-up Rp ${amount.toLocaleString("id-ID")} untuk ${teacher.fullName} berhasil.`,
    });
  });
}
