const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3101";

export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (key.startsWith("http")) return key;
  return `${BASE_URL}/api/media/${key}`;
}
