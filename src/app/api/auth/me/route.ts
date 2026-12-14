import { withNeonRead } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { getSession, destroySession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return withNeonRead(async () => {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  // Fetch fresh balance and details from store
  const user = store.getUserById(session.id);

  // If the account was deleted or deactivated by Admin Koperasi, invalidate session immediately
  if (!user || user.status !== "active") {
    await destroySession();
    return NextResponse.json(
      {
        user: null,
        accountDeleted: true,
        error: "Akun Anda telah dihapus oleh Koperasi Sekolah.",
      },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        balance: user.balance,
        studentId: user.studentId,
        className: user.className,
        isClassLeader: Boolean(user.isClassLeader),
        nip: user.nip,
        department: user.department,
        isDepartmentCoordinator: Boolean(user.isDepartmentCoordinator),
        privacyMode: Boolean(user.privacyMode),
        whatsappNumber: user.whatsappNumber,
        status: user.status,
      },
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );

  });
}
