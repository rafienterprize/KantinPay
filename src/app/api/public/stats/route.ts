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
    isOpenNow: c.status === "active" && c.isOpenNow !== false,
  }));

  return NextResponse.json(
    {
      canteenCount: canteens.length,
      activeCanteenCount: activeCanteens.length,
      canteens: publicCanteens,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );

  });
}
