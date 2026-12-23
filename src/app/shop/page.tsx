
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getAllProducts } from '@/lib/products';
import ShopPageClient from './ShopPageClient';
import { Metadata } from 'next';
import Image from 'next/image';
import placeholderData from '@/lib/placeholder-images.json';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Calculator, ClipboardCheck, Clock, MessageSquareText, PenLine, Route } from 'lucide-react';

const freeTools = [
    { href: '/offer', icon: PenLine, title: 'Offer Builder', text: 'Turn what you sell into a clear offer, with words you can send to customers today.', button: 'Build Your Offer Free' },
    { href: '/assessment', icon: ClipboardCheck, title: 'Business Check', text: 'Answer 24 simple questions to see where you may be losing customers, and what to fix first.', button: 'Check My Business Free' },
    { href: '/calculator', icon: Calculator, title: 'Follow-Up Calculator', text: 'Type in a few numbers and see what better follow-up could be worth each month.', button: 'Work Out My Numbers' },
    { href: '/checklist', icon: Clock, title: 'Time Back Checklist', text: 'Find which repeat job to hand over to a simple system first, and how much time you could get back.', button: 'Find a Job to Hand Over' },
    { href: '/prompts', icon: MessageSquareText, title: 'Ready-Made Prompts', text: 'Pick from 24 ready-made pieces of writing, add your own details, and copy.', button: 'Get the Free Prompts' },
    { href: '/diagnostic', icon: Route, title: '30-Day Growth Plan', text: 'Bring your customers, sales and time into one clear plan: what to do first, and how to tell if it worked.', button: 'Build My 30-Day Plan' },
];

// Pick up changes made in the admin within about five minutes, without republishing the site.
export const revalidate = 300;

export const metadata: Metadata = {
    title: 'Free Resources | Scale with Olaiya',
    description: 'Free tools and guides to grow your business with practical AI, from Ismail Olaiya.',
    keywords: ['AI business resources', 'free offer builder', 'sales guides', 'Ismail Olaiya'],
    openGraph: {
        title: 'Free Resources | Scale with Olaiya',
        description: 'Free tools and guides to grow your business with practical AI.',
        type: 'website',
        url: 'https://www.scalewitholaiya.com/shop',
    },
};

const ShopPage = async () => {
    const products = await getAllProducts();
    const heroImage = placeholderData.placeholderImages.find(p => p.id === 'shop-banner');

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow">
       <section className="relative h-[80vh] overflow-hidden bg-neutral-900">
          <div id="heroBackground" className="absolute inset-0 hero-parallax-bg animate-on-scroll image-reveal stagger-1">
            <Image 
                src="/An-abstract-representation-of-a-brain-neural-network.jpg" 
                alt="Abstract image of a neural network" 
                className="h-full w-full object-cover object-center" 
                fill 
                priority
            />
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/80 to-transparent"></div>
            <div id="heroGradient" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                            <div className="absolute inset-0 bg-[url(/images/grain.jpg)] opacity-[0.025] pointer-events-none"></div>

          </div>
          <div className="relative z-10 flex h-full max-w-7xl mr-auto ml-auto pr-6 pl-6 items-center">
            <div className="min-w-0 max-w-xl text-white hero-content">
              <p className="text-sm/6 uppercase tracking-widest opacity-80 animate-on-scroll text-reveal stagger-1">Learn AI · Implement AI · Grow with AI</p>
              <h1 className="mt-3 text-5xl md:text-6xl tracking-tight font-semibold animate-on-scroll text-reveal stagger-2">Free tools to grow with AI</h1>
              <p className="text-base/7 md:text-lg/8 opacity-90 mt-4 animate-on-scroll text-reveal stagger-3">
                Guides, tools and workshops to help you find where AI can grow your business.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button size="lg" asChild className="animate-on-scroll scale-in stagger-4">
                    <a href="/offer">Build Your Offer Free</a>
                </Button>
                <Button size="lg" variant="outline" asChild className="bg-transparent text-white border-white hover:bg-white hover:text-black animate-on-scroll slide-left stagger-5">
                    <Link href="#products">See All Resources</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section id="free-tools" className="py-20">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <header className="mx-auto mb-12 max-w-3xl text-center">
                    <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Free tools you can use now</h2>
                    <p className="mt-4 text-lg text-muted-foreground">No sign-up. Your answers stay on your device.</p>
                </header>
                <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {freeTools.map((tool) => (
                        <article key={tool.href} className="glass-card flex flex-col rounded-2xl border border-border p-6">
                            <tool.icon className="mb-4 h-10 w-10 text-primary" aria-hidden="true" />
                            <h3 className="text-xl font-semibold">{tool.title}</h3>
                            <p className="mb-6 mt-3 text-muted-foreground">{tool.text}</p>
                            <Button asChild className="mt-auto w-full"><a href={tool.href}>{tool.button}</a></Button>
                        </article>
                    ))}
                </div>
            </div>
        </section>

        <section id="products" className="py-20 bg-secondary/20">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                 {products.length > 0 ? (
                    <ShopPageClient products={products} />
                ) : (
                    <div className="text-center py-20">
                        <h2 className="text-2xl font-semibold">Coming Soon</h2>
                        <p className="mt-2 text-muted-foreground">New products will be added shortly. Join the waitlist to be notified!</p>
                    </div>
                )}
            </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ShopPage;
