export function GET() {
  return new Response(`KitchenJobs.in
Built for India's kitchen and hospitality workforce.

Team: KitchenJobs.in product and engineering
Contact: support@kitchenjobs.in
Languages: English, Hindi
Technology: Next.js, Node.js
`, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
