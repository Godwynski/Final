import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "./utils/supabase/middleware";
import { RateLimiterMemory } from "rate-limiter-flexible";
import { requiresSessionValidation } from "./utils/route-helpers";

const rateLimiter = new RateLimiterMemory({
  points: 20, // 20 requests
  duration: 1, // per 1 second
});

/**
 * Fast cookie pre-check.
 *
 * Supabase stores the session in a cookie whose name starts with "sb-".
 * If no such cookie exists, we KNOW the user is unauthenticated, so we
 * can skip the round-trip to supabase.auth.getUser() entirely for
 * non-protected routes — shaving ~150-200 ms off every cold anonymous hit.
 */
function hasSessionCookie(request: NextRequest): boolean {
  for (const name of request.cookies.getAll().map((c: { name: string }) => c.name)) {
    if (name.startsWith("sb-") && name.endsWith("-auth-token")) return true;
  }
  return false;
}

export async function proxy(request: NextRequest) {
  // ── Rate limiting ────────────────────────────────────────────────────────
  // Prefer the real client IP forwarded by Vercel / your load balancer.
  // Falls back to x-real-ip, then the loopback address.
  const clientIp =
    (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  try {
    await rateLimiter.consume(clientIp);
  } catch {
    return new NextResponse("Too Many Requests", { status: 429 });
  }

  const pathname = request.nextUrl.pathname;

  // ── Non-protected routes ─────────────────────────────────────────────────
  if (!requiresSessionValidation(pathname)) {
    // Fast path: no session cookie → nothing to refresh, skip entirely.
    if (!hasSessionCookie(request)) {
      return NextResponse.next();
    }

    // Has a cookie but route is public → refresh async (fire-and-forget).
    updateSession(request).catch((error) => {
      console.error("Background session update failed:", error);
    });

    return NextResponse.next();
  }

  // ── Protected routes ─────────────────────────────────────────────────────
  // Must await the full round-trip so redirects/auth checks work correctly.
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
