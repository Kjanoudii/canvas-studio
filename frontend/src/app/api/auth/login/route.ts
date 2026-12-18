import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== "string") {
      return NextResponse.json({ error: "Missing token" }, { status: 400 });
    }

    // Decode the JWT payload (not verified — backend already verified it)
    const parts = token.split(".");
    if (parts.length !== 3) {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    }
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8")
    );

    const user = {
      id:        Number(payload.sub ?? payload.id ?? 0),
      firstName: String(payload.firstName ?? payload.name?.split(" ")[0] ?? ""),
      lastName:  String(payload.lastName  ?? payload.name?.split(" ").slice(1).join(" ") ?? ""),
      email:     String(payload.email ?? ""),
      role:      String(payload.role ?? "Customer"),
    };

    const maxAge = 60 * 60 * 24 * 7; // 7 days
    const res = NextResponse.json({ ok: true, user });

    res.cookies.set("cs_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });
    res.cookies.set("cs_user", JSON.stringify(user), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    return res;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
