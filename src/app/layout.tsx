import type { Metadata } from 'next';
import './globals.css';
import { FoundBy } from '@/components/FoundBy';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Scale with Olaiya | AI Growth Systems for Businesses',
  description: 'AI lead generation, sales follow-up and automation for small and medium businesses, built on principles of trust and excellence. Practical AI. Principled growth.',
  keywords: ['AI growth strategist', 'AI business consultant', 'AI lead generation', 'AI sales automation', 'business automation', 'AI for small businesses', 'AI WhatsApp assistant', 'CRM implementation', 'business strategist', 'Ismail Olaiya', 'Ismail Adekunle-Olaiya', 'Scale with Olaiya'],
  authors: [{ name: 'Ismail Adekunle-Olaiya' }],
  creator: 'Ismail Adekunle-Olaiya',
  publisher: 'Ismail Adekunle-Olaiya',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: '48x48' }, { url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
      title: 'Scale with Olaiya | Practical AI. Principled growth.',
      description: 'AI growth systems that help small and medium businesses attract more customers, answer every enquiry and close more sales.',
      type: 'website',
      url: 'https://www.scalewitholaiya.com',
      images: [
        {
          url: 'https://www.scalewitholaiya.com/share.png',
          width: 1200,
          height: 630,
          alt: 'Scale with Olaiya. Practical AI. Principled growth.',
        },
      ],
  },
  twitter: {
      card: 'summary_large_image',
      title: 'Scale with Olaiya | Practical AI. Principled growth.',
      description: 'AI growth systems that help small and medium businesses attract more customers, answer every enquiry and close more sales.',
      images: ['https://www.scalewitholaiya.com/share.png'],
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
    "jobTitle": "AI Business Growth Strategist & Educator",
    "knowsAbout": ["Business Strategy", "AI Automation", "AI Sales Systems", "Lead Generation", "Business Ethics", "Entrepreneurship"],
    "alumniOf": "Obafemi Awolowo University",
    "nationality": "Nigerian"
  };

  const localBusinessSchema = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": "Scale with Olaiya",
      "image": "https://www.scalewitholaiya.com/share.png",
      "url": "https://www.scalewitholaiya.com",
      "telephone": "+2348100985574",
      "email": "info@scalewitholaiya.com",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Lagos",
        "addressLocality": "Lagos",
        "addressCountry": "NG"
      },
      "description": "Scale with Olaiya helps small and medium businesses use AI to attract more customers, follow up faster, close more sales and cut repetitive work, guided by principles of trust, truthfulness, fairness and excellence.",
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
        <FoundBy />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
