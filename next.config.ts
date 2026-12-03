import type { NextConfig } from "next";

const securityHeaders = [
  // Prevent MIME sniffing, framing, and unnecessary browser capabilities.
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  experimental: {
    // Tailwind emits small atomic CSS, so inlining it removes the
    // render-blocking stylesheet request on the first visit.
    inlineCss: true,
  },
  // Cache Components requires the Node.js runtime but forbids the explicit
  // `runtime = "nodejs"` route segment config used by app/api/generate.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  // Content-Security-Policy is intentionally not set yet. Next.js injects
  // inline hydration scripts and styles, so a useful CSP needs a nonce or hash
  // setup that must be verified in a browser. Tracked as a known improvement
  // in docs/deployment-checklist.md.
};

export default nextConfig;
