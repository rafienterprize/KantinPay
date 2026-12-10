import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withNeonWrite } from "@/lib/db/with-neon";
import { verifyBotBridgeRequest } from "@/lib/security/bot-auth";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";
import { store } from "@/lib/db/store";
import { User } from "@/types";

export const dynamic = "force-dynamic";

function matchesSecondFactor(user: User, verifyText: string): boolean {
  const input = String(verifyText || "").trim().toLowerCase();
  if (!input) return false;

  // Match registered Email
  if (user.email && user.email.trim().toLowerCase() === input) {
    return true;
  }

  // Match registered NIS (for students)
  if (user.studentId && user.studentId.trim().toLowerCase() === input) {
    return true;
  }

  // Match canteen name (for merchants)
  if (user.role === "merchant") {
    const canteen = store.getCanteens().find((c) => c.merchantUserId === user.id);
    if (canteen && canteen.name.trim().toLowerCase() === input) {
      return true;
    }
  }

  return false;
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    const auth = verifyBotBridgeRequest(req);
    if (!auth.authorized) {
      return NextResponse.json(
        { ok: false, error: auth.error || "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const phone = normalizeIndonesianPhone(String(body.phone || ""));
    const action = String(body.action || "reset");
    const verifyText = String(body.verifyText || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!phone) {
      return NextResponse.json(
        { ok: false, error: "Nomor WhatsApp tidak valid." },
        { status: 400 }
      );
    }

    const user = store.getUserByWhatsapp(phone);
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Nomor WhatsApp belum terdaftar di KantinPay." },
        { status: 404 }
      );
    }

    if (user.status !== "active") {
      return NextResponse.json(
        { ok: false, error: "Akun Anda sedang tidak aktif. Hubungi pengurus koperasi." },
        { status: 403 }
      );
    }

    // Step 1: Verify 2nd factor (Email or NIS)
    if (!matchesSecondFactor(user, verifyText)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            user.role === "student"
              ? "Verifikasi gagal. Email atau NIS yang kamu masukkan tidak cocok dengan akun ini."
              : "Verifikasi gagal. Email terdaftar yang Anda masukkan tidak cocok dengan akun ini.",
        },
        { status: 400 }
      );
    }

    if (action === "verify") {
      return NextResponse.json({
        ok: true,
        verified: true,
        nama: user.fullName,
        role: user.role,
      });
    }

    // Step 2: Update password
    if (newPassword.length < 6) {
      return NextResponse.json(
        { ok: false, error: "Kata sandi baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    store.updateUserPassword(user.id, passwordHash);

    store.addNotification({
      userId: user.id,
      title: "Kata Sandi Diubah (WhatsApp)",
      message: "Kata sandi akun KantinPay Anda berhasil direset melalui WhatsApp Bot.",
      type: "info",
    });

    const waktuWib = new Date(Date.now() + 7 * 60 * 60 * 1000).toLocaleString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });

    return NextResponse.json({
      ok: true,
      nama: user.fullName,
      email: user.email,
      waktuWib: `${waktuWib} WIB`,
    });
  });
}
