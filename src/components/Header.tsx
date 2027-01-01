
'use client';

import { BOOKING_LINK } from '@/content/booking';
import { MAIN, OTHER } from '@/content/tool-state';
import { isGeneralPage } from '@/content/general-pages';
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { ThemeToggle } from './ThemeToggle';
import CartButton from './CartButton';
import { BrandLogo, BrandMark } from './brand/BrandMark';
import SeriesArt from './SeriesArt';
import { diaryLinks } from '@/content/series';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';

const mainNavFor = { dental: [{ href: '/about', label: 'About' }], general: [] as { href: string; label: string }[] };

const rest = [
    { href: '/keynote', label: 'Speaking' },
    { href: '/events', label: 'Events' },
];
const otherLinksFor = {
    dental: [{ href: '/pricing', label: 'Services' }, { href: '/shop/dental', label: 'Free Resources' }, ...rest],
    general: [{ href: '/services', label: 'Services' }, { href: '/shop', label: 'Free Resources' }, ...rest],
};

// On these dental pages the picture starts below the menu, so the menu has its own background.
const solidMenuPages = ['/about', '/pricing'];
// These pages start with a navy picture behind the menu. On every other general page the menu itself is navy until the visitor scrolls.
const navyTopPages = ['/shop', '/keynote', '/events', '/win-back', '/lost-customer-audit', '/services', '/services/websites'];

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  // The pages that are only for other businesses lead to their check and their audit.
  const general = isGeneralPage(pathname), check = general ? OTHER : MAIN;
  const otherLinks = general ? otherLinksFor.general : otherLinksFor.dental, mainNavLinks = general ? mainNavFor.general : mainNavFor.dental;
  // The front page is for dental practices, so the logo leads everyone else to the page with two doors.
  const home = general ? '/start' : '/';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  const handleLinkClick = (href: string) => {
    setIsMenuOpen(false);
  };

  const MobileNav = () => {
    const [isDiaryMenuOpen, setIsDiaryMenuOpen] = useState(false);

    return (
      <div className="lg:hidden bg-background/95 backdrop-blur-lg">
        <nav>
          <ul className="flex flex-col items-start gap-2 px-6 py-4 border-y border-border">
            {mainNavLinks.map((link) => (
              <li key={link.href} className="w-full text-left border-b border-dashed border-border/70 py-2">
                <Link href={link.href} onClick={() => handleLinkClick(link.href)} className={cn("text-base font-medium transition", pathname === link.href ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                  {link.label}
                </Link>
              </li>
            ))}

            <Collapsible open={isDiaryMenuOpen} onOpenChange={setIsDiaryMenuOpen} className="w-full border-b border-dashed border-border/70">
              <li className="w-full text-left py-2">
                <CollapsibleTrigger className='w-full'>
                    <div className='flex items-center justify-between'>
                        <Link href="/diary" onClick={(e) => { e.preventDefault(); setIsDiaryMenuOpen(!isDiaryMenuOpen); }} className={cn("text-base font-medium transition", pathname.startsWith('/diary') ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                          Diary
                        </Link>
                        <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", isDiaryMenuOpen && "rotate-180")} />
                    </div>
                </CollapsibleTrigger>
              </li>
              <CollapsibleContent>
                <ul className='pl-4'>
                    {[{ href: '/diary', label: 'See the whole Diary' }, ...diaryLinks].map((link) => (
                       <li key={link.href} className="w-full text-left border-t border-dashed border-border/70 py-2">
                        <Link href={link.href} onClick={() => handleLinkClick(link.href)} className={cn("text-base font-medium transition", pathname === link.href ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                          {link.label}
                        </Link>
                      </li>
                    ))}
                </ul>
              </CollapsibleContent>
            </Collapsible>

            {otherLinks.map((link) => (
              <li key={link.href} className="w-full text-left border-b border-dashed border-border/70 py-2">
                <Link href={link.href} onClick={() => handleLinkClick(link.href)} className={cn("text-base font-medium transition", pathname === link.href ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                  {link.label}
                </Link>
              </li>
            ))}
             <li className="w-full space-y-2 pt-4">
                  <Button asChild className="w-full"><a href={`/${check}`}>See what last month cost you</a></Button>
                  <Button asChild variant="outline" className="w-full">
                      <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a Growth Call</a>
                  </Button>
              </li>
          </ul>
        </nav>
      </div>
    )
  }

  const TwoLineMenuIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="4" y1="8" x2="20" y2="8"></line>
        <line x1="4" y1="16" x2="20" y2="16"></line>
    </svg>
  );

  return (
    <>
      <header id="heroNav" className={cn(
          "fixed top-0 left-0 right-0 z-30 text-foreground transition-all duration-300",
          general && !isScrolled && "dark",
          isScrolled ? "bg-background/70 backdrop-blur-lg border-b border-border" : general ? (navyTopPages.includes(pathname) ? "bg-transparent" : "bg-[#0F1B2D]") : solidMenuPages.includes(pathname) ? "bg-background" : "bg-transparent"
      )}>
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link href={home} className="flex items-center gap-3">
            <BrandLogo className="hidden h-10 w-auto text-foreground min-[350px]:block lg:hidden xl:block xl:h-12" title="Scale with Olaiya, home" />
            {/* Where the full logo would not fit, the guideline asks for the A mark. */}
            <BrandMark className="h-10 w-auto text-foreground min-[350px]:hidden lg:block xl:hidden" title="Scale with Olaiya, home" />
          </Link>
          
          <NavigationMenu className="hidden lg:flex">
            <NavigationMenuList>
              {mainNavLinks.map((link) => (
                <NavigationMenuItem key={link.href}>
                   <NavigationMenuLink asChild active={pathname === link.href} className={navigationMenuTriggerStyle()}>
                     <Link href={link.href}>
                       {link.label}
                     </Link>
                    </NavigationMenuLink>
                </NavigationMenuItem>
              ))}

              <NavigationMenuItem>
                <NavigationMenuTrigger>
                    <Link href="/diary" className={cn(pathname.startsWith('/diary') ? "text-primary" : "")}>Diary</Link>
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="flex w-[680px] flex-wrap justify-center gap-4 p-4 xl:w-[760px]">
                    {diaryLinks.map((component) => {
                       return (
                         <Link
                          key={component.label}
                          href={component.href}
                          className="dark group relative flex flex-col justify-end overflow-hidden rounded-lg bg-background h-48 w-[calc((100%-2rem)/3)] p-4 text-white no-underline transition-all duration-300 ease-in-out hover:scale-[1.03] hover:shadow-2xl"
                        >
                          <SeriesArt name={component.art} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105" />
                           <div className="absolute inset-0 bg-gradient-to-t from-[#0F1B2D] via-[#0F1B2D]/90 via-45% to-transparent"></div>

                          <div className="relative z-10">
                            <div className="text-base font-semibold leading-tight">{component.label}</div>
                            <p className="mt-1 line-clamp-3 text-sm leading-snug text-white/80">
                              {component.description}
                            </p>
                          </div>
                        </Link>
                       )
                    })}
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>
              
               {otherLinks.map((link) => (
                <NavigationMenuItem key={link.href}>
                   <NavigationMenuLink asChild active={pathname === link.href} className={navigationMenuTriggerStyle()}>
                     <Link href={link.href}>
                       {link.label}
                     </Link>
                    </NavigationMenuLink>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>

          <div className="flex items-center gap-2">
            <CartButton />
            {/* The homepage opens with its own buttons, so these wait until they scroll. */}
            <Button asChild className={cn("hidden lg:inline-flex", pathname === '/' && !isScrolled && "invisible")}>
                <a href={`/${check}`}>{check === OTHER ? 'Lost Customer Check' : 'Lost Patient Check'}</a>
            </Button>
            <Button asChild variant="outline" size="sm" className={cn("hidden bg-transparent xl:inline-flex", pathname === '/' && !isScrolled && "xl:hidden")}>
                <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a Growth Call</a>
            </Button>
            <ThemeToggle />
             <button id="menuBtn" className="p-2 rounded-md hover:bg-muted lg:hidden transition-colors" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen ? <X className="w-6 h-6" /> : <TwoLineMenuIcon className="w-6 h-6" />}
            </button>
          </div>
        </div>
        {isMenuOpen && <MobileNav />}
      </header>
    </>
  );
};

export default Header;
