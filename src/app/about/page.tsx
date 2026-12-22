
import { User } from 'lucide-react';
import Image from 'next/image';
import placeholderData from '@/lib/placeholder-images.json';
import FunFacts from '@/components/FunFacts';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'About Ismail Olaiya | AI Business Growth Strategist & Educator',
    description: 'Ismail Olaiya helps service businesses use AI to attract more customers, follow up faster and close more sales, guided by principles of trust, truthfulness, fairness and excellence.',
    keywords: ['about Ismail Olaiya', 'Ismail Adekunle-Olaiya', 'AI business growth strategist', 'AI consultant Nigeria', 'AI sales automation', 'Scale with Olaiya'],
};


const aboutImage = placeholderData.placeholderImages.find(p => p.id === 'ismail-about');
const bannerImage = placeholderData.placeholderImages.find(p => p.id === 'about-banner');

const brandLogos = [
  { name: 'Peritus Engineering', logo: '/images/Peritus-Engineering-logo.png' },
  { name: 'Pilgrim Prive', logo: '/images/pilgrimprive.svg' },
  { name: 'EasyReside LTD', logo: '/images/EasyReside-Logo.png' },
  { name: 'ResearchGains', logo: '/images/researchgains.jpg' },
  { name: 'Haamz Variety Store', logo: '/images/Haamzvarietystore.png' },
  { name: 'Sccentaura', logo: '/images/sccentaura.png' },
  { name: 'Brime Drinks', logo: '/images/brimedrinks.png' },
  { name: 'The Muslim Linguist', logo: '/images/themuslimlinguist.png' },
  { name: 'Therehla', logo: '/images/therehla.jpg' },
  { name: 'Tides & Design', logo: '/images/tides&design.jpg' },
];

