export function GET() {
  const expires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  return new Response(`Contact: mailto:support@kitchenjobs.in
Preferred-Languages: en, hi
Canonical: https://kitchenjobs.in/.well-known/security.txt
Expires: ${expires}
`, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
