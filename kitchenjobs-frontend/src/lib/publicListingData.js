import "server-only";

const apiBase = String(process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1").replace(/\/$/, "");

export async function getPublicListing(path, query) {
  try {
    const response = await fetch(`${apiBase}/${path}?${query}`, {
      next: { revalidate: 60 }, signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    return (await response.json()).data || null;
  } catch { return null; }
}
