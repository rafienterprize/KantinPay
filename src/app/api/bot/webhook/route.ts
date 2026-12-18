import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withNeonWrite } from "@/lib/db/with-neon";
import {
  claimNeonBotMessage,
  deleteNeonBotSession,
  isNeonDatabaseConfigured,
  loadNeonBotSession,
  saveNeonBotSession,
} from "@/lib/db/neon-persistence";
import { store, BotSessionRecord } from "@/lib/db/store";
import {
  findStudentByWhatsAppPhone,
} from "@/lib/security/bot-auth";
import {
  normalizeIndonesianPhone,
  whatsappService,
} from "@/services/whatsapp.service";
import { buildSettlementInvoiceUrl } from "@/lib/invoice-pdf";
import { Canteen, StudentPayLaterStatus, User } from "@/types";

export const dynamic = "force-dynamic";

const BOT_NAME = "KantinPay";
const MIN_NOMINAL = 1000;
const MAX_NOMINAL = 500000;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const BOT_INFO_FOOTER =
  "*INFO:* Bot aktif 24 jam. Jika balasan belum langsung masuk, mohon tunggu beberapa detik karena pesan sedang diproses antrean — tidak perlu kirim pesan berulang.";

function rupiah(n: number): string {
  return "Rp " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function getTimeGreeting(): string {
  const hour = new Date(Date.now() + WIB_OFFSET_MS).getUTCHours();
  if (hour >= 4 && hour < 11) return "selamat pagi";
  if (hour >= 11 && hour < 15) return "selamat siang";
  if (hour >= 15 && hour < 18) return "selamat sore";
  return "selamat malam";
}

function formatWibDueDate(iso?: string | null): string | null {
  if (!iso) return null;
  return new Date(new Date(iso).getTime() + WIB_OFFSET_MS).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatWibNow(): string {
  return (
    new Date(Date.now() + WIB_OFFSET_MS).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    }) + " WIB"
  );
}

function parseNominal(text: string): number | null {
  let t = String(text).toLowerCase().replace(/rp\.?/g, "").replace(/\s/g, "");
  let mult = 1;
  if (/(ribu|rb|k)$/.test(t)) {
    mult = 1000;
    t = t.replace(/(ribu|rb|k)$/, "");
  }
  if (mult > 1) t = t.replace(",", ".");
  else t = t.replace(/[.,]/g, "");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Math.round(parseFloat(t) * mult);
  return n > 0 ? n : null;
}

function cancelText(): string {
  return (
    "Transaksi sebelumnya berhasil dibatalkan.\n\n" +
    "Untuk memulai pembayaran baru, silakan ketik *1* atau *BAYAR*.\n" +
    "Jika membutuhkan panduan perintah lainnya, ketik *BANTUAN*."
  );
}

function describeBotSession(sess: BotSessionRecord): string {
  switch (sess.step) {
    case "PILIH_KANTIN":
      return "Pembayaran Kantin (Menunggu Pilih Kantin)";
    case "INPUT_NOMINAL":
      return sess.pendingPayLaterNominal
        ? `Pembayaran ke ${sess.kantinNama || "Kantin"} (Menunggu Pilihan PayLater / Batal)`
        : `Pembayaran ke ${sess.kantinNama || "Kantin"} (Menunggu Input Nominal)`;
    case "KONFIRMASI":
      return `Konfirmasi Pembayaran ke ${sess.kantinNama || "Kantin"} (${rupiah(sess.nominal || 0)})`;
    case "TOPUP_PILIH_TARGET":
      return "Top-Up Saldo (Menunggu Pilih Tujuan)";
    case "TOPUP_INPUT_NOMINAL":
      return `Top-Up ke ${sess.topUpTargetName || "Tujuan"} (Menunggu Input Nominal)`;
    case "TOPUP_KONFIRMASI":
      return `Konfirmasi Top-Up ke ${sess.topUpTargetName || "Tujuan"} (${rupiah(sess.nominal || 0)})`;
    case "RESET_VERIFY":
    case "RESET_NEW_PASS":
    case "RESET_CONFIRM":
      return "Reset Kata Sandi";
    default:
      return "Proses Transaksi";
  }
}

function activeSessionConflictText(sess: BotSessionRecord): string {
  return (
    `⚠️ Anda belum menyelesaikan atau membatalkan proses sebelumnya:\n` +
    `• *${describeBotSession(sess)}*\n\n` +
    `Silakan pilih:\n` +
    `1. *Batalkan* proses sebelumnya\n` +
    `2. *Lanjutkan* proses sebelumnya`
  );
}

function resumeSessionPrompt(sess: BotSessionRecord): string {
  switch (sess.step) {
    case "PILIH_KANTIN":
      return `Melanjutkan *${describeBotSession(sess)}*.\n\nSilakan balas dengan *angka nomor kantin*, atau ketik *BATAL* untuk membatalkan.`;
    case "INPUT_NOMINAL":
      if (sess.pendingPayLaterNominal) {
        return (
          `Melanjutkan *${describeBotSession(sess)}*.\n\n` +
          `Pilih opsi:\n1. *PAYLATER* — Lanjut bayar sekarang\n2. *BATAL* — Batalkan transaksi`
        );
      }
      return (
        `Melanjutkan pembayaran ke *${sess.kantinNama || "Kantin"}*.\n\n` +
        `Masukkan nominal pembayaran (contoh: *15000* atau *15rb*), atau ketik *BATAL* untuk membatalkan.`
      );
    case "KONFIRMASI":
      return (
        `Melanjutkan *${describeBotSession(sess)}*.\n\n` +
        `Balas *1* (*YA*) untuk membayar sekarang, atau *2* (*BATAL*) untuk membatalkan.`
      );
    case "TOPUP_PILIH_TARGET":
      return `Melanjutkan *${describeBotSession(sess)}*.\n\nSilakan balas dengan *angka nomor tujuan*, atau ketik *BATAL* untuk membatalkan.`;
    case "TOPUP_INPUT_NOMINAL":
      return (
        `Melanjutkan top-up ke *${sess.topUpTargetName || "Tujuan"}*.\n\n` +
        `Masukkan nominal top-up (contoh: *20000* atau *50rb*), atau ketik *BATAL* untuk membatalkan.`
      );
    case "TOPUP_KONFIRMASI":
      return (
        `Melanjutkan *${describeBotSession(sess)}*.\n\n` +
        `Balas *1* (*YA*) untuk memproses top-up, atau *2* (*BATAL*) untuk membatalkan.`
      );
    default:
      return `Melanjutkan *${describeBotSession(sess)}*.\n\nSilakan lanjutkan input Anda, atau ketik *BATAL* untuk membatalkan.`;
  }
}

function welcomeText(user: User): string {
  const greeting = getTimeGreeting();
  const isStudent = user.role === "student";
  const isTeacher = user.role === "teacher";
  const isLeader = isStudent && Boolean(user.isClassLeader);
  const isCoordinator = isTeacher && Boolean(user.isDepartmentCoordinator);

  const sapaan = isTeacher
    ? `Selamat ${greeting.replace(/^selamat\s+/i, "")}, Bapak/Ibu *${user.fullName}* 🙏`
    : `Halo, ${greeting} *${user.fullName}*! 👋`;

  const menuLines = isStudent
    ? isLeader
      ? [
          "1. *BAYAR* — Bayar jajan di kantin",
          "2. *SALDO* — Cek sisa saldo & status PayLater",
          "3. *TAGIHAN* — Cek rincian tagihan & limit PayLater",
          "4. *RIWAYAT* — Lihat 5 transaksi terakhir",
          "5. *TOPUP* — Top-up saldo teman sekelas (Ketua Kelas)",
          "6. *RESET* — Ganti kata sandi akun",
          "7. *BATAL* — Batalkan transaksi yang sedang berjalan",
          "8. *BANTUAN* — Tampilkan panduan ini lagi",
        ]
      : [
          "1. *BAYAR* — Bayar jajan di kantin",
          "2. *SALDO* — Cek sisa saldo & status PayLater",
          "3. *TAGIHAN* — Cek rincian tagihan & limit PayLater",
          "4. *RIWAYAT* — Lihat 5 transaksi terakhir",
          "5. *RESET* — Ganti kata sandi akun",
          "6. *BATAL* — Batalkan transaksi yang sedang berjalan",
          "7. *BANTUAN* — Tampilkan panduan ini lagi",
        ]
    : isCoordinator
    ? [
        "1. *BAYAR* — Pembayaran di kantin memakai saldo utama",
        "2. *SALDO* — Cek sisa saldo Bapak/Ibu saat ini",
        "3. *RIWAYAT* — Lihat 5 transaksi terakhir",
        "4. *TOPUP* — Top-up saldo rekan guru (Koordinator)",
        "5. *RESET* — Ganti kata sandi akun",
        "6. *BATAL* — Batalkan proses yang sedang berjalan",
        "7. *BANTUAN* — Tampilkan panduan ini lagi",
      ]
    : [
        "1. *BAYAR* — Pembayaran di kantin memakai saldo utama",
        "2. *SALDO* — Cek sisa saldo Bapak/Ibu saat ini",
        "3. *RIWAYAT* — Lihat 5 transaksi terakhir",
        "4. *RESET* — Ganti kata sandi akun",
        "5. *BATAL* — Batalkan proses yang sedang berjalan",
        "6. *BANTUAN* — Tampilkan panduan ini lagi",
      ];

  const introLine = isTeacher
    ? `Apakah ada yang dapat kami bantu di layanan *${BOT_NAME}* hari ini?`
    : `Ada yang bisa aku bantu di *${BOT_NAME}* hari ini?`;

  return (
    `${sapaan}\n` +
    `${introLine}\n\n` +
    `Silakan pilih menu dengan mengetik *angka* atau *nama perintahnya*:\n` +
    `${menuLines.join("\n")}\n\n` +
    `Contoh: ketik *1* atau *BAYAR* untuk memulai pembayaran.\n\n` +
    `${BOT_INFO_FOOTER}`
  );
}

