import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET() {
  const user = await getServerSession();
  return NextResponse.json({
    authenticated: Boolean(user),
    user: user ?? {
      username: "guest",
      role: "PUBLIC",
      displayName: "Pengguna Publik",
    },
  });
}
