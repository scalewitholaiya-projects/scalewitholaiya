'use client'

import { Search, Wrench, Handshake, CheckCircle, BrainCircuit } from "lucide-react";
import { BuildTest, FindLeaks, HandOver } from "./ProcessPlay";
import MotionWrap from "./MotionWrap";
import { SmileWire } from "./dental/Drawings";

const processSteps = [
    {
        phase: 1,
        title: "Find the leaks",
        description: "We start with your practice, not the tools. Together we look at where braces, aligner and implant enquiries come in, how fast they’re answered and where people go quiet, then agree what to fix first.",
        details: [
            "Review of your enquiries and follow-up",
            "A clear list of what to fix first",
            "Goals we can measure together"
        ],
        icon: Search,
        Scene: FindLeaks
    },
    {
        phase: 2,
        title: "Build and test",
        description: "We set up what your plan calls for: quick replies, follow-up messages and one place to track every enquiry. You and your front desk see it working and give feedback before any patient does.",
        details: [
            "Scope and price agreed before we start",
            "Replies written in your practice’s voice",
            "Tested with you before launch"
        ],
        icon: Wrench,
        Scene: BuildTest
    },
    {
        phase: 3,
        title: "Hand over and improve",
        description: "We launch, train your front desk and write down how everything works, so you are never left guessing. If you want ongoing help, we can manage and improve the system with you.",
        details: [
            "Training for you and your team",
            "Simple written guides",
            "Honest reports on what is working"
        ],
        icon: Handshake,
        Scene: HandOver
    }
];

const Process = () => {
    return (
        <MotionWrap>
            <section id="process" className="ambient ambient-right relative py-32 overflow-hidden">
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
                        <SmileWire className="anim d-3 mt-8" />
                    </div>

                    <div className="relative">
                        {/* Timeline Line for large screens */}
                        <div className="absolute left-1/2 top-0 bottom-0 w-[3px] rounded-full bg-gradient-to-r from-[#8C6F14] via-[#F0D98A] to-[#A8861B] transform -translate-x-1/2 hidden lg:block"></div>

                        <div className="space-y-16 lg:space-y-24">
                            {processSteps.map((step, index) => {
                                const isReversed = (index + 1) % 2 === 0;

                                return (
                                    <div key={step.phase} className="relative grid items-center gap-8 lg:grid-cols-[1fr_5rem_1fr] lg:gap-12">
                                        {/* Content */}
                                        <div className={`anim d-1 lg:row-start-1 ${isReversed ? 'lg:col-start-3 lg:text-left' : 'lg:col-start-1 lg:text-right'}`}>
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
                                        <div className={`anim d-2 relative z-10 hidden lg:grid lg:col-start-2 lg:row-start-1 bracket is-large w-20 h-20 text-white place-items-center`}>
                                            <step.icon className="w-10 h-10" />
                                            <div className={`absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-[#C9A227] text-[#0F1B2D] grid place-items-center text-sm font-bold`}>{step.phase}</div>
                                        </div>
                                        
                                        {/* Animated drawing */}
                                        <div className={`anim d-3 lg:row-start-1 ${isReversed ? 'lg:col-start-1' : 'lg:col-start-3'}`}>
                                            <step.Scene />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
                {/* The timeline runs on into the reviews. */}
                <span className="wire-drop h-14 lg:h-32" aria-hidden="true" />
            </section>
        </MotionWrap>
    );
};

export default Process;
