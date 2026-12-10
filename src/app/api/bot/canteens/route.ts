import { withNeonRead } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { verifyBotBridgeRequest } from "@/lib/security/bot-auth";
import { store } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
  const auth = verifyBotBridgeRequest(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error || "Unauthorized" },
      { status: 401 }
    );
  }

  const activeCanteens = store
    .getCanteens()
    .filter((c) => c.status === "active")
    .map((c, idx) => ({
      no: idx + 1,
      id: c.id,
      nama: c.ownerName ? `${c.name} (${c.ownerName})` : c.name,
      shortName: c.name,
      pemilik: c.ownerName,
    }));

  return NextResponse.json(
    {
      ok: true,
      canteens: activeCanteens,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );

  });
}
