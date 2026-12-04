const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Next standalone builds middleware URLs from its internal hostname and port.
 * Behind an HTTPS reverse proxy that can produce https://localhost:3000 even
 * though the standalone server itself only accepts HTTP. Keep public requests
 * HTTPS, but make loopback rewrites use the transport served by Next.
 */
export const createInternalRewriteUrl = (nextUrl) => {
  const url = nextUrl.clone();

  if (LOOPBACK_HOSTNAMES.has(url.hostname.toLowerCase())) {
    url.protocol = "http:";
  }

  return url;
};
