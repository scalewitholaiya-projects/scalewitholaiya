import { Check } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ToolPreview from '@/components/ToolPreview';
import ToolsCarousel from '@/components/ToolsCarousel';
import { Button } from '@/components/ui/button';
import { TOOL_WORDS } from '@/content/calendar';
import { toolsFrom } from '@/content/free-tools';
import { getAllProducts } from '@/lib/products';
import { thisWeeksTool } from '@/lib/this-week';
import ShopPageClient from './ShopPageClient';
import { Metadata } from 'next';

// Pick up changes made in the admin within about five minutes, without republishing the site.
export const revalidate = 300;

export const metadata: Metadata = {
    title: 'Free Resources | Scale with Olaiya',
    description: 'Seven free tools to grow your business with practical AI, from Ismail Olaiya.',
    keywords: ['AI business resources', 'free offer builder', 'free business tools', 'Ismail Olaiya'],
    openGraph: {
        title: 'Free Resources | Scale with Olaiya',
        description: 'Seven free tools to grow your business with practical AI.',
        type: 'website',
        url: 'https://www.scalewitholaiya.com/shop',
    },
};

const ShopPage = async () => {
  const [products, week] = await Promise.all([getAllProducts(), thisWeeksTool()]);
  // The tool his videos and posts are about this week comes first. Without one, it's the Offer Builder.
  const [main, ...otherTools] = toolsFrom(week);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow">
        <section className="dark overflow-hidden bg-[#0F1B2D] text-white">
          <div className="container mx-auto grid items-center gap-10 px-6 pb-14 pt-28 md:pb-20 lg:min-h-[44rem] lg:grid-cols-2 lg:gap-8">
            <div className="min-w-0">
              <p className="text-sm/6 text-[#B9C4D0]">Practical AI. Principled growth.</p>
              <h1 className="mt-3 text-balance text-5xl font-semibold tracking-tight md:text-6xl">Free tools to grow with AI</h1>
              <p className="mt-4 max-w-xl text-lg text-[#B9C4D0]">Seven simple tools to help you find where AI can grow your business. {week && week !== 'offer' ? `This week, start with the ${main.title}.` : 'Start with your offer.'}</p>
              <div className="mt-8">
                <Button asChild size="lg" className="tools-main-button h-16 px-8 text-lg font-semibold sm:px-10 sm:text-xl"><a href={`/${main.id}`}>{main.button}</a></Button>
                <p className="mt-4 text-sm text-[#B9C4D0]">Free to use. Just tell us your name and email to start.</p>
              </div>
            </div>
            <div className="min-w-0"><ToolsCarousel first={main.id} /></div>
          </div>
        </section>

        <section id="free-tools" className="scroll-mt-16 py-16 md:py-24">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <article className="relative grid gap-8 rounded-3xl border-2 border-[#C9A227] bg-card p-5 shadow-2xl sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
              <p className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#C9A227] px-5 py-1.5 text-sm font-semibold text-[#0F1B2D]">{week ? 'Start here: this week’s tool' : 'Start here: our main tool'}</p>
              <div className="flex flex-col justify-center pt-4 lg:pt-0">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#C9A227] text-[#0F1B2D]"><main.icon className="h-7 w-7" aria-hidden="true" /></span>
                <h2 className="mt-5 text-4xl font-semibold tracking-tight md:text-5xl">{main.title}</h2>
                <p className="mt-4 text-lg text-muted-foreground">{main.text}</p>
                <ul className="mt-6 space-y-3">
                  {TOOL_WORDS[main.id].gives.map((item) => <li key={item} className="flex items-start gap-3"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />{item}</li>)}
                </ul>
                <Button asChild size="lg" className="mt-8 h-16 w-full text-lg font-semibold sm:w-fit sm:px-10"><a href={`/${main.id}`}>{main.button}</a></Button>
              </div>
              <ToolPreview tool={main.id} large />
            </article>

            <header className="mx-auto mb-12 mt-20 max-w-3xl text-center md:mt-28">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Six more free tools you can use now</h2>
              <p className="mt-4 text-lg text-muted-foreground">Try the small samples, then open the full tool. Your name and email unlock all seven.</p>
            </header>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-6">
              {otherTools.map((tool, i) => (
                <article key={tool.id} className={`glow flex flex-col overflow-hidden rounded-2xl border border-border bg-card lg:col-span-2`}>
                  <ToolPreview tool={tool.id} />
                  <div className="flex flex-grow flex-col p-6">
                    <h3 className="flex items-center gap-3 text-2xl font-semibold"><tool.icon className="h-6 w-6 flex-shrink-0 text-primary" aria-hidden="true" />{tool.title}</h3>
                    <p className="mb-6 mt-3 text-muted-foreground">{tool.text}</p>
                    <Button asChild variant="outline" className="mt-auto w-full"><a href={`/${tool.id}`}>{tool.button}</a></Button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Only appears if a new product is added in the admin. */}
        {products.length > 0 && (
          <section id="products" className="bg-secondary/20 py-20"><div className="container mx-auto px-4 sm:px-6 lg:px-8"><ShopPageClient products={products} /></div></section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ShopPage;
