
'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Award, BookOpen, Check, Cpu, ImageIcon, Library, MessageSquare, Mic, Newspaper, Play, Rocket, Star, Users, Briefcase, GraduationCap, BookHeart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import placeholderData from '@/lib/placeholder-images.json';
import { cn } from '@/lib/utils';
import { ArrowRight } from 'lucide-react';


const featureSlides = [
    {
        key: 'strategies',
        href: '/diary/strategies-from-the-companions',
        bullet: 'Strategies from the Hearts of the Companions',
        icon: BookOpen,
        pillText: 'Learn from',
        tailText: 'the best generation',
        body: 'A deep dive into the strategic brilliance of the Sahabah. We extract timeless principles from their practices for you to apply today.',
    },
    {
        key: 'becoming',
        href: '/diary/becoming-with-olaiya',
        bullet: 'Becoming with Olaiya',
        icon: Users,
        pillText: 'Uncover',
        tailText: 'the real stories',
        body: 'Honest conversations with entrepreneurs, founders and CEOs about their struggles, sacrifices and wins.',
    },
    {
        key: 'ama',
        href: '/diary/ama-sessions',
        bullet: 'AMA Sessions with Olaiya',
        icon: MessageSquare,
        pillText: 'Get',
        tailText: 'your questions answered',
        body: 'Live Q&A sessions where I answer your questions on AI, sales, business strategy and growing on principle.',
    },
];

const diarySections = [
  { href: '/diary/strategies-from-the-companions', label: 'Strategies from the Hearts of the Companions', description: 'Timeless principles from the Sahabah.', imageId: 'diary-podcast', icon: BookOpen },
  { href: '/diary/becoming-with-olaiya', label: 'Becoming with Olaiya', description: 'In-depth conversations with leaders.', imageId: 'diary-interviews', icon: Users },
  { href: '/diary/ama-sessions', label: 'AMA Sessions', description: 'Live Q&A with Olaiya.', imageId: 'diary-news', icon: MessageSquare },
  { href: '/diary/reviews', label: 'Reviews', description: 'Real stories and results from clients.', imageId: 'diary-reviews', icon: Award },
  { href: '/pagetopurpose', label: 'Page to Purpose™', description: 'Join the book review club for growth.', imageId: 'resource-library-banner', icon: BookHeart },
];


