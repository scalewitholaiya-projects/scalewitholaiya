'use client'

import { Button } from "@/components/ui/button";
import { ArrowRight, Check, GraduationCap } from "lucide-react";
import Link from "next/link";
import MotionWrap from "./MotionWrap";
import { services } from "@/content/services";

const training = {
    icon: GraduationCap,
    title: 'AI Training & Workshops',
    summary: 'Practical sessions that show you and your team how to use AI safely in your daily work.',
    includes: [
        'Examples from your own business',
        'Ready-to-use prompts and simple guides',
        'Online or in person',
    ],
    bestFor: 'Owners and teams who want to use AI themselves.',
};

const [audit, engine, managed] = services;
const offers = [audit, engine, training, managed];

const Offers = () => (
    <MotionWrap>
        <section id="services" className="ambient scroll-mt-24 py-20" style={{ '--animation-delay': '0.6s' } as React.CSSProperties}>
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <header className="text-center mb-12 max-w-3xl mx-auto">
                    <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">AI Solutions for Your Business</h2>
                    <p className="mt-4 text-lg text-muted-foreground">Four ways to put AI to work, from finding what to fix first to running it for you.</p>
                </header>

                <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
                    {offers.map((offer) => {
                        const main = offer === engine;
                        return (
                            <article key={offer.title} className={`glow glass-card flex flex-col rounded-2xl p-6 sm:p-8 ${main ? 'border-2 border-primary/50 bg-primary/5' : 'border border-border'}`}>
                                <div className="flex items-center gap-4">
                                    <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                        <offer.icon className="h-6 w-6" aria-hidden="true" />
                                    </span>
                                    <h3 className="text-xl font-semibold">{offer.title}</h3>
                                </div>
                                <p className="mt-4 text-muted-foreground">{offer.summary}</p>
                                <ul className="mt-6 space-y-3 text-sm">
                                    {offer.includes.map((item) => (
                                        <li key={item} className="flex items-start gap-3">
                                            <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                                <p className="mb-6 mt-6 text-sm text-muted-foreground"><strong className="text-foreground">Best for:</strong> {offer.bestFor}</p>
                                <Button asChild variant={main ? 'default' : 'secondary'} className="mt-auto w-full">
                                    <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer">Book a Growth Call</a>
                                </Button>
                            </article>
                        );
                    })}
                </div>

                <div className="mt-10 text-center">
                    <p className="text-muted-foreground">Not sure which one fits? The free 20-minute call will help you decide.</p>
                    <Button asChild variant="link" className="mt-2">
                        <Link href="/pricing">See all services <ArrowRight className="ml-1 h-4 w-4" /></Link>
                    </Button>
                </div>
            </div>
        </section>
    </MotionWrap>
);

export default Offers;
