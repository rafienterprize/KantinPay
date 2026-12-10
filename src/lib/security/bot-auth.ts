import crypto from "crypto";
import { NextRequest } from "next/server";
import { store } from "@/lib/db/store";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";
import { User } from "@/types";

/**
 * Validates server-to-server requests from Google Apps Script (KantinPay WA Bot)
 * using the `x-bot-key` header (or `?key=` query fallback) against WHATSAPP_BOT_BRIDGE_KEY.
 */
export function verifyBotBridgeRequest(req: NextRequest): {
  authorized: boolean;
  error?: string;
} {
  const expectedKey =
    process.env.WHATSAPP_BOT_BRIDGE_KEY?.trim() ||
    process.env.WHATSAPP_BOT_API_TOKEN?.trim();

  if (!expectedKey) {
    // Allow in local dev only when no bridge key is configured yet
    if (process.env.NODE_ENV !== "production") {
      return { authorized: true };
    }
    return {
      authorized: false,
      error: "WHATSAPP_BOT_BRIDGE_KEY belum dikonfigurasi di server.",
    };
  }

  const providedKey =
    req.headers.get("x-bot-key")?.trim() ||
    req.nextUrl.searchParams.get("key")?.trim() ||
    "";

  if (!providedKey) {
    return { authorized: false, error: "Header x-bot-key wajib disertakan." };
  }

  const a = Buffer.from(providedKey);
  const b = Buffer.from(expectedKey);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { authorized: false, error: "Kunci otorisasi bot tidak valid." };
  }

  return { authorized: true };
}

/**
 * Finds a student or teacher account by WhatsApp phone number, normalizing both 08xxx and 628xxx formats.
 */
export function findStudentByWhatsAppPhone(rawPhone: string): User | undefined {
  const normalizedTarget = normalizeIndonesianPhone(rawPhone);
  if (!normalizedTarget) return undefined;

  return store
    .getUsers()
    .find(
      (u) =>
        (u.role === "student" || u.role === "teacher") &&
        normalizeIndonesianPhone(u.whatsappNumber) === normalizedTarget
    );
}
