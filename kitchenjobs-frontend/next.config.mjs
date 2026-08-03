import { createContentSecurityPolicy } from "./src/lib/contentSecurityPolicy.mjs";
import { assertFrontendRuntimeConfiguration } from "./src/lib/frontendRuntimeConfig.mjs";

/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== "production";
assertFrontendRuntimeConfiguration({ production: !isDev });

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
    value: "camera=(), microphone=(self), geolocation=()",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  ...(!isDev
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig = {
  // Development and production builds must never write to the same directory.
  // Running `next build` beside `next dev` otherwise corrupts dev manifests.
  distDir: process.env.NEXT_DIST_DIR || (isDev ? ".next-dev" : ".next"),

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
