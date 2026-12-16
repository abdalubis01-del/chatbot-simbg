import { NextRequest, NextResponse } from "next/server";
import {
  authenticateCredentials,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import {
  checkRateLimit,
  getClientIp,
  LoginRequestSchema,
} from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan login. Silakan coba lagi dalam 1 menit." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid." }, { status: 400 });
  }

  const parsed = LoginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Format username atau kata sandi tidak valid." },
      { status: 400 }
    );
  }

  const user = authenticateCredentials(parsed.data.username, parsed.data.password);
  if (!user) {
    return NextResponse.json(
      { error: "Username atau kata sandi salah." },
      { status: 401 }
    );
  }

  const token = createSessionToken(user);
  const response = NextResponse.json({ user });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}
