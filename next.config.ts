import type {NextConfig} from 'next';

// The offer builder must never send a visitor's answers anywhere, so the browser is told to block it.
const offerHeaders = [
  { key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
];

const nextConfig: NextConfig = {
  /* config options here */
  // The offer builder is a separate page, built from tools/offer-builder.
  async rewrites() {
    return [
      { source: '/offer', destination: '/offer-builder/index.html' },
      { source: '/offer/:path*', destination: '/offer-builder/index.html' },
    ];
  },
  async headers() {
    return [
      { source: '/offer', headers: offerHeaders },
      { source: '/offer/:path*', headers: offerHeaders },
    ];
  },
  async redirects() {
    return [
      // The 2x Revenue Roadmap offer has closed.
      { source: '/2x-revenueroadmap', destination: '/pricing', permanent: false },
      // The SME grant-readiness community was retired in the Dec 2026 rebrand.
      { source: '/SMEgrant-readinessbootcamp', destination: '/', permanent: true },
      { source: '/press-room', destination: '/about', permanent: false }, // "Coming soon" only
      // These pages only say "Coming soon". Remove a line here once its page has content.
      ...['podcast', 'interviews', 'news', 'underdogs', 'gallery', 'resource-library'].map((page) => ({
        source: `/diary/${page}`,
        destination: '/diary',
        permanent: false,
      })),
    ];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ibb.co',
      }
    ],
  },
  experimental: {
  },
};

export default nextConfig;
