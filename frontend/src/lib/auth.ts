"use server";

import { cookies } from "next/headers";

export async function getToken(): Promise<string | null> {
  const store = await cookies();
  return store.get("cs_token")?.value ?? null;
}

export async function getUser(): Promise<{ id: number; firstName: string; lastName: string; email: string; role: string } | null> {
  const store = await cookies();
  const raw = store.get("cs_user")?.value;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function isAdmin(): Promise<boolean> {
  const user = await getUser();
  return user?.role === "Admin" || user?.role === "Manager";
}
