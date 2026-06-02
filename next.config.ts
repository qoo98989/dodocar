import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 允許區網設備（手機）連線到 dev server
  allowedDevOrigins: ['192.168.0.137', '*.local'],
};

export default nextConfig;
