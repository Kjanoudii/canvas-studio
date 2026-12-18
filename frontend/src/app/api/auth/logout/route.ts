import { NextResponse } from "next/server";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("cs_token", "", { maxAge: 0, path: "/" });
  res.cookies.set("cs_user",  "", { maxAge: 0, path: "/" });
  return res;
}
