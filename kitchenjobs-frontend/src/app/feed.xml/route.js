import { fetchDiscoveryData, siteBase, xmlEscape, xmlResponse } from "@/lib/discoveryFeeds";

export const revalidate = 900;

export async function GET() {
  const data = await fetchDiscoveryData("/blogs?limit=30&language=en");
  const posts = data?.posts || [];
  const items = posts.map((post) => {
    const url = `${siteBase}/en/blog/${encodeURIComponent(post.slug)}`;
    const published = post.publishedAt ? new Date(post.publishedAt).toUTCString() : "";
    return `<item><title>${xmlEscape(post.title)}</title><link>${xmlEscape(url)}</link><guid isPermaLink="true">${xmlEscape(url)}</guid><description>${xmlEscape(post.excerpt || post.summary || "")}</description>${published !== "Invalid Date" && published ? `<pubDate>${published}</pubDate>` : ""}</item>`;
  }).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>KitchenJobs.in Blog</title><link>${xmlEscape(`${siteBase}/en/blog`)}</link><description>Kitchen and hospitality career guidance, hiring advice, and platform updates.</description><language>en-IN</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${items}</channel></rss>`;
  return xmlResponse(body);
}
