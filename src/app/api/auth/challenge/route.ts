import { NextResponse } from "next/server";
import { issueLoginChallenge } from "@/lib/security/login-crypto.server";

export const dynamic = "force-dynamic";

export async function GET() {
  const challenge = issueLoginChallenge();
  return NextResponse.json(challenge, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      Pragma: "no-cache",
    },
  });
}
