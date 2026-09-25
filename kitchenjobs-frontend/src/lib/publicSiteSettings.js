import "server-only";

const apiBase = String(
  process.env.BACKEND_API_URL || "http://127.0.0.1:5000/api/v1"
).replace(/\/$/, "");

export async function getPublicSiteSettings() {
  try {
    const response = await fetch(`${apiBase}/site-settings`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return { socialLinks: {} };
    return (await response.json()).data || { socialLinks: {} };
  } catch {
    return { socialLinks: {} };
  }
}

export const configuredSocialUrls = (settings) =>
  Object.values(settings?.socialLinks || {}).filter(Boolean);
