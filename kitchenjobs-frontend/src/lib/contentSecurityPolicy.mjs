const joinDirective = (name, values) =>
  `${name} ${values.filter(Boolean).join(" ")}`;

export const createContentSecurityPolicy = ({ nonce, isDevelopment }) =>
  [
    joinDirective("default-src", ["'self'"]),
    joinDirective("script-src", [
      "'self'",
      nonce && `'nonce-${nonce}'`,
      nonce && "'strict-dynamic'",
      "https://accounts.google.com",
      "https://apis.google.com",
      isDevelopment && "'unsafe-eval'",
      isDevelopment && "'unsafe-inline'",
    ]),
    joinDirective("style-src", [
      "'self'",
      "'unsafe-inline'",
      "https://fonts.googleapis.com",
    ]),
    joinDirective("font-src", [
      "'self'",
      "data:",
      "https://fonts.gstatic.com",
    ]),
    joinDirective("img-src", ["'self'", "data:", "blob:", "https:"]),
    joinDirective("connect-src", [
      "'self'",
      "https://accounts.google.com",
      "https://oauth2.googleapis.com",
      "https://www.googleapis.com",
      isDevelopment && "http://localhost:*",
      isDevelopment && "ws://localhost:*",
      isDevelopment && "wss://*.ngrok-free.dev",
    ]),
    joinDirective("frame-src", [
      "'self'",
      "https://accounts.google.com",
      "https://www.youtube.com",
      "https://youtube.com",
      "https://test.ccavenue.com",
      "https://secure.ccavenue.com",
      "https://*.ccavenue.com",
    ]),
    joinDirective("worker-src", ["'self'", "blob:"]),
    joinDirective("media-src", ["'self'", "https:"]),
    joinDirective("manifest-src", ["'self'"]),
    joinDirective("object-src", ["'none'"]),
    joinDirective("base-uri", ["'self'"]),
    joinDirective("form-action", [
      "'self'",
      "https://secure.ccavenue.com",
      "https://test.ccavenue.com",
    ]),
    joinDirective("frame-ancestors", ["'self'"]),
    !isDevelopment && "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");
