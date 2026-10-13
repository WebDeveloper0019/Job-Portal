import crypto from "node:crypto";
import { isIP } from "node:net";
import {
  assertFrontendRuntimeConfiguration,
  getFrontendTrustProxyHops,
} from "@/lib/frontendRuntimeConfig.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROXY_TIMEOUT_MS = Number(process.env.PROXY_TIMEOUT_MS || 10000);
const PROXY_AI_TIMEOUT_MS = Number(process.env.PROXY_AI_TIMEOUT_MS || 40000);
const PROXY_UPLOAD_TIMEOUT_MS = Number(
  process.env.PROXY_UPLOAD_TIMEOUT_MS || 30000
);
const PROXY_MAX_BODY_BYTES = Number(
  process.env.PROXY_MAX_BODY_BYTES || 5 * 1024 * 1024
);

assertFrontendRuntimeConfiguration();

class ProxyPayloadTooLargeError extends Error {
  constructor() {
    super("Proxy request body exceeds the configured limit.");
    this.name = "ProxyPayloadTooLargeError";
  }
}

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
    throw new Error("BACKEND_API_URL is not configured.");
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
  const untrustedForwardingHeaders = new Set([
    "forwarded",
    "x-forwarded-for",
    "x-forwarded-host",
    "x-forwarded-port",
    "x-forwarded-proto",
    "x-real-ip",
    "x-kj-client-ip",
    "x-kj-client-ip-timestamp",
    "x-kj-client-ip-signature",
  ]);

  req.headers.forEach((value, key) => {
    const normalized = key.toLowerCase();
    if (
      !hopByHopHeaders.has(normalized) &&
      !untrustedForwardingHeaders.has(normalized)
    ) {
      headers.set(key, value);
    }
  });

  const forwarded = String(req.headers.get("x-forwarded-for") || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const trustedProxyHops = getFrontendTrustProxyHops();
  const selectedForwardedIp =
    trustedProxyHops > 0 && forwarded.length >= trustedProxyHops
      ? forwarded[forwarded.length - trustedProxyHops]
      : "";
  const normalizedIp = selectedForwardedIp.replace(/^\[|\]$/g, "");
  const clientIp = isIP(normalizedIp) ? normalizedIp : "unknown";
  const secret = process.env.PROXY_SHARED_SECRET;
  if (secret) {
    const timestamp = String(Date.now());
    const signature = crypto
      .createHmac("sha256", secret)
      .update(`${timestamp}\n${clientIp}`)
      .digest("hex");
    headers.set("X-KJ-Client-IP", clientIp);
    headers.set("X-KJ-Client-IP-Timestamp", timestamp);
    headers.set("X-KJ-Client-IP-Signature", signature);
  }

  return headers;
};

const getRequestBody = (req) => {
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > PROXY_MAX_BODY_BYTES) {
    throw new ProxyPayloadTooLargeError();
  }
  if (!req.body) return undefined;

  let receivedBytes = 0;
  return req.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        receivedBytes += chunk.byteLength;
        if (receivedBytes > PROXY_MAX_BODY_BYTES) {
          throw new ProxyPayloadTooLargeError();
        }
        controller.enqueue(chunk);
      },
    })
  );
};

const proxyRequest = async (req, context) => {
  try {
    const backendUrl = await buildBackendUrl(req, context);
    const method = req.method;
    const headers = buildRequestHeaders(req);
    const hasBody = method !== "GET" && method !== "HEAD";
    const isUpload = String(req.headers.get("content-type") || "")
      .toLowerCase()
      .startsWith("multipart/form-data");
    const isAssistantRequest = backendUrl.pathname.endsWith("/help-articles/assistant");

    const backendResponse = await fetch(backendUrl, {
      method,
      headers,
      body: hasBody ? getRequestBody(req) : undefined,
      ...(hasBody ? { duplex: "half" } : {}),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(
        isUpload ? PROXY_UPLOAD_TIMEOUT_MS : isAssistantRequest ? PROXY_AI_TIMEOUT_MS : PROXY_TIMEOUT_MS
      ),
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
    const payloadTooLarge = error?.name === "ProxyPayloadTooLargeError";
    const timedOut =
      error?.name === "TimeoutError" || error?.name === "AbortError";

    return Response.json(
      {
        success: false,
        code: payloadTooLarge
          ? "PAYLOAD_TOO_LARGE"
          : timedOut
            ? "UPSTREAM_TIMEOUT"
            : "PROXY_REQUEST_FAILED",
        message: payloadTooLarge
          ? "This upload is too large. Choose a smaller file and try again."
          : timedOut
          ? "KitchenJobs is taking longer than expected. Please try again."
          : process.env.NODE_ENV === "development"
            ? error?.message || "Proxy request failed."
            : "KitchenJobs could not complete this request. Please try again.",
      },
      { status: payloadTooLarge ? 413 : timedOut ? 504 : 500 }
    );
  }
};

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
