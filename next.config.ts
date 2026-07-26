import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Friendly route for the flagship demo. Redirect (not rewrite) so the
      // browser lands on the real static path and the demo's relative asset
      // references (pages/, data/, vendor/, _ds/) resolve correctly.
      {
        source: "/linear",
        destination: "/demos/linear/index.html",
        permanent: false,
      },
      {
        source: "/demos/linear",
        destination: "/demos/linear/index.html",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
