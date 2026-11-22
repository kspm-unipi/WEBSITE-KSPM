/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    qualities: [75, 100],
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  // Pastikan isi Markdown artikel ikut terbawa saat build/deploy Netlify.
  outputFileTracingIncludes: {
    "/artikel/[slug]": ["./CONTENT/03-ARTICLES/posts/**/*.md"],
  },
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      {
        key: "Content-Security-Policy",
        value: [
          "default-src 'self'",
          "base-uri 'self'",
          "object-src 'none'",
          "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https://res.cloudinary.com",
          "media-src 'self' https://res.cloudinary.com",
          "font-src 'self' data:",
          "connect-src 'self' https://res.cloudinary.com",
          "frame-src 'self' https://maps.google.com https://www.google.com",
          "frame-ancestors 'self'",
          "form-action 'self'",
        ].join("; "),
      },
    ];

    if (process.env.NODE_ENV === "production") {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      });
    }

    const iconCacheHeaders = [
      { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
    ];

    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      { source: "/favicon.ico", headers: iconCacheHeaders },
      { source: "/favicon-16x16.png", headers: iconCacheHeaders },
      { source: "/favicon-32x32.png", headers: iconCacheHeaders },
      { source: "/apple-touch-icon.png", headers: iconCacheHeaders },
      { source: "/icons/:path*", headers: iconCacheHeaders },
    ];
  },
};

export default nextConfig;

