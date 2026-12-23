import { NextRequest, NextResponse } from "next/server";
import {
  rateLimiter,
  RATE_LIMIT_TIERS,
  getClientIp,
  RateLimitConfig,
} from "@/lib/security/rate-limiter";
import { getCloudflareContext } from "@/lib/security/cloudflare";
import { decryptSession } from "@/lib/auth/session";
import { SessionUser } from "@/types";

const SESSION_COOKIE_NAME = "kantinpay_session";

function resolveRateLimitTier(pathname: string, method: string): RateLimitConfig {
  // 1. Strict anti-brute-force on Login & Forgot Password OTP
  if (
    method === "POST" &&
    (pathname === "/api/auth/login" ||
      pathname === "/api/auth/forgot-password/request" ||
      pathname === "/api/auth/forgot-password/confirm")
  ) {
    return RATE_LIMIT_TIERS.auth;
  }

  // 2. Anti-spam & double-submit protection on financial mutations
  const isMutation =
    method === "POST" || method === "PATCH" || method === "PUT" || method === "DELETE";
  if (
    isMutation &&
    (pathname === "/api/student/pay" ||
      pathname === "/api/student/paylater" ||
      pathname === "/api/teacher/pay" ||
      pathname === "/api/class-leader/topup" ||
      pathname === "/api/admin/topup" ||
      pathname === "/api/admin/teachers/topup" ||
      pathname === "/api/admin/paylater" ||
      pathname === "/api/admin/settlement" ||
      pathname === "/api/bot/pay" ||
      pathname.endsWith("/pay-billing") ||
      pathname.endsWith("/approve") ||
      pathname.endsWith("/reject"))
  ) {
    return RATE_LIMIT_TIERS.financial;
  }

  // 3. General API rate limit
  return RATE_LIMIT_TIERS.general;
}

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  return response;
}

function getDashboardForRole(role: SessionUser["role"]): string {
  if (role === "admin") return "/admin";
  if (role === "merchant") return "/merchant";
  if (role === "teacher") return "/teacher";
  return "/student";
}

async function readVerifiedSession(request: NextRequest): Promise<SessionUser | null> {
  let token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7);
    }
  }
  if (!token) return null;
  return decryptSession(token);
}

function redirectToLogin(request: NextRequest, clearCookie: boolean) {
  const loginUrl = new URL("/login", request.url);
  const response = NextResponse.redirect(loginUrl);
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  if (clearCookie) {
    response.cookies.delete(SESSION_COOKIE_NAME);
  }
  return applySecurityHeaders(response);
}

function normalizePathname(raw: string): string {
  let decoded = raw;
  for (let i = 0; i < 3; i++) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }
  return decoded.replace(/\/+/g, "/").toLowerCase();
}

export async function proxy(request: NextRequest) {
  const pathname = normalizePathname(request.nextUrl.pathname);
  const cf = getCloudflareContext(request.headers);

  // Optional strict Origin Lock: when REQUIRE_CLOUDFLARE_PROXY=true in production,
  // reject direct requests that bypass Cloudflare Proxy.
  if (
    process.env.REQUIRE_CLOUDFLARE_PROXY === "true" &&
    !cf.isProxiedByCloudflare
  ) {
    return NextResponse.json(
      { error: "Akses langsung ditolak. Permintaan harus melalui Cloudflare Proxy." },
      { status: 403 }
    );
  }

  // 1. Handle /api/* routes (rate limit + strict session & RBAC enforcement)
  if (pathname.startsWith("/api/")) {
    const clientIp = getClientIp(request.headers);
    const tier = resolveRateLimitTier(pathname, request.method);
    const result = rateLimiter.check(clientIp, tier);

    if (!result.allowed) {
      const blockedRes = NextResponse.json(
        {
          error: `Terlalu banyak permintaan. Silakan tunggu ${result.retryAfterSeconds} detik sebelum mencoba lagi.`,
          retryAfter: result.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(result.retryAfterSeconds),
            "X-RateLimit-Limit": String(result.limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
          },
        }
      );
      return applySecurityHeaders(blockedRes);
    }

    // Block /api/dev/* completely in production; require admin in dev
    if (pathname.startsWith("/api/dev/")) {
      if (process.env.NODE_ENV === "production") {
        return applySecurityHeaders(
          NextResponse.json({ error: "Akses ditolak." }, { status: 403 })
        );
      }
    }

    // Enforce authentication & role-based access control on private API namespaces
    // Note: /api/settlement/invoice/ performs its own strict HMAC token OR admin/merchant session check
    const isPublicApi =
      pathname.startsWith("/api/auth/") ||
      pathname.startsWith("/api/bot/") ||
      pathname.startsWith("/api/public/") ||
      pathname.startsWith("/api/settlement/invoice/");

    if (!isPublicApi) {
      const session = await readVerifiedSession(request);
      if (!session) {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Sesi tidak valid atau belum login. Silakan masuk terlebih dahulu." },
            { status: 401 }
          )
        );
      }

      if (pathname.startsWith("/api/admin/") && session.role !== "admin") {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Akses ditolak. Khusus pengurus koperasi." },
            { status: 403 }
          )
        );
      }

      if (pathname.startsWith("/api/student/") && session.role !== "student") {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Akses ditolak. Khusus akun siswa." },
            { status: 403 }
          )
        );
      }

      if (pathname.startsWith("/api/merchant/") && session.role !== "merchant") {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Akses ditolak. Khusus akun kantin." },
            { status: 403 }
          )
        );
      }

      if (pathname.startsWith("/api/teacher/") && session.role !== "teacher") {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Akses ditolak. Khusus akun guru." },
            { status: 403 }
          )
        );
      }

      if (
        pathname.startsWith("/api/class-leader/") &&
        session.role !== "student"
      ) {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Akses ditolak. Khusus akun siswa." },
            { status: 403 }
          )
        );
      }
    }

    const response = NextResponse.next();
    response.headers.set("X-RateLimit-Limit", String(result.limit));
    response.headers.set("X-RateLimit-Remaining", String(result.remaining));
    response.headers.set("X-RateLimit-Reset", String(Math.ceil(result.resetAt / 1000)));
    if (cf.cfRay) {
      response.headers.set("X-CF-Proxy-Verified", "true");
    }
    return applySecurityHeaders(response);
  }

  // 2. Enforce authentication & role-based access control on protected dashboard pages
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isStudentPage = pathname === "/student" || pathname.startsWith("/student/");
  const isTeacherPage = pathname === "/teacher" || pathname.startsWith("/teacher/");
  const isMerchantPage = pathname === "/merchant" || pathname.startsWith("/merchant/");

  if (isAdminPage || isStudentPage || isTeacherPage || isMerchantPage) {
    const hasCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    const session = await readVerifiedSession(request);

    if (!session) {
      return redirectToLogin(request, hasCookie);
    }

    const requiredRole: SessionUser["role"] = isAdminPage
      ? "admin"
      : isMerchantPage
      ? "merchant"
      : isTeacherPage
      ? "teacher"
      : "student";

    if (session.role !== requiredRole) {
      const targetUrl = new URL(getDashboardForRole(session.role), request.url);
      const response = NextResponse.redirect(targetUrl);
      response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
      return applySecurityHeaders(response);
    }

    const response = NextResponse.next();
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    return applySecurityHeaders(response);
  }

  const response = NextResponse.next();
  return applySecurityHeaders(response);
}

export const config = {
  matcher: [
    // Match all app & API routes (including URL-encoded variants like /admin%2f) while skipping static assets
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|glb|woff2?|css|js|map)$).*)",
  ],
};
