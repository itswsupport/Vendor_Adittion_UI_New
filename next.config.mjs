import withBundleAnalyzer from "@next/bundle-analyzer";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Base path prefix for all routes (e.g., /vas/Login, /vas/User)
  basePath: "/vas",

  // Enable standalone output for Docker
  output: "standalone",

  // Keep trailing slashes to prevent redirect loops with nginx
  trailingSlash: true,

  compress: true,
  reactStrictMode: true,

  // Disable ESLint during production builds
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Opening the bare host (http://localhost:3000/) would 404 because every page lives
  // under /vas — send it to the app instead.
  async redirects() {
    return [{ source: "/", destination: "/vas/", basePath: false, permanent: false }];
  },

  // API rewrites to proxy requests to the Vendor Addition (VAS) backend.
  // Browser calls /vas/api/<endpoint>  ->  <BACKEND_URL>/vendor/<endpoint>
  // Default: the new Java 21 backend (Vendor_add_new) on port 8094.
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL || "http://localhost:8094";
    return {
      beforeFiles: [
        {
          source: "/vas/api/:path*",
          destination: `${backendUrl}/vendor/:path*`,
          basePath: false,
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
})(nextConfig);
