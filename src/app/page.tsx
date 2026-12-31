
import React from 'react';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Footer from '@/components/Footer';
import Vision from '@/components/Vision';
import About from '@/components/About';
import Stats from '@/components/Stats';
import Process from '@/components/Process';
import Reviews from '@/components/Reviews';
import Offers from '@/components/Offers';
import Events from '@/components/Events';
import Blog from '@/components/Blog';
import AiNews from '@/components/AiNews';
import Faq from '@/components/Faq';
import Contact from '@/components/Contact';

const title = 'Stop Losing Braces, Aligner and Implant Enquiries | Scale with Olaiya';
const description = 'For owners of private dental practices in Dubai, the UAE and Saudi Arabia: a system that answers every braces, aligner and implant enquiry quickly, and follows up until they book or say no.';
const images = [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }];

// Only the homepage speaks to dental practice owners. Every other page keeps the title and description in layout.tsx.
export const metadata: Metadata = {
  title,
  description,
  keywords: ['dental enquiry follow-up', 'dental practice AI Dubai', 'AI for dental practices UAE', 'AI for dental clinics Saudi Arabia', 'braces enquiries', 'aligner enquiries', 'implant enquiries', 'Ismail Olaiya', 'Scale with Olaiya'],
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com', images },
  twitter: { card: 'summary_large_image', title, description, images: ['https://www.scalewitholaiya.com/share.png'] },
};

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen overflow-x-hidden">
      <Header />
      <main className="flex-grow">
        <Hero />
        <Vision />
        <About />
        <Stats />
        <Process />
        <Reviews />
        <Offers />
        <Events />
        <Blog />
        <AiNews />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
