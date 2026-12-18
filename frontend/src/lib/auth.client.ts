export interface ClientUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

export function getClientUser(): ClientUser | null {
  if (typeof window === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)cs_user=([^;]+)/);
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match[1]));
  } catch {
    return null;
  }
}

export async function loginFromToken(token: string): Promise<ClientUser | null> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) return null;
  return getClientUser();
}

export async function signOut(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
  window.dispatchEvent(new Event("cs_user_update"));
}
