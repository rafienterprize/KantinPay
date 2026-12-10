export interface WhatsAppDispatchResult {
  delivered: boolean;
  mode: "live" | "demo";
  targetPhone: string;
  recipientName: string;
  message: string;
  waLink: string;
  sentAt: string;
  gatewayStatus?: string;
}

/**
 * Normalize Indonesian phone numbers to international 628xxx format (digits only).
 */
export function normalizeIndonesianPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

async function dispatchWhatsAppMessage(
  rawPhone: string,
  recipientName: string,
  message: string
): Promise<WhatsAppDispatchResult> {
  const targetPhone = normalizeIndonesianPhone(rawPhone);
  const waLink = `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
  const sentAt = new Date().toISOString();

  const gatewayUrl =
    process.env.WHATSAPP_BOT_API_URL?.trim() ||
    process.env.WEBSHEET_API_URL?.trim();
  const gatewayToken =
    process.env.WHATSAPP_BOT_API_TOKEN?.trim() ||
    process.env.WEBSHEET_API_KEY?.trim();

  if (gatewayUrl && targetPhone) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (gatewayToken) {
        // Websheet Gateway expects `x-api-key`; also send Bearer for generic gateways
        headers["x-api-key"] = gatewayToken;
        headers.Authorization = `Bearer ${gatewayToken}`;
      }

      const res = await fetch(gatewayUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          // Websheet Gateway (`https://websheetapp.my.id/api/send`) format
          number: targetPhone,
          message,
          delayMin: 1,
          delayMax: 2,
          // Compatibility fields for other WA gateways
          target: targetPhone,
          phone: targetPhone,
          to: `${targetPhone}@s.whatsapp.net`,
          text: message,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        return {
          delivered: true,
          mode: "live",
          targetPhone,
          recipientName,
          message,
          waLink,
          sentAt,
          gatewayStatus: `HTTP ${res.status}`,
        };
      }

      return {
        delivered: false,
        mode: "live",
        targetPhone,
        recipientName,
        message,
        waLink,
        sentAt,
        gatewayStatus: `Gateway merespons HTTP ${res.status}`,
      };
    } catch (error) {
      console.warn("[WhatsAppBot] Gateway unreachable, falling back to demo dispatch:", error);
    }
  }

  // Local / Demo mode when WHATSAPP_BOT_API_URL is not configured yet
  console.info(
    `[WhatsAppBot:AutoOnboarding] -> ${targetPhone} (${recipientName})\n${message}`
  );

  return {
    delivered: true,
    mode: "demo",
    targetPhone,
    recipientName,
    message,
    waLink,
    sentAt,
    gatewayStatus: "Simulasi Bot Lokal (set WHATSAPP_BOT_API_URL untuk kirim langsung)",
  };
}

export const whatsappService = {
  async sendCanteenOnboardingMessage(params: {
    canteenName: string;
    ownerName: string;
    whatsappNumber: string;
    email?: string;
  }): Promise<WhatsAppDispatchResult> {
    const botName = process.env.NEXT_PUBLIC_WHATSAPP_BOT_NAME || "KantinPay Bot";
    const lines = [
      `Halo Bapak/Ibu *${params.ownerName}* (${params.canteenName}),`,
      "",
      `Selamat! Akun mitra *KantinPay* Anda telah resmi terdaftar di sistem pembayaran digital koperasi sekolah.`,
      "",
      `Mohon *SIMPAN nomor WhatsApp ini* ke kontak HP Anda dengan nama *"${botName}"* agar notifikasi pembayaran siswa dan rekap pencairan harian dapat masuk dengan lancar.`,
      ...(params.email ? ["", `Email Login Portal: *${params.email}*`] : []),
      "",
      `Balas pesan ini dengan *SIAP* setelah nomor bot berhasil disimpan.`,
      "",
      `Terima kasih,`,
      `Pengurus Koperasi Sekolah — KantinPay`,
    ];

    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.ownerName,
      lines.join("\n")
    );
  },

  async sendStudentOnboardingMessage(params: {
    fullName: string;
    className: string;
    whatsappNumber: string;
    email?: string;
  }): Promise<WhatsAppDispatchResult> {
    const botName = process.env.NEXT_PUBLIC_WHATSAPP_BOT_NAME || "KantinPay Bot";
    const lines = [
      `Halo *${params.fullName}* (${params.className}),`,
      "",
      `Akun siswa *KantinPay* Anda telah aktif!`,
      "",
      `Mohon *SIMPAN nomor WhatsApp ini* ke kontak HP Anda dengan nama *"${botName}"* agar bisa langsung cek saldo dan jajan di kantin lewat WhatsApp (ketik *SALDO* atau *BAYAR*).`,
      ...(params.email ? ["", `Email Login Portal: *${params.email}*`] : []),
      "",
      `Terima kasih,`,
      `Pengurus Koperasi Sekolah — KantinPay`,
    ];

    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },
};
