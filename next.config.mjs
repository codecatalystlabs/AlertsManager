/** @type {import('next').NextConfig} */
// /api/v1/* is proxied by app/api/v1/[...path]/route.ts (which forwards only an
// allowlist of headers); a rewrite here would shadow nothing but, if it ever
// fired, would forward the full browser header set and re-trigger 431 errors.
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Turbopack is the default bundler in Next 16. The dynamically-imported `xlsx`
  // library references Node built-ins (fs/path/crypto) that are never executed
  // in the browser; alias them to an empty module so the client bundle resolves.
  // (Replaces the old webpack `resolve.fallback: { fs: false, ... }`.)
  turbopack: {
    resolveAlias: {
      fs: { browser: "./lib/empty-module.ts" },
      path: { browser: "./lib/empty-module.ts" },
      crypto: { browser: "./lib/empty-module.ts" },
    },
  },
  // Turbopack's on-disk dev cache (.next/dev/cache/turbopack) is on by default in
  // Next 16 and grew to 11GB here; loading it exhausted RAM and froze the machine.
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
  // `next dev` blocks its dev resources (JS chunks, HMR) for any origin other
  // than localhost, so opening the dev server from another machine via the LAN
  // IP hangs at "Checking authentication…". Allow private-LAN hosts; the DHCP
  // address changes, hence the wildcard. Dev-only: `next start` ignores this.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
}

export default nextConfig
