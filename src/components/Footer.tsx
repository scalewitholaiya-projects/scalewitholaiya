
'use client';

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Instagram, Youtube, Linkedin, Loader2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { BrandLogo, BrandMark } from "./brand/BrandMark";
import { channels } from "@/content/series";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { joinNewsletter } from "@/lib/join-newsletter";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

const WhatsApp = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
        <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
);

const socials = [
    { ...channels.instagram, icon: Instagram },
    { ...channels.tiktok, icon: null },
    { ...channels.youtube, icon: Youtube },
    { name: 'WhatsApp', href: 'https://wa.me/2348100985574', icon: WhatsApp },
    { name: 'LinkedIn', href: 'https://www.linkedin.com/in/ismail-adekunle-olaiya-014b2b24b/', icon: Linkedin },
];

const Footer = () => {
    const home = usePathname() === '/';
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handleSubscribe = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) return;
        setLoading(true);
        try {
            await addDoc(collection(db, "newsletterSubscriptions"), {
                email: email,
                createdAt: serverTimestamp(),
                read: false,
            });
            joinNewsletter({ email });
            toast({
                title: "Subscribed!",
                description: "Thank you for subscribing to the newsletter.",
            });
            setEmail('');
        } catch (error) {
            console.error("Error subscribing: ", error);
            toast({
                title: "Subscription Error",
                description: "There was a problem. Please try again.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    }

  return (
    <footer className="dark relative bg-[#0B1422] border-border border-t pt-24 pb-12 overflow-hidden">
      <BrandMark className="pointer-events-none absolute -bottom-24 -right-16 h-[28rem] w-auto text-[#121E33]" arrowClassName="fill-[#17263F]" title="" />
      <div className="relative container mx-auto px-6 z-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8">
            <div className="col-span-2 md:col-span-4">
              <div className="flex items-center gap-3 mb-4">
                <BrandLogo className="h-14 w-auto text-[#FAF8F3]" arrowClassName="fill-[#C9A227]" />
              </div>
              <p className="mb-2 max-w-md font-display text-xl font-semibold text-[#FAF8F3]">Practical AI. <span className="font-medium italic text-[#C9A227]">Principled growth.</span></p>
              <p className="text-[#B9C4D0] max-w-md mb-6 text-sm">{home ? 'AI systems for private dental practices in Dubai, the UAE and Saudi Arabia, so every braces, aligner and implant enquiry gets a quick answer and a follow-up.' : 'Scale with Olaiya helps small and medium businesses use AI to win more enquiries, follow up on time and close more sales. Lagos, Nigeria, working worldwide.'}</p>
               <div className="flex flex-wrap gap-4">
                    {socials.map(({ name, href, icon: Icon }) => (
                        <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} title={name} className="text-[#B9C4D0] hover:text-primary transition">
                            {Icon ? <Icon className="size-5" aria-hidden="true" /> : <Image src="/images/tiktok.svg" alt="" width={20} height={20} className="filter-white" />}
                        </a>
                    ))}
                </div>
            </div>
            
            <div className="col-span-1 md:col-span-2">
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <nav className="flex flex-col gap-3" aria-label="Company">
                <Link href="/about" className="footer-link text-[#B9C4D0] hover:text-primary transition">About Me</Link>
                <Link href="/#process" className="footer-link text-[#B9C4D0] hover:text-primary transition">My Process</Link>
                <Link href="/keynote" className="footer-link text-[#B9C4D0] hover:text-primary transition">Speaking</Link>
                <Link href="/#contact" className="footer-link text-[#B9C4D0] hover:text-primary transition">Contact</Link>
              </nav>
            </div>
             <div className="col-span-1 md:col-span-2">
              <h4 className="font-semibold text-white mb-4">Services</h4>
              <nav className="flex flex-col gap-3" aria-label="Services">
                <Link href="/pricing" className="footer-link text-[#B9C4D0] hover:text-primary transition">All Services &amp; Pricing</Link>
                <Link href="/#services" className="footer-link text-[#B9C4D0] hover:text-primary transition">AI Growth Audit</Link>
                <Link href="/#services" className="footer-link text-[#B9C4D0] hover:text-primary transition">AI Business Growth Engine</Link>
                <Link href="/#services" className="footer-link text-[#B9C4D0] hover:text-primary transition">Managed AI Services</Link>
                <Link href="/#services" className="footer-link text-[#B9C4D0] hover:text-primary transition">AI Training &amp; Workshops</Link>
                <Link href="/build-my-brand" className="footer-link text-[#B9C4D0] hover:text-primary transition">Build My Brand</Link>
                <Link href="/websites" className="footer-link text-[#B9C4D0] hover:text-primary transition">Websites</Link>
                <Link href="/events" className="footer-link text-[#B9C4D0] hover:text-primary transition">Events</Link>
              </nav>
            </div>
             <div className="col-span-1 md:col-span-2">
              <h4 className="font-semibold text-white mb-4">Resources</h4>
              <nav className="flex flex-col gap-3" aria-label="Resources">
                <Link href="/#blog" className="footer-link text-[#B9C4D0] hover:text-primary transition">AI Journal</Link>
                <Link href="/shop" className="footer-link text-[#B9C4D0] hover:text-primary transition">Free Resources</Link>
                <Link href="/diary" className="footer-link text-[#B9C4D0] hover:text-primary transition">Diary</Link>
                <Link href="/#faq" className="footer-link text-[#B9C4D0] hover:text-primary transition">FAQs</Link>
              </nav>
            </div>

            <div className="col-span-2 md:col-span-2">
              <h4 className="font-semibold text-white mb-4">Newsletter</h4>
              <p className="text-[#B9C4D0] mb-4 text-sm">Practical AI ideas for your {home ? 'practice' : 'business'}. No spam.</p>
                <form onSubmit={handleSubscribe} className="space-y-3">
                    <input 
                        type="email" 
                        placeholder="Your email..." 
                        aria-label="Your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-11 w-full rounded-md bg-white/5 border-border text-sm px-3 text-white placeholder:text-[#B9C4D0]/60"
                        required
                    />
                    <Button type="submit" className="h-11 w-full" disabled={loading}>
                        {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Subscribing…</> : 'Subscribe'}
                    </Button>
                </form>
            </div>
          </div>
          <div className="mt-20 border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-[#B9C4D0]">&copy; {new Date().getFullYear()} Scale with Olaiya. All Rights Reserved.</p>
            <div className="flex items-center gap-4">
                <Link href="/privacy-policy" className="text-sm text-[#B9C4D0] hover:text-primary">Privacy Policy</Link>
                <Link href="/terms" className="text-sm text-[#B9C4D0] hover:text-primary">Terms of Service</Link>
            </div>
          </div>
        </div>
        <style jsx>{`
            .filter-white {
                filter: brightness(0) invert(1);
            }
        `}</style>
      </div>
    </footer>
  );
};

export default Footer;
