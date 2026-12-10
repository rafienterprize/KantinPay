import { NextRequest, NextResponse } from "next/server";
import { withNeonWrite } from "@/lib/db/with-neon";
import { verifyBotBridgeRequest } from "@/lib/security/bot-auth";
import { normalizeIndonesianPhone } from "@/services/whatsapp.service";
import { store } from "@/lib/db/store";

export const dynamic = "force-dynamic";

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
    if (!phone || typeof body.enabled !== "boolean") {
      return NextResponse.json(
        { ok: false, error: "Parameter phone dan enabled wajib diisi." },
        { status: 400 }
      );
    }

    const merchantUser = store
      .getUsers()
      .find(
        (u) =>
          u.role === "merchant" &&
          normalizeIndonesianPhone(u.whatsappNumber || "") === phone
      );
    const canteen =
      store
        .getCanteens()
        .find((c) => normalizeIndonesianPhone(c.whatsappNumber || "") === phone) ||
      (merchantUser
        ? store.getCanteens().find((c) => c.merchantUserId === merchantUser.id)
        : undefined);

    if (!canteen) {
      return NextResponse.json(
        { ok: false, error: "Kantin tidak ditemukan untuk nomor WhatsApp ini." },
        { status: 404 }
      );
    }

    store.updateCanteen(canteen.id, { whatsappNotifyEnabled: body.enabled });

    return NextResponse.json({
      ok: true,
      enabled: body.enabled,
      canteenName: canteen.name,
      ownerName: canteen.ownerName,
    });
  });
}
