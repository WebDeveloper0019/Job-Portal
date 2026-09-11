import { fetchDiscoveryData, siteBase, xmlEscape, xmlResponse } from "@/lib/discoveryFeeds";

export const revalidate = 900;

export async function GET() {
  const data = await fetchDiscoveryData("/videos/sitemap");
  const videos = Array.isArray(data?.videos) ? data.videos : [];
  const rows = videos.filter((video) => video.pageUrl && video.contentUrl && video.thumbnailUrl && video.title && video.description)
    .map((video) => `  <url><loc>${xmlEscape(new URL(video.pageUrl, siteBase))}</loc><video:video><video:thumbnail_loc>${xmlEscape(new URL(video.thumbnailUrl, siteBase))}</video:thumbnail_loc><video:title>${xmlEscape(video.title)}</video:title><video:description>${xmlEscape(video.description)}</video:description><video:content_loc>${xmlEscape(new URL(video.contentUrl, siteBase))}</video:content_loc></video:video></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${rows.join("\n")}
</urlset>`;
  return xmlResponse(body);
}
