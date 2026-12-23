import { Check, Search, Settings2, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const services = [
  {
    icon: Search,
    title: 'AI Business Growth Audit',
    summary: 'Find out where you lose enquiries and time, and where AI can help, before you spend on tools.',
    includes: [
      'A review of how you get, answer and follow up enquiries',
      'The problems worth fixing first',
      'A written plan for what to do next',
    ],
    bestFor: 'Owners who want clear answers before they build anything.',
  },
  {
    icon: TrendingUp,
    title: 'AI Business Growth Engine',
    summary: 'We design and set up the system that captures your enquiries, follows them up and helps you win more of them.',
    includes: [
      'One place to see and manage every lead',
      'An AI assistant that answers approved questions',
      'Automatic follow-up and booking',
      'Handover to a person when it matters',
      'Training for your team',
    ],
    bestFor: 'Service businesses that already get enquiries but answer them by hand.',
  },
  {
    icon: Settings2,
    title: 'Managed AI Services',
    summary: 'We look after your AI systems each month, so you don’t have to manage the technology.',
    includes: [
      'Regular checks and fixes',
      'Updates as your business changes',
      'Plain reports on what is working',
    ],
    bestFor: 'Businesses that want ongoing help after launch.',
  },
];

const DoneForYouServices = () => (
  <section id="done-for-you" className="py-20">
    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
      <header className="mx-auto mb-12 max-w-3xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">We build it for you</h2>
        <p className="mt-4 text-lg text-muted-foreground">
          Your business problem comes first, and the AI comes second. We agree the scope and price in writing before any work starts.
        </p>
      </header>
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-3">
        {services.map((service) => (
          <article key={service.title} className="glass-card flex flex-col rounded-2xl border border-border p-6">
            <service.icon className="mb-4 h-10 w-10 text-primary" aria-hidden="true" />
            <h3 className="text-xl font-semibold">{service.title}</h3>
            <p className="mt-3 text-muted-foreground">{service.summary}</p>
            <ul className="mt-6 space-y-3 text-sm">
              {service.includes.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mb-6 mt-6 text-sm text-muted-foreground">
              <strong className="text-foreground">Best for:</strong> {service.bestFor}
            </p>
            <Button asChild className="mt-auto w-full">
              <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer">
                Book a Growth Call
              </a>
            </Button>
          </article>
        ))}
      </div>
      <p className="mx-auto mt-10 max-w-3xl text-center text-sm text-muted-foreground">
        We commit to building and testing what we agree with you. Sales results also depend on your market, your offer and your
        team, so we don’t promise a figure. Software, messaging and advertising costs are separate, and we explain them up front.
      </p>
    </div>
  </section>
);

export default DoneForYouServices;
