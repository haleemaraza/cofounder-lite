/** @type {import('next').NextConfig} */
const nextConfig = {
  // Send /api/py/... to the Python agent: on your laptop it runs on port 8000, on Vercel it is api/index.py
  async rewrites() {
    return [
      {
        source: "/api/py/:path*",
        destination: process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000/api/py/:path*" : "/api/",
      },
    ];
  },
  // Added by the Next.js security upgrade (16.4.3 -> 16.5.3).
  experimental: { agentUpgrade: "security" },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
