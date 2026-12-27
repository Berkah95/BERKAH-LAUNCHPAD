import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => [
    {
      source: '/launchpad/portfolio',
      destination: '/portfolio',
      permanent: false,
    },
    {
      source: '/launchpad/onchain',
      destination: '/onchain',
      permanent: false,
    },
    {
      source: '/launchpad/tokens',
      destination: '/tokens',
      permanent: false,
    },
    {
      source: '/token',
      destination: '/onchain',
      permanent: false,
    },
  ],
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
