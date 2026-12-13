import { NextRequest, NextResponse } from "next/server";
import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";
import {
  evaluateCanteenOperatingStatus,
  getWibTodayKey,
  isValidTimeHHMM,
  CanteenManualOverride,
} from "@/lib/canteen-hours";

export const dynamic = "force-dynamic";

function findMerchantCanteen(userId: string, whatsappNumber?: string) {
  const byUser = store.getCanteens().find((c) => c.merchantUserId === userId);
  if (byUser) return byUser;
  if (whatsappNumber) {
    const normalized = normalizeIndonesianPhone(whatsappNumber);
    return store
      .getCanteens()
      .find((c) => normalizeIndonesianPhone(c.whatsappNumber || "") === normalized);
  }
  return undefined;
}

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const user = store.getUserById(session.id);
    const canteen = findMerchantCanteen(session.id, user?.whatsappNumber);
    if (!canteen) {
      return NextResponse.json({ error: "Kantin tidak ditemukan." }, { status: 404 });
    }

    const op = evaluateCanteenOperatingStatus(canteen);
    return NextResponse.json({
      canteenName: canteen.name,
      openTime: op.openTime,
      closeTime: op.closeTime,
      manualOverride: op.effectiveMode,
      isOpenNow: op.isOpen,
      reason: op.reason,
    });
  });
}

export async function PATCH(req: NextRequest) {
  return withNeonWrite(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const user = store.getUserById(session.id);
    const canteen = findMerchantCanteen(session.id, user?.whatsappNumber);
    if (!canteen) {
      return NextResponse.json({ error: "Kantin tidak ditemukan." }, { status: 404 });
    }

    const updates: {
      openTime?: string;
      closeTime?: string;
      manualOverride?: CanteenManualOverride;
      manualOverrideDate?: string | null;
    } = {};

    if (body.openTime !== undefined) {
      if (!isValidTimeHHMM(body.openTime)) {
        return NextResponse.json(
          { error: "Format jam buka tidak valid (gunakan HH:MM)." },
          { status: 400 }
        );
      }
      updates.openTime = body.openTime.trim();
    }

    if (body.closeTime !== undefined) {
      if (!isValidTimeHHMM(body.closeTime)) {
        return NextResponse.json(
          { error: "Format jam tutup tidak valid (gunakan HH:MM)." },
          { status: 400 }
        );
      }
      updates.closeTime = body.closeTime.trim();
    }

    if (body.manualOverride !== undefined) {
      if (
        body.manualOverride !== "auto" &&
        body.manualOverride !== "open" &&
        body.manualOverride !== "closed"
      ) {
        return NextResponse.json(
          { error: "Mode manual harus 'auto', 'open', atau 'closed'." },
          { status: 400 }
        );
      }
      updates.manualOverride = body.manualOverride;
      updates.manualOverrideDate =
        body.manualOverride === "auto" ? null : getWibTodayKey();
    }

    const updated = store.updateCanteen(canteen.id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Gagal memperbarui kantin." }, { status: 500 });
    }

    const op = evaluateCanteenOperatingStatus(updated);
    return NextResponse.json({
      success: true,
      canteenName: updated.name,
      openTime: op.openTime,
      closeTime: op.closeTime,
      manualOverride: op.effectiveMode,
      isOpenNow: op.isOpen,
      reason: op.reason,
      message:
        body.manualOverride === "closed"
          ? "Kantin berhasil ditutup sementara secara manual."
          : body.manualOverride === "open"
          ? "Kantin berhasil dibuka secara manual."
          : body.manualOverride === "auto"
          ? `Status kantin dikembalikan mengikuti jadwal (${op.openTime}–${op.closeTime} WIB).`
          : `Jadwal operasional diperbarui menjadi ${op.openTime}–${op.closeTime} WIB.`,
    });
  });
}
