import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "mammoth", "xlsx"],
  outputFileTracingExcludes: {
    "/*": ["./knowledge-base/internal/**/*"],
  },
};

export default nextConfig;
