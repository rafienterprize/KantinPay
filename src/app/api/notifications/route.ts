import { withNeonRead } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
    const session = await getSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const notifications = store.getNotificationsByUser(session.id);
    return NextResponse.json(
      { notifications },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  });
}
