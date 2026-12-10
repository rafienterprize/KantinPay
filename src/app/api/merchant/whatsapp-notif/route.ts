import { NextRequest, NextResponse } from "next/server";
import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";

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
    return NextResponse.json({
      enabled: canteen.whatsappNotifyEnabled !== false,
      canteenName: canteen.name,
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
    if (typeof body.enabled !== "boolean") {
      return NextResponse.json(
        { error: "Parameter enabled (boolean) wajib diisi." },
        { status: 400 }
      );
    }

    const user = store.getUserById(session.id);
    const canteen = findMerchantCanteen(session.id, user?.whatsappNumber);
    if (!canteen) {
      return NextResponse.json({ error: "Kantin tidak ditemukan." }, { status: 404 });
    }

    store.updateCanteen(canteen.id, { whatsappNotifyEnabled: body.enabled });

    return NextResponse.json({
      success: true,
      enabled: body.enabled,
      canteenName: canteen.name,
      message: body.enabled
        ? "Notifikasi WhatsApp pembayaran diaktifkan."
        : "Notifikasi WhatsApp pembayaran dimatikan.",
    });
  });
}
