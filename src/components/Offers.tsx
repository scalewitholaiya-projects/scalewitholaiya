'use client'

import { BOOKING_LINK } from '@/content/booking';
import { Button } from "@/components/ui/button";
import { ArrowRight, Check, GraduationCap } from "lucide-react";
import Link from "next/link";
import { GuaranteeBox } from "./GuaranteeBox";
import { LeadLine } from "./LeadLine";
import MotionWrap from "./MotionWrap";
import { AlignerIcon, BracesIcon, MirrorIcon, SmileWire } from "./dental/Drawings";
import { services } from "@/content/services";

const icons = { audit: MirrorIcon, engine: BracesIcon, workshop: GraduationCap, care: AlignerIcon };

const Offers = () => (
    <MotionWrap>
        <section id="services" className="ambient scroll-mt-24 py-20" style={{ '--animation-delay': '0.6s' } as React.CSSProperties}>
            <span className="wire-drop !bottom-auto top-0 h-12" aria-hidden="true" />
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <header className="text-center mb-12 max-w-3xl mx-auto">
                    <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">AI Services for Your Practice</h2>
                    <p className="mt-4 text-lg text-muted-foreground">Four ways to stop enquiries slipping away, from finding what to fix first to running the system for you.</p>
                    <SmileWire className="mt-6" />
                </header>

                <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
                    {services.map((offer) => {
                        const main = offer.key === 'engine', Icon = icons[offer.key];
                        return (
                            <article key={offer.title} className={`glow glass-card flex flex-col rounded-2xl p-6 sm:p-8 ${main ? 'border-2 border-primary/50 bg-primary/5' : 'border border-border'}`}>
                                <div className="flex items-center gap-4">
                                    <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                        <Icon className="h-6 w-6" aria-hidden="true" />
                                    </span>
                                    <h3 className="font-sans text-base font-semibold text-primary">{offer.title}</h3>
                                </div>
                                <p className="mt-5 font-display text-2xl font-semibold leading-tight sm:text-3xl md:min-h-[2.5em]">{offer.question}</p>
                                <p className="mt-5 flex min-h-10 flex-wrap items-baseline gap-x-2 border-y border-border py-3">
                                    {!offer.fixed && <span className="text-sm text-muted-foreground">From</span>}
                                    <span className="font-display lining-nums text-3xl font-semibold text-primary">{offer.price}</span>
                                    <span className="text-sm text-muted-foreground">{offer.unit}</span>
                                </p>
                                {offer.promise && <p className="mt-6">{offer.promise}</p>}
                                <ul className="mt-6 space-y-3 text-sm">
                                    {offer.includes.map((item) => (
                                        <li key={item} className="flex items-start gap-3">
                                            <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                                            <LeadLine text={item} />
                                        </li>
                                    ))}
                                </ul>
                                {offer.guarantee && <GuaranteeBox className="mt-6 text-sm">{offer.guarantee}</GuaranteeBox>}
                                <p className="mb-6 mt-6 text-sm text-muted-foreground"><strong className="text-foreground">Best for:</strong> {offer.bestFor}</p>
                                <Button asChild variant={main ? 'default' : 'secondary'} className="mt-auto w-full">
                                    <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a Growth Call</a>
                                </Button>
                            </article>
                        );
                    })}
                </div>

                <div className="mt-10 text-center">
                    <p className="text-muted-foreground">Prices marked “From” are starting prices. We agree the final one in writing before any work starts. Not sure which one fits? The free 20-minute call will help you decide.</p>
                    <Button asChild variant="link" className="mt-2">
                        <Link href="/pricing">See all services and prices <ArrowRight className="ml-1 h-4 w-4" /></Link>
                    </Button>
                </div>
            </div>
        </section>
    </MotionWrap>
);

export default Offers;
