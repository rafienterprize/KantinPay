import { NextResponse } from "next/server";
import { getNeonStateVersion, isNeonDatabaseConfigured } from "@/lib/db/neon-persistence";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const version = isNeonDatabaseConfigured()
      ? await getNeonStateVersion()
      : String(Math.floor(Date.now() / 5000));

    return NextResponse.json(
      { version: version || "0" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { version: String(Date.now()) },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
