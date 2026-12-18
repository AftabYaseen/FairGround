import "server-only";

import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Vercel Cron sends `Authorization: Bearer ${CRON_SECRET}` on Hobby and above.
 * Missing, empty, or wrong secrets are rejected. Call this at the top of every
 * `/api/cron/*` route handler.
 */
export function cronUnauthorized(request: NextRequest): NextResponse | null {
  const secret = process.env.CRON_SECRET ?? "";
  const header = request.headers.get("authorization") ?? "";
  if (!bearerMatches(secret, header)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}

/** True only when `header` is exactly `Bearer <secret>` and secret is non-empty. */
export function bearerMatches(secret: string, header: string): boolean {
  if (!secret) return false;
  const expected = `Bearer ${secret}`;
  const actualBytes = Buffer.from(header);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(actualBytes, expectedBytes);
}