function formatSaldo(user: User, pl: StudentPayLaterStatus | null): string {
  const kelasInfo = user.className || user.department ? ` (${user.className || user.department})` : "";
  const header =
    user.role === "teacher"
      ? `Yth. Bapak/Ibu *${user.fullName}*${kelasInfo}`
      : `Halo *${user.fullName}*${kelasInfo}`;
  let msg = `${header}\n\n• Saldo KantinPay: *${rupiah(user.balance)}*`;
  if (pl) {
    if (pl.usedAmount > 0) {
      msg += `\n• Tagihan PayLater Aktif: *${rupiah(pl.usedAmount)}*`;
      msg += `\n• Sisa Limit PayLater: *${rupiah(pl.remainingLimit)}*`;
      const dueLabel = formatWibDueDate(pl.dueAt);
      if (dueLabel) {
        msg += `\n• Bayar Sebelum: *${dueLabel}*`;
      }
      if (pl.isBalanceFrozen) {
        msg += `\n• Status: ⚠️ *Saldo dibekukan* (mentok limit / lewat jatuh tempo)`;
      }
    } else if (pl.isCooldownActive) {
      msg += `\n• Status PayLater: Jeda *${pl.cooldownRemainingDays} hari* setelah pelunasan limit penuh.`;
    } else {
      msg += `\n• Limit PayLater Tersedia: *${rupiah(pl.remainingLimit)}*`;
    }
  }
  return msg;
}

function formatPayLaterInfo(user: User, pl: StudentPayLaterStatus | null): string {
  if ((user.role !== "student" && user.role !== "teacher") || !pl) {
    return "Fitur *PayLater* tidak tersedia untuk akun ini.";
  }
  let msg =
    `*Informasi PayLater — ${user.fullName}*\n\n` +
    `• Tagihan Aktif: *${rupiah(pl.usedAmount)}*\n` +
    `• Sisa Limit: *${rupiah(pl.remainingLimit)}* (Maks. ${rupiah(pl.maxLimit)})`;

  const dueLabel = formatWibDueDate(pl.dueAt);
  if (pl.usedAmount > 0 && dueLabel) {
    msg += `\n• Bayar Sebelum: *${dueLabel}*`;
  }
  if (pl.isBalanceFrozen) {
    msg += `\n• Status: ⚠️ *Dibekukan* — lunasi tagihan di Ketua Kelas / Koperasi terlebih dahulu.`;
  } else if (pl.isCooldownActive) {
    msg += `\n• Status: ⏳ *Masa Jeda ${pl.cooldownRemainingDays} hari* setelah pelunasan limit penuh.`;
  } else if (pl.remainingLimit > 0) {
    msg += `\n\nOpsi *PayLater* otomatis muncul saat kamu ketik *1* (*BAYAR*) dan saldo utama tidak mencukupi.`;
  }
  return msg;
}

function formatHistory(user: User): string {
  const txs = store.getTransactionsByStudent(user.id).slice(0, 5);
  if (txs.length === 0) {
    return `Belum ada riwayat transaksi di akun *${BOT_NAME}* kamu.`;
  }
  const lines = txs.map((tx, idx) => {
    const sign = tx.type === "topup" ? "+" : "-";
    return `${idx + 1}. ${tx.description} (${sign}${rupiah(tx.amount)})`;
  });
  return (
    `*5 Transaksi Terakhir — ${user.fullName}*\n\n` +
    `${lines.join("\n")}\n\n` +
    `Saldo saat ini: *${rupiah(user.balance)}*`
  );
}

function getActiveCanteensList(): Array<{ no: number; canteen: Canteen }> {
  return store
    .getCanteens()
    .filter((c) => c.status === "active")
    .map((c, idx) => ({ no: idx + 1, canteen: c }));
}

function verifyWebhookToken(req: NextRequest): boolean {
  const expectedTokens = [
    process.env.WHATSAPP_BOT_WEBHOOK_TOKEN?.trim(),
    process.env.WHATSAPP_BOT_BRIDGE_KEY?.trim(),
  ].filter(Boolean) as string[];

  if (expectedTokens.length === 0) return true;

  const provided =
    req.nextUrl.searchParams.get("token")?.trim() ||
    req.headers.get("x-bot-key")?.trim() ||
    "";

  return expectedTokens.includes(provided);
}

export async function GET() {
  return NextResponse.json({
    success: true,
    status: "ok",
    bot: BOT_NAME,
    mode: "direct_vercel_webhook",
  });
}

