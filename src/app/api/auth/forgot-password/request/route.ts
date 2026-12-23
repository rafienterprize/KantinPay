import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { withNeonWrite } from "@/lib/db/with-neon";
import { store } from "@/lib/db/store";
import {
  whatsappService,
  normalizeIndonesianPhone,
} from "@/services/whatsapp.service";

export const dynamic = "force-dynamic";

function maskPhone(raw: string): string {
  const norm = normalizeIndonesianPhone(raw);
  if (norm.length < 7) return norm;
  return `+${norm.slice(0, 5)}****${norm.slice(-4)}`;
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    try {
      const body = await req.json().catch(() => ({}));
      const identifier = String(body.identifier || "").trim();

      if (!identifier) {
        return NextResponse.json(
          { error: "Mohon masukkan email atau nomor WhatsApp terdaftar." },
          { status: 400 }
        );
      }

      const user = store.getUserByEmailOrPhone(identifier);
      if (!user) {
        return NextResponse.json(
          { error: "Email atau nomor WhatsApp tidak ditemukan di sistem KantinPay." },
          { status: 404 }
        );
      }

      if (user.status !== "active") {
        return NextResponse.json(
          { error: "Akun Anda sedang tidak aktif. Hubungi pengurus koperasi sekolah." },
          { status: 403 }
        );
      }

      const targetPhone = normalizeIndonesianPhone(user.whatsappNumber || "");
      if (!targetPhone) {
        return NextResponse.json(
          { error: "Akun ini belum memiliki nomor WhatsApp terdaftar. Hubungi pengurus koperasi." },
          { status: 400 }
        );
      }

      // Progressive anti-spam cooldown: 5m -> 10m -> 20m -> 40m -> 80m ... (max 24h)
      const now = Date.now();
      const existingOtp = store.getPasswordResetOtp(user.id);
      const isWindowAlive = Boolean(
        existingOtp?.windowResetAt && new Date(existingOtp.windowResetAt).getTime() > now
      );
      const prevCount = isWindowAlive ? existingOtp?.requestCount || 1 : 0;

      if (existingOtp) {
        const activeUntilMs = Math.max(
          new Date(existingOtp.expiresAt).getTime(),
          existingOtp.cooldownUntil ? new Date(existingOtp.cooldownUntil).getTime() : 0
        );
        const remainingMs = activeUntilMs - now;
        if (remainingMs > 0) {
          const retryAfterSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
          const hours = Math.floor(retryAfterSeconds / 3600);
          const mins = Math.floor((retryAfterSeconds % 3600) / 60);
          const secs = retryAfterSeconds % 60;
          const waitParts: string[] = [];
          if (hours > 0) waitParts.push(`${hours} jam`);
          if (mins > 0) waitParts.push(`${mins} menit`);
          if (hours === 0 && secs > 0) waitParts.push(`${secs} detik`);
          const waitLabel = waitParts.join(" ") || `${retryAfterSeconds} detik`;
          const masked = maskPhone(targetPhone);
          return NextResponse.json(
            {
              error: `Kode OTP telah dikirimkan ke WhatsApp ${masked}. Mohon masukkan kode OTP yang telah dikirim, atau tunggu ${waitLabel} untuk meminta kode baru.`,
              alreadySent: true,
              maskedPhone: masked,
              retryAfterSeconds,
            },
            { status: 429 }
          );
        }
      }

      // Compute progressive cooldown: 5m, 10m, 20m, 40m, 80m... capped at 24h
      const nextCount = prevCount + 1;
      const cooldownMinutes = Math.min(24 * 60, 5 * Math.pow(2, nextCount - 1));
      const cooldownMs = cooldownMinutes * 60 * 1000;
      const otpTtlMs = 5 * 60 * 1000;

      // Generate secure 6-digit OTP (valid 5 minutes, next resend locked for progressive cooldown)
      const otpCode = String(crypto.randomInt(100000, 1000000));
      const codeHash = await bcrypt.hash(otpCode, 8);
      store.setPasswordResetOtp(user.id, codeHash, otpTtlMs, {
        requestCount: nextCount,
        cooldownMs,
      });

      const dispatch = await whatsappService.sendPasswordResetOtp({
        fullName: user.fullName,
        whatsappNumber: targetPhone,
        otpCode,
      });

      if (!dispatch.delivered && dispatch.mode === "live") {
        store.clearPasswordResetOtp(user.id);
        return NextResponse.json(
          {
            error:
              "Gagal mengirim kode OTP ke WhatsApp. Pastikan nomor WA aktif dan coba lagi.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        maskedPhone: maskPhone(targetPhone),
        retryAfterSeconds: Math.ceil(cooldownMs / 1000),
        message: `Kode OTP 6 digit telah dikirim ke WhatsApp ${maskPhone(targetPhone)}. Berlaku 5 menit (jeda kirim ulang: ${cooldownMinutes} menit).`,
      });
    } catch (error) {
      console.error("Forgot password request error:", error);
      return NextResponse.json(
        { error: "Terjadi kesalahan saat memproses permintaan reset kata sandi." },
        { status: 500 }
      );
    }
  });
}
