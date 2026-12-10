import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withNeonWrite } from "@/lib/db/with-neon";
import { store } from "@/lib/db/store";
import { whatsappService } from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

const MAX_OTP_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    try {
      const body = await req.json().catch(() => ({}));
      const identifier = String(body.identifier || "").trim();
      const otpCode = String(body.otpCode || "").replace(/\D/g, "");
      const newPassword = String(body.newPassword || "");

      if (!identifier || !otpCode || !newPassword) {
        return NextResponse.json(
          { error: "Semua kolom wajib diisi." },
          { status: 400 }
        );
      }

      if (otpCode.length !== 6) {
        return NextResponse.json(
          { error: "Kode OTP harus terdiri dari 6 digit angka." },
          { status: 400 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "Kata sandi baru minimal 6 karakter." },
          { status: 400 }
        );
      }

      const user = store.getUserByEmailOrPhone(identifier);
      if (!user) {
        return NextResponse.json(
          { error: "Akun tidak ditemukan." },
          { status: 404 }
        );
      }

      const otpRecord = store.getPasswordResetOtp(user.id);
      if (!otpRecord) {
        return NextResponse.json(
          { error: "Kode OTP belum diminta atau sudah kedaluwarsa. Silakan kirim ulang kode OTP." },
          { status: 400 }
        );
      }

      if (new Date(otpRecord.expiresAt).getTime() < Date.now()) {
        store.clearPasswordResetOtp(user.id);
        return NextResponse.json(
          { error: "Kode OTP sudah kedaluwarsa (lebih dari 5 menit). Silakan minta kode baru." },
          { status: 400 }
        );
      }

      if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
        store.clearPasswordResetOtp(user.id);
        return NextResponse.json(
          { error: "Terlalu banyak percobaan OTP salah. Silakan minta kode OTP baru." },
          { status: 429 }
        );
      }

      const isMatch = await bcrypt.compare(otpCode, otpRecord.codeHash);
      if (!isMatch) {
        const attempts = store.incrementPasswordResetOtpAttempts(user.id);
        const remaining = Math.max(0, MAX_OTP_ATTEMPTS - attempts);
        return NextResponse.json(
          {
            error:
              remaining > 0
                ? `Kode OTP salah. Sisa percobaan: ${remaining}x.`
                : "Kode OTP salah dan batas percobaan habis. Silakan minta kode OTP baru.",
          },
          { status: 400 }
        );
      }

      // OTP verified -> update password hash & clear OTP
      const passwordHash = await bcrypt.hash(newPassword, 10);
      store.updateUserPassword(user.id, passwordHash);
      store.clearPasswordResetOtp(user.id);

      store.addNotification({
        userId: user.id,
        title: "Kata Sandi Diubah",
        message: "Kata sandi akun KantinPay Anda berhasil direset melalui verifikasi OTP WhatsApp.",
        type: "info",
      });

      // Send official password change notice to user's WhatsApp
      if (user.whatsappNumber) {
        await whatsappService
          .sendPasswordChangedNotice({
            fullName: user.fullName,
            whatsappNumber: user.whatsappNumber,
            channel: "Reset Mandiri via Website (OTP WhatsApp)",
          })
          .catch(() => {});
      }

      return NextResponse.json({
        success: true,
        message:
          "Kata sandi berhasil diubah! Catatan perubahan juga telah dikirim ke WhatsApp Anda.",
      });
    } catch (error) {
      console.error("Forgot password confirm error:", error);
      return NextResponse.json(
        { error: "Terjadi kesalahan saat menyimpan kata sandi baru." },
        { status: 500 }
      );
    }
  });
}
