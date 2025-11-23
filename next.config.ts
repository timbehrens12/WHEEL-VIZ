import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide Next.js dev indicators (the "N" button)
  devIndicators: {
    appIsrStatus: false, // Hides the static/dynamic indicator
    buildActivity: false, // Hides the build activity indicator
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.customoffsets.com',
      },
      {
        protocol: 'https',
        hostname: 'wsrv.nl',
      },
      {
        protocol: 'https',
        hostname: 'm.media-amazon.com',
      },
      {
        protocol: 'https',
        hostname: 'i.imgur.com',
      },
    ],
  },
};

export default nextConfig;
