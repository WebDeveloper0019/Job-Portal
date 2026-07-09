import { createContentSecurityPolicy } from "./src/lib/contentSecurityPolicy.mjs";

/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: createContentSecurityPolicy({ isDevelopment: isDev }),
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
];

const nextConfig = {
  // CI and verification builds can use an isolated directory without
  // interfering with a running local development server.
  distDir: process.env.NEXT_DIST_DIR || ".next",

  // Old placeholder:
  // /* config options here */

  // allowedDevOrigins: [
  //   "raisin-exerciser-revolver.ngrok-free.dev",
  // ],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "media.kitchenjobs.in",
      },
    ],
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
