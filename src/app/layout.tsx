import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Scale with Olaiya | Pro-Islamic Business & Growth Strategist',
  description: 'As a leading business strategist for Muslims, Ismail A. Olaiya (Abu Sufyaan) offers expert consulting to help Muslim entrepreneurs achieve sustainable growth without compromising their Deen. Partner with a trusted growth consultant and brand strategist.',
  keywords: ['business strategist', 'business consultant', 'growth strategist', 'business strategist for Muslims', 'business consultant for Muslims', 'growth strategist for Muslims', 'business developer', 'business developer for Muslims', 'brand strategist', 'brand strategist for Muslims', 'Ismail Adekunle-Olaiya', 'Abu Sufyaan', 'Islamic business'],
  authors: [{ name: 'Ismail Adekunle-Olaiya' }],
  creator: 'Ismail Adekunle-Olaiya',
  publisher: 'Ismail Adekunle-Olaiya',
  icons: {
    icon: '/icon.jpg',
  },
  openGraph: {
      title: 'Scale with Olaiya | Pro-Islamic Business & Growth Strategist',
      description: 'Partner with a leading business and brand strategist for Muslims to build a thriving, Deen-aligned enterprise. Get expert growth consulting and strategy.',
      type: 'website',
      url: 'https://www.scalewitholaiya.com',
      images: [
        {
          url: 'https://www.scalewitholaiya.com/images/olaiya-profile.jpg',
        },
      ],
  },
  twitter: {
      card: 'summary_large_image',
      title: 'Scale with Olaiya | Pro-Islamic Business & Growth Strategist',
      description: 'Partner with a leading business and brand strategist for Muslims to build a thriving, Deen-aligned enterprise. Get expert growth consulting and strategy.',
      images: ['https://www.scalewitholaiya.com/twitter-image.jpg'],
  },
  verification: {
    google: 'ANdRyz9MDSCCj82hKy5TO3KRcRakNIxH4wEImuuEFEs',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Ismail Adekunle-Olaiya",
    "alternateName": "Abu Sufyaan",
    "url": "https://www.scalewitholaiya.com",
    "jobTitle": "Business Strategist and Growth Consultant for Muslims",
    "knowsAbout": ["Business Strategy", "Growth Hacking", "Brand Strategy", "Islamic Business Ethics", "Entrepreneurship"],
    "alumniOf": "Obafemi Awolowo University",
    "nationality": "Nigerian"
  };

  const localBusinessSchema = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": "Scale with Olaiya Business & Growth Strategy",
      "image": "/icon.jpg",
      "url": "https://www.scalewitholaiya.com",
      "telephone": "+2349073999745",
      "email": "info@scalewitholaiya.com",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Lagos",
        "addressLocality": "Lagos",
        "addressCountry": "NG"
      },
      "description": "A Pro-Islamic business strategist and growth expert dedicated to unlocking the potential of Muslims. As a professional business developer and brand strategist, he empowers organizations through clarity, structure, and long-term thinking.",
      "founder": {
          "@type": "Person",
          "name": "Ismail Adekunle-Olaiya"
      },
      "servesCuisine": [],
      "priceRange": "$$$",
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday"
          ],
          "opens": "09:00",
          "closes": "18:00"
        },
        {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": "Friday",
            "opens": "09:00",
            "closes": "11:00"
        }
      ]
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
        />
      </head>
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
