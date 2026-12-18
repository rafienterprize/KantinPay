import { NextRequest, NextResponse } from "next/server";
import { withNeonRead } from "@/lib/db/with-neon";
import { getSession } from "@/lib/auth/session";
import { store } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return withNeonRead(async () => {
    const session = await getSession(req);
    if (!session || session.role !== "teacher") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const teacher = store.getUserById(session.id);
    if (!teacher || teacher.role !== "teacher") {
      return NextResponse.json(
        { error: "Akun tidak ditemukan.", accountDeleted: true },
        { status: 401 }
      );
    }

    const department = teacher.department || "Guru";
    const viewerIsCoordinator = Boolean(teacher.isDepartmentCoordinator);
    const viewerHasPrivacy = Boolean(teacher.privacyMode);
    const rawColleagues = store.getTeachersByDepartment(department);

    const colleagues = rawColleagues.map(({ passwordHash: _pw, ...safe }) => {
      const isSelf = safe.id === teacher.id;
      const targetHasPrivacy = Boolean(safe.privacyMode);
      const isPrivateMasked =
        !viewerIsCoordinator && !isSelf && (viewerHasPrivacy || targetHasPrivacy);

      return {
        ...safe,
        balance: isPrivateMasked ? null : safe.balance,
        isPrivateMasked,
      };
    });

    const myTransactions = store
      .getTransactionsByStudent(teacher.id)
      .slice(0, 15);

    const totalDepartmentBalance = rawColleagues.reduce((s, c) => s + c.balance, 0);
    const myPayments = myTransactions.filter((t) => t.type === "payment" && t.status === "success");
    const myTotalSpending = myPayments.reduce((s, t) => s + t.amount, 0);

    const coordinator = rawColleagues.find((c) => c.isDepartmentCoordinator) || null;
    const { passwordHash: _pw, ...safeUser } = teacher;

    return NextResponse.json(
      {
        user: safeUser,
        department,
        colleagues,
        coordinator: coordinator
          ? {
              id: coordinator.id,
              fullName: coordinator.fullName,
              whatsappNumber: coordinator.whatsappNumber,
            }
          : null,
        stats: {
          myBalance: teacher.balance,
          myTotalTransactions: myPayments.length,
          myTotalSpending,
          departmentTeachersCount: colleagues.length,
          totalDepartmentBalance,
        },
        recentTransactions: myTransactions,
        payLater: store.getStudentPayLater(teacher.id),
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  });
}
