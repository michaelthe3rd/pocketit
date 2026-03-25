/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@pocketit/validators", "@pocketit/types"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.amazonaws.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
}

export default nextConfig
