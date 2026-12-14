import { withNeonRead } from "@/lib/db/with-neon";
import { NextResponse } from "next/server";
import { store } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return withNeonRead(async () => {
  const canteens = store.getCanteens();
  const activeCanteens = canteens.filter((c) => c.status === "active");
  const publicCanteens = canteens.map((c) => ({
    id: c.id,
    name: c.name,
    ownerName: c.ownerName,
    category: c.category || "Kantin Sekolah",
    dailyCount: c.dailyCount || 0,
    dailyTotal: c.dailyTotal || 0,
  }));
  const totalOmset = publicCanteens.reduce((sum, c) => sum + c.dailyTotal, 0);

  return NextResponse.json(
    {
      canteenCount: canteens.length,
      activeCanteenCount: activeCanteens.length,
      canteens: publicCanteens,
      totalOmset,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );

  });
}
