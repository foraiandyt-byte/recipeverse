import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  const ok = code && !(await (await db()).auth.exchangeCodeForSession(code)).error;
  return NextResponse.redirect(new URL(ok ? "/settings" : "/login?error=1", req.url));
}
