import { withNeonRead } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import {
  verifyBotBridgeRequest,
  findStudentByWhatsAppPhone,
} from "@/lib/security/bot-auth";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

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

  const student = findStudentByWhatsAppPhone(phone);
  if (!student) {
    return NextResponse.json(
      { ok: false, error: "Nomor WhatsApp belum terdaftar di KantinPay." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      user: {
        id: student.id,
        phone,
        nama: student.fullName,
        kelas: student.className || "-",
        nis: student.studentId || "-",
        saldo: student.balance,
        status: student.status,
      },
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );

  });
}
