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
          delayMin: 0,
          delayMax: 0,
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
  async sendBotReply(phone: string, message: string): Promise<WhatsAppDispatchResult> {
    return dispatchWhatsAppMessage(phone, phone, message);
  },

  async sendClassLeaderRoleNotice(params: {
    fullName: string;
    whatsappNumber: string;
    className: string;
    status: "promoted" | "demoted";
    replacedByName?: string;
  }): Promise<WhatsAppDispatchResult> {
    const lines =
      params.status === "promoted"
        ? [
            `*Penetapan Ketua Kelas KantinPay* 👑`,
            "",
            `Halo *${params.fullName}*,`,
            `Selamat! Anda telah resmi ditetapkan oleh Pengurus Koperasi sebagai *Ketua Kelas ${params.className}*.`,
            "",
            `Fitur khusus yang sekarang aktif di akun Anda:`,
            `• Top-Up saldo teman sekelas lewat Website & Bot WhatsApp (ketik *6* atau *TOPUP*)`,
            `• Memantau & menerima pelunasan PayLater teman sekelas`,
            "",
            `Ketik *BANTUAN* untuk melihat menu terbaru Anda di Bot WhatsApp.`,
          ]
        : [
            `*Pembaruan Jabatan Kelas KantinPay* ℹ️`,
            "",
            `Halo *${params.fullName}*,`,
            params.replacedByName
              ? `Jabatan *Ketua Kelas ${params.className}* Anda telah selesai dan resmi berpindah ke *${params.replacedByName}*.`
              : `Jabatan *Ketua Kelas ${params.className}* Anda telah dinonaktifkan oleh Pengurus Koperasi.`,
            "",
            `Akun Anda kini kembali berstatus *Siswa Biasa*. Saldo dan transaksi pribadi Anda tetap aman dan aktif seperti biasa.`,
            "",
            `Terima kasih atas kontribusi Anda sebagai Ketua Kelas!`,
          ];

    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },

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
      ...(params.email ? ["", `Email Login Portal: ${params.email}`] : []),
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
      ...(params.email ? ["", `Email Login Portal: ${params.email}`] : []),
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

  async sendTeacherOnboardingMessage(params: {
    fullName: string;
    department?: string;
    isCoordinator?: boolean;
    whatsappNumber: string;
    email?: string;
  }): Promise<WhatsAppDispatchResult> {
    const botName = process.env.NEXT_PUBLIC_WHATSAPP_BOT_NAME || "KantinPay Bot";
    const deptLabel = params.department ? ` (${params.department})` : "";
    const roleLabel = params.isCoordinator ? "Koordinator Guru" : "Guru";
    const lines = [
      `Yth. Bapak/Ibu *${params.fullName}*${deptLabel},`,
      "",
      `Dengan hormat, akun ${roleLabel} *KantinPay* Bapak/Ibu telah aktif dan siap digunakan.`,
      "",
      `Mohon berkenan untuk *menyimpan nomor WhatsApp ini* ke kontak dengan nama *"${botName}"* agar Bapak/Ibu dapat mengecek saldo dan bertransaksi di kantin sekolah secara praktis melalui WhatsApp (cukup ketik *SALDO* atau *BAYAR*).`,
      ...(params.email ? ["", `Email Login Portal: ${params.email}`] : []),
      "",
      `Hormat kami,`,
      `Pengurus Koperasi Sekolah — KantinPay`,
    ];

    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },

  async sendPaymentReceiptToStudent(params: {
    fullName: string;
    whatsappNumber: string;
    canteenName: string;
    amount: number;
    remainingBalance: number;
    ref: string;
    channel: "Website" | "WhatsApp" | "PayLater Website";
    balanceUsed?: number;
    payLaterAmount?: number;
    payLaterUsedAmount?: number;
    payLaterRemainingLimit?: number;
    payLaterDueAt?: string | null;
    payLaterDueDays?: number;
  }): Promise<WhatsAppDispatchResult> {
    const fmt = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
    const formatWibDateShort = (iso: string) =>
      new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });

    const isPayLater = params.channel === "PayLater Website";

    if (isPayLater) {
      const balanceUsed = params.balanceUsed ?? 0;
      const payLaterAdded = params.payLaterAmount ?? params.amount;
      const totalTagihan = params.payLaterUsedAmount ?? payLaterAdded;
      const dueStr = params.payLaterDueAt ? formatWibDateShort(params.payLaterDueAt) : "-";

      const plLines = [
        `*TRANSAKSI BERHASIL*`,
        `*Kantin: ${params.canteenName}*`,
        `*${fmt(params.amount)}*`,
        "",
        `*Rincian Pembayaran*`,
        `Saldo utama: ${fmt(balanceUsed)}`,
        `PayLater: ${fmt(payLaterAdded)}`,
        `Total belanja: ${fmt(params.amount)}`,
        `Sisa saldo: ${fmt(params.remainingBalance)}`,
        "",
        `*TAGIHAN PAYLATER*`,
        `${fmt(totalTagihan)}`,
        ...(typeof params.payLaterRemainingLimit === "number"
          ? [`Sisa limit: ${fmt(params.payLaterRemainingLimit)}`]
          : []),
        `Jatuh tempo: ${dueStr}`,
        `Status: BELUM LUNAS`,
        `Ref: ${params.ref}`,
        "",
        `Mohon lakukan pelunasan tagihan PayLater kepada Ketua Kelas atau Loket Koperasi sebelum tanggal jatuh tempo.`,
      ];

      return dispatchWhatsAppMessage(
        params.whatsappNumber,
        params.fullName,
        plLines.join("\n")
      );
    }

    const lines = [
      `*TRANSAKSI BERHASIL*`,
      `*Kantin: ${params.canteenName}*`,
      `*${fmt(params.amount)}*`,
      "",
      `*Rincian Pembayaran*`,
      `Metode: ${params.channel}`,
      `Total belanja: ${fmt(params.amount)}`,
      `Sisa saldo: ${fmt(params.remainingBalance)}`,
      `Ref: ${params.ref}`,
      "",
      `Terima kasih telah bertransaksi dengan KantinPay.`,
    ];
    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },

  async sendPayLaterRepaymentNotice(params: {
    fullName: string;
    whatsappNumber: string;
    amountPaid: number;
    remainingBill: number;
    remainingLimit?: number;
    dueAt?: string | null;
    cooldownActive?: boolean;
    cooldownDays?: number;
    receivedBy: string;
  }): Promise<WhatsAppDispatchResult> {
    const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
    const formatWibDate = (iso: string) =>
      new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });

    const isFullyPaid = params.remainingBill <= 0;
    const lines = [
      isFullyPaid
        ? `*Pelunasan PayLater Berhasil* ✅`
        : `*Pembayaran Cicilan PayLater Berhasil* ✅`,
      "",
      `Halo *${params.fullName}*, pembayaran tagihan PayLater kamu telah dicatat:`,
      `• Nominal Dibayar: *${fmt(params.amountPaid)}*`,
      `• Sisa Tagihan: *${isFullyPaid ? "Rp 0 (LUNAS)" : fmt(params.remainingBill)}*`,
      ...(!params.cooldownActive && typeof params.remainingLimit === "number"
        ? [`• Sisa Limit PayLater Kamu: *${fmt(params.remainingLimit)}*`]
        : []),
      `• Diterima Oleh: ${params.receivedBy}`,
      ...(isFullyPaid
        ? [
            "",
            params.cooldownActive
              ? `Saldo asli kamu aktif normal. Fitur PayLater masuk masa jeda *${
                  params.cooldownDays ?? 7
                } hari* karena sempat mencapai batas limit penuh.`
              : `Saldo asli & limit PayLater kamu langsung aktif normal dan siap digunakan kembali tanpa masa jeda.`,
          ]
        : params.dueAt
        ? [`• Bayar Sisa Sebelum: *${formatWibDate(params.dueAt)}*`]
        : []),
    ];
    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },

  async sendPaymentAlertToMerchant(params: {
    ownerName: string;
    canteenName: string;
    whatsappNumber: string;
    studentName: string;
    studentClass?: string;
    amount: number;
    ref: string;
    channel: "Website" | "WhatsApp" | "PayLater Website";
  }): Promise<WhatsAppDispatchResult> {
    const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
    const kelasStr = params.studentClass ? ` (${params.studentClass})` : "";
    const lines = [
      `*Pembayaran Masuk — ${params.canteenName}* 🔔`,
      "",
      `Halo Bapak/Ibu *${params.ownerName}*, pembayaran baru telah diterima:`,
      `• Siswa: *${params.studentName}*${kelasStr}`,
      `• Nominal: *${fmt(params.amount)}*`,
      `• Jalur: ${params.channel}`,
      `• Ref: ${params.ref}`,
    ];
    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.ownerName,
      lines.join("\n")
    );
  },

  async sendSettlementNoticeToMerchant(params: {
    ownerName: string;
    canteenName: string;
    whatsappNumber: string;
    totalAmount: number;
    transactionCount: number;
    referenceNumber: string;
    settlementDate: string;
    status: "processing" | "settled";
  }): Promise<WhatsAppDispatchResult> {
    const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
    const waktuWib = new Date(Date.now() + 7 * 60 * 60 * 1000).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });

    const lines =
      params.status === "settled"
        ? [
            `*Pencairan Dana Selesai — ${params.canteenName}* ✅`,
            "",
            `Halo Bapak/Ibu *${params.ownerName}*, dana hasil penjualan kantin Anda telah selesai dicairkan oleh Koperasi Sekolah:`,
            `• Periode Rekap: ${params.settlementDate}`,
            `• Total Dicairkan: *${fmt(params.totalAmount)}*`,
            `• Jumlah Transaksi: ${params.transactionCount} transaksi`,
            `• Waktu Pencairan: ${waktuWib} WIB`,
            `• Ref: ${params.referenceNumber}`,
            "",
            `Terima kasih atas kemitraan Anda bersama Koperasi Sekolah — KantinPay.`,
          ]
        : [
            `*Pencairan Dana Sedang Diproses — ${params.canteenName}* ⏳`,
            "",
            `Halo Bapak/Ibu *${params.ownerName}*, rekap penjualan kantin Anda sedang diproses pencairannya oleh Koperasi Sekolah:`,
            `• Periode Rekap: ${params.settlementDate}`,
            `• Total Penjualan: *${fmt(params.totalAmount)}*`,
            `• Jumlah Transaksi: ${params.transactionCount} transaksi`,
            `• Waktu Proses: ${waktuWib} WIB`,
            `• Ref: ${params.referenceNumber}`,
            "",
            `Dokumen Invoice PDF akan otomatis dikirim langsung ke chat WhatsApp ini segera setelah pencairan selesai.`,
          ];

    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.ownerName,
      lines.join("\n")
    );
  },

  async sendSettlementInvoiceDocument(params: {
    ownerName: string;
    canteenName: string;
    whatsappNumber: string;
    totalAmount: number;
    transactionCount?: number;
    referenceNumber: string;
    settlementDate: string;
    invoiceUrl: string;
    customCaption?: string;
  }): Promise<boolean> {
    const targetPhone = normalizeIndonesianPhone(params.whatsappNumber);
    const gatewayUrl =
      process.env.WHATSAPP_BOT_API_URL?.trim() ||
      process.env.WEBSHEET_API_URL?.trim();
    const gatewayToken =
      process.env.WHATSAPP_BOT_API_TOKEN?.trim() ||
      process.env.WEBSHEET_API_KEY?.trim();

    if (!gatewayUrl || !targetPhone) return false;

    const docEndpoint = gatewayUrl.replace(/\/api\/send\/?$/i, "/api/send-document");
    const safeRef = params.referenceNumber.replace(/[^a-zA-Z0-9-_]/g, "");
    const fileName = `Invoice-Pencairan-${safeRef}.pdf`;
    const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
    const waktuWib = new Date(Date.now() + 7 * 60 * 60 * 1000).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });

    const caption =
      params.customCaption ||
      [
        `*Pencairan Dana Selesai — ${params.canteenName}* ✅`,
        "",
        `Halo Bapak/Ibu *${params.ownerName}*, dana hasil penjualan kantin Anda telah selesai dicairkan oleh Koperasi Sekolah:`,
        `• Periode Rekap: ${params.settlementDate}`,
        `• Total Dicairkan: *${fmt(params.totalAmount)}*`,
        ...(typeof params.transactionCount === "number"
          ? [`• Jumlah Transaksi: ${params.transactionCount} transaksi`]
          : []),
        `• Waktu Pencairan: ${waktuWib} WIB`,
        `• Ref: ${params.referenceNumber}`,
        "",
        `Terlampir dokumen *Invoice Pencairan (PDF)* resmi koperasi. Anda bisa langsung membuka file PDF ini tanpa perlu login ke website.`,
      ].join("\n");

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (gatewayToken) {
        headers["x-api-key"] = gatewayToken;
        headers.Authorization = `Bearer ${gatewayToken}`;
      }

      const res = await fetch(docEndpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          number: [targetPhone],
          documents: [
            {
              url: params.invoiceUrl,
              fileName,
              caption,
            },
          ],
          delayMin: 0,
          delayMax: 0,
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.warn(
          `[WhatsAppBot] send-document failed HTTP ${res.status}: ${errText.slice(0, 200)}`
        );
        return false;
      }

      return true;
    } catch (error) {
      console.warn("[WhatsAppBot] Document dispatch warning:", error);
      return false;
    }
  },

  async sendTopUpNotification(params: {
    fullName: string;
    whatsappNumber: string;
    amount: number;
    newBalance: number;
    sourceLabel: string;
  }): Promise<WhatsAppDispatchResult> {
    const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
    const lines = [
      `*Top-Up Saldo Berhasil* ✅`,
      "",
      `Halo *${params.fullName}*, saldo KantinPay kamu berhasil ditambah:`,
      `• Nominal Top-Up: *+${fmt(params.amount)}*`,
      `• Sumber: ${params.sourceLabel}`,
      `• Saldo Sekarang: *${fmt(params.newBalance)}*`,
    ];
    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },

  /**
   * Kirim kode OTP 6 digit untuk verifikasi 2 langkah reset kata sandi dari Website.
   */
  async sendPasswordResetOtp(params: {
    fullName: string;
    whatsappNumber: string;
    otpCode: string;
  }): Promise<WhatsAppDispatchResult> {
    const lines = [
      `*Kode Verifikasi Reset Password KantinPay* 🔐`,
      "",
      `Halo *${params.fullName}*,`,
      `Kode OTP kamu adalah: *${params.otpCode}*`,
      "",
      `Kode berlaku selama *5 menit*.`,
      `JANGAN bagikan kode ini kepada siapa pun, termasuk pihak yang mengaku admin.`,
      `Jika kamu tidak meminta reset password, abaikan pesan ini.`,
    ];
    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },

  /**
   * Kirim catatan perubahan kata sandi ke WhatsApp pemilik akun.
   */
  async sendPasswordChangedNotice(params: {
    fullName: string;
    whatsappNumber: string;
    channel: string;
  }): Promise<WhatsAppDispatchResult> {
    const waktuWib = new Date(Date.now() + 7 * 60 * 60 * 1000).toLocaleString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
    const lines = [
      `*Catatan Perubahan Kata Sandi KantinPay* ✅`,
      "",
      `Halo *${params.fullName}*,`,
      `Kata sandi akun KantinPay kamu baru saja berhasil diubah.`,
      `• Waktu: ${waktuWib} WIB`,
      `• Metode: ${params.channel}`,
      "",
      `Jika kamu TIDAK merasa melakukan perubahan ini, segera hubungi pengurus koperasi sekolah.`,
    ];
    return dispatchWhatsAppMessage(
      params.whatsappNumber,
      params.fullName,
      lines.join("\n")
    );
  },
};