export async function POST(req: NextRequest) {
  if (!verifyWebhookToken(req)) {
    return NextResponse.json({ success: false, status: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, status: "bad_json" }, { status: 400 });
  }

  const rawMessage = (body.rawMessage as Record<string, unknown> | undefined) || {};
  const keyObj = (rawMessage.key as Record<string, unknown> | undefined) || {};
  const rawFrom = String(body.from || body.phone || body.sender || keyObj.remoteJid || "");
  const altJid = String(body.senderPn || keyObj.remoteJidAlt || "");

  // Ignore group chats
  if (rawFrom.includes("@g.us") || altJid.includes("@g.us")) {
    return NextResponse.json({ success: true, status: "ignored_group" });
  }

  const from = rawFrom.includes("@lid") && altJid ? altJid : rawFrom;
  const text = String(body.text || body.message || "").trim();
  const phone = normalizeIndonesianPhone(from);
  const messageId = body.messageId ? String(body.messageId) : "";

  if (!phone || !text) {
    return NextResponse.json({ success: false, status: "bad_request" }, { status: 400 });
  }

  let replyMessage = "";
  let merchantAlertTask: (() => Promise<void>) | null = null;
  let isDuplicate = false;
  let sessionMutation:
    | { op: "set"; data: BotSessionRecord }
    | { op: "clear" }
    | null = null;

  const useNeonBotTables = isNeonDatabaseConfigured();

  // Atomic per-message dedup & per-phone session load (isolated from main JSONB state so dashboard writes never clobber WA sessions)
  if (useNeonBotTables && messageId) {
    try {
      const claimed = await claimNeonBotMessage(messageId, 3600);
      if (!claimed) {
        return NextResponse.json({ success: true, status: "duplicate", to: phone });
      }
    } catch (err) {
      console.error("[BotWebhook] claimNeonBotMessage error:", err);
    }
  }

  let preloadedNeonSession: BotSessionRecord | null = null;
  if (useNeonBotTables) {
    try {
      preloadedNeonSession = await loadNeonBotSession<BotSessionRecord>(phone);
    } catch (err) {
      console.error("[BotWebhook] loadNeonBotSession error:", err);
    }
  }

  const setSession = (data: Omit<BotSessionRecord, "expiresAt">, ttlSeconds = 600) => {
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
    store.setBotSession(phone, data, ttlSeconds);
    sessionMutation = { op: "set", data: { ...data, expiresAt } };
  };

  const clearSession = () => {
    store.clearBotSession(phone);
    sessionMutation = { op: "clear" };
  };

  const writeRes = await withNeonWrite(async () => {
    if (!useNeonBotTables && messageId) {
      if (store.isBotMessageProcessed(messageId)) {
        isDuplicate = true;
        return NextResponse.json({ success: true, status: "duplicate" });
      }
      store.markBotMessageProcessed(messageId, 3600);
    }

    const upper = text.toUpperCase();
    const activeSession: BotSessionRecord | null = useNeonBotTables
      ? preloadedNeonSession
      : store.getBotSession(phone);

    // 1. Identify user: Student/Teacher or Merchant
    const studentOrTeacher = findStudentByWhatsAppPhone(phone);
    const merchantUser =
      !studentOrTeacher
        ? store
            .getUsers()
            .find(
              (u) =>
                u.role === "merchant" &&
                normalizeIndonesianPhone(u.whatsappNumber || "") === phone
            )
        : undefined;
    const merchantCanteen =
      !studentOrTeacher
        ? store
            .getCanteens()
            .find((c) => normalizeIndonesianPhone(c.whatsappNumber || "") === phone) ||
          (merchantUser
            ? store.getCanteens().find((c) => c.merchantUserId === merchantUser.id)
            : undefined)
        : undefined;

    if (!studentOrTeacher && !merchantUser && !merchantCanteen) {
      replyMessage =
        `Halo, ${getTimeGreeting()}! 👋\n\n` +
        `Nomor WhatsApp kamu belum terdaftar di *${BOT_NAME}*.\n` +
        `Silakan hubungi pengurus koperasi sekolah agar akun kamu segera diaktifkan.`;
      return NextResponse.json({ success: true, status: "unregistered" });
    }

    // Global cancel
    if (/^(BATAL|CANCEL|STOP)$/.test(upper)) {
      const prevLabel = activeSession ? describeBotSession(activeSession) : null;
      clearSession();
      replyMessage = prevLabel
        ? `Proses sebelumnya (*${prevLabel}*) berhasil dibatalkan ✅\n\nKetik *1* (*BAYAR*) untuk memulai transaksi baru, atau *BANTUAN* untuk daftar perintah.`
        : "Tidak ada proses yang sedang berjalan saat ini.\n\nKetik *1* (*BAYAR*) untuk memulai pembayaran, atau *BANTUAN* untuk daftar perintah.";
      return NextResponse.json({ success: true });
    }

    // Handle confirmation when user previously triggered another command while a session was still running
    if (activeSession?.pendingForceCancel) {
      if (/^(1|YA|Y|BATAL|BATALKAN)$/.test(upper)) {
        const prevLabel = describeBotSession(activeSession);
        clearSession();
        replyMessage =
          `Proses sebelumnya (*${prevLabel}*) berhasil dibatalkan ✅\n\n` +
          `Sekarang kamu bisa menjalankan perintah baru. Ketik *BANTUAN* untuk melihat daftar menu.`;
        return NextResponse.json({ success: true });
      }
      if (/^(2|LANJUT|LANJUTKAN|TIDAK|TDK|NO|N)$/.test(upper)) {
        const { pendingForceCancel: _ignored, ...resumed } = activeSession;
        void _ignored;
        setSession(resumed);
        replyMessage = resumeSessionPrompt(activeSession);
        return NextResponse.json({ success: true });
      }
      replyMessage = activeSessionConflictText(activeSession);
      return NextResponse.json({ success: true });
    }

    const accountForReset = studentOrTeacher || merchantUser || null;
    const isMerchant = !studentOrTeacher && Boolean(merchantUser || merchantCanteen);

    // 2-Step Password Reset
    if (/^(RESET(\s+PASSWORD|\s+SANDI)?|LUPA(\s+PASSWORD|\s+SANDI)?)$/.test(upper)) {
      if (activeSession) {
        setSession({ ...activeSession, pendingForceCancel: true });
        replyMessage = activeSessionConflictText(activeSession);
        return NextResponse.json({ success: true });
      }
      setSession({ step: "RESET_VERIFY" });
      replyMessage = isMerchant
        ? `*Reset Kata Sandi ${BOT_NAME}* 🔐\n\nUntuk verifikasi keamanan langkah ke-2, balas dengan *Email terdaftar* akun kantin Anda.\n\nKetik *BATAL* untuk membatalkan.`
        : `*Reset Kata Sandi ${BOT_NAME}* 🔐\n\nUntuk verifikasi keamanan langkah ke-2, balas dengan *NIS* atau *Email terdaftar* akun kamu.\n\nKetik *BATAL* untuk membatalkan.`;
      return NextResponse.json({ success: true });
    }

    if (activeSession && activeSession.step.startsWith("RESET_")) {
      if (!accountForReset) {
        clearSession();
        replyMessage = "Akun tidak ditemukan untuk reset kata sandi.";
        return NextResponse.json({ success: true });
      }
      if (activeSession.step === "RESET_VERIFY") {
        const cleanVerify = text.trim().toLowerCase();
        const emailMatch = (accountForReset.email || "").trim().toLowerCase() === cleanVerify;
        const nisMatch = Boolean(
          (accountForReset.studentId || accountForReset.nip) &&
            (accountForReset.studentId || accountForReset.nip || "").trim().toLowerCase() === cleanVerify
        );
        if (!emailMatch && !nisMatch) {
          replyMessage =
            "Identitas (NIS / Email) tidak cocok dengan akun yang terhubung ke nomor WhatsApp ini.\n\nSilakan coba lagi, atau ketik *BATAL* untuk membatalkan.";
          return NextResponse.json({ success: true });
        }
        setSession({ step: "RESET_NEW_PASS", verifyText: text.trim() });
        replyMessage =
          `Verifikasi berhasil untuk *${accountForReset.fullName}* ✅\n\n` +
          `Sekarang ketik *kata sandi baru* yang kamu inginkan (minimal 6 karakter).\n` +
          `Ketik *BATAL* untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }
      if (activeSession.step === "RESET_NEW_PASS") {
        if (text.length < 6) {
          replyMessage =
            "Kata sandi terlalu pendek. Masukkan minimal *6 karakter*, atau ketik *BATAL* untuk membatalkan.";
          return NextResponse.json({ success: true });
        }
        setSession({
          step: "RESET_CONFIRM",
          verifyText: activeSession.verifyText,
          newPassword: text,
        });
        replyMessage =
          `*Konfirmasi Reset Kata Sandi*\n\n` +
          `Akun: *${accountForReset.fullName}*\n` +
          `Panjang sandi baru: ${text.length} karakter\n\n` +
          `Balas *1* (*YA*) untuk menyimpan kata sandi baru, atau *2* (*BATAL*) untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }
      if (activeSession.step === "RESET_CONFIRM") {
        if (/^(1|YA|Y|OK|OKE|YES)$/.test(upper) && activeSession.newPassword) {
          const passwordHash = await bcrypt.hash(activeSession.newPassword, 10);
          store.updateUserPassword(accountForReset.id, passwordHash);
          store.addNotification({
            userId: accountForReset.id,
            title: "Kata Sandi Diperbarui (WhatsApp Bot)",
            message: "Kata sandi akun KantinPay Anda berhasil direset melalui WhatsApp Bot.",
            type: "info",
          });
          clearSession();
          replyMessage =
            `*Catatan Perubahan Kata Sandi ${BOT_NAME}* ✅\n\n` +
            `Kata sandi akun *${accountForReset.fullName}* berhasil diperbarui!\n` +
            `• Waktu: ${formatWibNow()}\n` +
            `• Metode: Reset Mandiri via WhatsApp Bot\n\n` +
            `Kamu sekarang bisa langsung login di website menggunakan Email atau Nomor WhatsApp ini.\n` +
            `Demi keamanan, disarankan menghapus pesan chat yang berisi kata sandi baru tadi.`;
          return NextResponse.json({ success: true });
        }
        if (/^(2|TIDAK|TDK|NO|N)$/.test(upper)) {
          clearSession();
          replyMessage = "Reset kata sandi dibatalkan.";
          return NextResponse.json({ success: true });
        }
        replyMessage =
          "⚠️ Sesi berjalan: *Konfirmasi Reset Kata Sandi*.\n\n" +
          "Balas *1* (*YA*) untuk menyimpan kata sandi baru, atau ketik *BATAL* untuk membatalkan.";
        return NextResponse.json({ success: true });
      }
    }

    // =========================================================================
    // MERCHANT FLOW
    // =========================================================================
    if (isMerchant) {
      const namaPemilik = merchantCanteen?.ownerName || merchantUser?.fullName || "Mitra Kantin";
      const namaKantin = merchantCanteen?.name || "Kantin";
      const notifAktif = merchantCanteen ? merchantCanteen.whatsappNotifyEnabled !== false : true;

      const computeTodayOmset = () => {
        if (!merchantCanteen) return { dailyTotal: 0, dailyCount: 0 };
        const todayKey = new Date(Date.now() + WIB_OFFSET_MS).toISOString().slice(0, 10);
        const txs = store
          .getTransactionsByCanteen(merchantCanteen.id)
          .filter((t) => {
            if (t.type !== "payment" || t.status !== "success") return false;
            const d = new Date(new Date(t.createdAt).getTime() + WIB_OFFSET_MS)
              .toISOString()
              .slice(0, 10);
            return d === todayKey;
          });
        return {
          dailyTotal: txs.reduce((s, t) => s + t.amount, 0),
          dailyCount: txs.length,
        };
      };

      if (/^(1|(CEK\s*)?(OMSET|SALDO|PENJUALAN|REKAP))$/.test(upper)) {
        const { dailyTotal, dailyCount } = computeTodayOmset();
        replyMessage =
          `Halo Bapak/Ibu *${namaPemilik}* (${namaKantin}) 👋\n\n` +
          `Omset Hari Ini: *${rupiah(dailyTotal)}*\n` +
          `Total Transaksi: *${dailyCount} transaksi*\n` +
          `Notif WA: *${notifAktif ? "ON" : "OFF"}*\n\n` +
          `Ketik *2* (*NOTIF ON*) atau *3* (*NOTIF OFF*) untuk atur notifikasi WA.`;
        return NextResponse.json({ success: true });
      }

      if (/^(2|NOTIF\s+ON|ON|NYALAKAN\s+NOTIF(IKASI)?)$/.test(upper)) {
        if (merchantCanteen) {
          store.updateCanteen(merchantCanteen.id, { whatsappNotifyEnabled: true });
        }
        replyMessage =
          `Notifikasi pembayaran WhatsApp untuk *${namaKantin}* sekarang *ON (Aktif)* ✅\n\n` +
          `Setiap ada siswa membayar, notifikasi akan masuk otomatis ke WhatsApp Anda.\n` +
          `Ketik *3* atau *NOTIF OFF* kapan saja untuk mematikan sementara.`;
        return NextResponse.json({ success: true });
      }

      if (/^(3|NOTIF\s+OFF|OFF|MATIKAN\s+NOTIF(IKASI)?)$/.test(upper)) {
        if (merchantCanteen) {
          store.updateCanteen(merchantCanteen.id, { whatsappNotifyEnabled: false });
        }
        replyMessage =
          `Notifikasi pembayaran WhatsApp untuk *${namaKantin}* sekarang *OFF (Nonaktif)* 🔕\n\n` +
          `Hanya pesan WA pembayaran masuk per transaksi yang dimatikan agar tidak mengganggu saat jam ramai. Notifikasi penting seperti *pencairan dana koperasi* tetap masuk ke WhatsApp Anda, dan dashboard web tetap update realtime.\n` +
          `Ketik *2* atau *NOTIF ON* kapan saja untuk menyalakan kembali.`;
        return NextResponse.json({ success: true });
      }

      if (/^4$/.test(upper)) {
        setSession({ step: "RESET_VERIFY" });
        replyMessage =
          `*Reset Kata Sandi ${BOT_NAME}* 🔐\n\nUntuk verifikasi keamanan langkah ke-2, balas dengan *Email terdaftar* akun kantin Anda.\n\nKetik *BATAL* untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }

      if (/^(5|INVOICE|PDF|BUKTI(\s+CAIR)?|PENCAIRAN)$/.test(upper)) {
        const list = merchantCanteen
          ? store.getSettlementsByCanteen(merchantCanteen.id)
          : [];
        const latestSettled = list.find((s) => s.status === "settled");
        if (!latestSettled) {
          const pending = list.find((s) => s.status !== "settled");
          replyMessage = pending && pending.totalAmount > 0
            ? `Belum ada pencairan yang selesai untuk *${namaKantin}*.\n\nDana belum dicairkan saat ini: *${rupiah(pending.totalAmount)}* (${pending.transactionCount} transaksi).\nDokumen PDF akan otomatis dikirim ke WhatsApp ini begitu Koperasi menyelesaikan pencairan.`
            : `Belum ada riwayat pencairan selesai untuk *${namaKantin}*.`;
          return NextResponse.json({ success: true });
        }

        const pdfUrl = buildSettlementInvoiceUrl(latestSettled.id);
        merchantAlertTask = async () => {
          const ok = await whatsappService.sendSettlementInvoiceDocument({
            ownerName: namaPemilik,
            canteenName: latestSettled.canteenName,
            whatsappNumber: phone,
            totalAmount: latestSettled.totalAmount,
            transactionCount: latestSettled.transactionCount,
            referenceNumber: latestSettled.referenceNumber,
            settlementDate: latestSettled.settlementDate,
            invoiceUrl: pdfUrl,
            customCaption:
              `*Invoice Pencairan Terakhir — ${latestSettled.canteenName}* 📄\n\n` +
              `• Periode Rekap: ${latestSettled.settlementDate}\n` +
              `• Total Dicairkan: *${rupiah(latestSettled.totalAmount)}* (${latestSettled.transactionCount} transaksi)\n` +
              `• Ref: ${latestSettled.referenceNumber}\n\n` +
              `Silakan langsung buka file PDF di atas tanpa perlu masuk ke website.`,
          });
          if (!ok) {
            await whatsappService
              .sendBotReply(
                phone,
                `Maaf, pengiriman dokumen PDF sedang terkendala. Silakan coba ketik *INVOICE* lagi sebentar ya.`
              )
              .catch(() => {});
          }
        };
        replyMessage = "";
        return NextResponse.json({ success: true });
      }

      if (/^(SIAP|OK|OKE|TERIMA\s*KASIH|MAKASIH)$/.test(upper)) {
        replyMessage =
          `Terima kasih Bapak/Ibu *${namaPemilik}* (${namaKantin})! ✅\n\n` +
          `Nomor *${BOT_NAME} Bot* sudah terkonfirmasi aktif di kontak Anda.\n` +
          `Status Notifikasi WA: *${notifAktif ? "ON (Aktif)" : "OFF (Nonaktif)"}*\n\n` +
          `Perintah singkat untuk mitra kantin (ketik angka atau perintahnya):\n` +
          `1. *OMSET* — cek total penjualan hari ini\n` +
          `2. *NOTIF ON* — nyalakan notif pembayaran WA\n` +
          `3. *NOTIF OFF* — matikan notif pembayaran WA\n` +
          `4. *RESET* — ganti kata sandi akun\n` +
          `5. *INVOICE* — kirim file PDF invoice pencairan terakhir`;
        return NextResponse.json({ success: true });
      }

      replyMessage =
        `Halo, ${getTimeGreeting()} Bapak/Ibu *${namaPemilik}* (${namaKantin})! 👋\n\n` +
        `Akun mitra kantin Anda aktif di *${BOT_NAME}* (Notif WA: *${notifAktif ? "ON" : "OFF"}*).\n` +
        `Silakan pilih menu (ketik angkanya atau perintahnya):\n` +
        `1. *OMSET* — cek penjualan hari ini\n` +
        `2. *NOTIF ON* — nyalakan notif pembayaran WA\n` +
        `3. *NOTIF OFF* — matikan notif pembayaran WA\n` +
        `4. *RESET* — ganti kata sandi akun\n` +
        `5. *INVOICE* — kirim file PDF invoice pencairan terakhir\n\n` +
        `${BOT_INFO_FOOTER}`;
      return NextResponse.json({ success: true });
    }

    // =========================================================================
    // STUDENT & TEACHER FLOW
    // =========================================================================
    const user = studentOrTeacher!;
    const pl =
      user.role === "student" || user.role === "teacher"
        ? store.getStudentPayLater(user.id)
        : null;
    const isClassLeader = user.role === "student" && Boolean(user.isClassLeader);
    const isTeacherCoordinator =
      user.role === "teacher" && Boolean(user.isDepartmentCoordinator);
    const canDoTopUp = isClassLeader || isTeacherCoordinator;

    const getTopUpTargets = (): User[] => {
      if (isClassLeader) {
        return store
          .getStudents()
          .filter((s) => s.className === user.className && s.status === "active")
          .sort((a, b) => {
            if (a.id === user.id) return -1;
            if (b.id === user.id) return 1;
            return a.fullName.localeCompare(b.fullName);
          });
      }
      if (isTeacherCoordinator) {
        return store
          .getTeachers()
          .filter((t) => t.department === user.department && t.status === "active")
          .sort((a, b) => {
            if (a.id === user.id) return -1;
            if (b.id === user.id) return 1;
            return a.fullName.localeCompare(b.fullName);
          });
      }
      return [];
    };

    const startTopUp = (): string => {
      if (!canDoTopUp) {
        return "Maaf, fitur *TOPUP* hanya tersedia untuk *Ketua Kelas* atau *Koordinator Guru*.";
      }
      const targets = getTopUpTargets();
      if (targets.length === 0) {
        return "Belum ada anggota terdaftar di kelompok Anda saat ini.";
      }
      setSession({ step: "TOPUP_PILIH_TARGET" });
      const lines = targets.map(
        (t, idx) =>
          `${idx + 1}. ${t.fullName}${t.id === user.id ? " (Anda)" : ""} — ${rupiah(t.balance)}`
      );
      const groupTitle = isClassLeader
        ? `Kelas ${user.className || ""}`
        : `${user.department || "Guru"}`;
      return (
        `*Top-Up Saldo ${groupTitle}* 👑\n\n` +
        `Pilih ${isClassLeader ? "siswa" : "guru"} tujuan:\n` +
        `${lines.join("\n")}\n\n` +
        `Balas dengan angka *1-${targets.length}*\nKetik *BATAL* untuk membatalkan.`
      );
    };

    const startPayment = (method: "balance" | "paylater"): string => {
      if (method === "paylater") {
        if ((user.role !== "student" && user.role !== "teacher") || !pl) {
          return "Maaf, fitur *PayLater* tidak tersedia untuk akun ini. Ketik *1* atau *BAYAR* untuk membayar memakai saldo utama.";
        }
        if (pl.isBalanceFrozen) {
          return (
            `Maaf, akun/PayLater kamu sedang *dibekukan* karena tagihan PayLater mencapai limit maksimal atau melewati jatuh tempo.\n` +
            `Tagihan aktif: *${rupiah(pl.usedAmount)}*\n\n` +
            `Silakan lunasi tagihan terlebih dahulu ke Ketua Kelas atau Loket Koperasi.`
          );
        }
        if (pl.isCooldownActive) {
          return (
            `Maaf, PayLater kamu sedang dalam *masa jeda ${pl.cooldownRemainingDays} hari* setelah pelunasan limit penuh.\n\n` +
            `Saldo utama kamu (*${rupiah(user.balance)}*) tetap aktif — ketik *1* atau *BAYAR* untuk jajan memakai saldo utama.`
          );
        }
        if (pl.remainingLimit < MIN_NOMINAL) {
          return (
            `Sisa limit PayLater kamu tidak mencukupi (*${rupiah(pl.remainingLimit)}* dari maks. ${rupiah(pl.maxLimit)}).\n` +
            `Lunasi tagihan PayLater kamu di Ketua Kelas atau Koperasi terlebih dahulu.`
          );
        }
      }

      const list = getActiveCanteensList();
      if (list.length === 0) {
        return "Maaf, daftar kantin aktif belum tersedia saat ini.";
      }
      setSession({ step: "PILIH_KANTIN", paymentMethod: method });
      const lines = list.map(
        (item) =>
          `${item.no}. ${item.canteen.name} (${item.canteen.ownerName})${
            item.canteen.isOpenNow === false ? " — *(Tutup)*" : ""
          }`
      );

      if (method === "paylater" && pl) {
        const balanceNote =
          user.balance > 0
            ? `\nℹ️ _Saldo utama kamu masih *${rupiah(user.balance)}*. Saldo utama akan terpakai lebih dulu, dan kekurangannya otomatis masuk PayLater._\n`
            : "";
        return (
          `*Pilih kantin (Metode: PayLater)* 💳\n` +
          `Sisa limit PayLater: *${rupiah(pl.remainingLimit)}*\n` +
          `${balanceNote}\n` +
          `${lines.join("\n")}\n\n` +
          `Balas dengan angka *1-${list.length}*\nKetik *BATAL* untuk membatalkan.`
        );
      }

      return (
        `*Pilih kantin*\n\n` +
        `${lines.join("\n")}\n\n` +
        `Balas dengan angka *1-${list.length}*\nKetik *BATAL* untuk membatalkan.`
      );
    };

    const handleInputNominal = (sess: BotSessionRecord): string => {
      if (sess.pendingPayLaterNominal) {
        if (/^(1|PAYLATER|BAYAR\s+PAYLATER|PL)$/.test(upper)) {
          const switchNominal = sess.pendingPayLaterNominal;
          const usedBefore = pl?.usedAmount || 0;
          const balanceUsed = Math.max(0, Math.min(user.balance, switchNominal));
          const shortfall = Math.max(0, switchNominal - balanceUsed);
          setSession({
            ...sess,
            step: "KONFIRMASI",
            paymentMethod: "paylater",
            nominal: switchNominal,
            pendingPayLaterNominal: undefined,
          });
          return (
            `*Konfirmasi pembayaran PayLater* 💳\n\n` +
            `Kantin : ${sess.kantinNama}\n` +
            `Total Belanja: *${rupiah(switchNominal)}*\n` +
            (balanceUsed > 0
              ? `• Saldo Utama Terpakai: *${rupiah(balanceUsed)}* (sisa Rp 0)\n` +
                `• Kekurangan via PayLater: *+${rupiah(shortfall)}*\n`
              : `• Metode: *PayLater Penuh*\n`) +
            `• Total Tagihan PayLater Nanti: *${rupiah(usedBefore + shortfall)}*\n\n` +
            `Balas *1* (*YA*) untuk bayar sekarang, atau *2* (*BATAL*) untuk membatalkan.`
          );
        }
        if (/^(2|BATAL|TOPUP|TOP\s*UP|TIDAK|TDK|NO|N)$/.test(upper)) {
          clearSession();
          return (
            `Transaksi dibatalkan.\n\n` +
            `Silakan *Top Up* saldo ke *Ketua Kelas* atau *Loket Koperasi Sekolah*, lalu ketik *1* (*BAYAR*) lagi.`
          );
        }
      }

      const nominal = parseNominal(text);
      if (!nominal) {
        return (
          `Nominal tidak valid.\n` +
          `Sesi berjalan: *${describeBotSession(sess)}*\n\n` +
          `Masukkan nominal angka (contoh: *15000* atau *15rb*), atau ketik *BATAL* untuk membatalkan.`
        );
      }
      if (nominal < MIN_NOMINAL) {
        return `Minimal pembayaran ${rupiah(MIN_NOMINAL)}. Masukkan nominal lagi.`;
      }
      if (nominal > MAX_NOMINAL) {
        return `Maksimal pembayaran ${rupiah(MAX_NOMINAL)}. Masukkan nominal lagi.`;
      }

      const isPayLater = sess.paymentMethod === "paylater";
      if (isPayLater && pl) {
        // PayLater cannot be used if main balance already covers the purchase
        if (user.balance >= nominal) {
          setSession({
            ...sess,
            step: "KONFIRMASI",
            paymentMethod: "balance",
            nominal,
            pendingPayLaterNominal: undefined,
          });
          return (
            `ℹ️ Saldo utama kamu (*${rupiah(user.balance)}*) masih mencukupi untuk transaksi ini.\n` +
            `PayLater hanya digunakan saat saldo utama habis atau kurang.\n\n` +
            `*Konfirmasi pembayaran (Saldo Utama)*\n` +
            `Kantin : ${sess.kantinNama}\n` +
            `Nominal: *${rupiah(nominal)}*\n` +
            `Sisa saldo: *${rupiah(user.balance - nominal)}*\n\n` +
            `Balas *1* (*YA*) untuk bayar pakai saldo utama, atau *2* (*BATAL*) untuk membatalkan.`
          );
        }

        const balanceUsed = Math.max(0, Math.min(user.balance, nominal));
        const shortfall = nominal - balanceUsed;
        if (shortfall > pl.remainingLimit) {
          return (
            `Kekurangan pembayaran (*${rupiah(shortfall)}*) melebihi sisa limit PayLater kamu (*${rupiah(pl.remainingLimit)}*).\n\n` +
            `Silakan *Top Up* saldo ke Ketua Kelas / Loket Koperasi, masukkan nominal lain, atau ketik *BATAL*.`
          );
        }
        setSession({ ...sess, step: "KONFIRMASI", nominal });
        return (
          `*Konfirmasi pembayaran PayLater* 💳\n\n` +
          `Kantin : ${sess.kantinNama}\n` +
          `Total Belanja: *${rupiah(nominal)}*\n` +
          (balanceUsed > 0
            ? `• Saldo Utama Terpakai: *${rupiah(balanceUsed)}* (sisa Rp 0)\n` +
              `• Kekurangan via PayLater: *+${rupiah(shortfall)}*\n`
            : `• Metode: *PayLater Penuh*\n`) +
          `• Total Tagihan PayLater Nanti: *${rupiah(pl.usedAmount + shortfall)}*\n\n` +
          `Balas *1* (*YA*) untuk bayar sekarang, atau *2* (*BATAL*) untuk membatalkan.`
        );
      }

      if (nominal > user.balance) {
        const balanceUsed = Math.max(0, Math.min(user.balance, nominal));
        const shortfall = nominal - balanceUsed;
        if (
          (user.role === "student" || user.role === "teacher") &&
          pl &&
          !pl.isBalanceFrozen &&
          !pl.isCooldownActive &&
          pl.remainingLimit >= shortfall
        ) {
          setSession({ ...sess, pendingPayLaterNominal: nominal });
          return (
            `Saldo utama kamu tidak cukup untuk bayar *${rupiah(nominal)}*.\n` +
            (balanceUsed > 0
              ? `• Saldo utama terpakai: *${rupiah(balanceUsed)}* (sisa Rp 0)\n` +
                `• Kekurangan via PayLater: *+${rupiah(shortfall)}*\n`
              : `• Saldo utama: *Rp 0*\n• Nominal PayLater: *${rupiah(shortfall)}*\n`) +
            `• Sisa limit PayLater: *${rupiah(pl.remainingLimit)}*\n\n` +
            `Pilih opsi (ketik *angka* atau *kata*):\n` +
            `1. *PAYLATER* — Lanjut bayar sekarang\n` +
            `2. *BATAL* — Batalkan & Top Up dulu ke Ketua Kelas / Koperasi`
          );
        }
        return `Saldo tidak cukup.\nSaldo kamu: *${rupiah(user.balance)}*\n\nSilakan Top Up ke Ketua Kelas / Loket Koperasi, masukkan nominal lain, atau ketik *BATAL*.`;
      }

      setSession({
        ...sess,
        step: "KONFIRMASI",
        nominal,
        pendingPayLaterNominal: undefined,
      });
      return (
        `*Konfirmasi pembayaran*\n\n` +
        `Kantin : ${sess.kantinNama}\n` +
        `Nominal: *${rupiah(nominal)}*\n` +
        `Sisa saldo: ${rupiah(user.balance - nominal)}\n\n` +
        `Balas *1* (*YA*) untuk bayar, atau *2* (*BATAL*) untuk membatalkan.`
      );
    };

    // Strict session lock: while any process (Bayar, Top-Up, Reset) is still running,
    // block all other top-level commands until the user finishes or cancels the active process.
    const isTopLevelCommand =
      /^(SIAP|HELP|BANTUAN|MENU|\?|(CEK\s*)?SALDO|(CEK\s+PAYLATER|STATUS\s+PAYLATER|INFO\s+PAYLATER|TAGIHAN(\s+PAYLATER)?)|RIWAYAT|HISTORY|MUTASI|BAYAR|PAY|TOPUP|TOP\s*UP|ISI\s*SALDO)$/.test(
        upper
      ) ||
      (/^(PAYLATER|BAYAR\s+PAYLATER|PL)$/.test(upper) &&
        !(activeSession?.step === "INPUT_NOMINAL" && activeSession.pendingPayLaterNominal));

    if (activeSession && isTopLevelCommand) {
      setSession({ ...activeSession, pendingForceCancel: true });
      replyMessage = activeSessionConflictText(activeSession);
      return NextResponse.json({ success: true });
    }

    if (/^SIAP$/.test(upper)) {
      replyMessage =
        user.role === "teacher"
          ? `Terima kasih Bapak/Ibu *${user.fullName}*! ✅ Nomor *${BOT_NAME} Bot* sudah terhubung dengan akun Bapak/Ibu.\n\nSilakan ketik *1* (*BAYAR*) untuk pembayaran di kantin atau *2* (*SALDO*) untuk cek saldo.`
          : `Siap *${user.fullName}*! ✅ Nomor *${BOT_NAME} Bot* sudah terhubung dengan akun kamu.\n\nKetik *1* (*BAYAR*) untuk jajan di kantin atau *2* (*SALDO*) untuk cek saldo.`;
      return NextResponse.json({ success: true });
    }

    if (/^(HELP|BANTUAN|MENU|\?)$/.test(upper)) {
      replyMessage = welcomeText(user);
      return NextResponse.json({ success: true });
    }

    if (/^(CEK\s*)?SALDO$/.test(upper)) {
      replyMessage = formatSaldo(user, pl);
      return NextResponse.json({ success: true });
    }

    if (/^(CEK\s+PAYLATER|STATUS\s+PAYLATER|INFO\s+PAYLATER|TAGIHAN(\s+PAYLATER)?)$/.test(upper)) {
      replyMessage = formatPayLaterInfo(user, pl);
      return NextResponse.json({ success: true });
    }

    if (/^(RIWAYAT|HISTORY|MUTASI)$/.test(upper)) {
      replyMessage = formatHistory(user);
      return NextResponse.json({ success: true });
    }

    if (/^(PAYLATER|BAYAR\s+PAYLATER|PL)$/.test(upper)) {
      if (activeSession && activeSession.step === "INPUT_NOMINAL" && activeSession.pendingPayLaterNominal) {
        replyMessage = handleInputNominal(activeSession);
        return NextResponse.json({ success: true });
      }
      replyMessage =
        `Fitur *PayLater* tidak dipilih terpisah dari menu.\n\n` +
        `Cukup ketik *1* atau *BAYAR* seperti biasa — jika saldo utama kamu habis atau kurang saat memasukkan nominal, opsi *PayLater* akan otomatis muncul.`;
      return NextResponse.json({ success: true });
    }

    if (/^(BAYAR|PAY)$/.test(upper)) {
      if (activeSession) {
        setSession({ ...activeSession, pendingForceCancel: true });
        replyMessage = activeSessionConflictText(activeSession);
        return NextResponse.json({ success: true });
      }
      replyMessage = startPayment("balance");
      return NextResponse.json({ success: true });
    }

    if (/^(TOPUP|TOP\s*UP|ISI\s*SALDO)$/.test(upper)) {
      if (activeSession) {
        setSession({ ...activeSession, pendingForceCancel: true });
        replyMessage = activeSessionConflictText(activeSession);
        return NextResponse.json({ success: true });
      }
      replyMessage = startTopUp();
      return NextResponse.json({ success: true });
    }

    // Active payment / top-up session steps (prioritized before numbered menu shortcuts)
    if (activeSession) {
      if (activeSession.step === "TOPUP_PILIH_TARGET") {
        if (!canDoTopUp) {
          clearSession();
          replyMessage = "Maaf, akses Top-Up Anda sudah tidak aktif.";
          return NextResponse.json({ success: true });
        }
        const targets = getTopUpTargets();
        const no = /^\d+$/.test(text) ? parseInt(text, 10) : 0;
        const picked = targets[no - 1];
        if (!picked) {
          replyMessage =
            `Pilihan tidak valid.\n` +
            `Sesi berjalan: *${describeBotSession(activeSession)}*\n\n` +
            `Balas angka *1-${targets.length}*, atau ketik *BATAL* untuk membatalkan.`;
          return NextResponse.json({ success: true });
        }
        setSession({
          step: "TOPUP_INPUT_NOMINAL",
          topUpTargetId: picked.id,
          topUpTargetName: picked.fullName,
        });
        replyMessage =
          `Tujuan Top-Up: *${picked.fullName}*\n` +
          `Saldo saat ini: *${rupiah(picked.balance)}*\n\n` +
          `Masukkan nominal top-up (minimal Rp 5.000).\nContoh: *20000* atau *50rb*\n\n` +
          `Ketik *BATAL* untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }

      if (activeSession.step === "TOPUP_INPUT_NOMINAL") {
        if (!canDoTopUp) {
          clearSession();
          replyMessage = "Maaf, akses Top-Up Anda sudah tidak aktif.";
          return NextResponse.json({ success: true });
        }
        const nominal = parseNominal(text);
        if (!nominal) {
          replyMessage =
            `Nominal tidak valid.\n` +
            `Sesi berjalan: *${describeBotSession(activeSession)}*\n\n` +
            `Masukkan angka (contoh: *20000* atau *50rb*), atau ketik *BATAL* untuk membatalkan.`;
          return NextResponse.json({ success: true });
        }
        if (nominal < 5000) {
          replyMessage = "Minimal top-up adalah *Rp 5.000*. Masukkan nominal lagi, atau ketik *BATAL*.";
          return NextResponse.json({ success: true });
        }
        if (nominal > 10000000) {
          replyMessage = "Maksimal top-up adalah *Rp 10.000.000*. Masukkan nominal lagi, atau ketik *BATAL*.";
          return NextResponse.json({ success: true });
        }
        const targetUser = activeSession.topUpTargetId
          ? store.getUserById(activeSession.topUpTargetId)
          : undefined;
        if (!targetUser) {
          clearSession();
          replyMessage = "Akun tujuan tidak ditemukan. Silakan ulangi perintah *TOPUP*.";
          return NextResponse.json({ success: true });
        }
        setSession({
          ...activeSession,
          step: "TOPUP_KONFIRMASI",
          nominal,
        });
        replyMessage =
          `*Konfirmasi Top-Up ${isClassLeader ? "Ketua Kelas" : "Koordinator Guru"}* 👑\n\n` +
          `• Tujuan: *${targetUser.fullName}*\n` +
          `• Nominal: *${rupiah(nominal)}*\n` +
          `• Saldo Akhir: *${rupiah(targetUser.balance + nominal)}*\n` +
          (isClassLeader ? `• Catatan: Nominal otomatis masuk Tagihan Kelas ke Koperasi (tenggat 1x24 jam).\n` : "") +
          `\nBalas *1* (*YA*) untuk memproses top-up, atau *2* (*BATAL*) untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }

      if (activeSession.step === "TOPUP_KONFIRMASI") {
        if (/^(1|YA|Y|OK|OKE|YES)$/.test(upper)) {
          const targetId = activeSession.topUpTargetId;
          const nominal = activeSession.nominal || 0;
          clearSession();

          if (!canDoTopUp) {
            replyMessage = "Top-up gagal: Akses Ketua Kelas / Koordinator Guru Anda sudah tidak aktif.";
            return NextResponse.json({ success: true });
          }

          const targetUser = targetId ? store.getUserById(targetId) : undefined;
          if (!targetUser || targetUser.status !== "active") {
            replyMessage = "Top-up gagal: Akun tujuan tidak ditemukan atau tidak aktif.";
            return NextResponse.json({ success: true });
          }

          if (isClassLeader) {
            if (targetUser.role !== "student" || targetUser.className !== user.className) {
              replyMessage = "Top-up gagal: Anda hanya dapat men-top-up siswa di kelas Anda sendiri.";
              return NextResponse.json({ success: true });
            }
            const log = store.createClassLeaderTopUpLog({
              classLeaderId: user.id,
              classLeaderName: user.fullName,
              className: user.className || "",
              targetStudentId: targetUser.id,
              targetStudentName: targetUser.fullName,
              targetStudentNis: targetUser.studentId || "",
              amount: nominal,
              previousBalance: targetUser.balance,
              newBalance: targetUser.balance + nominal,
              status: "pending",
            });
            const billing = store.getClassBilling(user.className || "");

            // Notify target student on WA if topping up a classmate (not self, to avoid double WA)
            if (targetUser.id !== user.id && targetUser.whatsappNumber) {
              merchantAlertTask = async () => {
                await whatsappService
                  .sendTopUpNotification({
                    fullName: targetUser.fullName,
                    whatsappNumber: targetUser.whatsappNumber,
                    amount: nominal,
                    newBalance: log.newBalance,
                    sourceLabel: `Ketua Kelas ${user.className || ""} (${user.fullName})`.trim(),
                  })
                  .catch(() => {});
              };
            }

            replyMessage =
              `*Top-Up Berhasil* ✅\n\n` +
              `• Tujuan: *${targetUser.fullName}*${targetUser.id === user.id ? " (Diri Sendiri)" : ""}\n` +
              `• Nominal: *${rupiah(nominal)}*\n` +
              `• Saldo Terbaru: *${rupiah(log.newBalance)}*\n` +
              `• Total Tagihan Kelas ke Koperasi: *${rupiah(billing.remainingAmount)}*\n\n` +
              `Saldo langsung bertambah & tercatat otomatis di Dashboard Koperasi.`;
            return NextResponse.json({ success: true });
          }

          if (isTeacherCoordinator) {
            if (targetUser.role !== "teacher" || targetUser.department !== user.department) {
              replyMessage = "Top-up gagal: Anda hanya dapat men-top-up rekan guru di jurusan Anda sendiri.";
              return NextResponse.json({ success: true });
            }
            const resTopUp = store.topUp(
              targetUser.id,
              nominal,
              user.id
            );
            if (!resTopUp.success) {
              replyMessage = `Top-up gagal: ${resTopUp.message}`;
              return NextResponse.json({ success: true });
            }
            const newBal = resTopUp.user?.balance ?? targetUser.balance;

            if (targetUser.id !== user.id && targetUser.whatsappNumber) {
              merchantAlertTask = async () => {
                await whatsappService
                  .sendTopUpNotification({
                    fullName: targetUser.fullName,
                    whatsappNumber: targetUser.whatsappNumber,
                    amount: nominal,
                    newBalance: newBal,
                    sourceLabel: `Koordinator ${user.department || "Guru"} (${user.fullName})`.trim(),
                  })
                  .catch(() => {});
              };
            }

            replyMessage =
              `*Top-Up Guru Berhasil* ✅\n\n` +
              `• Tujuan: *${targetUser.fullName}*${targetUser.id === user.id ? " (Diri Sendiri)" : ""}\n` +
              `• Nominal: *${rupiah(nominal)}*\n` +
              `• Saldo Terbaru: *${rupiah(newBal)}*`;
            return NextResponse.json({ success: true });
          }
        }

        if (/^(2|BATAL|TIDAK|TDK|NO|N)$/.test(upper)) {
          clearSession();
          replyMessage = cancelText();
          return NextResponse.json({ success: true });
        }

        replyMessage =
          `Sesi berjalan: *${describeBotSession(activeSession)}*\n\n` +
          `Balas *1* (*YA*) untuk memproses top-up, atau ketik *2* (*BATAL*) untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }

      if (activeSession.step === "PILIH_KANTIN") {
        const list = getActiveCanteensList();
        const no = /^\d+$/.test(text) ? parseInt(text, 10) : 0;
        const picked = list.find((item) => item.no === no);
        if (!picked) {
          replyMessage =
            `Pilihan tidak valid.\n` +
            `Sesi berjalan: *${describeBotSession(activeSession)}*\n\n` +
            `Balas angka *1-${list.length}*, atau ketik *BATAL* untuk membatalkan.`;
          return NextResponse.json({ success: true });
        }
        if (picked.canteen.isOpenNow === false) {
          replyMessage =
            `Maaf, *${picked.canteen.name}* sedang tutup (${
              picked.canteen.operatingReason || "di luar jam operasional"
            }).\n\nSilakan pilih nomor kantin lain yang sedang buka, atau ketik *BATAL* untuk membatalkan.`;
          return NextResponse.json({ success: true });
        }
        const paymentMethod = activeSession.paymentMethod === "paylater" ? "paylater" : "balance";
        setSession({
          step: "INPUT_NOMINAL",
          paymentMethod,
          kantinNo: picked.no,
          kantinId: picked.canteen.id,
          kantinNama: `${picked.canteen.name} (${picked.canteen.ownerName})`,
        });
        replyMessage =
          `Kamu memilih *${picked.canteen.name}*${paymentMethod === "paylater" ? " *(PayLater)*" : ""}\n\n` +
          `Masukkan nominal pembayaran.\nContoh: *15000* atau *15rb*\n\n` +
          `Ketik *BATAL* untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }

      if (activeSession.step === "INPUT_NOMINAL") {
        replyMessage = handleInputNominal(activeSession);
        return NextResponse.json({ success: true });
      }

      if (activeSession.step === "KONFIRMASI") {
        if (/^(1|YA|Y|OK|OKE|YES)$/.test(upper)) {
          const isPayLater = activeSession.paymentMethod === "paylater";
          const nominal = activeSession.nominal || 0;
          const activeList = getActiveCanteensList();
          const canteen =
            (activeSession.kantinId
              ? store.getCanteenById(activeSession.kantinId)
              : undefined) ||
            activeList.find((item) => item.no === activeSession.kantinNo)?.canteen;

          clearSession();

          if (!canteen || canteen.status !== "active") {
            replyMessage =
              "Pembayaran gagal: Kantin tujuan tidak ditemukan atau sedang tutup.\n\nJangan khawatir, saldo kamu *aman dan tidak terpotong*.";
            return NextResponse.json({ success: true });
          }

          const description = `Pembayaran ${isPayLater ? "PayLater " : ""}jajan di ${canteen.name} (WhatsApp Bot)`;
          const result = isPayLater
            ? store.borrowPayLater(user.id, canteen.id, nominal, description)
            : store.processPayment(user.id, canteen.id, nominal, description);

          if (!result.success) {
            replyMessage =
              `Pembayaran gagal: ${result.message}\n\n` +
              `Jangan khawatir, saldo kamu *aman dan tidak terpotong*. Ketik *SALDO* untuk memastikan.`;
            return NextResponse.json({ success: true });
          }

          const finalBalance = result.remainingBalance ?? user.balance;
          const balanceUsed: number =
            "balanceUsed" in result && typeof result.balanceUsed === "number"
              ? result.balanceUsed
              : 0;
          const payLaterAmount: number =
            "payLaterAmount" in result && typeof result.payLaterAmount === "number"
              ? result.payLaterAmount
              : nominal;
          const refId = result.transaction?.id || "KP-WA";
          const channelLabel = isPayLater ? "PayLater WhatsApp" : "WhatsApp";
          const fmtNominal = rupiah(nominal);
          const fmtSaldo = rupiah(finalBalance);
          const latestPl = isPayLater ? store.getStudentPayLater(user.id) : null;
          const dueLabel = formatWibDueDate(latestPl?.dueAt);

          store.addNotification({
            userId: user.id,
            title: `Pembayaran Berhasil (${channelLabel})`,
            message: isPayLater
              ? balanceUsed > 0
                ? `Pembayaran ${fmtNominal} di ${canteen.name} berhasil (Saldo utama ${rupiah(balanceUsed)} + PayLater ${rupiah(payLaterAmount)}). Total tagihan PayLater: ${rupiah(latestPl?.usedAmount ?? payLaterAmount)}.`
                : `Pembayaran PayLater ${fmtNominal} di ${canteen.name} berhasil. Total tagihan PayLater: ${rupiah(latestPl?.usedAmount ?? nominal)}.`
              : `Pembayaran ${fmtNominal} di ${canteen.name} berhasil. Sisa saldo: ${fmtSaldo}.`,
            type: "success",
          });

          if (canteen.merchantUserId) {
            store.addNotification({
              userId: canteen.merchantUserId,
              title: `Pembayaran Masuk (${channelLabel})`,
              message: `${user.fullName} (${user.className || user.department || "-"}) membayar ${fmtNominal} di ${canteen.name}.`,
              type: "success",
            });
          }

          store.addNotification({
            userId: "usr-admin-1",
            title: `Transaksi Kantin (${channelLabel})`,
            message: `${user.fullName} (${user.className || user.department || "-"}) membayar ${fmtNominal} di ${canteen.name}${isPayLater ? " via PayLater" : ""}.`,
            type: "info",
          });

          if (canteen.whatsappNumber && canteen.whatsappNotifyEnabled !== false) {
            merchantAlertTask = async () => {
              await whatsappService
                .sendPaymentAlertToMerchant({
                  ownerName: canteen.ownerName,
                  canteenName: canteen.name,
                  whatsappNumber: canteen.whatsappNumber,
                  studentName: user.fullName,
                  studentClass: user.className || user.department,
                  amount: nominal,
                  ref: refId,
                  channel: "WhatsApp",
                })
                .catch(() => {});
            };
          }

          const fmtCompact = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
          const dueDateShort = latestPl?.dueAt
            ? new Date(new Date(latestPl.dueAt).getTime() + 7 * 60 * 60 * 1000).toLocaleDateString(
                "id-ID",
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                }
              )
            : "-";

          if (isPayLater && latestPl) {
            replyMessage =
              `*TRANSAKSI BERHASIL*\n` +
              `*Kantin: ${canteen.name}*\n` +
              `*${fmtCompact(nominal)}*\n\n` +
              `*Rincian Pembayaran*\n` +
              `Saldo utama: ${fmtCompact(balanceUsed)}\n` +
              `PayLater: ${fmtCompact(payLaterAmount)}\n` +
              `Total belanja: ${fmtCompact(nominal)}\n` +
              `Sisa saldo: ${fmtCompact(finalBalance)}\n\n` +
              `*TAGIHAN PAYLATER*\n` +
              `${fmtCompact(latestPl.usedAmount)}\n` +
              `Sisa limit: ${fmtCompact(latestPl.remainingLimit)}\n` +
              `Jatuh tempo: ${dueDateShort}\n` +
              `Status: BELUM LUNAS\n` +
              `Ref: ${refId}\n\n` +
              (latestPl.isBalanceFrozen
                ? `Limit PayLater mencapai batas maksimal (${fmtCompact(latestPl.maxLimit)}). Saldo utama dibekukan sementara sampai tagihan dilunasi penuh kepada Ketua Kelas atau Loket Koperasi.`
                : `Mohon lakukan pelunasan tagihan PayLater kepada Ketua Kelas atau Loket Koperasi sebelum tanggal jatuh tempo.`);
          } else {
            replyMessage =
              `*TRANSAKSI BERHASIL*\n` +
              `*Kantin: ${canteen.name}*\n` +
              `*${fmtCompact(nominal)}*\n\n` +
              `*Rincian Pembayaran*\n` +
              `Saldo utama: ${fmtCompact(nominal)}\n` +
              `Sisa saldo: ${fmtCompact(finalBalance)}\n` +
              `Ref: ${refId}`;
          }

          return NextResponse.json({ success: true });
        }

        if (/^(2|BATAL|TIDAK|TDK|NO|N)$/.test(upper)) {
          clearSession();
          replyMessage = cancelText();
          return NextResponse.json({ success: true });
        }

        replyMessage =
          `Sesi berjalan: *${describeBotSession(activeSession)}*\n\n` +
          `Balas *1* (*YA*) untuk melanjutkan pembayaran, atau ketik *2* (*BATAL*) untuk membatalkan.`;
        return NextResponse.json({ success: true });
      }
    }

    // Numbered menu shortcuts when no active session
    const isStudent = user.role === "student";
    if (/^[1-9]$/.test(upper)) {
      if (isStudent && isClassLeader) {
        switch (upper) {
          case "1": replyMessage = startPayment("balance"); break;
          case "2": replyMessage = formatSaldo(user, pl); break;
          case "3": replyMessage = formatPayLaterInfo(user, pl); break;
          case "4": replyMessage = formatHistory(user); break;
          case "5": replyMessage = startTopUp(); break;
          case "6":
            setSession({ step: "RESET_VERIFY" });
            replyMessage = `*Reset Kata Sandi ${BOT_NAME}* 🔐\n\nUntuk verifikasi keamanan langkah ke-2, balas dengan *NIS* atau *Email terdaftar* akun kamu.\n\nKetik *BATAL* untuk membatalkan.`;
            break;
          case "7":
            clearSession();
            replyMessage = cancelText();
            break;
          case "8": replyMessage = welcomeText(user); break;
          default: replyMessage = welcomeText(user); break;
        }
        return NextResponse.json({ success: true });
      } else if (isStudent) {
        switch (upper) {
          case "1": replyMessage = startPayment("balance"); break;
          case "2": replyMessage = formatSaldo(user, pl); break;
          case "3": replyMessage = formatPayLaterInfo(user, pl); break;
          case "4": replyMessage = formatHistory(user); break;
          case "5":
            setSession({ step: "RESET_VERIFY" });
            replyMessage = `*Reset Kata Sandi ${BOT_NAME}* 🔐\n\nUntuk verifikasi keamanan langkah ke-2, balas dengan *NIS* atau *Email terdaftar* akun kamu.\n\nKetik *BATAL* untuk membatalkan.`;
            break;
          case "6":
            clearSession();
            replyMessage = cancelText();
            break;
          case "7": replyMessage = welcomeText(user); break;
          default: replyMessage = welcomeText(user); break;
        }
        return NextResponse.json({ success: true });
      } else if (isTeacherCoordinator) {
        switch (upper) {
          case "1": replyMessage = startPayment("balance"); break;
          case "2": replyMessage = formatSaldo(user, pl); break;
          case "3": replyMessage = formatHistory(user); break;
          case "4": replyMessage = startTopUp(); break;
          case "5":
            setSession({ step: "RESET_VERIFY" });
            replyMessage = `*Reset Kata Sandi ${BOT_NAME}* 🔐\n\nUntuk verifikasi keamanan langkah ke-2, balas dengan *NIP* atau *Email terdaftar* akun kamu.\n\nKetik *BATAL* untuk membatalkan.`;
            break;
          case "6":
            clearSession();
            replyMessage = cancelText();
            break;
          case "7": replyMessage = welcomeText(user); break;
          default: replyMessage = welcomeText(user); break;
        }
        return NextResponse.json({ success: true });
      } else {
        switch (upper) {
          case "1": replyMessage = startPayment("balance"); break;
          case "2": replyMessage = formatSaldo(user, pl); break;
          case "3": replyMessage = formatHistory(user); break;
          case "4":
            setSession({ step: "RESET_VERIFY" });
            replyMessage = `*Reset Kata Sandi ${BOT_NAME}* 🔐\n\nUntuk verifikasi keamanan langkah ke-2, balas dengan *NIP* atau *Email terdaftar* akun kamu.\n\nKetik *BATAL* untuk membatalkan.`;
            break;
          case "5":
            clearSession();
            replyMessage = cancelText();
            break;
          case "6": replyMessage = welcomeText(user); break;
          default: replyMessage = welcomeText(user); break;
        }
        return NextResponse.json({ success: true });
      }
    }

    // Default real-time greeting & menu
    replyMessage = welcomeText(user);
    return NextResponse.json({ success: true });
  });

  // If Neon write/rollback failed (HTTP 503), notify user that their balance is safe
  if (!writeRes.ok) {
    await whatsappService
      .sendBotReply(
        phone,
        "Maaf, server sedang sibuk. Jangan khawatir, saldo kamu *aman dan tidak terpotong*. Silakan coba lagi sebentar."
      )
      .catch(() => {});
    return writeRes;
  }

  // Commit isolated per-phone bot session to Neon BEFORE sending the WA reply
  if (useNeonBotTables && sessionMutation) {
    const mut = sessionMutation as { op: "set"; data: BotSessionRecord } | { op: "clear" };
    try {
      if (mut.op === "set") {
        await saveNeonBotSession(phone, mut.data, 600);
      } else {
        await deleteNeonBotSession(phone);
      }
    } catch (err) {
      console.error("[BotWebhook] persist neon bot session error:", err);
    }
  }

  // Send WA reply (and optional merchant alert / PDF document) AFTER Neon Postgres has durably committed!
  const alertFn = merchantAlertTask as (() => Promise<void>) | null;
  if (!isDuplicate && (replyMessage || alertFn)) {
    await Promise.allSettled([
      replyMessage ? whatsappService.sendBotReply(phone, replyMessage) : Promise.resolve(),
      alertFn ? alertFn() : Promise.resolve(),
    ]);
  }

  return NextResponse.json({ success: true, status: isDuplicate ? "duplicate" : "sent", to: phone });
}