const AboutPage = () => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow pt-16">
        <section className="relative h-[80vh] overflow-hidden bg-neutral-900">
          {bannerImage && (
            <div className="fixed top-0 left-0 h-screen w-screen -z-10">
                <Image 
                    src={bannerImage.imageUrl} 
                    alt={bannerImage.description}
                    className="h-full w-full object-cover object-center" 
                    fill 
                    priority
                    data-ai-hint={bannerImage.imageHint}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                <div className="absolute inset-0 bg-[url(/images/grain.png)] opacity-[0.05] pointer-events-none"></div>
            </div>
          )}
          <div className="relative z-10 flex h-full max-w-7xl mr-auto ml-auto pr-6 pl-6 items-center">
            <div className="max-w-xl text-white">
              <p className="text-sm/6 uppercase tracking-widest opacity-80 anim d-1">Strategist. Educator. Builder.</p>
              <h1 className="mt-3 text-5xl md:text-6xl tracking-tight font-semibold anim d-2">About Me</h1>
              <p className="text-base/7 md:text-lg/8 opacity-90 mt-4 anim d-3">
                I make AI practical and profitable for businesses, and I run my business on principle.
              </p>
              <div className="mt-8 flex items-center gap-3 anim d-4">
                  <Button size="lg" asChild>
                      <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer">Book a Session</a>
                  </Button>
                  <Button size="lg" variant="outline" className="bg-transparent text-white border-white hover:bg-white hover:text-black">
                      <Link href="#about-full">Learn More</Link>
                  </Button>
              </div>
            </div>
          </div>
        </section>

        <section id="about-full" className="relative bg-background/50 border-t border-b border-white/10 pt-24 pb-24">
          <div className="container mx-auto px-6">
            <div className="max-w-7xl mx-auto">
              <article className="grid lg:grid-cols-2 gap-16 items-start mb-24">
                <div className="anim d-1">
                  <div className="relative">
                    <div className="relative overflow-hidden h-96 md:h-[500px] ring-1 ring-white/10">
                      {aboutImage && <Image
                        src={aboutImage.imageUrl}
                        alt="Ismail Olaiya, AI business growth strategist and educator"
                        fill
                        className="absolute inset-0 w-full h-full object-cover object-center"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />}
                      <div className="absolute inset-0 bg-gradient-to-t from-background/30 to-transparent"></div>
                    </div>
                    <div className="absolute -bottom-6 -right-6 glass-card p-4 shadow-2xl">
                      <div className="text-center">
                        <div className="text-2xl font-semibold text-foreground mb-1">5+</div>
                        <div className="text-xs text-muted-foreground">Years Experience</div>
                      </div>
                    </div>
                    <div className="absolute -top-6 -left-6 glass-card p-4 shadow-2xl">
                      <div className="text-center">
                        <div className="text-2xl font-semibold text-foreground mb-1">50+</div>
                        <div className="text-xs text-muted-foreground">Brands Guided</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="anim d-2 lg:pl-8">
                  <span className="inline-flex items-center gap-2 px-4 py-1 bg-primary/10 ring-1 ring-inset ring-primary/20 rounded-full text-sm mb-6 font-medium text-primary">
                    <User size={16} />
                    About Your Growth Strategist
                  </span>
                  <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4 text-foreground" style={{ letterSpacing: '-0.03em' }}>
                    Meet Ismail Adekunle-Olaiya
                  </h2>
                   <h3 className="text-xl md:text-2xl font-medium tracking-tight mb-8 text-muted-foreground">
                    AI Business Growth Strategist &amp; Educator
                  </h3>
                  <div className="space-y-6 text-muted-foreground leading-relaxed mb-10">
                     <h4>From strategy to AI systems</h4>
                     <p>
                        For over five years I’ve helped businesses get clear on their offer, find the right customers and turn interest into sales. I’ve worked with more than 50 brands across real estate, engineering, food, retail and professional services.
                    </p>
                    <p>
                      The same problem kept coming up. Businesses weren’t short of interest; they were losing it through slow replies, forgotten follow-ups and manual work. AI can fix most of that today, but owners are either overwhelmed by tools or burned by people selling hype.
                    </p>
                    <h4>What I do now</h4>
                    <p>
                      So I do two things. I teach business owners how AI can help them, through street interviews, tutorials and workshops. And for businesses that want it done, my team designs, builds and runs the AI systems for them.
                    </p>
                    <p>
                        Ismail holds a Diploma in Public Administration and a BA in English & Literary Studies from Obafemi Awolowo University. He is also an exceptional trainer in psychological behavioral analysis, skills he leverages as a top-tier business consultant.
                    </p>
                    <h4>More than a strategist</h4>
                    <p>
                        Beyond strategy, he co-founded The Agrivantage Afrika, an initiative reorienting Africans on the power of agriculture in reclaiming economic independence. He also leads an advisory body for Muslim undergraduates, empowering them to monetize their expertise before graduation. This mentorship is a core part of his identity as a business strategist for the next generation.
                    </p>
                    <p>
                      I’m a practising Muslim, and Islam is the code I run my business by: be trustworthy, tell the truth, deal fairly and do excellent work. I serve businesses of every background, I won’t take on work that conflicts with those principles, and I’ll always tell you honestly what AI can and can’t do for you. Ready to grow? <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Contact your business strategist today</a>.
                    </p>
                  </div>
                </div>
              </article>

              <div className="mt-16 border-t border-border pt-12">
                <h3 className="text-center text-sm uppercase tracking-[0.2em] text-muted-foreground anim-fade d-0">Brands I’ve Worked With</h3>
                <div
                  className="relative mt-8 w-full overflow-hidden"
                  style={{
                    maskImage: 'linear-gradient(to right, transparent, black 20%, black 80%, transparent)',
                    WebkitMaskImage: 'linear-gradient(to right, transparent, black 20%, black 80%, transparent)',
                  }}
                >
                  <div className="flex w-max animate-marquee">
                    {[...brandLogos, ...brandLogos].map((brand, index) => (
                        <div key={index} className="flex-shrink-0 px-12 h-16 flex items-center">
                            <Image src={brand.logo} alt={brand.name} width={140} height={50} className="object-contain max-h-full" />
                        </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <FunFacts />
      </main>
      <Footer />
    </div>
  );
};

export default AboutPage;
