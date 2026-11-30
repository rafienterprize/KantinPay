import { NextResponse } from "next/server";
import { loginBruteForceGuard } from "@/lib/security/brute-force";

// Development only - Reset brute force locks
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "This endpoint is only available in development" },
      { status: 403 }
    );
  }

  try {
    const { email, ip } = await request.json();

    if (email && ip) {
      // Reset specific lock
      loginBruteForceGuard.reset(ip, email);
      return NextResponse.json({
        success: true,
        message: `Lock reset for ${email} from IP ${ip}`,
      });
    }

    // Reset all locks (hacky way - restart server is better)
    return NextResponse.json({
      success: true,
      message: "Please restart the development server to clear all locks",
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to reset locks" },
      { status: 500 }
    );
  }
}
