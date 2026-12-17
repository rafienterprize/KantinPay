import { withNeonRead, withNeonWrite } from "@/lib/db/with-neon";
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
    const unreadCount = store.getUnreadNotificationCount(session.id);
    return NextResponse.json(
      { notifications, unreadCount },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  });
}

export async function POST(req: NextRequest) {
  return withNeonWrite(async () => {
    const session = await getSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const markedCount = store.markNotificationsRead(session.id);
    return NextResponse.json(
      { success: true, markedCount, unreadCount: 0 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  });
}

export async function DELETE(req: NextRequest) {
  return withNeonWrite(async () => {
    const session = await getSession(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const clearedCount = store.clearNotifications(session.id);
    return NextResponse.json(
      { success: true, clearedCount, unreadCount: 0 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  });
}
