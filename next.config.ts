import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Разрешаем ngrok для HMR и кросс-доменных запросов в dev-режиме
  // @ts-ignore - allowedDevOrigins exists in Next.js 15+ but might not be in all type definitions
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.io"]
};

export default nextConfig;