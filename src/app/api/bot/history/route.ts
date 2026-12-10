import { withNeonRead } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import {
  verifyBotBridgeRequest,
  findStudentByWhatsAppPhone,
} from "@/lib/security/bot-auth";
import { store } from "@/lib/db/store";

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
  const student = findStudentByWhatsAppPhone(rawPhone);
  if (!student) {
    return NextResponse.json(
      { ok: false, error: "Nomor WhatsApp belum terdaftar di KantinPay." },
      { status: 404 }
    );
  }

  const transactions = store
    .getTransactionsByStudent(student.id)
    .slice(0, 5)
    .map((tx) => ({
      ref: tx.id,
      type: tx.type,
      amount: tx.amount,
      canteenName: tx.canteenName || "-",
      description: tx.description,
      createdAt: tx.createdAt,
    }));

  return NextResponse.json(
    {
      ok: true,
      nama: student.fullName,
      saldo: student.balance,
      transactions,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );

  });
}
