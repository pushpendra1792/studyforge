import { describe, expect, it } from "vitest";

import nextConfig from "@/next.config";

describe("security headers", () => {
  it("applies the required headers to every path", async () => {
    const entries = nextConfig.headers ? await nextConfig.headers() : [];

    expect(entries).toHaveLength(1);
    expect(entries[0]?.source).toBe("/:path*");

    const headers = new Map(
      (entries[0]?.headers ?? []).map((header) => [header.key, header.value]),
    );

    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    );
    // CSP is intentionally deferred until a nonce/hash setup is verified.
    expect(headers.has("Content-Security-Policy")).toBe(false);
  });

  it("inlines Tailwind CSS to avoid a render-blocking request", () => {
    expect(nextConfig.experimental?.inlineCss).toBe(true);
  });
});
