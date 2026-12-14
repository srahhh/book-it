import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Local testing as a second "device": http://127.0.0.1:3000 keeps its own cookies apart from localhost.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
