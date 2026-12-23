import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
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
