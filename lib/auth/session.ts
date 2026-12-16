import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { SessionUser, UserRole } from "@/types";

export const SESSION_COOKIE_NAME = "simbg_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 jam

interface SessionPayload {
  username: string;
  role: UserRole;
  displayName: string;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }
  // Fallback deterministik hanya untuk development lokal jika env belum diset
  if (process.env.NODE_ENV !== "production") {
    return "dev-only-insecure-secret-change-in-production-simbg";
  }
  throw new Error("AUTH_SESSION_SECRET wajib dikonfigurasi di environment variables produksi.");
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  let expectedSig: string;
  try {
    expectedSig = signPayload(encoded);
  } catch {
    return null;
  }

  const sigBuf = Buffer.from(signature, "utf-8");
  const expectedBuf = Buffer.from(expectedSig, "utf-8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;

    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return {
      username: payload.username,
      role: payload.role,
      displayName: payload.displayName,
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

/**
 * Memvalidasi kredensial login ASN/Admin terhadap environment variables server.
 */
export function authenticateCredentials(
  username: string,
  password: string
): SessionUser | null {
  const adminUser = process.env.ADMIN_USERNAME?.trim() || "admin.simbg";
  const adminPass = process.env.ADMIN_PASSWORD?.trim() || "AdminSimbg2026!";

  const asnUser = process.env.ASN_USERNAME?.trim() || "asn.simbg";
  const asnPass = process.env.ASN_PASSWORD?.trim() || "AsnSimbg2026!";

  if (username === adminUser && constantTimeCompare(password, adminPass)) {
    return {
      username: adminUser,
      role: "ADMIN",
      displayName: "Administrator Knowledge Base SIMBG",
    };
  }

  if (username === asnUser && constantTimeCompare(password, asnPass)) {
    return {
      username: asnUser,
      role: "ASN",
      displayName: "ASN Verifikator / Operator SIMBG",
    };
  }

  return null;
}

function constantTimeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
