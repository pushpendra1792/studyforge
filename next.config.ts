import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
};

export default nextConfig;