const DiaryPage = () => {
    const [activeSlide, setActiveSlide] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % featureSlides.length);
        }, 4500);
        return () => clearInterval(timer);
    }, []);

    const handleBulletClick = (index: number) => {
        setActiveSlide(index);
    };

    const currentSlide = featureSlides[activeSlide];

    const currentAccent = {
        pill: 'ring-primary/60 bg-primary/10 text-primary',
        iconBox: 'bg-primary/10 text-primary',
        bar: 'bg-primary',
    };
    const heroImage = placeholderData.placeholderImages.find(p => p.id === 'diary-banner');


  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow">
        <div className="relative z-10">
          <div className="md:px-8 lg:px-12 md:py-24 mt-16 mb-16 pt-16 pr-6 pb-16 pl-6 items-center justify-center">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20 items-center">
                <div className="order-2 lg:order-1">
                  <div className="p-8 lg:p-10 shadow-xl border rounded-3xl backdrop-blur-sm border-border bg-gradient-to-br from-[#0E7C66]/15 to-[#C9A227]/5 hover:border-primary/40 transition-all duration-300">
                    <div className="flex items-center gap-3 mb-8">
                       <div className="flex items-center gap-0.5">
                           {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 stroke-[1.5] text-amber-500 fill-amber-500" />)}
                       </div>
                       <span className="text-xs font-medium text-muted-foreground">Trusted by business owners</span>
                    </div>
                     <h1 className="text-4xl sm:text-5xl lg:text-6xl leading-[1.1] mb-8 text-foreground font-light tracking-tighter">
                        Diary of a Principled Strategist
                     </h1>
                    <p className="text-lg leading-relaxed mb-12 text-muted-foreground">
                        Stories, lessons and conversations from my work helping businesses grow with practical AI.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 mb-16">
                      <Button asChild size="lg">
                        <Link href="#explore">
                            <Play className="w-4 h-4 stroke-[1.5] mr-2" />
                            Explore Content
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="lg">
                        <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer">
                            <MessageSquare className="w-4 h-4 stroke-[1.5] mr-2" />
                            Book a Session
                        </a>
                      </Button>
                    </div>
                     <div className="grid grid-cols-3 gap-8">
                        <div className="text-center">
                            <div className="w-12 h-12 flex border rounded-2xl mr-auto mb-3 ml-auto items-center justify-center border-primary/20 bg-primary/10">
                                <BookOpen className="w-5 h-5 text-primary" />
                            </div>
                            <div className="text-xs font-medium text-muted-foreground">Series</div>
                        </div>
                        <div className="text-center">
                            <div className="w-12 h-12 flex border rounded-2xl mr-auto mb-3 ml-auto items-center justify-center border-primary/20 bg-primary/10">
                               <MessageSquare className="w-5 h-5 text-primary" />
                            </div>
                            <div className="text-xs font-medium text-muted-foreground">Live Q&amp;A</div>
                        </div>
                        <div className="text-center">
                           <div className="w-12 h-12 flex border rounded-2xl mr-auto mb-3 ml-auto items-center justify-center border-primary/20 bg-primary/10">
                               <Award className="w-5 h-5 text-primary" />
                           </div>
                           <div className="text-xs font-medium text-muted-foreground">Client Reviews</div>
                        </div>
                    </div>
                  </div>
                </div>
                 <div className="relative order-1 lg:order-2 group">
                    <div className="overflow-hidden border rounded-3xl shadow-2xl backdrop-blur-sm border-border bg-gradient-to-br from-[#0E7C66]/15 to-[#C9A227]/5 hover:border-primary/40 transition-all duration-300">
                        <div className="absolute top-8 left-8 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium border z-10 backdrop-blur-sm border-white/20 bg-[#0F1B2D]/80 text-white">
                            <div className="w-2 h-2 rounded-full bg-[#C9A227]"></div>
                            <span>New series coming soon</span>
                        </div>
                         <div className="h-[500px] lg:h-[650px] bg-gradient-to-br from-[#0E7C66]/20 to-[#0F1B2D]/20 relative overflow-hidden">
                            {heroImage && <Image src={heroImage.imageUrl} alt={heroImage.description} fill className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-30" />}
                        </div>
                    </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section id="explore" className="max-w-7xl md:px-8 md:py-24 mr-auto ml-auto pt-16 pr-6 pb-16 pl-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                <div>
                    <h2 className="text-3xl sm:text-4xl lg:text-5xl text-foreground font-light tracking-tighter">
                       A Strategist's Playbook for Growing Businesses
                    </h2>
                     <div id="bulletList" className="mt-10 space-y-5">
                       {featureSlides.map((slide, index) => (
                         <button key={slide.key} type="button" data-index={index} onClick={() => handleBulletClick(index)} className="group w-full flex items-center gap-3 sm:gap-4">
                           <span className={cn("h-6 w-1 rounded-full transition-colors", activeSlide === index ? currentAccent.bar : 'bg-border')}></span>
                           <span className={cn("text-sm sm:text-base font-medium", activeSlide === index ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground')}>{slide.bullet}</span>
                         </button>
                       ))}
                     </div>
                </div>
                <div className="relative">
                    <div className="relative rounded-2xl border border-border bg-card shadow-xl backdrop-blur-md overflow-hidden">
                        <div className="h-12 flex items-center gap-2 px-4 border-b border-border text-muted-foreground text-sm">
                           <BookOpen className="w-4 h-4" />
                           <span className="truncate">Scale with Olaiya</span>
                           <span className="opacity-50">›</span>
                           <span className="truncate text-foreground">Diary</span>
                        </div>
                         <div className="relative px-6 md:px-8 py-8 md:py-10">
                            <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-5", currentAccent.iconBox)}>
                                <currentSlide.icon className="w-6 h-6" />
                            </div>
                            <div className="relative">
                                <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground flex flex-wrap items-center gap-3">
                                    <span className={cn("inline-flex items-center rounded-md px-2.5 py-1.5 ring-1 text-base sm:text-lg", currentAccent.pill)}>{currentSlide.pillText}</span>
                                    <span className="font-light tracking-tighter">{currentSlide.tailText}</span>
                                </h3>
                            </div>
                            <p className="mt-5 text-muted-foreground leading-relaxed max-w-prose text-[17px] sm:text-lg">{currentSlide.body}</p>
                             <Link href={currentSlide.href} className="mt-8 inline-flex items-center font-medium text-primary hover:underline">
                                            About this series <ArrowRight className="ml-2 h-4 w-4" />
                                        </Link>
                         </div>
                    </div>
                </div>
            </div>
        </section>

        <section id="diary-grid" className="py-20 bg-background">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                 <header className="mx-auto max-w-3xl text-center mb-16">
                    <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground anim d-1">A Peek Into The Diary</h2>
                    <p className="mt-6 text-lg text-muted-foreground leading-relaxed anim d-2">
                        Client reviews, a book club, and three series I’m preparing. It’s a window into my work as an AI business growth strategist who runs on principle.
                    </p>
                </header>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {diarySections.map((section, index) => {
                    const sectionImage = placeholderData.placeholderImages.find(p => p.id === section.imageId);
                    return (
                       <Link href={section.href} key={index} className={`group relative aspect-square block overflow-hidden rounded-2xl anim d-${index + 2}`}>
                           {sectionImage && (
                                <Image
                                    src={sectionImage.imageUrl}
                                    alt={section.label}
                                    fill
                                    className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-110"
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    data-ai-hint={sectionImage.imageHint}
                                />
                           )}
                           <div className="absolute inset-0 bg-black/60 bg-gradient-to-t from-black/80 via-black/40 to-transparent transition-colors duration-300 group-hover:bg-black/40" />
                           <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
                                <div className="p-4 bg-white/10 rounded-full mb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform group-hover:scale-100 scale-90">
                                    <section.icon className="w-8 h-8" />
                                </div>
                                <h3 className="text-3xl font-semibold tracking-tight">{section.label}</h3>
                                <p className="mt-2 text-white/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">{section.description}</p>
                           </div>
                       </Link>
                    )
                  })}
                </div>
            </div>
        </section>

      </main>
      <Footer />
    </div>
  );
};

export default DiaryPage;
