import type { NextConfig } from "next";

// GITHUB_PAGES=true is set by .github/workflows/deploy.yml: the site is exported as static
// files and served from https://luckygod555.github.io/brindle-shop-admin/
const pages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  ...(pages && {
    output: "export",
    basePath: "/brindle-shop-admin",
    trailingSlash: true,
  }),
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
