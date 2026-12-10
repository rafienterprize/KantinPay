import { withNeonRead } from "@/lib/db/with-neon";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
  const session = await getSession(req);
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const user = store.getUserById(session.id);
  if (!user || user.role !== "student") {
    return NextResponse.json(
      { error: "Fitur PayLater hanya tersedia untuk akun siswa." },
      { status: 403 }
    );
  }

  const payLater = store.getStudentPayLater(user.id);
  const config = store.getPayLaterConfig();
  const logs = store
    .getPayLaterLogs()
    .filter((l) => l.studentId === user.id)
    .slice(0, 10);

  return NextResponse.json({
    payLater,
    config,
    logs,
  });

  });
}
