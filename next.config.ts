import type {NextConfig} from 'next';
import { BY_LINK, ON_HOLD, TOOL_STATE, TWO_VERSIONS, WHERE_NOW } from './src/content/tool-state';

const freeTools = [...Object.keys(TOOL_STATE).filter((tool) => !ON_HOLD.some((held) => held === tool)), 'questions'];

// The free tools may only talk to this website. They send a name and email, a finished result only to email it back to that person,
// a web address to check, and answers to the seven questions only when that person presses send.
const freeToolHeaders = [
  { key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
];

// One Ayah a Day, the free Ramadan app at /ramadan (public/ramadan). It keeps what people write on their own phone and sends nothing.
// The last header lets its offline copy cover /ramadan itself, and nothing else on this website.
const ramadanHeaders = [
  { source: '/ramadan/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'no-referrer' }] },
  { source: '/ramadan/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: '/ramadan' }] },
];

const nextConfig: NextConfig = {
  // Sends each page's title and its "keep out of search engines" mark at the top of the page, for every visitor.
  // Without this, newer versions of Next.js send them later on the private client pages.
  htmlLimitedBots: /.*/,
  // Makes the PDF of a signed agreement. It reads its fonts from disk, so they travel with the pages that need them.
  serverExternalPackages: ['pdfkit'],
  outputFileTracingIncludes: { '/api/**': ['./src/lib/leads/fonts/*.ttf'], '/papers/**': ['./src/lib/leads/fonts/*.ttf'] },
  /* config options here */
  // Free tools: separate pages, built from tools/free-tools.
  async rewrites() {
    return [
      // A private proposal for a client. Not in the menu or the sitemap.
      { source: '/peritus', destination: '/peritus/index.html' },
      { source: '/ramadan', destination: '/ramadan/index.html' },
      // The dental versions come first, because the general ones answer to every address below theirs.
      ...TWO_VERSIONS.flatMap((tool) => [`/${tool}/dental`, `/${tool}/dental/:path*`].map((source) => ({ source, destination: `/free-tools/${tool}-dental.html` }))),
      ...freeTools.flatMap((tool) => [
        { source: `/${tool}`, destination: `/free-tools/${tool}.html` },
        { source: `/${tool}/:path*`, destination: `/free-tools/${tool}.html` },
      ]),
    ];
  },
  async headers() {
    return [
      ...ramadanHeaders,
      // Only for people who have the link, so search engines leave it out.
      ...BY_LINK.map((tool) => ({ source: `/${tool}/:path*`, headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] })),
      ...freeTools.flatMap((tool) => [
        { source: `/${tool}`, headers: freeToolHeaders },
        { source: `/${tool}/:path*`, headers: freeToolHeaders },
      ]),
    ];
  },
  async redirects() {
    return [
      // Short addresses to say out loud. They all lead to the brand questions.
      ...['brand', 'build-a-brand', 'buildmybrand'].map((name) => ({ source: `/${name}`, destination: '/build-my-brand', permanent: false })),
      // Free tools on hold. Nothing is deleted: change their word in src/content/tool-state.ts to bring one back.
      ...ON_HOLD.flatMap((tool) => [`/${tool}`, `/${tool}/:path*`, `/free-tools/${tool}.html`].map((source) => ({ source, destination: WHERE_NOW(tool), permanent: false }))),
      // Addresses that are easy to say in a video.
      { source: '/plan', destination: '/shop', permanent: false },
      // Videos speak to every kind of owner, so this one opens the page with two doors.
      { source: '/check', destination: '/start', permanent: false },
      // The 2x Revenue Roadmap offer has closed.
      { source: '/2x-revenueroadmap', destination: '/pricing', permanent: false },
      // Page to Purpose has ended. Old links go to the Diary.
      { source: '/pagetopurpose', destination: '/diary', permanent: false },
      // The SME grant-readiness community was retired in the Dec 2026 rebrand.
      { source: '/SMEgrant-readinessbootcamp', destination: '/', permanent: true },
      { source: '/press-room', destination: '/about', permanent: false }, // "Coming soon" only
      // Old downloads, replaced by the free tools.
      ...['5-brutal-mistakes-killing-your-sales', 'why-your-offer-isnt-converting-what-to-do-about-it'].map((slug) => ({
        source: `/shop/${slug}`,
        destination: '/shop',
        permanent: false,
      })),
      // Series replaced by the AI series in the Diary.
      ...['strategies-from-the-companions', 'becoming-with-olaiya', 'ama-sessions'].map((page) => ({
        source: `/diary/${page}`,
        destination: '/diary',
        permanent: false,
      })),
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
        hostname: 'images.pexels.com',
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
