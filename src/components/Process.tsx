'use client'

import { Search, Wrench, Handshake, CheckCircle, BrainCircuit } from "lucide-react";
import Image from "next/image";
import placeholderData from '@/lib/placeholder-images.json';
import MotionWrap from "./MotionWrap";

const processSteps = [
    {
        phase: 1,
        title: "Find the leaks",
        description: "We start with your business, not the tools. Together we look at how customers find you, how fast enquiries are answered and where sales slip away, then agree what to fix first.",
        details: [
            "Review of your enquiries and follow-up",
            "A clear list of what to fix first",
            "Goals we can measure together"
        ],
        icon: Search,
        image: placeholderData.placeholderImages.find(p => p.id === 'process1')
    },
    {
        phase: 2,
        title: "Build and test",
        description: "We set up the AI and automation your plan calls for, such as faster replies, follow-up messages and one place to track every lead. You see it working and give feedback before customers do.",
        details: [
            "Scope and price agreed before we start",
            "Replies written in your own voice",
            "Tested with you before launch"
        ],
        icon: Wrench,
        image: placeholderData.placeholderImages.find(p => p.id === 'process2')
    },
    {
        phase: 3,
        title: "Hand over and improve",
        description: "We launch, train your team and write down how everything works, so you are never left guessing. If you want ongoing help, we can manage and improve the system with you.",
        details: [
            "Training for you and your team",
            "Simple written guides",
            "Honest reports on what is working"
        ],
        icon: Handshake,
        image: placeholderData.placeholderImages.find(p => p.id === 'process3')
    }
];

const Process = () => {
    return (
        <MotionWrap>
            <section id="process" className="relative py-32 light:bg-white dark:bg-background overflow-hidden">
                <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="text-center mb-20">
                        <div className="anim d-1 inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-2 text-sm font-medium mb-6">
                            <BrainCircuit className="w-4 h-4" />
                            <span>Our Process</span>
                        </div>
                        <h2 className="anim d-2 text-5xl sm:text-6xl font-light tracking-tighter mb-6">
                            Three Steps, <span className="font-semibold">Start to Finish</span>
                        </h2>
                        <p className="anim d-3 text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                            We diagnose before we build, deliver in clear stages, and hold every project to the same standard: honest, tested and measurable.
                        </p>
                    </div>

                    <div className="relative">
                        {/* Timeline Line for large screens */}
                        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-[#0E7C66] to-[#C9A227] transform -translate-x-1/2 hidden lg:block"></div>

                        <div className="space-y-16 lg:space-y-24">
                            {processSteps.map((step, index) => {
                                const isReversed = (index + 1) % 2 === 0;

                                return (
                                    <div key={step.phase} className={`relative flex flex-col lg:flex-row items-center gap-8 ${isReversed ? 'lg:flex-row-reverse' : ''}`}>
                                        {/* Content */}
                                        <div className={`anim d-1 lg:w-1/2 ${isReversed ? 'lg:text-left lg:pl-16' : 'lg:text-right lg:pr-16'}`}>
                                            <div className={`inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-2 text-sm font-medium mb-4`}>
                                                <span>Phase {step.phase}</span>
                                            </div>
                                            <h3 className="text-3xl font-semibold mb-4">{step.title}</h3>
                                            <p className="text-muted-foreground leading-relaxed text-lg mb-6">
                                                {step.description}
                                            </p>
                                            <div className="space-y-2 text-sm text-muted-foreground">
                                                {step.details.map((detail, i) => (
                                                    <div key={i} className={`flex items-center gap-2 ${isReversed ? '' : 'lg:justify-end'}`}>
                                                        <CheckCircle className={`w-4 h-4 text-primary`} />
                                                        <span>{detail}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        
                                        {/* Icon */}
                                        <div className={`anim d-2 relative z-10 w-20 h-20 rounded-full bg-gradient-to-br from-[#0E7C66] to-[#0B5E4E] text-white grid place-items-center shadow-xl`}>
                                            <step.icon className="w-10 h-10" />
                                            <div className={`absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[#C9A227] text-[#0F1B2D] grid place-items-center text-sm font-bold`}>{step.phase}</div>
                                        </div>
                                        
                                        {/* Image */}
                                        {step.image &&
                                            <div className={`anim d-3 lg:w-1/2 ${isReversed ? 'lg:pr-16' : 'lg:pl-16'}`}>
                                                <Image src={step.image.imageUrl} alt={step.title} width={500} height={400} className="w-full h-64 object-cover shadow-lg" data-ai-hint={step.image.imageHint} />
                                            </div>
                                        }
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            </section>
        </MotionWrap>
    );
};

export default Process;
