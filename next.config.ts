import type { NextConfig } from "next";

// Images uploaded in the CMS are served from the R2 bucket's public URL.
const mediaUrl = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: mediaUrl ? [new URL(`${mediaUrl}/uploads/**`)] : [],
  },
  experimental: {
    // Uploads are sent through a Server Action; files are limited to 4 MB
    // (lib/cms/media-options.ts), plus room for the form encoding.
    serverActions: { bodySizeLimit: "5mb" },
    // Pages are static and refreshed when the CMS saves. By default the
    // browser reuses a visited or prefetched static page for 5 minutes, so an
    // open tab kept showing content from before a CMS edit for that long.
    staleTimes: { static: 30 },
  },
  async redirects() {
    return ["en", "ar"].map((lang) => ({
      source: `/${lang}/our-space`,
      destination: `/${lang}/gallery`,
      permanent: true,
    }));
  },
};

export default nextConfig;
