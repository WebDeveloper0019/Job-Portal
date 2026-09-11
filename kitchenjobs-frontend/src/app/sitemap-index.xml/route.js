import { siteBase, xmlEscape, xmlResponse } from "@/lib/discoveryFeeds";

export const revalidate = 900;

export function GET() {
  const locations = ["sitemap.xml", "image-sitemap.xml", "video-sitemap.xml"];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locations.map((path) => `  <sitemap><loc>${xmlEscape(`${siteBase}/${path}`)}</loc></sitemap>`).join("\n")}
</sitemapindex>`;
  return xmlResponse(body);
}
