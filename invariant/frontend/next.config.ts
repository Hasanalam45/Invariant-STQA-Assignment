import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // On Vercel (VERCEL=1) the site runs in "cloud" mode: its own API routes, fast-check only.
  env: { NEXT_PUBLIC_CLOUD: process.env.VERCEL || process.env.INVARIANT_CLOUD ? '1' : '' },
};

export default nextConfig;
