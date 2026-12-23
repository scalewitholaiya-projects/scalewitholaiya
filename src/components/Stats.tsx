
'use client';

import BrandLogos from '@/components/BrandLogos';
import { useEffect, useRef, useState } from 'react';
import { Users, Target, Presentation, BookHeart } from 'lucide-react';
import { useInView } from 'framer-motion';


const stats = [
    {
        icon: Users,
        value: 50,
        label: 'Brands Guided',
        suffix: '+'
    },
    {
        icon: Target,
        value: 200,
        label: 'Strategies Deployed',
        suffix: '+'
    },
    {
        icon: Presentation,
        value: 100,
        label: 'Client Workshops',
        suffix: '+'
    },
    {
        icon: BookHeart,
        value: 90,
        label: 'Success Stories',
        suffix: '%'
    }
];

const AnimatedCounter = ({ to, suffix }: { to: number, suffix: string }) => {
    const [count, setCount] = useState(0);
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, amount: 0.5 });
    const duration = 2000;

    useEffect(() => {
        if (!isInView) return;

        const startTime = Date.now();

        const easeOutExpo = (t: number) => {
            return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        };

        const frame = () => {
            const now = Date.now();
            const progress = Math.min((now - startTime) / duration, 1);
            const easedProgress = easeOutExpo(progress);
            
            setCount(Math.floor(easedProgress * to));

            if (progress < 1) {
                requestAnimationFrame(frame);
            }
        };

        requestAnimationFrame(frame);
    }, [isInView, to]);

    return <span ref={ref} className="font-display lining-nums text-5xl md:text-6xl font-semibold">{count}{suffix}</span>;
};


const Stats = () => {
    return (
        <section className="relative py-24 md:py-32 bg-background">
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-background" />

            <div className="relative container mx-auto px-6">
                <div className="grid grid-cols-2 gap-4 text-center md:grid-cols-4 md:gap-6">
                    {stats.map((stat, index) => (
                        <div key={index} className="glow glass-card flex flex-col items-center gap-3 rounded-3xl px-3 py-8 anim" style={{ '--animation-delay': `${(index + 1) * 0.15}s` } as React.CSSProperties}>
                            <span className="stat-icon"><stat.icon className="h-7 w-7" /></span>
                            <AnimatedCounter to={stat.value} suffix={stat.suffix} />
                            <p className="text-sm md:text-base text-muted-foreground">{stat.label}</p>
                        </div>
                    ))}
                </div>

                <div className="mt-24 border-t border-border pt-16">
                    <h3 className="text-center font-sans text-sm uppercase tracking-[0.2em] text-muted-foreground anim-fade d-0">Brands I’ve Worked With</h3>
                    <BrandLogos className="mt-8" />
                </div>
            </div>
        </section>
    );
};

export default Stats;
