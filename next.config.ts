import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Linear Demo IS the site: it lives as static files under
  // public/demos/linear/ but is served from the bare origin.
  async rewrites() {
    return {
      // "/" resolves before the app router sees it, so the demo — not a
      // Next page — is the root. The URL stays "/".
      beforeFiles: [
        {
          source: "/",
          destination: "/demos/linear/index.html",
        },
      ],
      // The demo's HTML uses relative asset paths (pages/, data/, vendor/,
      // _ds/, styles-*.css, *.js). Served from "/", those resolve to
      // root-level URLs — after real files and app routes are checked,
      // anything unmatched maps into the demo directory.
      afterFiles: [
        {
          source: "/:path*",
          destination: "/demos/linear/:path*",
        },
      ],
      fallback: [],
    };
  },
  async redirects() {
    return [
      // Legacy entry points from the first cut keep working.
      {
        source: "/linear",
        destination: "/",
        permanent: false,
      },
      {
        source: "/demos/linear",
        destination: "/",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
