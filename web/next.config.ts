import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Local testing as a second "device": http://127.0.0.1:3000 keeps its own cookies apart from localhost.
  allowedDevOrigins: ["127.0.0.1"],
  // The service worker must never be served stale, or reminder fixes wouldn't reach installed phones.
  async headers() {
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] }];
  },
};

export default nextConfig;
