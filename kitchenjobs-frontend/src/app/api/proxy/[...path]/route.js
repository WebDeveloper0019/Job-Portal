export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROXY_TIMEOUT_MS = Number(process.env.PROXY_TIMEOUT_MS || 10000);

const hopByHopHeaders = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

const responseHeadersToSkip = new Set([
  "connection",
  "content-encoding",
  "content-length",
  "keep-alive",
  "transfer-encoding",
]);

const getBackendBaseUrl = () => {
  const baseUrl = process.env.BACKEND_API_URL;

  if (!baseUrl) {
    throw new Error("BACKEND_API_URL is missing in .env.local");
  }

  return baseUrl.replace(/\/$/, "");
};

const buildBackendUrl = async (req, context) => {
  const params = await context.params;
  const path = params.path?.join("/") || "";
  const incomingUrl = new URL(req.url);
  const backendUrl = new URL(`${getBackendBaseUrl()}/${path}`);

  backendUrl.search = incomingUrl.search;

  return backendUrl;
};

const buildRequestHeaders = (req) => {
  const headers = new Headers();

  req.headers.forEach((value, key) => {
    if (!hopByHopHeaders.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  return headers;
};

const proxyRequest = async (req, context) => {
  try {
    const backendUrl = await buildBackendUrl(req, context);
    const method = req.method;
    const headers = buildRequestHeaders(req);
    const hasBody = method !== "GET" && method !== "HEAD";

    const backendResponse = await fetch(backendUrl, {
      method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    });

    const responseHeaders = new Headers();

    backendResponse.headers.forEach((value, key) => {
      const lowerKey = key.toLowerCase();

      if (!responseHeadersToSkip.has(lowerKey) && lowerKey !== "set-cookie") {
        responseHeaders.set(key, value);
      }
    });

    const setCookies = backendResponse.headers.getSetCookie?.() || [];

    if (setCookies.length) {
      setCookies.forEach((cookie) => {
        responseHeaders.append("Set-Cookie", cookie);
      });
    } else {
      const setCookie = backendResponse.headers.get("set-cookie");
      if (setCookie) responseHeaders.append("Set-Cookie", setCookie);
    }

    if (backendResponse.status >= 300 && backendResponse.status < 400) {
      return new Response(null, {
        status: backendResponse.status,
        statusText: backendResponse.statusText,
        headers: responseHeaders,
      });
    }

    return new Response(await backendResponse.arrayBuffer(), {
      status: backendResponse.status,
      statusText: backendResponse.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    const timedOut =
      error?.name === "TimeoutError" || error?.name === "AbortError";

    return Response.json(
      {
        success: false,
        code: timedOut ? "UPSTREAM_TIMEOUT" : "PROXY_REQUEST_FAILED",
        message: timedOut
          ? "KitchenJobs is taking longer than expected. Please try again."
          : error.message || "Proxy request failed.",
      },
      { status: timedOut ? 504 : 500 }
    );
  }
};

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
