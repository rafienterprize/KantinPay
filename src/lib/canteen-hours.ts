import { Canteen } from "@/types";

export const DEFAULT_CANTEEN_OPEN_TIME = "06:30";
export const DEFAULT_CANTEEN_CLOSE_TIME = "15:30";

export type CanteenManualOverride = "auto" | "open" | "closed";

export interface CanteenOperatingStatus {
  isOpen: boolean;
  effectiveMode: CanteenManualOverride;
  openTime: string;
  closeTime: string;
  reason: string;
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getWibTodayKey(now: Date = new Date()): string {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isValidTimeHHMM(val: unknown): val is string {
  if (typeof val !== "string") return false;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(val.trim());
}

function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/**
 * Evaluates whether a canteen is currently open (WIB / Asia/Jakarta).
 * - Default mode is "auto" (follows openTime - closeTime daily).
 * - Manual override ("open" or "closed") applies for the current WIB day and
 *   automatically resets to "auto" on the next day so a temporary closure never
 *   accidentally keeps the canteen locked the following morning.
 */
export function evaluateCanteenOperatingStatus(
  canteen: Pick<
    Canteen,
    "status" | "openTime" | "closeTime" | "manualOverride" | "manualOverrideDate"
  >,
  now: Date = new Date()
): CanteenOperatingStatus {
  const openTime = isValidTimeHHMM(canteen.openTime)
    ? canteen.openTime
    : DEFAULT_CANTEEN_OPEN_TIME;
  const closeTime = isValidTimeHHMM(canteen.closeTime)
    ? canteen.closeTime
    : DEFAULT_CANTEEN_CLOSE_TIME;

  if (canteen.status && canteen.status !== "active") {
    return {
      isOpen: false,
      effectiveMode: "closed",
      openTime,
      closeTime,
      reason: "Kantin sedang dinonaktifkan sementara oleh Koperasi",
    };
  }

  const todayKey = getWibTodayKey(now);
  let effectiveMode: CanteenManualOverride = canteen.manualOverride || "auto";

  // Auto-reset manual override when the calendar day changes (WIB)
  if (
    effectiveMode !== "auto" &&
    canteen.manualOverrideDate &&
    canteen.manualOverrideDate !== todayKey
  ) {
    effectiveMode = "auto";
  }

  if (effectiveMode === "open") {
    return {
      isOpen: true,
      effectiveMode: "open",
      openTime,
      closeTime,
      reason: `Dibuka manual oleh kantin (jadwal normal ${openTime}–${closeTime} WIB)`,
    };
  }

  if (effectiveMode === "closed") {
    return {
      isOpen: false,
      effectiveMode: "closed",
      openTime,
      closeTime,
      reason: "Ditutup manual sementara oleh pengelola kantin",
    };
  }

  // "auto" — follow daily WIB schedule
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const nowMinutes = wib.getUTCHours() * 60 + wib.getUTCMinutes();
  const openMinutes = parseTimeToMinutes(openTime);
  const closeMinutes = parseTimeToMinutes(closeTime);

  const isOpen =
    openMinutes === closeMinutes
      ? true
      : openMinutes < closeMinutes
      ? nowMinutes >= openMinutes && nowMinutes < closeMinutes
      : nowMinutes >= openMinutes || nowMinutes < closeMinutes;

  return {
    isOpen,
    effectiveMode: "auto",
    openTime,
    closeTime,
    reason: isOpen
      ? `Buka sesuai jadwal (${openTime}–${closeTime} WIB)`
      : `Tutup di luar jam operasional (${openTime}–${closeTime} WIB)`,
  };
}
