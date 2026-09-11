import "server-only";

export const siteBase = String(process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in").replace(/\/$/, "");
const apiBase = String(process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1").replace(/\/$/, "");

export const xmlEscape = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&apos;");

export async function fetchDiscoveryData(path, revalidate = 900) {
  try {
    const response = await fetch(`${apiBase}${path}`, {
      next: { revalidate },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return (await response.json()).data || null;
  } catch {
    return null;
  }
}

export const xmlResponse = (body) => new Response(body, {
  headers: {
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=86400",
  },
});
